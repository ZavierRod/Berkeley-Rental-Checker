import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  fictionalPropertySeeds,
  importApprovedPilotCohort,
  prisma,
  seedFictionalProperties
} from "@repo/db";
import {
  demoDataNotice,
  officialRecordsResponseSchema,
  pilotDataNotice,
  propertySearchResponseSchema,
  publicPropertySchema,
  rentRecordResponseSchema
} from "@repo/types";

import { AppModule } from "../src/app.module.js";

const firstPropertyId = "10000000-0000-4000-8000-000000000001";
const firstPilotPropertyId = "20e2b4bf-4b46-4461-be0a-ed3f68a765ac";
const missingPropertyId = "90000000-0000-4000-8000-000000000099";
const unmatchedQuery = "9999 Qzxvplm Crescent Berkeley CA";

describe("public fictional property API", () => {
  let app: INestApplication;

  beforeAll(async () => {
    await seedFictionalProperties(prisma);
    await seedFictionalProperties(prisma);
    await importApprovedPilotCohort(prisma);
    await importApprovedPilotCohort(prisma);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
  });

  afterAll(async () => {
    await prisma.unmatchedSearchLog.deleteMany({
      where: {
        normalizedQuery: "9999 qzxvplm crescent berkeley ca"
      }
    });
    await app.close();
  });

  it("seeds five varied demo properties idempotently", async () => {
    const ids = fictionalPropertySeeds.map((seed) => seed.id);

    expect(await prisma.property.count({ where: { id: { in: ids } } })).toBe(5);
    expect(
      await prisma.addressAlias.count({
        where: { propertyId: { in: ids } }
      })
    ).toBe(5);
    expect(
      await prisma.unit.count({ where: { propertyId: { in: ids } } })
    ).toBe(8);
    expect(
      await prisma.officialRecord.count({
        where: { propertyId: firstPropertyId }
      })
    ).toBe(3);
    expect(
      await prisma.rentRecord.count({
        where: { unit: { propertyId: firstPropertyId } }
      })
    ).toBe(2);
    expect(
      await prisma.ingestionRun.count({
        where: {
          dataSource: {
            slug: {
              in: ["fictional-official-records", "fictional-rent-records"]
            }
          }
        }
      })
    ).toBe(3);
    expect(
      await prisma.sourceCoverage.count({
        where: { propertyId: firstPropertyId }
      })
    ).toBe(6);
    expect(
      await prisma.evidenceChangeEvent.count({
        where: { propertyId: firstPropertyId }
      })
    ).toBe(3);
    expect(
      await prisma.propertyRelationship.count({
        where: {
          id: {
            in: Array.from(
              { length: 5 },
              (_, index) =>
                `92000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`
            )
          },
          propertyId: firstPropertyId
        }
      })
    ).toBe(5);
    expect(await prisma.organizationRelationship.count()).toBe(1);
  });

  it("returns a curated unit-aware fictional property contract", async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/properties/${firstPropertyId}`)
      .expect(200);
    const property = publicPropertySchema.parse(response.body);

    expect(property.demoData).toBe(true);
    expect(property.demoNotice).toBe(demoDataNotice);
    expect(property.scope).toEqual({
      propertyId: firstPropertyId,
      type: "PROPERTY"
    });
    expect(property.units).toHaveLength(2);
    expect(
      property.officialRecords.map((record) => record.status).sort()
    ).toEqual(["ACTIVE", "RESOLVED", "UNKNOWN"]);
    expect(property.units.every((unit) => unit.rentRecord !== null)).toBe(true);
    expect(
      property.units.every(
        (unit) =>
          unit.scope.type === "UNIT" &&
          unit.scope.propertyId === firstPropertyId &&
          unit.scope.unitId === unit.id
      )
    ).toBe(true);
    expect(response.body).not.toHaveProperty("normalizedAddress");
    expect(response.body.units[0]).not.toHaveProperty("normalizedUnitLabel");
    expect(response.body).not.toHaveProperty("location");
  });

  it("returns only the approved facts and provenance for a real pilot property", async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/properties/${firstPilotPropertyId}`)
      .expect(200);
    const property = publicPropertySchema.parse(response.body);

    expect(property).toMatchObject({
      address: {
        city: "Berkeley",
        display: "2020 Durant Avenue, Berkeley, CA",
        postalCode: null,
        state: "CA"
      },
      aliases: [],
      changes: [],
      demoData: false,
      demoNotice: pilotDataNotice,
      historicalRenterHousing: {
        affordableUnitCount: 43,
        asOf: "2023-02-17",
        classification: "RENTER_HOUSING",
        fieldSetVersion: "ten-property-pilot-fields-v1"
      },
      id: firstPilotPropertyId,
      isFictional: false,
      neighborhood: null,
      officialRecords: [],
      parcelNumber: "055189501801",
      propertyType: null,
      relationshipGraph: {
        organizationRelationships: [],
        propertyRelationships: []
      },
      sourceCoverage: [],
      unitCount: null,
      units: [],
      yearBuilt: null
    });
    expect(property.historicalRenterHousing?.provenance).toHaveLength(2);
    expect(
      property.historicalRenterHousing?.provenance.map(
        (source) => source.sourceId
      )
    ).toEqual([
      "city-berkeley-housing-element-2023",
      "city-berkeley-taxable-square-footage-9a47-nj4i"
    ]);
    expect(response.body).not.toHaveProperty("normalizedAddress");
    expect(response.body).not.toHaveProperty("owner");
    expect(response.body).not.toHaveProperty("rawPayload");
    expect(response.body).not.toHaveProperty("normalizedPayload");
  });

  it("searches the approved real cohort without labeling it as demo data", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/properties/search")
      .query({ q: "2020 Durant Avenue Berkeley CA" })
      .expect(200);
    const search = propertySearchResponseSchema.parse(response.body);

    expect(search.data[0]).toMatchObject({
      address: "2020 Durant Avenue, Berkeley, CA",
      demoData: false,
      demoNotice: pilotDataNotice,
      matchKind: "EXACT",
      propertyId: firstPilotPropertyId
    });
    expect(search.meta).toMatchObject({
      demoData: false,
      demoNotice: pilotDataNotice
    });
  });

  it("fails closed when either approved provenance source is disabled", async () => {
    const sourceSlug = "city-berkeley-housing-element-2023";
    await prisma.dataSource.update({
      data: { enabled: false },
      where: { slug: sourceSlug }
    });

    try {
      await request(app.getHttpServer())
        .get(`/api/properties/${firstPilotPropertyId}`)
        .expect(404);
      const search = propertySearchResponseSchema.parse(
        (
          await request(app.getHttpServer())
            .get("/api/properties/search")
            .query({ q: "2020 Durant Avenue Berkeley CA" })
            .expect(200)
        ).body
      );
      expect(
        search.data.some((result) => result.propertyId === firstPilotPropertyId)
      ).toBe(false);
    } finally {
      await prisma.dataSource.update({
        data: { enabled: true },
        where: { slug: sourceSlug }
      });
    }
  });

  it("returns stable source coverage and durable corrected/removed change history", async () => {
    const first = await request(app.getHttpServer())
      .get(`/api/properties/${firstPropertyId}/source-coverage`)
      .expect(200);
    const second = await request(app.getHttpServer())
      .get(`/api/properties/${firstPropertyId}/source-coverage`)
      .expect(200);

    expect(first.body.asOf).toBe("2026-07-23T12:00:00.000Z");
    expect(second.body.asOf).toBe(first.body.asOf);
    expect(first.body.coverage).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ state: "PARTIAL" }),
        expect.objectContaining({ state: "ERROR", isStale: true }),
        expect.objectContaining({
          state: "NO_MATCHING_DATA",
          recordsFound: 0
        }),
        expect.objectContaining({
          state: "NOT_CHECKED",
          checkedAt: null,
          isStale: null
        }),
        expect.objectContaining({ state: "UNAVAILABLE", isStale: true })
      ])
    );
    expect(
      first.body.coverage.find(
        (item: { state: string }) => item.state === "NO_MATCHING_DATA"
      ).statusDetail
    ).toMatch(/does not mean there are no issues/i);
    expect(first.body.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          changeType: "CHANGED",
          after: { severity: "MEDIUM" },
          before: { severity: "LOW" },
          currentIngestionRunId: expect.any(String),
          previousIngestionRunId: expect.any(String)
        }),
        expect.objectContaining({
          changeType: "REMOVED",
          after: null,
          before: expect.any(Object),
          previousIngestionRunId: expect.any(String)
        }),
        expect.objectContaining({
          changeType: "CORRECTED",
          after: expect.any(Object),
          before: expect.any(Object)
        })
      ])
    );
  });

  it("returns public current and historical relationship edges without rejected candidates", async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/properties/${firstPropertyId}/relationships`)
      .expect(200);

    expect(response.body.asOf).toBe("2026-07-23T12:00:00.000Z");
    expect(response.body.data.propertyRelationships).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          isCurrent: true,
          matchMethod: "NAME_AND_ADDRESS",
          reviewState: "POSSIBLE",
          wording: "Possible entity match—not confirmed."
        }),
        expect.objectContaining({
          isCurrent: false,
          reviewState: "CONFIRMED",
          role: "MANAGER"
        })
      ])
    );
    expect(
      response.body.data.propertyRelationships.some(
        (item: { reviewState: string }) => item.reviewState === "REJECTED"
      )
    ).toBe(false);
    expect(response.body.data.organizationRelationships[0]).toMatchObject({
      confidence: 0.88,
      matchMethod: "EXACT_IDENTIFIER",
      reviewState: "SOURCE_REPORTED",
      role: "PARENT_COMPANY"
    });
    expect(response.body.data).not.toHaveProperty("ratings");
  });

  it("groups official records without inferring unknown status", async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/properties/${firstPropertyId}/official-records`)
      .expect(200);
    const records = officialRecordsResponseSchema.parse(response.body);

    expect(records.data.active).toHaveLength(1);
    expect(records.data.resolved).toHaveLength(1);
    expect(records.data.unknown).toHaveLength(1);
    expect(records.data.unknown[0]).toMatchObject({
      openedAt: null,
      resolvedAt: null,
      status: "UNKNOWN"
    });
    expect(records.data.resolved[0]?.resolvedAt).not.toBeNull();
    expect(records.data.timeline).toHaveLength(3);
    expect(
      records.data.timeline.every(
        (record) =>
          record.isFictional &&
          record.retrievedAt.length > 0 &&
          record.source.url.length > 0
      )
    ).toBe(true);
  });

  it("returns distinct unit-scoped rent coverage and field states", async () => {
    const unit2A = rentRecordResponseSchema.parse(
      (
        await request(app.getHttpServer())
          .get(
            `/api/properties/${firstPropertyId}/units/30000000-0000-4000-8000-000000000001/rent-record`
          )
          .expect(200)
      ).body
    );
    const unit3B = rentRecordResponseSchema.parse(
      (
        await request(app.getHttpServer())
          .get(
            `/api/properties/${firstPropertyId}/units/30000000-0000-4000-8000-000000000002/rent-record`
          )
          .expect(200)
      ).body
    );

    expect(unit2A.data).toMatchObject({
      coverage: "FULLY_COVERED",
      currentRent: { state: "BLANK", value: null },
      initialRent: { state: "REPORTED", value: 2350 },
      unitId: "30000000-0000-4000-8000-000000000001"
    });
    expect(unit3B.data).toMatchObject({
      apparentRentCeiling: { state: "NOT_APPLICABLE", value: null },
      coverage: "PARTIALLY_COVERED",
      initialRent: { state: "UNAVAILABLE", value: null },
      tenancyStartDate: { state: "UNKNOWN", value: null },
      unitId: "30000000-0000-4000-8000-000000000002"
    });
    expect(unit2A.data?.source.name).toContain("not the Rent Board");
    expect(unit2A.data?.retrievedAt).toBe("2026-07-22T18:00:00.000Z");
  });

  it("rejects a unit that does not belong to the property", async () => {
    const response = await request(app.getHttpServer())
      .get(
        `/api/properties/${firstPropertyId}/units/30000000-0000-4000-8000-000000000003/rent-record`
      )
      .expect(404);

    expect(response.body.error.code).toBe("UNIT_NOT_FOUND");
  });

  it("returns validated invalid-ID and not-found errors", async () => {
    const invalid = await request(app.getHttpServer())
      .get("/api/properties/not-a-uuid")
      .expect(400);
    const missing = await request(app.getHttpServer())
      .get(`/api/properties/${missingPropertyId}`)
      .expect(404);

    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    expect(missing.body.error.code).toBe("PROPERTY_NOT_FOUND");
    expect(invalid.body.demoData).toBe(true);
    expect(missing.body.demoData).toBe(true);
  });

  it.each([
    ["exact address", "2501 Example Avenue, Berkeley, CA 94704", "EXACT"],
    ["Avenue/Ave variant", "2501 Example Ave, Berkeley, CA 94704", "ALIAS"],
    [
      "case-insensitive address",
      "2501 EXAMPLE AVENUE, BERKELEY, CA 94704",
      "EXACT"
    ],
    [
      "minor misspelling",
      "2501 Exampel Avenue Berkeley CA 94704",
      "CLOSE_MATCH"
    ]
  ])("ranks an %s match", async (_label, query, expectedKind) => {
    const response = await request(app.getHttpServer())
      .get("/api/properties/search")
      .query({ q: query })
      .expect(200);
    const search = propertySearchResponseSchema.parse(response.body);

    expect(search.data[0]?.propertyId).toBe(
      "10000000-0000-4000-8000-000000000002"
    );
    expect(search.data[0]?.matchKind).toBe(expectedKind);
    expect(search.data[0]?.matchExplanation).toContain(
      search.data[0]!.matchedAddress
    );
    expect(search.data[0]?.demoData).toBe(true);
  });

  it("returns the matched unit while routing to the canonical property", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/properties/search")
      .query({ q: "2400 Demo Lane Berkeley CA 94704 Unit 2A" })
      .expect(200);
    const search = propertySearchResponseSchema.parse(response.body);

    expect(search.data[0]).toMatchObject({
      matchedUnit: {
        id: "30000000-0000-4000-8000-000000000001",
        label: "Unit 2A"
      },
      propertyId: firstPropertyId
    });
    expect(search.data[0]?.matchExplanation).toContain("Unit match: Unit 2A");
  });

  it("returns multiple ranked results for an ambiguous query", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/properties/search")
      .query({ q: "Berkeley CA" })
      .expect(200);
    const search = propertySearchResponseSchema.parse(response.body);

    expect(search.data.length).toBeGreaterThan(1);
    expect(search.data[0]!.rank).toBeGreaterThanOrEqual(search.data[1]!.rank);
  });

  it("returns no result and aggregates an identity-free unmatched log", async () => {
    await prisma.unmatchedSearchLog.deleteMany({
      where: {
        normalizedQuery: "9999 qzxvplm crescent berkeley ca"
      }
    });

    for (let index = 0; index < 2; index += 1) {
      const response = await request(app.getHttpServer())
        .get("/api/properties/search")
        .query({ q: unmatchedQuery })
        .expect(200);
      const search = propertySearchResponseSchema.parse(response.body);

      expect(search.data).toEqual([]);
      expect(search.meta.resultCount).toBe(0);
    }

    const log = await prisma.unmatchedSearchLog.findUniqueOrThrow({
      where: {
        normalizedQuery: "9999 qzxvplm crescent berkeley ca"
      }
    });
    const columns = await prisma.$queryRaw<Array<{ columnName: string }>>`
      SELECT column_name AS "columnName"
      FROM information_schema.columns
      WHERE table_name = 'unmatched_search_logs'
      ORDER BY column_name
    `;

    expect(log.searchCount).toBe(2);
    expect(columns.map((column) => column.columnName)).toEqual([
      "first_searched_at",
      "id",
      "last_searched_at",
      "normalized_query",
      "search_count"
    ]);
  });

  it("rejects missing, short, and oversized search queries", async () => {
    await request(app.getHttpServer())
      .get("/api/properties/search")
      .expect(400);
    await request(app.getHttpServer())
      .get("/api/properties/search")
      .query({ q: "x" })
      .expect(400);
    await request(app.getHttpServer())
      .get("/api/properties/search")
      .query({ q: "x".repeat(241) })
      .expect(400);
  });
});
