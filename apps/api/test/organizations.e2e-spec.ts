import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma, seedFictionalProperties } from "@repo/db";
import {
  organizationSearchResponseSchema,
  publicOrganizationProfileSchema
} from "@repo/types";

import { AppModule } from "../src/app.module.js";

const campanileId = "90000000-0000-4000-8000-000000000003";
const goldenBearId = "90000000-0000-4000-8000-000000000001";
const limitedId = "90000000-0000-4000-8000-000000000005";

describe("public fictional organization API", () => {
  let app: INestApplication;

  beforeAll(async () => {
    await seedFictionalProperties(prisma);
    await seedFictionalProperties(prisma);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("seeds aliases and expanded relationships idempotently", async () => {
    expect(
      await prisma.organization.count({ where: { isFictional: true } })
    ).toBe(5);
    expect(
      await prisma.organizationAlias.count({ where: { isFictional: true } })
    ).toBe(5);
    expect(
      await prisma.propertyRelationship.count({
        where: {
          id: {
            in: Array.from(
              { length: 8 },
              (_, index) =>
                `92000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`
            )
          }
        }
      })
    ).toBe(8);
  });

  it("ranks an exact organization name ahead of similar distinct entities", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/organizations/search")
      .query({ q: "Campanile Property Services" })
      .expect(200);
    const search = organizationSearchResponseSchema.parse(response.body);

    expect(search.data[0]).toMatchObject({
      displayName: "Campanile Property Services",
      id: campanileId,
      matchKind: "EXACT_NAME",
      reviewedAssociationCount: 3,
      roles: ["MANAGER"]
    });
    expect(search.data.some((result) => result.id === limitedId)).toBe(true);
  });

  it("returns both entities for a shared exact alias without merging them", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/organizations/search")
      .query({ q: "Campanile Property Management" })
      .expect(200);
    const search = organizationSearchResponseSchema.parse(response.body);

    const exactAliasMatches = search.data.filter(
      (result) => result.matchKind === "ALIAS"
    );
    expect(exactAliasMatches).toHaveLength(2);
    expect(new Set(search.data.map((result) => result.id)).size).toBe(
      search.data.length
    );
    expect(
      exactAliasMatches.every((result) =>
        result.matchExplanation.includes("reviewed alias")
      )
    ).toBe(true);
  });

  it("returns an explicit empty search result", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/organizations/search")
      .query({ q: "No Such Fictional Organization XYZ" })
      .expect(200);
    const search = organizationSearchResponseSchema.parse(response.body);
    expect(search.data).toEqual([]);
    expect(search.meta.resultCount).toBe(0);
  });

  it("builds a normalized, sourced portfolio profile with underlying links", async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/organizations/${campanileId}`)
      .expect(200);
    const profile = publicOrganizationProfileSchema.parse(response.body);

    expect(profile.portfolio).toMatchObject({
      currentReviewedPropertyCount: 3,
      historicalReviewedPropertyCount: 0,
      possiblePropertyCount: 0,
      representedUnitCount: 8,
      scope: "FICTIONAL_BERKELEY_DEMO_CATALOG"
    });
    expect(profile.portfolio.sourceCoverage.propertiesWithoutSnapshot).toBe(2);
    expect(profile.officialRecordContext).toMatchObject({
      active: 1,
      normalizedPer10Units: 3.75,
      normalizedPerProperty: 1,
      resolved: 1,
      total: 3,
      unknown: 1
    });
    expect(profile.reviewedAssociations).toHaveLength(3);
    expect(
      profile.reviewedAssociations.every(
        (association) =>
          association.property.reportUrl.startsWith("/property/") &&
          association.officialRecords.href.includes("#official-records") &&
          association.source.name.length > 0 &&
          association.source.isStale === false
      )
    ).toBe(true);
    expect(profile.correctionUrl).toBe(
      `/corrections?organizationId=${campanileId}`
    );
    expect(response.body).not.toHaveProperty("ratings");
  });

  it("excludes possible associations from reviewed totals and labels them", async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/organizations/${goldenBearId}`)
      .expect(200);
    const profile = publicOrganizationProfileSchema.parse(response.body);

    expect(profile.portfolio.currentReviewedPropertyCount).toBe(1);
    expect(profile.portfolio.possiblePropertyCount).toBe(1);
    expect(profile.possibleAssociations).toHaveLength(1);
    expect(profile.possibleAssociations[0]).toMatchObject({
      confidence: 0.41,
      matchMethod: "NAME_AND_ADDRESS",
      reviewState: "POSSIBLE",
      wording: "Possible association—not included in reviewed portfolio totals."
    });
  });

  it("preserves limited and unknown profile states", async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/organizations/${limitedId}`)
      .expect(200);
    const profile = publicOrganizationProfileSchema.parse(response.body);

    expect(profile.portfolio.currentReviewedPropertyCount).toBe(0);
    expect(profile.portfolio.representedUnitCount).toBe(0);
    expect(profile.officialRecordContext.normalizedPerProperty).toBeNull();
    expect(profile.officialRecordContext.normalizedPer10Units).toBeNull();
    expect(profile.reviewedAssociations).toEqual([]);
  });

  it("validates IDs and returns not found without leaking internal rows", async () => {
    await request(app.getHttpServer())
      .get("/api/organizations/not-a-uuid")
      .expect(400);
    await request(app.getHttpServer())
      .get("/api/organizations/90000000-0000-4000-8000-000000000099")
      .expect(404);
  });
});
