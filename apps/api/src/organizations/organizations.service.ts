import { Injectable } from "@nestjs/common";

import { Prisma, prisma } from "@repo/db";
import {
  normalizeOrganizationName,
  organizationSearchResponseSchema,
  publicOrganizationProfileSchema,
  type OrganizationSearchResponse,
  type PublicOrganizationProfile
} from "@repo/types";

interface OrganizationSearchRow {
  aliases: string[];
  displayName: string;
  entityType: string;
  id: string;
  jurisdiction: string | null;
  matchKind: "ALIAS" | "CLOSE_MATCH" | "EXACT_NAME";
  matchedName: string;
  possibleAssociationCount: number;
  reviewedAssociationCount: number;
  roles: string[];
  similarity: number;
}

const organizationProfileInclude = {
  aliases: {
    orderBy: { normalizedAlias: "asc" },
    where: { isFictional: true }
  },
  propertyRelationships: {
    include: {
      dataSource: true,
      property: {
        include: {
          officialRecords: {
            select: { id: true, status: true },
            where: { isFictional: true }
          },
          reportSnapshots: {
            include: { coverage: true },
            orderBy: { asOf: "desc" },
            take: 1,
            where: { isFictional: true }
          },
          units: { select: { id: true } }
        }
      }
    },
    orderBy: { createdAt: "asc" },
    where: { isFictional: true, reviewState: { not: "REJECTED" } }
  }
} satisfies Prisma.OrganizationInclude;

type OrganizationProfileRow = Prisma.OrganizationGetPayload<{
  include: typeof organizationProfileInclude;
}>;

function decimalToNumber(value: Prisma.Decimal | null) {
  return value?.toNumber() ?? null;
}

function isCurrent(
  validFrom: Date | null,
  validTo: Date | null,
  asOfDate: string
) {
  return (
    (validFrom === null || validFrom.toISOString().slice(0, 10) <= asOfDate) &&
    (validTo === null || validTo.toISOString().slice(0, 10) >= asOfDate)
  );
}

function stateWording(state: "CONFIRMED" | "POSSIBLE" | "SOURCE_REPORTED") {
  return {
    CONFIRMED: "Confirmed by platform review.",
    POSSIBLE: "Possible association—not included in reviewed portfolio totals.",
    SOURCE_REPORTED:
      "Source reports this association; the platform has not independently confirmed it."
  }[state];
}

@Injectable()
export class OrganizationsService {
  async search(
    query: string,
    limit: number
  ): Promise<OrganizationSearchResponse> {
    const normalizedQuery = normalizeOrganizationName(query);
    const rows = await prisma.$queryRaw<OrganizationSearchRow[]>(Prisma.sql`
      WITH candidates AS (
        SELECT
          o.id,
          o.display_name AS "matchedName",
          'NAME'::text AS kind,
          o.normalized_name AS normalized_value,
          similarity(o.normalized_name, ${normalizedQuery}) AS similarity
        FROM organizations o
        WHERE o.is_fictional = true

        UNION ALL

        SELECT
          o.id,
          oa.display_alias AS "matchedName",
          'ALIAS'::text AS kind,
          oa.normalized_alias AS normalized_value,
          similarity(oa.normalized_alias, ${normalizedQuery}) AS similarity
        FROM organization_aliases oa
        JOIN organizations o ON o.id = oa.organization_id
        WHERE o.is_fictional = true AND oa.is_fictional = true
      ),
      ranked AS (
        SELECT
          *,
          ROW_NUMBER() OVER (
            PARTITION BY id
            ORDER BY
              CASE
                WHEN normalized_value = ${normalizedQuery} AND kind = 'NAME' THEN 0
                WHEN normalized_value = ${normalizedQuery} AND kind = 'ALIAS' THEN 1
                ELSE 2
              END,
              similarity DESC,
              "matchedName" ASC
          ) AS row_number
        FROM candidates
        WHERE
          normalized_value = ${normalizedQuery}
          OR normalized_value LIKE ${`%${normalizedQuery}%`}
          OR similarity > 0.22
      )
      SELECT
        o.id,
        o.display_name AS "displayName",
        o.entity_type AS "entityType",
        o.jurisdiction,
        r."matchedName",
        CASE
          WHEN r.normalized_value = ${normalizedQuery} AND r.kind = 'NAME'
            THEN 'EXACT_NAME'
          WHEN r.normalized_value = ${normalizedQuery} AND r.kind = 'ALIAS'
            THEN 'ALIAS'
          ELSE 'CLOSE_MATCH'
        END AS "matchKind",
        r.similarity::float AS similarity,
        COALESCE((
          SELECT array_agg(DISTINCT oa.display_alias ORDER BY oa.display_alias)
          FROM organization_aliases oa
          WHERE oa.organization_id = o.id AND oa.is_fictional = true
        ), ARRAY[]::varchar[]) AS aliases,
        COALESCE((
          SELECT array_agg(DISTINCT pr.role::text ORDER BY pr.role::text)
          FROM property_relationships pr
          WHERE pr.organization_id = o.id
            AND pr.is_fictional = true
            AND pr.review_state <> 'REJECTED'
        ), ARRAY[]::text[]) AS roles,
        (
          SELECT COUNT(DISTINCT pr.property_id)::integer
          FROM property_relationships pr
          WHERE pr.organization_id = o.id
            AND pr.is_fictional = true
            AND pr.review_state IN ('CONFIRMED', 'SOURCE_REPORTED')
        ) AS "reviewedAssociationCount",
        (
          SELECT COUNT(DISTINCT pr.property_id)::integer
          FROM property_relationships pr
          WHERE pr.organization_id = o.id
            AND pr.is_fictional = true
            AND pr.review_state = 'POSSIBLE'
        ) AS "possibleAssociationCount"
      FROM ranked r
      JOIN organizations o ON o.id = r.id
      WHERE r.row_number = 1
      ORDER BY
        CASE
          WHEN r.normalized_value = ${normalizedQuery} AND r.kind = 'NAME' THEN 0
          WHEN r.normalized_value = ${normalizedQuery} AND r.kind = 'ALIAS' THEN 1
          ELSE 2
        END,
        r.similarity DESC,
        o.display_name ASC
      LIMIT ${limit}
    `);

    return organizationSearchResponseSchema.parse({
      data: rows.map((row) => ({
        ...row,
        matchExplanation:
          row.matchKind === "EXACT_NAME"
            ? "Exact organization-name match."
            : row.matchKind === "ALIAS"
              ? `Matched reviewed alias “${row.matchedName}”.`
              : `Close name match to “${row.matchedName}”; verify the entity before relying on it.`
      })),
      meta: {
        demoData: true,
        normalizedQuery,
        query,
        resultCount: rows.length
      }
    });
  }

  async findProfile(
    organizationId: string
  ): Promise<PublicOrganizationProfile | null> {
    const organization = await prisma.organization.findFirst({
      include: organizationProfileInclude,
      where: { id: organizationId, isFictional: true }
    });
    if (organization === null) return null;
    return this.toProfile(organization);
  }

  private toProfile(
    organization: OrganizationProfileRow
  ): PublicOrganizationProfile {
    const snapshotDates = organization.propertyRelationships.flatMap(
      (relationship) =>
        relationship.property.reportSnapshots.map((snapshot) => snapshot.asOf)
    );
    const reviewedDates = organization.propertyRelationships.flatMap(
      (relationship) =>
        relationship.reviewedAt === null ? [] : [relationship.reviewedAt]
    );
    const asOf = [
      ...snapshotDates,
      ...reviewedDates,
      organization.createdAt
    ].sort((left, right) => right.getTime() - left.getTime())[0]!;
    const asOfDate = asOf.toISOString().slice(0, 10);

    const associations = organization.propertyRelationships.map(
      (relationship) => {
        const current = isCurrent(
          relationship.validFrom,
          relationship.validTo,
          asOfDate
        );
        const sourceDate = relationship.sourceDate;
        const staleAfterHours = relationship.dataSource.staleAfterHours;
        const stale =
          sourceDate === null || staleAfterHours === null
            ? null
            : asOf.getTime() - sourceDate.getTime() >
              staleAfterHours * 60 * 60 * 1000;
        const statusCounts = relationship.property.officialRecords.reduce(
          (counts, record) => {
            counts.total += 1;
            counts[
              record.status.toLowerCase() as "active" | "resolved" | "unknown"
            ] += 1;
            return counts;
          },
          { active: 0, resolved: 0, total: 0, unknown: 0 }
        );

        return {
          confidence: decimalToNumber(relationship.confidence),
          isCurrent: current,
          matchMethod: relationship.matchMethod,
          officialRecords: {
            ...statusCounts,
            href: `/property/${relationship.propertyId}#official-records`
          },
          property: {
            address: relationship.property.displayAddress,
            id: relationship.propertyId,
            reportUrl: `/property/${relationship.propertyId}`
          },
          relationshipId: relationship.id,
          representedUnits:
            relationship.property.unitCount ??
            relationship.property.units.length ??
            null,
          reviewState: relationship.reviewState as
            "CONFIRMED" | "POSSIBLE" | "SOURCE_REPORTED",
          role: relationship.role,
          source: {
            date: sourceDate?.toISOString().slice(0, 10) ?? null,
            isStale: stale,
            name: relationship.sourceName,
            staleAfterHours,
            url: relationship.sourceUrl
          },
          validity: {
            from: relationship.validFrom?.toISOString().slice(0, 10) ?? null,
            to: relationship.validTo?.toISOString().slice(0, 10) ?? null
          },
          wording: stateWording(
            relationship.reviewState as
              "CONFIRMED" | "POSSIBLE" | "SOURCE_REPORTED"
          )
        };
      }
    );

    const reviewedAssociations = associations.filter(
      (association) => association.reviewState !== "POSSIBLE"
    );
    const possibleAssociations = associations.filter(
      (association) => association.reviewState === "POSSIBLE"
    );
    const currentReviewedProperties = new Map(
      reviewedAssociations
        .filter((association) => association.isCurrent)
        .map((association) => [association.property.id, association])
    );
    const historicalReviewedProperties = new Set(
      reviewedAssociations
        .filter((association) => !association.isCurrent)
        .map((association) => association.property.id)
    );
    const representedUnitCount = [...currentReviewedProperties.values()].reduce(
      (total, association) => total + (association.representedUnits ?? 0),
      0
    );
    const officialRecords = new Map(
      organization.propertyRelationships
        .filter((relationship) => {
          const association = reviewedAssociations.find(
            (candidate) => candidate.relationshipId === relationship.id
          );
          return association?.isCurrent === true;
        })
        .flatMap((relationship) => relationship.property.officialRecords)
        .map((record) => [record.id, record])
    );
    const recordCounts = [...officialRecords.values()].reduce(
      (counts, record) => {
        counts.total += 1;
        counts[
          record.status.toLowerCase() as "active" | "resolved" | "unknown"
        ] += 1;
        return counts;
      },
      { active: 0, resolved: 0, total: 0, unknown: 0 }
    );

    const coverageCounts = {
      error: 0,
      found: 0,
      noMatchingData: 0,
      notChecked: 0,
      partial: 0,
      propertiesWithoutSnapshot: 0,
      unavailable: 0
    };
    const coverageSeen = new Set<string>();
    for (const relationship of organization.propertyRelationships) {
      if (!currentReviewedProperties.has(relationship.propertyId)) continue;
      for (const snapshot of relationship.property.reportSnapshots) {
        for (const coverage of snapshot.coverage) {
          if (coverageSeen.has(coverage.id)) continue;
          coverageSeen.add(coverage.id);
          const key = {
            ERROR: "error",
            FOUND: "found",
            NO_MATCHING_DATA: "noMatchingData",
            NOT_CHECKED: "notChecked",
            PARTIAL: "partial",
            UNAVAILABLE: "unavailable"
          }[coverage.state] as keyof typeof coverageCounts;
          coverageCounts[key] += 1;
        }
      }
    }
    coverageCounts.propertiesWithoutSnapshot = [
      ...currentReviewedProperties.keys()
    ].filter((propertyId) => {
      const relationship = organization.propertyRelationships.find(
        (candidate) => candidate.propertyId === propertyId
      );
      return relationship?.property.reportSnapshots.length === 0;
    }).length;

    const validityDates = reviewedAssociations.flatMap((association) => [
      ...(association.validity.from ? [association.validity.from] : []),
      ...(association.validity.to ? [association.validity.to] : [])
    ]);
    const lastReviewedAt = [
      ...reviewedDates,
      ...organization.aliases.flatMap((alias) =>
        alias.reviewedAt === null ? [] : [alias.reviewedAt]
      )
    ].sort((left, right) => right.getTime() - left.getTime())[0];

    return publicOrganizationProfileSchema.parse({
      aliases: organization.aliases.map((alias) => ({
        name: alias.displayAlias,
        reviewedAt: alias.reviewedAt?.toISOString() ?? null,
        source: { name: alias.sourceName, url: alias.sourceUrl }
      })),
      asOf: asOf.toISOString(),
      correctionUrl: `/corrections?organizationId=${organization.id}`,
      demoData: true,
      displayName: organization.displayName,
      entityType: organization.entityType,
      id: organization.id,
      jurisdiction: organization.jurisdiction,
      lastReviewedAt: lastReviewedAt?.toISOString() ?? null,
      legalName: organization.legalName,
      officialRecordContext: {
        ...recordCounts,
        normalizedPer10Units:
          representedUnitCount === 0
            ? null
            : Number(
                ((recordCounts.total / representedUnitCount) * 10).toFixed(2)
              ),
        normalizedPerProperty:
          currentReviewedProperties.size === 0
            ? null
            : Number(
                (recordCounts.total / currentReviewedProperties.size).toFixed(2)
              )
      },
      portfolio: {
        currentReviewedPropertyCount: currentReviewedProperties.size,
        historicalReviewedPropertyCount: historicalReviewedProperties.size,
        possiblePropertyCount: new Set(
          possibleAssociations.map((association) => association.property.id)
        ).size,
        representedUnitCount,
        scope: "FICTIONAL_BERKELEY_DEMO_CATALOG",
        sourceCoverage: coverageCounts,
        timeWindow: {
          asOf: asOf.toISOString(),
          from:
            validityDates.length === 0
              ? null
              : ([...validityDates].sort()[0] ?? null),
          to: reviewedAssociations.some((association) => association.isCurrent)
            ? asOfDate
            : ([...validityDates].sort().at(-1) ?? null)
        }
      },
      possibleAssociations,
      reviewedAssociations,
      roles: [...new Set(associations.map((association) => association.role))]
    });
  }
}
