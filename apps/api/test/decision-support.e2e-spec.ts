import { createHash, randomBytes } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

import {
  importApprovedPilotCohort,
  Prisma,
  prisma,
  seedFictionalProperties
} from "@repo/db";
import {
  accountExportSchema,
  evidenceSummaryHistorySchema,
  evidenceSummarySnapshotSchema,
  privateSavedPropertySchema,
  publicSharedReportSchema,
  reportShareCreatedSchema,
  savedPropertyComparisonSchema,
  sessionResponseSchema
} from "@repo/types";

import { AppModule } from "../src/app.module.js";

const propertyOne = "10000000-0000-4000-8000-000000000001";
const propertyTwo = "10000000-0000-4000-8000-000000000002";
const isolatedProperty = "10000000-0000-4000-8000-000000000005";
const realPilotProperty = "20e2b4bf-4b46-4461-be0a-ed3f68a765ac";
const unit2A = "30000000-0000-4000-8000-000000000001";
const isolatedUnit = "30000000-0000-4000-8000-000000000008";
const password = "FictionalPass123";
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function cookie(response: request.Response) {
  const value = Array.isArray(response.headers["set-cookie"])
    ? response.headers["set-cookie"][0]
    : response.headers["set-cookie"];
  if (!value) throw new Error("Expected session cookie.");
  return value.split(";")[0]!;
}

async function register(app: INestApplication, name: string) {
  const response = await request(app.getHttpServer())
    .post("/api/auth/local/register")
    .send({
      displayName: name,
      email: `${name.toLowerCase().replaceAll(" ", "-")}-${suffix}@example.invalid`,
      password
    })
    .expect(201);
  const session = sessionResponseSchema.parse(response.body);
  return { cookie: cookie(response), id: session.user.id };
}

async function addPublishedBuildingConcern(userId: string) {
  const now = new Date();
  const review = await prisma.review.create({
    data: {
      anonymousDisplayName: "Anonymous decision-support tenant",
      hideUnitPublicly: true,
      propertyId: isolatedProperty,
      scope: "BUILDING",
      status: "PUBLISHED",
      submittedAt: now,
      publishedAt: now,
      tenancyEndMonth: new Date("2026-05-01T00:00:00Z"),
      tenancyStartMonth: new Date("2025-08-01T00:00:00Z"),
      tenantStatus: "FORMER",
      userId
    }
  });
  await prisma.tenancyVerification.create({
    data: {
      decision: "ACCEPTED",
      deleteAfter: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      deletedAt: now,
      malwareScanStatus: "CLEAN",
      proofType: "MODERATOR_APPROVED_OTHER",
      reviewId: review.id,
      reviewedAt: now,
      reviewedByUserId: userId,
      status: "DELETED"
    }
  });
  await prisma.reviewPublication.create({
    data: {
      anonymousDisplayName: review.anonymousDisplayName,
      hideUnitPublicly: true,
      publicPayload: {
        anonymousDisplayName: review.anonymousDisplayName,
        details: [
          {
            category: "UNIT_CONDITION",
            comment: "A fictional recurring plumbing concern.",
            eventOccurred: true,
            eventScope: "BUILDING",
            frequency: "RECURRING",
            question: "PLUMBING",
            recurred: true,
            reportedToManagement: "REPORTED",
            resolution: "NOT_RESOLVED",
            responseSpeed: "OVER_WEEK"
          }
        ],
        hideUnitPublicly: true,
        id: review.id,
        organization: null,
        property: {
          address: "2804 Sample Boulevard, Berkeley, CA 94710",
          id: isolatedProperty
        },
        publicTenancyPeriod: { endYear: 2026, startYear: 2025 },
        publishedAt: now.toISOString(),
        ratings: [],
        scope: "BUILDING",
        tenantStatus: "FORMER",
        unit: null,
        unitType: null,
        verificationLabel: "Tenancy verified; claims moderated"
      },
      publishedAt: now,
      reviewId: review.id
    }
  });
}

async function seedIsolatedCoverage() {
  const source = await prisma.dataSource.upsert({
    create: {
      accessMethod: "fictional test fixture",
      approvalStatus: "PROTOTYPE_APPROVED",
      baseUrl: "https://decision-support.invalid/source",
      enabled: true,
      id: "4f000000-0000-4000-8000-000000000001",
      isFictional: true,
      name: "Fictional isolated decision-support source",
      parserVersion: "fixture-1",
      rawRetentionAllowed: true,
      slug: "fictional-isolated-decision-support",
      sourceType: "FICTIONAL_FIXTURE",
      staleAfterHours: 336,
      targetRefreshHours: 168,
      termsNotes: "Synthetic test data only."
    },
    update: {},
    where: { slug: "fictional-isolated-decision-support" }
  });
  const snapshot = await prisma.reportSnapshot.upsert({
    create: {
      asOf: new Date("2026-07-24T12:00:00.000Z"),
      id: "8f000000-0000-4000-8000-000000000001",
      isFictional: true,
      propertyId: isolatedProperty
    },
    update: {},
    where: { id: "8f000000-0000-4000-8000-000000000001" }
  });
  for (const [id, unitId] of [
    ["8f100000-0000-4000-8000-000000000001", null],
    ["8f100000-0000-4000-8000-000000000002", isolatedUnit]
  ] as const) {
    await prisma.sourceCoverage.upsert({
      create: {
        checkedAt: new Date("2026-07-24T12:00:00.000Z"),
        dataSourceId: source.id,
        id,
        isFictional: true,
        lastSuccessfulAt: new Date("2026-07-24T12:00:00.000Z"),
        propertyId: isolatedProperty,
        recordsFound: 0,
        snapshotId: snapshot.id,
        state: "NO_MATCHING_DATA",
        statusDetail:
          "The isolated fictional source returned no matching records.",
        unitId
      },
      update: {},
      where: { id }
    });
  }
}

describe("private saves, stable sharing, and deterministic evidence summaries", () => {
  let app: INestApplication;
  let owner: Awaited<ReturnType<typeof register>>;
  let other: Awaited<ReturnType<typeof register>>;
  let firstSaveId: string;
  let secondSaveId: string;
  let share: ReturnType<typeof reportShareCreatedSchema.parse>;

  beforeAll(async () => {
    process.env.LOCAL_AUTH_ENABLED = "true";
    await seedFictionalProperties(prisma);
    await importApprovedPilotCohort(prisma);
    await seedIsolatedCoverage();
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
    owner = await register(app, "T23 Owner");
    other = await register(app, "T23 Other");
  });

  it("requires authentication and keeps private hunting details owner-scoped", async () => {
    await request(app.getHttpServer()).get("/api/saved-properties").expect(401);
    const first = privateSavedPropertySchema.parse(
      (
        await request(app.getHttpServer())
          .post("/api/saved-properties")
          .set("Cookie", owner.cookie)
          .send({
            applicationDeadline: "2026-08-01T19:00:00.000Z",
            askingRentCents: 285_000,
            listingUrl: "https://example.invalid/fictional-listing",
            privateNotes: "Ask whether the fictional window repair is done.",
            propertyId: propertyOne,
            state: "SHORTLISTED",
            tourAt: "2026-07-28T18:00:00.000Z",
            unitId: unit2A
          })
          .expect(201)
      ).body
    );
    firstSaveId = first.id;
    const second = privateSavedPropertySchema.parse(
      (
        await request(app.getHttpServer())
          .post("/api/saved-properties")
          .set("Cookie", owner.cookie)
          .send({ propertyId: propertyTwo })
          .expect(201)
      ).body
    );
    secondSaveId = second.id;

    await request(app.getHttpServer())
      .patch(`/api/saved-properties/${first.id}`)
      .set("Cookie", other.cookie)
      .send({ privateNotes: "An unauthorized overwrite attempt." })
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/api/saved-properties/${first.id}`)
      .set("Cookie", other.cookie)
      .expect(404);
    const mine = await request(app.getHttpServer())
      .get("/api/saved-properties")
      .set("Cookie", owner.cookie)
      .expect(200);
    expect(JSON.stringify(mine.body)).toContain("fictional window repair");
    const theirs = await request(app.getHttpServer())
      .get("/api/saved-properties")
      .set("Cookie", other.cookie)
      .expect(200);
    expect(theirs.body.savedProperties).toEqual([]);

    const upserted = await request(app.getHttpServer())
      .post("/api/saved-properties")
      .set("Cookie", owner.cookie)
      .send({ propertyId: propertyTwo, state: "SHORTLISTED" })
      .expect(201);
    expect(upserted.body.id).toBe(second.id);
    expect(
      await prisma.savedProperty.count({
        where: { propertyId: propertyTwo, userId: owner.id }
      })
    ).toBe(1);
  });

  it("allows an approved real pilot property through the same fail-closed public gate", async () => {
    const realPilotUser = await register(app, "T23 Real Pilot");
    const saved = privateSavedPropertySchema.parse(
      (
        await request(app.getHttpServer())
          .post("/api/saved-properties")
          .set("Cookie", realPilotUser.cookie)
          .send({
            privateNotes: "Private note for the approved real pilot property.",
            propertyId: realPilotProperty
          })
          .expect(201)
      ).body
    );
    expect(saved.propertyId).toBe(realPilotProperty);

    const created = reportShareCreatedSchema.parse(
      (
        await request(app.getHttpServer())
          .post("/api/report-shares")
          .set("Cookie", realPilotUser.cookie)
          .send({ propertyId: realPilotProperty })
          .expect(201)
      ).body
    );
    const shared = publicSharedReportSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/shared-reports/${created.token}`)
          .expect(200)
      ).body
    );
    expect(shared.snapshot.property).toMatchObject({
      demoData: false,
      id: realPilotProperty,
      isFictional: false,
      parcelNumber: "055189501801"
    });
    expect(JSON.stringify(shared)).not.toContain(saved.privateNotes);

    await request(app.getHttpServer())
      .delete("/api/account")
      .set("Cookie", realPilotUser.cookie)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/api/shared-reports/${created.token}`)
      .expect(404);
  });

  it("compares exactly two or three authorized saves with scope, provenance, freshness, and confidence", async () => {
    await request(app.getHttpServer())
      .post("/api/saved-properties/compare")
      .set("Cookie", owner.cookie)
      .send({ savedPropertyIds: [firstSaveId] })
      .expect(400);
    await request(app.getHttpServer())
      .post("/api/saved-properties/compare")
      .set("Cookie", other.cookie)
      .send({ savedPropertyIds: [firstSaveId, secondSaveId] })
      .expect(404);
    const comparison = savedPropertyComparisonSchema.parse(
      (
        await request(app.getHttpServer())
          .post("/api/saved-properties/compare")
          .set("Cookie", owner.cookie)
          .send({ savedPropertyIds: [firstSaveId, secondSaveId] })
          .expect(201)
      ).body
    );
    expect(comparison.entries).toHaveLength(2);
    expect(comparison.entries[0]!.saved.unit?.id).toBe(unit2A);
    expect(
      comparison.entries[0]!.property.sourceCoverage.length
    ).toBeGreaterThan(0);
    expect(comparison.entries[0]!.evidence.ruleVersion).toBe("2026-07-24.1");
    expect(
      comparison.entries[0]!.evidence.components.confidenceComponents
    ).toEqual({
      freshness: expect.any(String),
      relationshipMatch: expect.any(String),
      sampleSize: expect.any(String),
      sourceCoverage: expect.any(String)
    });
  });

  it("creates a public-only stable snapshot and reports later changes without rewriting it", async () => {
    share = reportShareCreatedSchema.parse(
      (
        await request(app.getHttpServer())
          .post("/api/report-shares")
          .set("Cookie", owner.cookie)
          .send({
            expiresInDays: 30,
            propertyId: isolatedProperty,
            unitId: isolatedUnit
          })
          .expect(201)
      ).body
    );
    const stored = await prisma.publicReportShare.findUniqueOrThrow({
      where: { id: share.id }
    });
    expect(stored.tokenHash).toBe(
      createHash("sha256").update(share.token).digest("hex")
    );
    expect(stored.tokenHash).not.toContain(share.token);

    const initial = publicSharedReportSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/shared-reports/${share.token}`)
          .expect(200)
      ).body
    );
    expect(initial.changedSinceSnapshot).toBe(false);
    const serialized = JSON.stringify(initial);
    expect(serialized).not.toContain("fictional window repair");
    expect(serialized).not.toContain("applicationDeadline");
    expect(serialized).not.toContain("askingRent");
    expect(serialized).not.toContain("listingUrl");
    expect(serialized).not.toContain("privateNotes");
    expect(serialized).not.toContain("tourAt");
    expect(serialized).not.toContain(owner.id);
    expect(initial.snapshot.scope).toEqual({
      propertyId: isolatedProperty,
      type: "UNIT",
      unitId: isolatedUnit
    });
    const frozenSnapshot = structuredClone(initial.snapshot);

    await addPublishedBuildingConcern(owner.id);
    const changed = publicSharedReportSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/shared-reports/${share.token}`)
          .expect(200)
      ).body
    );
    expect(changed.changedSinceSnapshot).toBe(true);
    expect(changed.snapshot).toEqual(frozenSnapshot);
    await expect(
      prisma.publicReportShare.update({
        data: { snapshot: {} },
        where: { id: share.id }
      })
    ).rejects.toThrow(/immutable/);
  });

  it("makes invalid, expired, revoked, and unauthorized share operations unavailable", async () => {
    await request(app.getHttpServer())
      .delete(`/api/report-shares/${share.id}`)
      .set("Cookie", other.cookie)
      .expect(404);
    await request(app.getHttpServer())
      .get("/api/shared-reports/not-a-valid-token")
      .expect(404);

    const source = await prisma.publicReportShare.findUniqueOrThrow({
      where: { id: share.id }
    });
    const expiredToken = randomBytes(32).toString("base64url");
    await prisma.publicReportShare.create({
      data: {
        asOf: new Date("2026-07-20T10:00:00.000Z"),
        createdAt: new Date("2026-07-20T10:00:00.000Z"),
        evidenceSummarySnapshotId: source.evidenceSummarySnapshotId,
        expiresAt: new Date("2026-07-21T10:00:00.000Z"),
        propertyId: source.propertyId,
        snapshot: source.snapshot as Prisma.InputJsonValue,
        snapshotFingerprint: source.snapshotFingerprint,
        tokenHash: createHash("sha256").update(expiredToken).digest("hex"),
        unitId: source.unitId,
        userId: owner.id
      }
    });
    await request(app.getHttpServer())
      .get(`/api/shared-reports/${expiredToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/api/report-shares/${share.id}`)
      .set("Cookie", owner.cookie)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/api/shared-reports/${share.token}`)
      .expect(404);
  });

  it("reproduces summaries, preserves historical versions, and scopes units exactly", async () => {
    const building = evidenceSummarySnapshotSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/properties/${isolatedProperty}/evidence-summary`)
          .expect(200)
      ).body
    );
    const repeated = evidenceSummarySnapshotSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/properties/${isolatedProperty}/evidence-summary`)
          .expect(200)
      ).body
    );
    const unit = evidenceSummarySnapshotSchema.parse(
      (
        await request(app.getHttpServer())
          .get(
            `/api/properties/${isolatedProperty}/evidence-summary?unitId=${isolatedUnit}`
          )
          .expect(200)
      ).body
    );
    expect(repeated.id).toBe(building.id);
    expect(repeated.inputFingerprint).toBe(building.inputFingerprint);
    expect(unit.unitId).toBe(isolatedUnit);
    expect(unit.components.sourceCoverage.sources).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ scope: "UNIT" }),
        expect.objectContaining({ scope: "PROPERTY" })
      ])
    );
    await request(app.getHttpServer())
      .get(
        `/api/properties/${propertyTwo}/evidence-summary?unitId=${isolatedUnit}`
      )
      .expect(404);

    const history = evidenceSummaryHistorySchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/properties/${isolatedProperty}/evidence-summary/history`)
          .expect(200)
      ).body
    );
    expect(history.snapshots.length).toBeGreaterThanOrEqual(1);
    expect(
      history.snapshots.every(
        (snapshot) =>
          snapshot.methodology.officialRecordWindowMonths === 36 &&
          snapshot.methodology.tenantExperienceWindowMonths === 24
      )
    ).toBe(true);
    const unitHistory = evidenceSummaryHistorySchema.parse(
      (
        await request(app.getHttpServer())
          .get(
            `/api/properties/${isolatedProperty}/evidence-summary/history?unitId=${isolatedUnit}`
          )
          .expect(200)
      ).body
    );
    expect(unitHistory.snapshots.length).toBeGreaterThanOrEqual(2);
    expect(
      new Set(unitHistory.snapshots.map((row) => row.inputFingerprint)).size
    ).toBeGreaterThanOrEqual(2);
    await expect(
      prisma.evidenceSummarySnapshot.update({
        data: { ruleVersion: "silently-rewritten" },
        where: { id: building.id }
      })
    ).rejects.toThrow(/immutable/);
  });

  it("includes private hunt data in owner export and removes saves and links on account deletion", async () => {
    const disposable = await register(app, "T23 Disposable");
    await request(app.getHttpServer())
      .post("/api/saved-properties")
      .set("Cookie", disposable.cookie)
      .send({
        privateNotes: "Private data that must be removed with the account.",
        propertyId: propertyTwo
      })
      .expect(201);
    const disposableShare = reportShareCreatedSchema.parse(
      (
        await request(app.getHttpServer())
          .post("/api/report-shares")
          .set("Cookie", disposable.cookie)
          .send({ propertyId: propertyTwo })
          .expect(201)
      ).body
    );
    const exported = accountExportSchema.parse(
      (
        await request(app.getHttpServer())
          .get("/api/account/export")
          .set("Cookie", disposable.cookie)
          .expect(200)
      ).body
    );
    expect(exported.privateSavedProperties[0]?.privateNotes).toContain(
      "must be removed"
    );
    expect(exported.reportShares[0]?.id).toBe(disposableShare.id);
    await request(app.getHttpServer())
      .delete("/api/account")
      .set("Cookie", disposable.cookie)
      .expect(200);
    expect(
      await prisma.savedProperty.count({ where: { userId: disposable.id } })
    ).toBe(0);
    expect(
      await prisma.publicReportShare.count({
        where: { userId: disposable.id }
      })
    ).toBe(0);
    await request(app.getHttpServer())
      .get(`/api/shared-reports/${disposableShare.token}`)
      .expect(404);
  });
});
