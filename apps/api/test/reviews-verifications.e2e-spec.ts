import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma, seedFictionalProperties } from "@repo/db";
import {
  privateReviewSchema,
  privateVerificationSchema,
  sessionResponseSchema,
  verificationInitiateResponseSchema
} from "@repo/types";

import { AppModule } from "../src/app.module.js";

const password = "FictionalPass123";
const propertyId = "10000000-0000-4000-8000-000000000001";
const unitId = "30000000-0000-4000-8000-000000000001";
const managerId = "90000000-0000-4000-8000-000000000003";
const createdUserIds: string[] = [];
const createdReviewIds: string[] = [];
const runId = randomUUID();

function testEmail(label: string) {
  return `${label}.${runId}@example.invalid`;
}

function cookie(response: request.Response) {
  const header = response.headers["set-cookie"];
  const value = Array.isArray(header) ? header[0] : header;
  if (!value) throw new Error("Expected a session cookie.");
  return value.split(";")[0]!;
}

const eventDetail = {
  category: "UNIT_CONDITION",
  comment: "Fictional structured detail for automated testing.",
  eventOccurred: true,
  eventScope: "UNIT",
  frequency: "RECURRING",
  question: "PLUMBING",
  recurred: true,
  reportedToManagement: "REPORTED",
  resolution: "PARTIALLY_RESOLVED",
  responseSpeed: "WITHIN_WEEK"
};

function reviewInput(
  scope: "UNIT" | "BUILDING" | "MANAGEMENT",
  overrides: Record<string, unknown> = {}
) {
  return {
    details: [eventDetail],
    monthlyRentMaximumCents: 250000,
    monthlyRentMinimumCents: 220000,
    organizationId: scope === "MANAGEMENT" ? managerId : null,
    organizationRole: scope === "MANAGEMENT" ? "MANAGER" : null,
    propertyId,
    roommateCount: 1,
    scope,
    tenantStatus: "FORMER",
    tenancyEndMonth: "2026-05",
    tenancyStartMonth: "2025-08",
    unitId: scope === "UNIT" ? unitId : null,
    unitType: "Fictional two-bedroom",
    ...overrides
  };
}

async function register(
  app: INestApplication,
  email: string,
  displayName: string
) {
  const response = await request(app.getHttpServer())
    .post("/api/auth/local/register")
    .send({ displayName, email, password })
    .expect(201);
  const session = sessionResponseSchema.parse(response.body);
  createdUserIds.push(session.user.id);
  return { cookie: cookie(response), user: session.user };
}

async function createAndSubmit(
  app: INestApplication,
  sessionCookie: string,
  scope: "UNIT" | "BUILDING" | "MANAGEMENT" = "BUILDING"
) {
  const created = await request(app.getHttpServer())
    .post("/api/reviews")
    .set("Cookie", sessionCookie)
    .send(reviewInput(scope))
    .expect(201);
  const draft = privateReviewSchema.parse(created.body);
  createdReviewIds.push(draft.id);
  const submitted = await request(app.getHttpServer())
    .post(`/api/reviews/${draft.id}/submit`)
    .set("Cookie", sessionCookie)
    .send({ revision: draft.revision })
    .expect(201);
  return privateReviewSchema.parse(submitted.body);
}

const pdf = Buffer.from(
  "%PDF-1.4\nFictional redacted tenancy proof.\n%%EOF",
  "utf8"
);

async function initiateAndUpload(
  app: INestApplication,
  sessionCookie: string,
  reviewId: string,
  content = pdf
) {
  const initiatedResponse = await request(app.getHttpServer())
    .post(`/api/reviews/${reviewId}/verifications`)
    .set("Cookie", sessionCookie)
    .send({
      contentType: "application/pdf",
      proofType: "REDACTED_LEASE",
      sizeBytes: content.byteLength
    })
    .expect(201);
  const initiated = verificationInitiateResponseSchema.parse(
    initiatedResponse.body
  );
  const uploaded = await request(app.getHttpServer())
    .post(`/api/verifications/${initiated.verification.id}/upload`)
    .set("Cookie", sessionCookie)
    .send({
      contentBase64: content.toString("base64"),
      uploadToken: initiated.upload.token
    })
    .expect(201);
  return {
    initiated,
    uploaded: privateVerificationSchema.parse(uploaded.body)
  };
}

describe("private tenant experiences and tenancy verification", () => {
  let app: INestApplication;
  let owner: Awaited<ReturnType<typeof register>>;
  let other: Awaited<ReturnType<typeof register>>;
  let moderator: Awaited<ReturnType<typeof register>>;

  beforeAll(async () => {
    process.env.LOCAL_AUTH_ENABLED = "true";
    await seedFictionalProperties(prisma);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
    owner = await register(
      app,
      testEmail("review-owner"),
      "Fictional Review Owner"
    );
    other = await register(
      app,
      testEmail("review-other"),
      "Fictional Other User"
    );
    moderator = await register(
      app,
      testEmail("review-moderator"),
      "Fictional Moderator"
    );
    await prisma.user.update({
      data: { role: "MODERATOR" },
      where: { id: moderator.user.id }
    });
  });

  afterAll(async () => {
    await prisma.verificationAccessEvent.deleteMany({
      where: {
        OR: [
          { actorUserId: { in: createdUserIds } },
          { verification: { review: { userId: { in: createdUserIds } } } }
        ]
      }
    });
    await prisma.tenancyVerification.deleteMany({
      where: { review: { userId: { in: createdUserIds } } }
    });
    await prisma.review.deleteMany({
      where: { userId: { in: createdUserIds } }
    });
    await prisma.accountAuditEvent.deleteMany({
      where: { userId: { in: createdUserIds } }
    });
    await prisma.userSession.deleteMany({
      where: { userId: { in: createdUserIds } }
    });
    await prisma.authenticationIdentity.deleteMany({
      where: { userId: { in: createdUserIds } }
    });
    await prisma.userProfile.deleteMany({
      where: { userId: { in: createdUserIds } }
    });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await app.close();
  });

  it("requires authentication for drafts and every verification path", async () => {
    await request(app.getHttpServer()).get("/api/reviews").expect(401);
    await request(app.getHttpServer())
      .get("/api/verifications/00000000-0000-4000-8000-000000000001")
      .expect(401);
    await request(app.getHttpServer())
      .get("/api/internal/verifications")
      .expect(401);
  });

  it("supports unit, building, and reviewed management scopes without ratings", async () => {
    for (const scope of ["UNIT", "BUILDING", "MANAGEMENT"] as const) {
      const response = await request(app.getHttpServer())
        .post("/api/reviews")
        .set("Cookie", owner.cookie)
        .send(reviewInput(scope))
        .expect(201);
      const draft = privateReviewSchema.parse(response.body);
      createdReviewIds.push(draft.id);
      expect(draft).toMatchObject({
        scope,
        status: "DRAFT",
        tenancyStartMonth: "2025-08"
      });
      expect(JSON.stringify(response.body)).not.toMatch(
        /overallRating|managementRating|published/i
      );
    }
  });

  it("rejects missing tenancy context, mismatched units, and unreviewed management links", async () => {
    await request(app.getHttpServer())
      .post("/api/reviews")
      .set("Cookie", owner.cookie)
      .send(reviewInput("BUILDING", { tenancyStartMonth: null }))
      .expect(400);
    await request(app.getHttpServer())
      .post("/api/reviews")
      .set("Cookie", owner.cookie)
      .send(
        reviewInput("UNIT", {
          unitId: "30000000-0000-4000-8000-000000000003"
        })
      )
      .expect(422);
    const invalidRelationship = await request(app.getHttpServer())
      .post("/api/reviews")
      .set("Cookie", owner.cookie)
      .send(
        reviewInput("MANAGEMENT", {
          organizationId: "90000000-0000-4000-8000-000000000002",
          organizationRole: "LEASING_AGENT"
        })
      )
      .expect(422);
    expect(invalidRelationship.body.error.code).toBe(
      "INVALID_MANAGEMENT_RELATIONSHIP"
    );
  });

  it("recovers and edits drafts, rejects stale writes, and preserves submitted data", async () => {
    const createdResponse = await request(app.getHttpServer())
      .post("/api/reviews")
      .set("Cookie", owner.cookie)
      .send(reviewInput("BUILDING", { details: [] }))
      .expect(201);
    const draft = privateReviewSchema.parse(createdResponse.body);
    createdReviewIds.push(draft.id);

    const incomplete = await request(app.getHttpServer())
      .post(`/api/reviews/${draft.id}/submit`)
      .set("Cookie", owner.cookie)
      .send({ revision: draft.revision })
      .expect(422);
    expect(incomplete.body.error.code).toBe("STRUCTURED_DETAIL_REQUIRED");

    const savedResponse = await request(app.getHttpServer())
      .patch(`/api/reviews/${draft.id}`)
      .set("Cookie", owner.cookie)
      .send({ ...reviewInput("BUILDING"), revision: draft.revision })
      .expect(200);
    const saved = privateReviewSchema.parse(savedResponse.body);
    expect(saved.details).toHaveLength(1);

    await request(app.getHttpServer())
      .patch(`/api/reviews/${draft.id}`)
      .set("Cookie", owner.cookie)
      .send({ ...reviewInput("BUILDING"), revision: draft.revision })
      .expect(409);

    const recovered = await request(app.getHttpServer())
      .get(`/api/reviews/${draft.id}`)
      .set("Cookie", owner.cookie)
      .expect(200);
    expect(privateReviewSchema.parse(recovered.body).details).toEqual(
      saved.details
    );

    const submittedResponse = await request(app.getHttpServer())
      .post(`/api/reviews/${draft.id}/submit`)
      .set("Cookie", owner.cookie)
      .send({ revision: saved.revision })
      .expect(201);
    const submitted = privateReviewSchema.parse(submittedResponse.body);
    expect(submitted.status).toBe("PENDING_VERIFICATION");
    await request(app.getHttpServer())
      .patch(`/api/reviews/${draft.id}`)
      .set("Cookie", owner.cookie)
      .send({ ...reviewInput("BUILDING"), revision: submitted.revision })
      .expect(409);
  });

  it("keeps private reviews owner-only and returns the same non-disclosing error", async () => {
    const review = await createAndSubmit(app, owner.cookie);
    const denied = await request(app.getHttpServer())
      .get(`/api/reviews/${review.id}`)
      .set("Cookie", other.cookie)
      .expect(404);
    const absent = await request(app.getHttpServer())
      .get("/api/reviews/00000000-0000-4000-8000-000000000001")
      .set("Cookie", other.cookie)
      .expect(404);
    expect(denied.body).toEqual(absent.body);
  });

  it("validates proof type, declared size, actual size, and file signature", async () => {
    const review = await createAndSubmit(app, owner.cookie);
    await request(app.getHttpServer())
      .post(`/api/reviews/${review.id}/verifications`)
      .set("Cookie", owner.cookie)
      .send({
        contentType: "text/html",
        proofType: "REDACTED_LEASE",
        sizeBytes: 20
      })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/api/reviews/${review.id}/verifications`)
      .set("Cookie", owner.cookie)
      .send({
        contentType: "application/pdf",
        proofType: "REDACTED_LEASE",
        sizeBytes: 5 * 1024 * 1024 + 1
      })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/api/reviews/${review.id}/verifications`)
      .set("Cookie", owner.cookie)
      .send({
        contentType: "application/pdf",
        proofType: "MODERATOR_APPROVED_OTHER",
        sizeBytes: 20
      })
      .expect(400);

    const initiatedResponse = await request(app.getHttpServer())
      .post(`/api/reviews/${review.id}/verifications`)
      .set("Cookie", owner.cookie)
      .send({
        contentType: "application/pdf",
        proofType: "REDACTED_UTILITY_BILL",
        sizeBytes: 8
      })
      .expect(201);
    const initiated = verificationInitiateResponseSchema.parse(
      initiatedResponse.body
    );
    expect(initiated.redactionGuidance.join(" ")).toMatch(
      /signatures.*account numbers.*payment details/i
    );
    await request(app.getHttpServer())
      .post(`/api/verifications/${initiated.verification.id}/upload`)
      .set("Cookie", owner.cookie)
      .send({
        contentBase64: Buffer.from("not-pdf!").toString("base64"),
        uploadToken: initiated.upload.token
      })
      .expect(422);
  });

  it("uses one-time hashed upload grants and never exposes private storage keys", async () => {
    const review = await createAndSubmit(app, owner.cookie);
    const { initiated, uploaded } = await initiateAndUpload(
      app,
      owner.cookie,
      review.id
    );
    expect(uploaded).toMatchObject({
      malwareScanStatus: "PENDING",
      status: "PENDING_SCAN"
    });
    const storedGrant = await prisma.verificationUploadGrant.findFirstOrThrow({
      where: { verificationId: initiated.verification.id }
    });
    expect(storedGrant.tokenHash).not.toBe(initiated.upload.token);
    expect(JSON.stringify(uploaded)).not.toMatch(
      /storageKey|contentSha|uploadToken|signedUrl/i
    );
    const reused = await request(app.getHttpServer())
      .post(`/api/verifications/${initiated.verification.id}/upload`)
      .set("Cookie", owner.cookie)
      .send({
        contentBase64: pdf.toString("base64"),
        uploadToken: initiated.upload.token
      })
      .expect(404);
    expect(JSON.stringify(reused.body)).not.toContain(initiated.upload.token);
  });

  it("prevents enumeration, gates content on a clean scan, and audits authorized access", async () => {
    const review = await createAndSubmit(app, owner.cookie);
    const { uploaded } = await initiateAndUpload(app, owner.cookie, review.id);

    const denied = await request(app.getHttpServer())
      .get(`/api/verifications/${uploaded.id}`)
      .set("Cookie", other.cookie)
      .expect(404);
    const absent = await request(app.getHttpServer())
      .get("/api/verifications/00000000-0000-4000-8000-000000000001")
      .set("Cookie", other.cookie)
      .expect(404);
    expect(denied.body).toEqual(absent.body);
    await request(app.getHttpServer())
      .post(`/api/verifications/${uploaded.id}/private-content`)
      .set("Cookie", owner.cookie)
      .expect(409);

    await request(app.getHttpServer())
      .get("/api/internal/verifications")
      .set("Cookie", other.cookie)
      .expect(403);
    const queue = await request(app.getHttpServer())
      .get("/api/internal/verifications")
      .set("Cookie", moderator.cookie)
      .expect(200);
    expect(JSON.stringify(queue.body)).not.toMatch(
      /storageKey|contentSha|tokenHash|contentBase64/i
    );

    await request(app.getHttpServer())
      .patch(`/api/internal/verifications/${uploaded.id}/scan`)
      .set("Cookie", moderator.cookie)
      .send({ result: "CLEAN" })
      .expect(200);
    const content = await request(app.getHttpServer())
      .post(`/api/verifications/${uploaded.id}/private-content`)
      .set("Cookie", moderator.cookie)
      .expect(201);
    expect(Buffer.from(content.body.contentBase64, "base64")).toEqual(pdf);

    const audit = await prisma.verificationAccessEvent.findMany({
      where: { verificationId: uploaded.id }
    });
    expect(audit.map((event) => event.action)).toEqual(
      expect.arrayContaining([
        "CREATED",
        "UPLOAD_COMPLETED",
        "SCAN_UPDATED",
        "CONTENT_ACCESSED"
      ])
    );
    expect(JSON.stringify(audit)).not.toMatch(
      /contentBase64|storageKey|uploadToken|signedUrl/i
    );
  });

  it("deletes malware-rejected evidence immediately", async () => {
    const review = await createAndSubmit(app, owner.cookie);
    const { uploaded } = await initiateAndUpload(app, owner.cookie, review.id);
    const rejected = await request(app.getHttpServer())
      .patch(`/api/internal/verifications/${uploaded.id}/scan`)
      .set("Cookie", moderator.cookie)
      .send({ result: "REJECTED" })
      .expect(200);
    expect(privateVerificationSchema.parse(rejected.body)).toMatchObject({
      malwareScanStatus: "REJECTED",
      status: "DELETED"
    });
    const stored = await prisma.tenancyVerification.findUniqueOrThrow({
      where: { id: uploaded.id }
    });
    expect(stored.storageKey).toBeNull();
    expect(stored.contentSha256).toBeNull();
    expect(stored.contentType).toBeNull();
    expect(stored.byteSize).toBeNull();
    expect(
      await prisma.verificationUploadGrant.count({
        where: { verificationId: uploaded.id }
      })
    ).toBe(0);
  });

  it("enforces the provisional 30-day post-decision and 90-day upload ceilings", async () => {
    const review = await createAndSubmit(app, owner.cookie);
    const { uploaded } = await initiateAndUpload(app, owner.cookie, review.id);
    const decisionAt = new Date();
    await expect(
      prisma.tenancyVerification.update({
        data: {
          deleteAfter: new Date(
            decisionAt.getTime() + 31 * 24 * 60 * 60 * 1000
          ),
          reviewedAt: decisionAt,
          reviewedByUserId: moderator.user.id
        },
        where: { id: uploaded.id }
      })
    ).rejects.toThrow();
    const bounded = await prisma.tenancyVerification.update({
      data: {
        deleteAfter: new Date(decisionAt.getTime() + 29 * 24 * 60 * 60 * 1000),
        reviewedAt: decisionAt,
        reviewedByUserId: moderator.user.id
      },
      where: { id: uploaded.id }
    });
    expect(bounded.reviewedAt).toEqual(decisionAt);
  });

  it("runs retention idempotently and account deletion removes remaining private objects", async () => {
    await prisma.user.update({
      data: { role: "ADMINISTRATOR" },
      where: { id: moderator.user.id }
    });
    const review = await createAndSubmit(app, owner.cookie);
    const { uploaded } = await initiateAndUpload(app, owner.cookie, review.id);
    const retentionNow = Date.now();
    await prisma.tenancyVerification.update({
      data: {
        createdAt: new Date(retentionNow - 120_000),
        deleteAfter: new Date(retentionNow - 60_000)
      },
      where: { id: uploaded.id }
    });
    const first = await request(app.getHttpServer())
      .post("/api/internal/verifications/retention/run")
      .set("Cookie", moderator.cookie)
      .expect(201);
    expect(first.body.deleted).toBeGreaterThanOrEqual(1);
    const second = await request(app.getHttpServer())
      .post("/api/internal/verifications/retention/run")
      .set("Cookie", moderator.cookie)
      .expect(201);
    expect(second.body.deleted).toBe(0);
    expect(
      await prisma.tenancyVerification.findUniqueOrThrow({
        where: { id: uploaded.id }
      })
    ).toMatchObject({
      byteSize: null,
      contentSha256: null,
      contentType: null,
      status: "DELETED",
      storageKey: null
    });

    const deletionUser = await register(
      app,
      testEmail("verification-delete"),
      "Fictional Deletion User"
    );
    const deletionReview = await createAndSubmit(app, deletionUser.cookie);
    const deletionUpload = await initiateAndUpload(
      app,
      deletionUser.cookie,
      deletionReview.id
    );
    const exported = await request(app.getHttpServer())
      .get("/api/account/export")
      .set("Cookie", deletionUser.cookie)
      .expect(200);
    expect(exported.body.privateExperiences).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: deletionReview.id })
      ])
    );
    expect(exported.body.verificationMetadata).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: deletionUpload.uploaded.id })
      ])
    );
    expect(JSON.stringify(exported.body)).not.toMatch(
      /storageKey|contentSha|tokenHash|contentBase64|uploadToken/i
    );
    await request(app.getHttpServer())
      .delete("/api/account")
      .set("Cookie", deletionUser.cookie)
      .expect(200);
    expect(
      await prisma.tenancyVerification.findUniqueOrThrow({
        where: { id: deletionUpload.uploaded.id }
      })
    ).toMatchObject({
      status: "DELETED",
      storageKey: null
    });
  });
});
import { randomUUID } from "node:crypto";
