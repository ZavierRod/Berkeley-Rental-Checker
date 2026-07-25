import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma, seedFictionalProperties } from "@repo/db";
import {
  managementRatingAggregateSchema,
  privateReviewSchema,
  publicReviewListSchema,
  sessionResponseSchema,
  verificationInitiateResponseSchema
} from "@repo/types";

import { AppModule } from "../src/app.module.js";

const password = "FictionalPass123";
const managerId = "90000000-0000-4000-8000-000000000003";
const propertyOne = "10000000-0000-4000-8000-000000000001";
const propertyTwo = "10000000-0000-4000-8000-000000000002";
const userIds: string[] = [];
const runId = randomUUID();

function testEmail(label: string) {
  return `${label}.${runId}@example.invalid`;
}

function cookie(response: request.Response) {
  const header = response.headers["set-cookie"];
  const value = Array.isArray(header) ? header[0] : header;
  if (!value) throw new Error("Expected cookie.");
  return value.split(";")[0]!;
}

async function register(
  app: INestApplication,
  email: string,
  role: "ADMINISTRATOR" | "MODERATOR" | "USER" = "USER"
) {
  const response = await request(app.getHttpServer())
    .post("/api/auth/local/register")
    .send({ displayName: `Fictional ${role}`, email, password })
    .expect(201);
  const session = sessionResponseSchema.parse(response.body);
  userIds.push(session.user.id);
  if (role !== "USER") {
    await prisma.user.update({
      data: { role },
      where: { id: session.user.id }
    });
  }
  return { cookie: cookie(response), id: session.user.id };
}

const dimensions = [
  "MAINTENANCE_RESPONSIVENESS",
  "COMMUNICATION",
  "PROFESSIONALISM",
  "PRIVACY_AND_ENTRY_NOTICE",
  "LEASE_CLARITY",
  "DEPOSIT_HANDLING",
  "RENT_AND_FEE_PRACTICES",
  "OVERALL_MANAGEMENT_EXPERIENCE"
] as const;

function reviewInput(
  propertyId: string,
  comment = "Management responded within a week after I reported the repair.",
  score = 4
) {
  return {
    anonymousDisplayName: "Blue Door Tenant",
    details: [
      {
        category: "MAINTENANCE",
        comment,
        eventOccurred: true,
        eventScope: "MANAGEMENT",
        frequency: "ONCE",
        question: "MAINTENANCE_RESPONSE",
        recurred: false,
        reportedToManagement: "REPORTED",
        resolution: "RESOLVED",
        responseSpeed: "WITHIN_WEEK"
      }
    ],
    hideUnitPublicly: true,
    monthlyRentMaximumCents: null,
    monthlyRentMinimumCents: null,
    organizationId: managerId,
    organizationRole: "MANAGER",
    propertyId,
    ratings: dimensions.map((dimension) => ({ dimension, value: score })),
    roommateCount: null,
    scope: "MANAGEMENT",
    tenantStatus: "FORMER",
    tenancyEndMonth: "2026-05",
    tenancyStartMonth: "2025-08",
    unitId: null,
    unitType: "Two bedroom"
  };
}

function buildingReviewInput() {
  return {
    anonymousDisplayName: "Fictional Smoke Tenant",
    details: [
      {
        category: "UNIT_CONDITION",
        comment: "Fictional structured smoke detail for workflow verification.",
        eventOccurred: true,
        eventScope: "BUILDING",
        frequency: "ONCE",
        question: "PLUMBING",
        recurred: false,
        reportedToManagement: "REPORTED",
        resolution: "RESOLVED",
        responseSpeed: "WITHIN_WEEK"
      }
    ],
    hideUnitPublicly: true,
    monthlyRentMaximumCents: null,
    monthlyRentMinimumCents: null,
    organizationId: null,
    organizationRole: null,
    propertyId: propertyOne,
    ratings: [],
    roommateCount: 1,
    scope: "BUILDING",
    tenantStatus: "FORMER",
    tenancyEndMonth: "2026-05",
    tenancyStartMonth: "2025-08",
    unitId: null,
    unitType: "Fictional two-bedroom"
  };
}

async function createSubmitted(
  app: INestApplication,
  userCookie: string,
  input: ReturnType<typeof reviewInput>
) {
  const created = await request(app.getHttpServer())
    .post("/api/reviews")
    .set("Cookie", userCookie)
    .send(input)
    .expect(201);
  const draft = privateReviewSchema.parse(created.body);
  await request(app.getHttpServer())
    .post(`/api/reviews/${draft.id}/submit`)
    .set("Cookie", userCookie)
    .send({ revision: draft.revision })
    .expect(201);
  return draft;
}

async function uploadClean(
  app: INestApplication,
  userCookie: string,
  moderatorCookie: string,
  reviewId: string
) {
  const content = Buffer.from("%PDF-1.4\nredacted fictional proof\n%%EOF");
  const initiated = verificationInitiateResponseSchema.parse(
    (
      await request(app.getHttpServer())
        .post(`/api/reviews/${reviewId}/verifications`)
        .set("Cookie", userCookie)
        .send({
          contentType: "application/pdf",
          proofType: "REDACTED_LEASE",
          sizeBytes: content.byteLength
        })
        .expect(201)
    ).body
  );
  await request(app.getHttpServer())
    .post(`/api/verifications/${initiated.verification.id}/upload`)
    .set("Cookie", userCookie)
    .send({
      contentBase64: content.toString("base64"),
      uploadToken: initiated.upload.token
    })
    .expect(201);
  await request(app.getHttpServer())
    .patch(`/api/internal/verifications/${initiated.verification.id}/scan`)
    .set("Cookie", moderatorCookie)
    .send({ result: "CLEAN" })
    .expect(200);
  return initiated.verification.id;
}

function moderate(
  app: INestApplication,
  moderatorCookie: string,
  reviewId: string,
  action: string,
  overrides: Record<string, unknown> = {}
) {
  return request(app.getHttpServer())
    .post(`/api/admin/reviews/${reviewId}/actions`)
    .set("Cookie", moderatorCookie)
    .send({
      action,
      note: `Fictional test action ${action}.`,
      redactions: [],
      verificationId: null,
      ...overrides
    });
}

describe("moderated public reviews and management aggregates", () => {
  let app: INestApplication;
  let owner: Awaited<ReturnType<typeof register>>;
  let other: Awaited<ReturnType<typeof register>>;
  let moderator: Awaited<ReturnType<typeof register>>;
  let administrator: Awaited<ReturnType<typeof register>>;

  beforeAll(async () => {
    process.env.LOCAL_AUTH_ENABLED = "true";
    process.env.MANAGEMENT_RATING_MINIMUM_SAMPLE = "3";
    await seedFictionalProperties(prisma);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
    owner = await register(app, testEmail("t19-owner"));
    other = await register(app, testEmail("t19-other"));
    moderator = await register(app, testEmail("t19-moderator"), "MODERATOR");
    administrator = await register(
      app,
      testEmail("t19-admin"),
      "ADMINISTRATOR"
    );
  });

  afterAll(async () => {
    await prisma.publicReviewReport.deleteMany({
      where: { review: { userId: { in: userIds } } }
    });
    await prisma.reviewPublication.deleteMany({
      where: { review: { userId: { in: userIds } } }
    });
    await prisma.reviewModerationAction.deleteMany({
      where: { review: { userId: { in: userIds } } }
    });
    await prisma.verificationAccessEvent.deleteMany({
      where: {
        OR: [
          { actorUserId: { in: userIds } },
          { verification: { review: { userId: { in: userIds } } } }
        ]
      }
    });
    await prisma.tenancyVerification.deleteMany({
      where: { review: { userId: { in: userIds } } }
    });
    await prisma.review.deleteMany({
      where: { userId: { in: userIds } }
    });
    await prisma.accountAuditEvent.deleteMany({
      where: { userId: { in: userIds } }
    });
    await prisma.userSession.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.authenticationIdentity.deleteMany({
      where: { userId: { in: userIds } }
    });
    await prisma.userProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  it("protects the moderation queue and refuses publication before accepted verification", async () => {
    await request(app.getHttpServer())
      .get("/api/admin/reviews/pending")
      .expect(401);
    await request(app.getHttpServer())
      .get("/api/admin/reviews/pending")
      .set("Cookie", other.cookie)
      .expect(403);
    const review = await createSubmitted(
      app,
      owner.cookie,
      reviewInput(propertyOne)
    );
    const response = await moderate(
      app,
      moderator.cookie,
      review.id,
      "APPROVE"
    ).expect(409);
    expect(response.body.error.code).toBe("TENANCY_NOT_ACCEPTED");
  });

  it("renders a submitted building-scoped review in the moderation queue", async () => {
    const created = await request(app.getHttpServer())
      .post("/api/reviews")
      .set("Cookie", owner.cookie)
      .send(buildingReviewInput())
      .expect(201);
    const draft = privateReviewSchema.parse(created.body);
    await request(app.getHttpServer())
      .post(`/api/reviews/${draft.id}/submit`)
      .set("Cookie", owner.cookie)
      .send({ revision: draft.revision })
      .expect(201);

    const queue = await request(app.getHttpServer())
      .get("/api/admin/reviews/pending")
      .set("Cookie", moderator.cookie)
      .expect(200);
    expect(queue.body.reviews).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: draft.id,
          organization: null,
          scope: "BUILDING",
          status: "PENDING_VERIFICATION",
          unit: null
        })
      ])
    );
  });

  it("publishes an anonymous, redacted, date-coarsened payload only after both gates", async () => {
    const review = await createSubmitted(
      app,
      owner.cookie,
      reviewInput(
        propertyOne,
        "Contact me at tenant@example.com about the repair."
      )
    );
    const verificationId = await uploadClean(
      app,
      owner.cookie,
      moderator.cookie,
      review.id
    );
    await moderate(app, moderator.cookie, review.id, "ACCEPT_VERIFICATION", {
      verificationId
    }).expect(201);
    await moderate(app, moderator.cookie, review.id, "APPROVE").expect(409);
    const detail = await prisma.reviewDetail.findFirstOrThrow({
      where: { reviewId: review.id }
    });
    await moderate(
      app,
      moderator.cookie,
      review.id,
      "APPROVE_WITH_REDACTIONS",
      {
        redactions: [
          {
            detailId: detail.id,
            replacement: "Management responded after the repair was reported."
          }
        ]
      }
    ).expect(201);

    const response = await request(app.getHttpServer())
      .get(`/api/properties/${propertyOne}/reviews`)
      .expect(200);
    const publicReviews = publicReviewListSchema.parse(response.body);
    const published = publicReviews.reviews.find(
      (candidate) => candidate.id === review.id
    )!;
    expect(published).toMatchObject({
      anonymousDisplayName: "Blue Door Tenant",
      hideUnitPublicly: true,
      publicTenancyPeriod: { endYear: 2026, startYear: 2025 },
      unit: null,
      verificationLabel: "Tenancy verified; claims moderated"
    });
    expect(JSON.stringify(published)).not.toMatch(
      /tenant@example|proofType|verificationId|2025-08|userId|storage/i
    );
    expect(
      await prisma.reviewModerationAction.count({
        where: { reviewId: review.id }
      })
    ).toBe(2);
  });

  it("requires senior escalation resolution for serious claims", async () => {
    const review = await createSubmitted(
      app,
      owner.cookie,
      reviewInput(propertyOne, "I believe this was fraud and theft.")
    );
    const verificationId = await uploadClean(
      app,
      owner.cookie,
      moderator.cookie,
      review.id
    );
    await moderate(app, moderator.cookie, review.id, "ACCEPT_VERIFICATION", {
      verificationId
    }).expect(201);
    await moderate(app, moderator.cookie, review.id, "APPROVE").expect(409);
    await moderate(app, moderator.cookie, review.id, "ESCALATE").expect(201);
    const detail = await prisma.reviewDetail.findFirstOrThrow({
      where: { reviewId: review.id }
    });
    const redactions = [
      {
        detailId: detail.id,
        replacement: "I disputed a charge with management during this tenancy."
      }
    ];
    await moderate(
      app,
      moderator.cookie,
      review.id,
      "APPROVE_WITH_REDACTIONS",
      { redactions }
    ).expect(403);
    await moderate(
      app,
      administrator.cookie,
      review.id,
      "APPROVE_WITH_REDACTIONS",
      { redactions }
    ).expect(201);
  });

  it("supports rejection and anonymous public reporting with audit history", async () => {
    const rejected = await createSubmitted(
      app,
      owner.cookie,
      reviewInput(propertyOne)
    );
    await moderate(app, moderator.cookie, rejected.id, "REJECT").expect(201);
    expect(
      await prisma.reviewModerationAction.findFirst({
        where: { action: "REJECT", reviewId: rejected.id }
      })
    ).not.toBeNull();

    const publicReview = await prisma.review.findFirstOrThrow({
      where: { status: "PUBLISHED", userId: owner.id }
    });
    const report = await request(app.getHttpServer())
      .post(`/api/reviews/${publicReview.id}/reports`)
      .send({
        category: "UNSUPPORTED_ACCUSATION",
        details: "Please review whether this public wording is supported."
      })
      .expect(201);
    expect(report.body).toMatchObject({ received: true });
    expect(
      await prisma.publicReviewReport.count({
        where: { reviewId: publicReview.id }
      })
    ).toBe(1);
  });

  it("publishes the final reviewed rating edit rather than a superseded draft value", async () => {
    const draft = await createSubmitted(
      app,
      owner.cookie,
      reviewInput(propertyOne, "Management communication was relevant.", 1)
    );
    await moderate(app, moderator.cookie, draft.id, "REQUEST_CHANGES").expect(
      201
    );
    const current = privateReviewSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/reviews/${draft.id}`)
          .set("Cookie", owner.cookie)
          .expect(200)
      ).body
    );
    const edited = privateReviewSchema.parse(
      (
        await request(app.getHttpServer())
          .patch(`/api/reviews/${draft.id}`)
          .set("Cookie", owner.cookie)
          .send({
            ...reviewInput(propertyOne, "Updated reviewed wording.", 5),
            revision: current.revision
          })
          .expect(200)
      ).body
    );
    await request(app.getHttpServer())
      .post(`/api/reviews/${draft.id}/submit`)
      .set("Cookie", owner.cookie)
      .send({ revision: edited.revision })
      .expect(201);
    const verificationId = await uploadClean(
      app,
      owner.cookie,
      moderator.cookie,
      draft.id
    );
    await moderate(app, moderator.cookie, draft.id, "ACCEPT_VERIFICATION", {
      verificationId
    }).expect(201);
    await moderate(app, moderator.cookie, draft.id, "APPROVE").expect(201);
    const publicReview = publicReviewListSchema
      .parse(
        (
          await request(app.getHttpServer())
            .get(`/api/properties/${propertyOne}/reviews`)
            .expect(200)
        ).body
      )
      .reviews.find((candidate) => candidate.id === draft.id)!;
    expect(publicReview.ratings).toEqual(
      dimensions.map((dimension) => ({ dimension, value: 5 }))
    );
  });

  it("suppresses small-sample aggregates, then shows reproducible distributions across properties", async () => {
    const priorPublications = await prisma.reviewPublication.findMany({
      select: { reviewId: true },
      where: { removedAt: null, review: { userId: owner.id } }
    });
    const resetAt = new Date();
    await prisma.reviewPublication.updateMany({
      data: { removedAt: resetAt },
      where: { reviewId: { in: priorPublications.map((row) => row.reviewId) } }
    });
    await prisma.review.updateMany({
      data: { status: "REMOVED" },
      where: { id: { in: priorPublications.map((row) => row.reviewId) } }
    });
    const publish = async (propertyId: string, score: number) => {
      const review = await createSubmitted(
        app,
        owner.cookie,
        reviewInput(propertyId, "A relevant management experience.", score)
      );
      const verificationId = await uploadClean(
        app,
        owner.cookie,
        moderator.cookie,
        review.id
      );
      await moderate(app, moderator.cookie, review.id, "ACCEPT_VERIFICATION", {
        verificationId
      }).expect(201);
      await moderate(app, moderator.cookie, review.id, "APPROVE").expect(201);
      return review.id;
    };
    const first = await publish(propertyOne, 3);
    let aggregate = managementRatingAggregateSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/organizations/${managerId}/ratings`)
          .expect(200)
      ).body
    );
    expect(aggregate.limitedData).toBe(true);
    expect(aggregate.dimensions[0]?.average).toBeNull();
    await publish(propertyTwo, 4);
    const third = await publish(propertyTwo, 5);
    aggregate = managementRatingAggregateSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/organizations/${managerId}/ratings`)
          .expect(200)
      ).body
    );
    expect(aggregate).toMatchObject({
      eligibleReviewCount: expect.any(Number),
      limitedData: false,
      propertyCoverageCount: 2
    });
    const dimension = aggregate.dimensions.find(
      (candidate) => candidate.dimension === "COMMUNICATION"
    )!;
    expect(dimension.average).not.toBeNull();
    expect(dimension.distribution).not.toBeNull();

    await moderate(app, moderator.cookie, third, "REMOVE").expect(201);
    const afterRemoval = managementRatingAggregateSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/organizations/${managerId}/ratings`)
          .expect(200)
      ).body
    );
    expect(afterRemoval.eligibleReviewCount).toBe(
      aggregate.eligibleReviewCount - 1
    );
    expect(
      afterRemoval.underlyingReviews.some((review) => review.id === third)
    ).toBe(false);
    expect(first).toBeTruthy();
  });

  it("excludes a published review when its confirmed relationship period no longer overlaps", async () => {
    const relationship = await prisma.propertyRelationship.findFirstOrThrow({
      where: {
        organizationId: managerId,
        propertyId: propertyOne,
        reviewState: "CONFIRMED",
        role: "MANAGER"
      }
    });
    await prisma.propertyRelationship.update({
      data: { validTo: new Date("2025-02-01T00:00:00.000Z") },
      where: { id: relationship.id }
    });
    const aggregate = managementRatingAggregateSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/organizations/${managerId}/ratings`)
          .expect(200)
      ).body
    );
    expect(aggregate.excludedRelationshipReviewCount).toBeGreaterThan(0);
    await prisma.propertyRelationship.update({
      data: { validTo: relationship.validTo },
      where: { id: relationship.id }
    });
  });
});
import { randomUUID } from "node:crypto";
