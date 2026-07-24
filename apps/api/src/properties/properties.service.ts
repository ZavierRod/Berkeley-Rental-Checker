import { Injectable } from "@nestjs/common";

import { Prisma, prisma, type Property, type Unit } from "@repo/db";
import {
  demoDataNotice,
  officialRecordsResponseSchema,
  parseAddressSearch,
  propertySearchResponseSchema,
  publicPropertySchema,
  publicRentRecordSchema,
  rentRecordResponseSchema,
  type PublicOfficialRecord,
  type PublicRentRecord,
  type PropertySearchResponse,
  type PublicProperty
} from "@repo/types";

type PropertyWithRelations = Property & {
  addressAliases: Array<{
    displayAddress: string;
    source: string;
  }>;
  officialRecords: Array<
    Prisma.OfficialRecordGetPayload<{ include: { dataSource: true } }>
  >;
  units: Array<
    Unit & {
      rentRecords: Array<
        Prisma.RentRecordGetPayload<{ include: { dataSource: true } }>
      >;
    }
  >;
};

interface RankedSearchRow {
  displayAddress: string;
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

function toPublicProperty(property: PropertyWithRelations): PublicProperty {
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
    demoData: true,
    demoNotice: demoDataNotice,
    id: property.id,
    isFictional: true,
    neighborhood: property.neighborhood,
    officialRecords: property.officialRecords.map(toPublicOfficialRecord),
    parcelNumber: property.parcelNumber,
    propertyType: property.propertyType,
    scope: {
      propertyId: property.id,
      type: "PROPERTY"
    },
    sourceReviewedAt: property.sourceReviewedAt?.toISOString() ?? null,
    unitCount: property.unitCount,
    units: property.units.map((unit) => ({
      bathroomCount: decimalToNumber(unit.bathroomCount),
      bedroomCount: decimalToNumber(unit.bedroomCount),
      id: unit.id,
      isFictional: true,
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
      include: {
        addressAliases: {
          select: {
            displayAddress: true,
            source: true
          },
          where: {
            isFictional: true,
            status: "ACTIVE"
          }
        },
        officialRecords: {
          include: { dataSource: true },
          orderBy: [{ openedAt: "desc" }, { retrievedAt: "desc" }],
          where: { isFictional: true }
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
          orderBy: {
            normalizedUnitLabel: "asc"
          }
        }
      },
      where: {
        id: propertyId,
        isFictional: true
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
      demoData: true,
      propertyId
    });
  }

  async findRentRecord(propertyId: string, unitId: string) {
    const property = await this.findPublicProperty(propertyId);
    if (property === null) return null;
    const unit = property.units.find((candidate) => candidate.id === unitId);
    if (unit === undefined) return undefined;

    return rentRecordResponseSchema.parse({
      data: unit.rentRecord,
      demoData: true,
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
          p.neighborhood,
          'CANONICAL'::text AS "sourceKind",
          p.normalized_address AS identity_address,
          brc_normalize_search_address(p.normalized_address) AS search_address,
          similarity(
            brc_normalize_search_address(p.normalized_address),
            ${parsed.normalizedAddress}
          ) AS similarity_score
        FROM properties p
        WHERE p.is_fictional = true

        UNION ALL

        SELECT
          p.id AS "propertyId",
          p.display_address AS "displayAddress",
          a.display_address AS "matchedAddress",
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
          OR similarity_score >= 0.30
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
          AND u.is_fictional = true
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
        demoData: true as const,
        demoNotice: demoDataNotice,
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
        demoData: true,
        demoNotice: demoDataNotice,
        normalizedQuery: parsed.normalizedAddress,
        query,
        resultCount: data.length
      }
    });
  }
}
