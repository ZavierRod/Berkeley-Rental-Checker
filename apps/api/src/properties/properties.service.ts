import { Injectable } from "@nestjs/common";

import { Prisma, prisma } from "@repo/db";
import {
  demoDataNotice,
  officialRecordsResponseSchema,
  parseAddressSearch,
  pilotDataNotice,
  propertySearchResponseSchema,
  publicHistoricalRenterHousingSchema,
  publicPropertySchema,
  publicRelationshipGraphSchema,
  publicRentRecordSchema,
  rentRecordResponseSchema,
  type PublicOfficialRecord,
  type PublicRentRecord,
  type PropertySearchResponse,
  type PublicProperty
} from "@repo/types";

const publicPropertyInclude = {
  addressAliases: {
    select: { displayAddress: true, source: true },
    where: { isFictional: true, status: "ACTIVE" }
  },
  changeEvents: {
    include: { dataSource: true },
    orderBy: { observedAt: "desc" },
    where: { isFictional: true }
  },
  officialRecords: {
    include: { dataSource: true },
    orderBy: [{ openedAt: "desc" }, { retrievedAt: "desc" }],
    where: { isFictional: true }
  },
  propertyRelationships: {
    include: {
      dataSource: true,
      organization: {
        include: {
          childRelationships: {
            include: { parentOrganization: true },
            where: {
              isFictional: true,
              reviewState: { not: "REJECTED" }
            }
          }
        }
      },
      person: true
    },
    orderBy: { createdAt: "asc" },
    where: { isFictional: true, reviewState: { not: "REJECTED" } }
  },
  reportSnapshots: {
    include: {
      coverage: {
        include: { dataSource: true },
        orderBy: { dataSource: { name: "asc" } }
      }
    },
    orderBy: { asOf: "desc" },
    take: 1,
    where: { isFictional: true }
  },
  sourceRecords: {
    include: { dataSource: true },
    orderBy: { dataSource: { slug: "asc" } },
    where: { isFictional: false }
  },
  units: {
    include: {
      rentRecords: {
        include: { dataSource: true },
        orderBy: { retrievedAt: "desc" },
        take: 1,
        where: { isFictional: true }
      }
    },
    orderBy: { normalizedUnitLabel: "asc" }
  }
} satisfies Prisma.PropertyInclude;

type PropertyWithRelations = Prisma.PropertyGetPayload<{
  include: typeof publicPropertyInclude;
}>;

interface RankedSearchRow {
  displayAddress: string;
  isFictional: boolean;
  matchedAddress: string;
  matchedUnitId: string | null;
  matchedUnitLabel: string | null;
  neighborhood: string | null;
  propertyId: string;
  rank: number;
  sourceKind: "ALIAS" | "CANONICAL";
}

function decimalToNumber(value: Prisma.Decimal | null): number | null {
  return value === null ? null : value.toNumber();
}

function toPublicOfficialRecord(
  record: Prisma.OfficialRecordGetPayload<{ include: { dataSource: true } }>
): PublicOfficialRecord {
  return {
    description: record.description,
    externalId: record.externalId,
    id: record.id,
    isFictional: true,
    openedAt: record.openedAt?.toISOString() ?? null,
    parserVersion: record.parserVersion,
    rawReference: record.rawReference,
    resolvedAt: record.resolvedAt?.toISOString() ?? null,
    retrievedAt: record.retrievedAt.toISOString(),
    scope:
      record.scope === "UNIT" && record.unitId
        ? {
            propertyId: record.propertyId,
            type: "UNIT",
            unitId: record.unitId
          }
        : {
            propertyId: record.propertyId,
            type: "PROPERTY",
            unitId: null
          },
    severity: record.severity,
    source: {
      name: record.sourceName,
      staleAfterHours: record.dataSource.staleAfterHours,
      url: record.sourceUrl
    },
    status: record.status,
    title: record.title
  };
}

function toPublicRentRecord(
  record: Prisma.RentRecordGetPayload<{ include: { dataSource: true } }>
): PublicRentRecord {
  const money = (
    value: Prisma.Decimal | null,
    state: typeof record.initialRentState
  ) => ({
    state,
    value: decimalToNumber(value)
  });

  return publicRentRecordSchema.parse({
    apparentRentCeiling: money(
      record.apparentRentCeiling,
      record.apparentRentCeilingState
    ),
    coverage: record.coverage,
    coverageDetail: record.coverageDetail,
    currentRent: money(record.currentRent, record.currentRentState),
    externalId: record.externalId,
    id: record.id,
    initialRent: money(record.initialRent, record.initialRentState),
    isFictional: true,
    parserVersion: record.parserVersion,
    rawReference: record.rawReference,
    retrievedAt: record.retrievedAt.toISOString(),
    source: {
      name: record.sourceName,
      staleAfterHours: record.dataSource.staleAfterHours,
      url: record.sourceUrl
    },
    tenancyStartDate: {
      state: record.tenancyStartDateState,
      value: record.tenancyStartDate?.toISOString() ?? null
    },
    unitId: record.unitId
  });
}

function jsonObject(value: Prisma.JsonValue): Prisma.JsonObject {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value;
}

function toPublicProperty(property: PropertyWithRelations): PublicProperty {
  const asOf =
    property.reportSnapshots[0]?.asOf ??
    property.sourceReviewedAt ??
    property.createdAt;
  const asOfMs = asOf.getTime();
  const asOfDate = asOf.toISOString().slice(0, 10);
  const isCurrent = (validFrom: Date | null, validTo: Date | null) =>
    (validFrom === null || validFrom.toISOString().slice(0, 10) <= asOfDate) &&
    (validTo === null || validTo.toISOString().slice(0, 10) >= asOfDate);
  const wording = (state: "CONFIRMED" | "SOURCE_REPORTED" | "POSSIBLE") =>
    ({
      CONFIRMED: "Confirmed by platform review.",
      POSSIBLE: "Possible entity match—not confirmed.",
      SOURCE_REPORTED:
        "Source reports this relationship; the platform has not confirmed it."
    })[state];
  const housingRecord = property.sourceRecords.find(
    (record) => record.dataSource.slug === "city-berkeley-housing-element-2023"
  );
  const housingPayload =
    housingRecord === undefined
      ? {}
      : jsonObject(housingRecord.normalizedPayload);
  const historicalRenterHousing =
    housingRecord === undefined
      ? null
      : publicHistoricalRenterHousingSchema.parse({
          affordableUnitCount: housingPayload.affordableUnitCount,
          asOf: housingPayload.historicalRenterHousingAsOf,
          classification: housingPayload.historicalRenterHousingClassification,
          fieldSetVersion: housingRecord.parserVersion,
          provenance: property.sourceRecords.map((record) => ({
            name: record.dataSource.name,
            recordRef: record.rawReference,
            retrievedAt: record.retrievedAt.toISOString(),
            sourceId: record.dataSource.slug,
            sourceUpdatedAt: record.sourceUpdatedAt?.toISOString(),
            url: record.dataSource.baseUrl
          }))
        });

  const propertyRelationships = property.propertyRelationships.map(
    (relationship) => ({
      confidence: decimalToNumber(relationship.confidence),
      entity:
        relationship.organization === null
          ? {
              displayName: relationship.person!.displayName,
              id: relationship.person!.id,
              type: "PERSON" as const
            }
          : {
              displayName: relationship.organization.displayName,
              entityType: relationship.organization.entityType,
              id: relationship.organization.id,
              jurisdiction: relationship.organization.jurisdiction,
              type: "ORGANIZATION" as const
            },
      id: relationship.id,
      isCurrent: isCurrent(relationship.validFrom, relationship.validTo),
      matchMethod: relationship.matchMethod,
      reviewState: relationship.reviewState as
        "CONFIRMED" | "SOURCE_REPORTED" | "POSSIBLE",
      role: relationship.role,
      source: {
        date: relationship.sourceDate?.toISOString().slice(0, 10) ?? null,
        name: relationship.sourceName,
        url: relationship.sourceUrl
      },
      validity: {
        from: relationship.validFrom?.toISOString().slice(0, 10) ?? null,
        to: relationship.validTo?.toISOString().slice(0, 10) ?? null
      },
      wording: wording(
        relationship.reviewState as "CONFIRMED" | "SOURCE_REPORTED" | "POSSIBLE"
      )
    })
  );
  const organizationRelationships = property.propertyRelationships.flatMap(
    (relationship) =>
      relationship.organization?.childRelationships.map((edge) => ({
        childOrganizationId: edge.childOrganizationId,
        confidence: decimalToNumber(edge.confidence),
        id: edge.id,
        isCurrent: isCurrent(edge.validFrom, edge.validTo),
        matchMethod: edge.matchMethod,
        parent: {
          displayName: edge.parentOrganization.displayName,
          entityType: edge.parentOrganization.entityType,
          id: edge.parentOrganization.id,
          jurisdiction: edge.parentOrganization.jurisdiction
        },
        reviewState: edge.reviewState as
          "CONFIRMED" | "SOURCE_REPORTED" | "POSSIBLE",
        role: edge.role,
        source: {
          date: edge.sourceDate?.toISOString().slice(0, 10) ?? null,
          name: edge.sourceName,
          url: edge.sourceUrl
        },
        validity: {
          from: edge.validFrom?.toISOString().slice(0, 10) ?? null,
          to: edge.validTo?.toISOString().slice(0, 10) ?? null
        },
        wording: wording(
          edge.reviewState as "CONFIRMED" | "SOURCE_REPORTED" | "POSSIBLE"
        )
      })) ?? []
  );

  return publicPropertySchema.parse({
    address: {
      city: property.city,
      display: property.displayAddress,
      postalCode: property.postalCode,
      state: property.state
    },
    aliases: property.addressAliases.map((alias) => ({
      address: alias.displayAddress,
      source: alias.source
    })),
    asOf: asOf.toISOString(),
    changes: property.changeEvents
      .filter((change) => change.observedAt.getTime() <= asOfMs)
      .map((change) => ({
        after: change.afterPayload,
        before: change.beforePayload,
        changeType: change.changeType,
        currentIngestionRunId: change.currentIngestionRunId,
        entityType: change.entityType,
        externalId: change.externalId,
        id: change.id,
        observedAt: change.observedAt.toISOString(),
        parserVersion: change.parserVersion,
        previousIngestionRunId: change.previousIngestionRunId,
        scope:
          change.unitId === null
            ? { propertyId: property.id, type: "PROPERTY" as const }
            : {
                propertyId: property.id,
                type: "UNIT" as const,
                unitId: change.unitId
              },
        source: {
          name: change.dataSource.name,
          url: change.dataSource.baseUrl
        },
        summary: change.summary
      })),
    demoData: property.isFictional,
    demoNotice: property.isFictional ? demoDataNotice : pilotDataNotice,
    historicalRenterHousing,
    id: property.id,
    isFictional: property.isFictional,
    neighborhood: property.neighborhood,
    officialRecords: property.officialRecords.map(toPublicOfficialRecord),
    parcelNumber: property.parcelNumber,
    propertyType: property.propertyType,
    relationshipGraph: publicRelationshipGraphSchema.parse({
      organizationRelationships: [
        ...new Map(
          organizationRelationships.map((edge) => [edge.id, edge])
        ).values()
      ],
      propertyRelationships
    }),
    scope: {
      propertyId: property.id,
      type: "PROPERTY"
    },
    sourceReviewedAt: property.sourceReviewedAt?.toISOString() ?? null,
    sourceCoverage: (property.reportSnapshots[0]?.coverage ?? []).map(
      (item) => {
        const stale =
          item.lastSuccessfulAt === null ||
          item.dataSource.staleAfterHours === null
            ? null
            : asOfMs - item.lastSuccessfulAt.getTime() >
              item.dataSource.staleAfterHours * 60 * 60 * 1000;
        return {
          checkedAt: item.checkedAt?.toISOString() ?? null,
          errorCode: item.errorCode,
          isStale: item.state === "NOT_CHECKED" ? null : stale,
          lastSuccessfulAt: item.lastSuccessfulAt?.toISOString() ?? null,
          recordsFound: item.recordsFound,
          scope:
            item.unitId === null
              ? { propertyId: property.id, type: "PROPERTY" as const }
              : {
                  propertyId: property.id,
                  type: "UNIT" as const,
                  unitId: item.unitId
                },
          source: {
            name: item.dataSource.name,
            staleAfterHours: item.dataSource.staleAfterHours,
            targetRefreshHours: item.dataSource.targetRefreshHours,
            url: item.dataSource.baseUrl
          },
          sourceUpdatedAt: item.sourceUpdatedAt?.toISOString() ?? null,
          state: item.state,
          statusDetail: item.statusDetail
        };
      }
    ),
    unitCount: property.unitCount,
    units: property.units.map((unit) => ({
      bathroomCount: decimalToNumber(unit.bathroomCount),
      bedroomCount: decimalToNumber(unit.bedroomCount),
      id: unit.id,
      isFictional: unit.isFictional,
      label: unit.unitLabel,
      rentRecord:
        unit.rentRecords[0] === undefined
          ? null
          : toPublicRentRecord(unit.rentRecords[0]),
      scope: {
        propertyId: property.id,
        type: "UNIT",
        unitId: unit.id
      },
      sourceReviewedAt: unit.sourceReviewedAt?.toISOString() ?? null
    })),
    yearBuilt: property.yearBuilt
  });
}

@Injectable()
export class PropertiesService {
  async findPublicProperty(propertyId: string): Promise<PublicProperty | null> {
    const property = await prisma.property.findFirst({
      include: publicPropertyInclude,
      where: {
        id: propertyId,
        OR: [
          { isFictional: true },
          {
            AND: [
              {
                sourceRecords: {
                  some: {
                    dataSource: {
                      slug: "city-berkeley-housing-element-2023"
                    },
                    isFictional: false
                  }
                }
              },
              {
                sourceRecords: {
                  some: {
                    dataSource: {
                      slug: "city-berkeley-taxable-square-footage-9a47-nj4i"
                    },
                    isFictional: false
                  }
                }
              },
              {
                sourceRecords: {
                  every: {
                    dataSource: {
                      approvalStatus: "PROTOTYPE_APPROVED",
                      enabled: true
                    },
                    isFictional: false
                  }
                }
              }
            ],
            isFictional: false
          }
        ]
      }
    });

    return property === null ? null : toPublicProperty(property);
  }

  async findOfficialRecords(propertyId: string) {
    const property = await this.findPublicProperty(propertyId);
    if (property === null) return null;

    const timeline = [...property.officialRecords].sort((left, right) => {
      const leftDate = left.openedAt ?? left.resolvedAt ?? left.retrievedAt;
      const rightDate = right.openedAt ?? right.resolvedAt ?? right.retrievedAt;
      return rightDate.localeCompare(leftDate);
    });

    return officialRecordsResponseSchema.parse({
      data: {
        active: property.officialRecords.filter(
          (record) => record.status === "ACTIVE"
        ),
        resolved: property.officialRecords.filter(
          (record) => record.status === "RESOLVED"
        ),
        timeline,
        unknown: property.officialRecords.filter(
          (record) => record.status === "UNKNOWN"
        )
      },
      demoData: property.demoData,
      propertyId
    });
  }

  async findSourceCoverage(propertyId: string) {
    const property = await this.findPublicProperty(propertyId);
    if (property === null) return null;
    return {
      asOf: property.asOf,
      changes: property.changes,
      coverage: property.sourceCoverage,
      demoData: property.demoData,
      propertyId
    };
  }

  async findRelationshipGraph(propertyId: string) {
    const property = await this.findPublicProperty(propertyId);
    if (property === null) return null;
    return {
      asOf: property.asOf,
      data: property.relationshipGraph,
      demoData: property.demoData,
      propertyId
    };
  }

  async findRentRecord(propertyId: string, unitId: string) {
    const property = await this.findPublicProperty(propertyId);
    if (property === null) return null;
    const unit = property.units.find((candidate) => candidate.id === unitId);
    if (unit === undefined) return undefined;

    return rentRecordResponseSchema.parse({
      data: unit.rentRecord,
      demoData: property.demoData,
      propertyId,
      unitId
    });
  }

  async search(query: string, limit: number): Promise<PropertySearchResponse> {
    const parsed = parseAddressSearch(query);
    const unitLabel = parsed.normalizedUnitLabel;
    const rows = await prisma.$queryRaw<RankedSearchRow[]>(Prisma.sql`
      WITH address_candidates AS (
        SELECT
          p.id AS "propertyId",
          p.display_address AS "displayAddress",
          p.display_address AS "matchedAddress",
          p.is_fictional AS "isFictional",
          p.neighborhood,
          'CANONICAL'::text AS "sourceKind",
          p.normalized_address AS identity_address,
          brc_normalize_search_address(p.normalized_address) AS search_address,
          similarity(
            brc_normalize_search_address(p.normalized_address),
            ${parsed.normalizedAddress}
          ) AS similarity_score
        FROM properties p
        WHERE
          p.is_fictional = true
          OR (
            p.is_fictional = false
            AND EXISTS (
              SELECT 1
              FROM source_records sr
              JOIN data_sources ds ON ds.id = sr.data_source_id
              WHERE
                sr.property_id = p.id
                AND sr.is_fictional = false
                AND ds.slug = 'city-berkeley-housing-element-2023'
                AND ds.approval_status = 'PROTOTYPE_APPROVED'
                AND ds.enabled = true
            )
            AND EXISTS (
              SELECT 1
              FROM source_records sr
              JOIN data_sources ds ON ds.id = sr.data_source_id
              WHERE
                sr.property_id = p.id
                AND sr.is_fictional = false
                AND ds.slug = 'city-berkeley-taxable-square-footage-9a47-nj4i'
                AND ds.approval_status = 'PROTOTYPE_APPROVED'
                AND ds.enabled = true
            )
          )

        UNION ALL

        SELECT
          p.id AS "propertyId",
          p.display_address AS "displayAddress",
          a.display_address AS "matchedAddress",
          p.is_fictional AS "isFictional",
          p.neighborhood,
          'ALIAS'::text AS "sourceKind",
          a.normalized_address AS identity_address,
          brc_normalize_search_address(a.normalized_address) AS search_address,
          similarity(
            brc_normalize_search_address(a.normalized_address),
            ${parsed.normalizedAddress}
          ) AS similarity_score
        FROM address_aliases a
        JOIN properties p ON p.id = a.property_id
        WHERE
          p.is_fictional = true
          AND a.is_fictional = true
          AND a.status = 'ACTIVE'
      ),
      ranked_addresses AS (
        SELECT DISTINCT ON ("propertyId")
          "propertyId",
          "displayAddress",
          "matchedAddress",
          "isFictional",
          neighborhood,
          "sourceKind",
          identity_address,
          search_address,
          CASE
            WHEN search_address = ${parsed.normalizedAddress} THEN 1.0
            WHEN search_address LIKE ${`${parsed.normalizedAddress}%`} THEN 0.92
            WHEN search_address LIKE ${`%${parsed.normalizedAddress}%`} THEN 0.82
            ELSE LEAST(0.79, similarity_score)
          END AS rank
        FROM address_candidates
        WHERE
          search_address = ${parsed.normalizedAddress}
          OR search_address LIKE ${`%${parsed.normalizedAddress}%`}
          OR similarity_score >= 0.36
        ORDER BY
          "propertyId",
          CASE
            WHEN identity_address = ${parsed.normalizedAddressIdentity} THEN 0
            WHEN search_address = ${parsed.normalizedAddress} THEN 1
            ELSE 2
          END,
          similarity_score DESC,
          "sourceKind" DESC
      )
      SELECT
        ranked."propertyId",
        ranked."displayAddress",
        ranked."matchedAddress",
        ranked."isFictional",
        ranked.neighborhood,
        ranked."sourceKind",
        ranked.rank::double precision AS rank,
        matched_unit.id AS "matchedUnitId",
        matched_unit.unit_label AS "matchedUnitLabel"
      FROM ranked_addresses ranked
      LEFT JOIN LATERAL (
        SELECT u.id, u.unit_label
        FROM units u
        WHERE
          u.property_id = ranked."propertyId"
          AND u.is_fictional = ranked."isFictional"
          AND u.normalized_unit_label = ${unitLabel ?? ""}
        LIMIT 1
      ) matched_unit ON ${unitLabel !== null}
      WHERE ${unitLabel === null} OR matched_unit.id IS NOT NULL
      ORDER BY
        CASE WHEN matched_unit.id IS NOT NULL THEN 0 ELSE 1 END,
        ranked.rank DESC,
        ranked."displayAddress" ASC
      LIMIT ${limit}
    `);

    if (rows.length === 0 && parsed.normalizedAddress.length > 0) {
      await prisma.unmatchedSearchLog.upsert({
        create: {
          normalizedQuery: parsed.normalizedAddress
        },
        update: {
          lastSearchedAt: new Date(),
          searchCount: {
            increment: 1
          }
        },
        where: {
          normalizedQuery: parsed.normalizedAddress
        }
      });
    }

    const data = rows.map((row) => {
      const exact = row.rank === 1;
      const matchKind = exact
        ? row.sourceKind === "ALIAS"
          ? "ALIAS"
          : "EXACT"
        : "CLOSE_MATCH";
      const unitExplanation = row.matchedUnitLabel
        ? ` Unit match: ${row.matchedUnitLabel}.`
        : "";
      const addressExplanation =
        matchKind === "CLOSE_MATCH"
          ? `Close address match: ${row.matchedAddress}.`
          : matchKind === "ALIAS"
            ? `Matched address alias: ${row.matchedAddress}.`
            : `Exact canonical address match: ${row.matchedAddress}.`;

      return {
        address: row.displayAddress,
        demoData: row.isFictional,
        demoNotice: row.isFictional ? demoDataNotice : pilotDataNotice,
        matchedAddress: row.matchedAddress,
        matchedUnit:
          row.matchedUnitId && row.matchedUnitLabel
            ? {
                id: row.matchedUnitId,
                label: row.matchedUnitLabel
              }
            : null,
        matchExplanation: `${addressExplanation}${unitExplanation}`.trim(),
        matchKind,
        neighborhood: row.neighborhood,
        propertyId: row.propertyId,
        rank: Math.max(0, Math.min(1, row.rank))
      };
    });

    return propertySearchResponseSchema.parse({
      data,
      meta: {
        demoData: data.every((result) => result.demoData),
        demoNotice: data.every((result) => result.demoData)
          ? demoDataNotice
          : pilotDataNotice,
        normalizedQuery: parsed.normalizedAddress,
        query,
        resultCount: data.length
      }
    });
  }
}
