import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

import {
  prisma,
  seedFictionalEvidence,
  seedFictionalProperties
} from "@repo/db";
import {
  beforeYouSignQuestionsResponseSchema,
  privateCorrectionSchema,
  publicReviewListSchema,
  sessionResponseSchema,
  tenantResourceListSchema,
  tourChecklistSchema
} from "@repo/types";

import { AppModule } from "../src/app.module.js";
import { CorrectionsService } from "../src/corrections/corrections.service.js";
import { PrivateObjectStorage } from "../src/verifications/private-object-storage.js";

const propertyId = "10000000-0000-4000-8000-000000000001";
const unit3BId = "30000000-0000-4000-8000-000000000002";
// This fictional organization has no confirmed relationship for the review
// period, so T21 response tests cannot alter T20 aggregate samples.
const organizationId = "90000000-0000-4000-8000-000000000002";
const officialRecordId = "60000000-0000-4000-8000-000000000001";
const relationshipId = "92000000-0000-4000-8000-000000000003";
const password = "FictionalPass123";
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function cookie(response: request.Response) {
  const value = Array.isArray(response.headers["set-cookie"])
    ? response.headers["set-cookie"][0]
    : response.headers["set-cookie"];
  if (!value) throw new Error("Expected session cookie.");
  return value.split(";")[0]!;
}

async function register(
  app: INestApplication,
  name: string,
  role: "ADMINISTRATOR" | "MODERATOR" | "USER" = "USER"
) {
  const response = await request(app.getHttpServer())
    .post("/api/auth/local/register")
    .send({
      displayName: name,
      email: `${name.toLowerCase().replaceAll(" ", "-")}-${suffix}@example.invalid`,
      password
    })
    .expect(201);
  const session = sessionResponseSchema.parse(response.body);
  if (role !== "USER") {
    await prisma.user.update({
      data: { role },
      where: { id: session.user.id }
    });
  }
  return {
    cookie: cookie(response),
    email: session.user.email,
    id: session.user.id
  };
}

function correction(
  app: INestApplication,
  userCookie: string,
  body: Record<string, unknown>
) {
  return request(app.getHttpServer())
    .post("/api/corrections")
    .set("Cookie", userCookie)
    .send({
      disputedField: null,
      explanation:
        "This fictional request explains the material issue with enough detail for independent review.",
      officialRecordId: null,
      organizationId: null,
      propertyId: null,
      propertyRelationshipId: null,
      proposedValue: null,
      rentRecordId: null,
      reviewId: null,
      ...body
    });
}

function resolve(
  app: INestApplication,
  adminCookie: string,
  correctionId: string,
  body: Record<string, unknown>
) {
  return request(app.getHttpServer())
    .post(`/api/admin/corrections/${correctionId}/resolve`)
    .set("Cookie", adminCookie)
    .send({
      appliedValue: null,
      outcome: "ACCEPTED",
      privateNotes:
        "Private reviewer notes preserve the evidence rationale and are never public.",
      publicDecisionSummary:
        "The fictional correction was reviewed against the submitted evidence and source context.",
      relationshipReviewState: null,
      ...body
    });
}

async function createPublishedReview(
  reviewerId: string,
  administratorId: string
) {
  const now = new Date();
  const review = await prisma.review.create({
    data: {
      anonymousDisplayName: "Anonymous Bell Tenant",
      hideUnitPublicly: true,
      organizationId,
      organizationRole: "MANAGER",
      propertyId,
      scope: "MANAGEMENT",
      status: "PENDING_VERIFICATION",
      submittedAt: now,
      tenancyEndMonth: new Date("2026-05-01T00:00:00Z"),
      tenancyStartMonth: new Date("2025-08-01T00:00:00Z"),
      tenantStatus: "FORMER",
      userId: reviewerId
    }
  });
  await prisma.tenancyVerification.create({
    data: {
      decision: "ACCEPTED",
      deleteAfter: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      deletedAt: now,
      malwareScanStatus: "CLEAN",
      proofType: "REDACTED_LEASE",
      reviewId: review.id,
      reviewedAt: now,
      reviewedByUserId: administratorId,
      status: "DELETED"
    }
  });
  await prisma.review.update({
    data: { publishedAt: now, status: "PUBLISHED" },
    where: { id: review.id }
  });
  await prisma.reviewPublication.create({
    data: {
      anonymousDisplayName: review.anonymousDisplayName,
      hideUnitPublicly: true,
      publicPayload: {
        anonymousDisplayName: review.anonymousDisplayName,
        details: [],
        hideUnitPublicly: true,
        id: review.id,
        organization: {
          id: organizationId,
          name: "Bay Academic Housing Group",
          role: "MANAGER"
        },
        property: {
          address: "2107 Fictional Way, Berkeley, CA 94704",
          id: propertyId
        },
        publicTenancyPeriod: { endYear: 2026, startYear: 2025 },
        publishedAt: now.toISOString(),
        ratings: [],
        scope: "MANAGEMENT",
        tenantStatus: "FORMER",
        unit: null,
        unitType: null,
        verificationLabel: "Tenancy verified; claims moderated"
      },
      publishedAt: now,
      reviewId: review.id
    }
  });
  return review.id;
}

describe("auditable corrections, responses, questions, resources, and tour mode", () => {
  let app: INestApplication;
  let requester: Awaited<ReturnType<typeof register>>;
  let representative: Awaited<ReturnType<typeof register>>;
  let reviewer: Awaited<ReturnType<typeof register>>;
  let other: Awaited<ReturnType<typeof register>>;
  let moderator: Awaited<ReturnType<typeof register>>;
  let administrator: Awaited<ReturnType<typeof register>>;
  let reviewId: string;

  beforeAll(async () => {
    process.env.LOCAL_AUTH_ENABLED = "true";
    await seedFictionalProperties(prisma);
    await seedFictionalEvidence(prisma);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
    requester = await register(app, "T21 Requester");
    representative = await register(app, "T21 Representative");
    reviewer = await register(app, "T21 Reviewer");
    other = await register(app, "T21 Other");
    moderator = await register(app, "T21 Moderator", "MODERATOR");
    administrator = await register(app, "T21 Administrator", "ADMINISTRATOR");
    reviewId = await createPublishedReview(reviewer.id, administrator.id);
  });

  it("enforces auth, target validation, private evidence, and conflicts of interest", async () => {
    await request(app.getHttpServer())
      .get("/api/admin/corrections")
      .expect(401);
    await request(app.getHttpServer())
      .get("/api/admin/corrections")
      .set("Cookie", requester.cookie)
      .expect(403);
    await correction(app, requester.cookie, {
      propertyId,
      requestType: "RESOLUTION_EVIDENCE",
      targetType: "PROPERTY"
    }).expect(400);

    const created = privateCorrectionSchema.parse(
      (
        await correction(app, requester.cookie, {
          disputedField: "yearBuilt",
          propertyId,
          proposedValue: "1912",
          requestType: "FIELD_CORRECTION",
          targetType: "PROPERTY"
        }).expect(201)
      ).body
    );
    const content = Buffer.from("%PDF-1.4\nfictional private evidence\n%%EOF");
    const evidence = (
      await request(app.getHttpServer())
        .post(`/api/corrections/${created.id}/evidence`)
        .set("Cookie", requester.cookie)
        .send({
          contentBase64: content.toString("base64"),
          contentType: "application/pdf"
        })
        .expect(201)
    ).body;
    await request(app.getHttpServer())
      .post(`/api/correction-evidence/${evidence.id}/access`)
      .set("Cookie", other.cookie)
      .send({ reason: "Attempt to access another submitter's evidence." })
      .expect(404);
    const accessed = await request(app.getHttpServer())
      .post(`/api/correction-evidence/${evidence.id}/access`)
      .set("Cookie", administrator.cookie)
      .send({ reason: "Reviewing evidence for the correction decision." })
      .expect(409);
    expect(accessed.body.error.code).toBe("PRIVATE_EVIDENCE_UNAVAILABLE");
    await request(app.getHttpServer())
      .patch(`/api/admin/correction-evidence/${evidence.id}/scan`)
      .set("Cookie", requester.cookie)
      .send({ result: "CLEAN" })
      .expect(403);
    await request(app.getHttpServer())
      .patch(`/api/admin/correction-evidence/${evidence.id}/scan`)
      .set("Cookie", administrator.cookie)
      .send({ result: "CLEAN" })
      .expect(200);
    const cleanAccess = await request(app.getHttpServer())
      .post(`/api/correction-evidence/${evidence.id}/access`)
      .set("Cookie", administrator.cookie)
      .send({ reason: "Reviewing evidence for the correction decision." })
      .expect(201);
    expect(cleanAccess.body.contentBase64).toBe(content.toString("base64"));
    const rejectedEvidence = (
      await request(app.getHttpServer())
        .post(`/api/corrections/${created.id}/evidence`)
        .set("Cookie", requester.cookie)
        .send({
          contentBase64: Buffer.from(
            "%PDF-1.4\nrejected evidence\n%%EOF"
          ).toString("base64"),
          contentType: "application/pdf"
        })
        .expect(201)
    ).body as { id: string };
    await request(app.getHttpServer())
      .patch(`/api/admin/correction-evidence/${rejectedEvidence.id}/scan`)
      .set("Cookie", moderator.cookie)
      .send({ result: "REJECTED" })
      .expect(200);
    expect(
      await prisma.correctionEvidence.findUniqueOrThrow({
        where: { id: rejectedEvidence.id }
      })
    ).toMatchObject({
      byteSize: null,
      contentSha256: null,
      contentType: null,
      deletedAt: expect.any(Date),
      malwareScanStatus: "REJECTED",
      storageKey: null,
      uploadedAt: null
    });
    await request(app.getHttpServer())
      .post(`/api/correction-evidence/${rejectedEvidence.id}/access`)
      .set("Cookie", administrator.cookie)
      .send({ reason: "Confirm rejected evidence is inaccessible." })
      .expect(404);

    await request(app.getHttpServer())
      .post(`/api/admin/corrections/${created.id}/review`)
      .set("Cookie", administrator.cookie)
      .send({
        action: "START_REVIEW",
        note: "Starting independent review of the fictional field correction."
      })
      .expect(201);
    expect(
      (
        await request(app.getHttpServer())
          .get(`/api/properties/${propertyId}/correction-context`)
          .expect(200)
      ).body
    ).toMatchObject({ underReview: true });
    await resolve(app, administrator.cookie, created.id, {}).expect(201);

    const selfRequest = privateCorrectionSchema.parse(
      (
        await correction(app, administrator.cookie, {
          disputedField: "propertyType",
          propertyId,
          requestType: "FIELD_CORRECTION",
          targetType: "PROPERTY"
        }).expect(201)
      ).body
    );
    await resolve(app, administrator.cookie, selfRequest.id, {}).expect(403);
    const accessEvents = await prisma.correctionEvidenceAccessEvent.findMany({
      where: { evidenceId: evidence.id }
    });
    expect(accessEvents.map((event) => event.action)).toEqual([
      "UPLOADED",
      "SCAN_UPDATED",
      "CONTENT_ACCESSED"
    ]);
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: { action: "SUBMITTED", entityId: created.id }
    });
    await expect(
      prisma.auditLog.update({
        data: { action: "SILENT_REWRITE" },
        where: { id: audit.id }
      })
    ).rejects.toThrow(/append-only/);
  });

  it("covers resolution evidence, entity-link correction, every outcome, and public material history", async () => {
    const resolutionEvidence = privateCorrectionSchema.parse(
      (
        await correction(app, requester.cookie, {
          officialRecordId,
          requestType: "RESOLUTION_EVIDENCE",
          targetType: "OFFICIAL_RECORD"
        }).expect(201)
      ).body
    );
    await request(app.getHttpServer())
      .post(`/api/corrections/${resolutionEvidence.id}/evidence`)
      .set("Cookie", requester.cookie)
      .send({
        contentBase64: Buffer.from(
          "%PDF-1.4\nfictional resolution evidence\n%%EOF"
        ).toString("base64"),
        contentType: "application/pdf"
      })
      .expect(201);
    await resolve(app, administrator.cookie, resolutionEvidence.id, {
      outcome: "PARTIALLY_ACCEPTED",
      publicDecisionSummary:
        "Resolution evidence was accepted for context, while the fictional source status remains displayed unchanged."
    }).expect(201);

    const entityLink = privateCorrectionSchema.parse(
      (
        await correction(app, requester.cookie, {
          disputedField: "person association",
          propertyRelationshipId: relationshipId,
          requestType: "ENTITY_LINK",
          targetType: "PROPERTY_RELATIONSHIP"
        }).expect(201)
      ).body
    );
    await resolve(app, administrator.cookie, entityLink.id, {
      outcome: "REJECTED",
      publicDecisionSummary:
        "The submitted evidence did not support changing this fictional entity link."
    }).expect(201);

    const context = (
      await request(app.getHttpServer())
        .get(`/api/properties/${propertyId}/correction-context`)
        .expect(200)
    ).body;
    expect(context.underReview).toBe(false);
    expect(context.materialChanges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          summary: expect.stringContaining("Resolution evidence")
        }),
        expect.objectContaining({
          targetLabel: "yearBuilt"
        })
      ])
    );
    expect(JSON.stringify(context)).not.toMatch(
      /private reviewer notes|contentBase64|storageKey|submitter/i
    );
    expect(
      await prisma.auditLog.count({
        where: {
          entityType: "CORRECTION_REQUEST",
          entityId: {
            in: [resolutionEvidence.id, entityLink.id]
          }
        }
      })
    ).toBeGreaterThanOrEqual(4);
  });

  it("exports private corrections and purges correction evidence by retention or account deletion", async () => {
    const expiring = privateCorrectionSchema.parse(
      (
        await correction(app, requester.cookie, {
          disputedField: "yearBuilt",
          propertyId,
          requestType: "FIELD_CORRECTION",
          targetType: "PROPERTY"
        }).expect(201)
      ).body
    );
    const expiringEvidence = (
      await request(app.getHttpServer())
        .post(`/api/corrections/${expiring.id}/evidence`)
        .set("Cookie", requester.cookie)
        .send({
          contentBase64: Buffer.from(
            "%PDF-1.4\nretention evidence\n%%EOF"
          ).toString("base64"),
          contentType: "application/pdf"
        })
        .expect(201)
    ).body as { id: string };
    await prisma.correctionEvidence.update({
      data: { deleteAfter: new Date(Date.now() - 1_000) },
      where: { id: expiringEvidence.id }
    });
    const correctionsService = app.get(CorrectionsService);
    expect((await correctionsService.runEvidenceRetention()).deleted).toBe(1);
    expect((await correctionsService.runEvidenceRetention()).deleted).toBe(0);
    expect(
      await prisma.correctionEvidence.findUniqueOrThrow({
        where: { id: expiringEvidence.id }
      })
    ).toMatchObject({
      byteSize: null,
      contentSha256: null,
      contentType: null,
      deletedAt: expect.any(Date),
      storageKey: null,
      uploadedAt: null
    });

    const disposable = await register(app, "T25 Deletion");
    const disposableCorrection = privateCorrectionSchema.parse(
      (
        await correction(app, disposable.cookie, {
          disputedField: "propertyType",
          propertyId,
          proposedValue: "Fictional revised type",
          requestType: "FIELD_CORRECTION",
          targetType: "PROPERTY"
        }).expect(201)
      ).body
    );
    const disposableEvidence = (
      await request(app.getHttpServer())
        .post(`/api/corrections/${disposableCorrection.id}/evidence`)
        .set("Cookie", disposable.cookie)
        .send({
          contentBase64: Buffer.from(
            "%PDF-1.4\naccount deletion evidence\n%%EOF"
          ).toString("base64"),
          contentType: "application/pdf"
        })
        .expect(201)
    ).body as { id: string };
    const storedBeforeDeletion =
      await prisma.correctionEvidence.findUniqueOrThrow({
        where: { id: disposableEvidence.id }
      });
    expect(storedBeforeDeletion.storageKey).not.toBeNull();
    const storage = app.get(PrivateObjectStorage);
    expect(await storage.read(storedBeforeDeletion.storageKey!)).not.toBeNull();
    const disposableChecklist = tourChecklistSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/properties/${propertyId}/tour-checklist`)
          .set("Cookie", disposable.cookie)
          .expect(200)
      ).body
    );
    const deletionPrivateNote = `DELETE-PRIVATE-TOUR-${suffix}`;
    await request(app.getHttpServer())
      .patch(
        `/api/tour-checklists/${disposableChecklist.id}/items/${disposableChecklist.items[0]!.itemKey}`
      )
      .set("Cookie", disposable.cookie)
      .send({ completed: true, privateNote: deletionPrivateNote })
      .expect(200);

    const accountExport = await request(app.getHttpServer())
      .get("/api/account/export")
      .set("Cookie", disposable.cookie)
      .expect(200);
    expect(
      accountExport.body.privateCorrections.map(
        (item: { id: string }) => item.id
      )
    ).toContain(disposableCorrection.id);
    expect(
      accountExport.body.privateCorrections.find(
        (item: { id: string }) => item.id === disposableCorrection.id
      ).proposedValue
    ).toBe("Fictional revised type");
    expect(JSON.stringify(accountExport.body.privateTourChecklists)).toContain(
      deletionPrivateNote
    );
    expect(JSON.stringify(accountExport.body)).not.toMatch(
      /storageKey|contentSha256|contentBase64/i
    );

    await request(app.getHttpServer())
      .delete("/api/account")
      .set("Cookie", disposable.cookie)
      .expect(200);
    expect(await storage.read(storedBeforeDeletion.storageKey!)).toBeNull();
    expect(
      await prisma.tourChecklist.count({ where: { userId: disposable.id } })
    ).toBe(0);
    expect(
      await prisma.correctionRequest.findUniqueOrThrow({
        where: { id: disposableCorrection.id }
      })
    ).toMatchObject({
      explanation: "Removed after account deletion.",
      proposedValue: null,
      publicUnderReview: false,
      status: "WITHDRAWN"
    });
    expect(
      await prisma.correctionEvidence.findUniqueOrThrow({
        where: { id: disposableEvidence.id }
      })
    ).toMatchObject({
      byteSize: null,
      contentSha256: null,
      contentType: null,
      deletedAt: expect.any(Date),
      storageKey: null,
      uploadedAt: null
    });
  });

  it("verifies profile claims before disputes or responses and protects reviewer identity", async () => {
    await correction(app, representative.cookie, {
      explanation:
        "Attempting a review dispute before a profile claim should be forbidden without revealing the reviewer.",
      requestType: "REVIEW_DISPUTE",
      reviewId,
      targetType: "REVIEW"
    }).expect(403);

    const claim = privateCorrectionSchema.parse(
      (
        await correction(app, representative.cookie, {
          organizationId,
          requestType: "PROFILE_CLAIM",
          targetType: "ORGANIZATION"
        }).expect(201)
      ).body
    );
    await resolve(app, administrator.cookie, claim.id, {
      publicDecisionSummary:
        "The fictional representative claim was verified for response access."
    }).expect(201);

    const dispute = privateCorrectionSchema.parse(
      (
        await correction(app, representative.cookie, {
          requestType: "REVIEW_DISPUTE",
          reviewId,
          targetType: "REVIEW"
        }).expect(201)
      ).body
    );
    await request(app.getHttpServer())
      .post(`/api/admin/corrections/${dispute.id}/review`)
      .set("Cookie", administrator.cookie)
      .send({
        action: "REQUEST_MORE_INFORMATION",
        note: "Additional source-specific information is required for review."
      })
      .expect(201);
    expect(
      (
        await request(app.getHttpServer())
          .get(`/api/reviews/${reviewId}/correction-context`)
          .expect(200)
      ).body.underReview
    ).toBe(true);
    await request(app.getHttpServer())
      .patch(`/api/corrections/${dispute.id}`)
      .set("Cookie", representative.cookie)
      .send({
        explanation:
          "Additional fictional source context is supplied without naming or contacting the reviewer."
      })
      .expect(200);

    const queue = await request(app.getHttpServer())
      .get("/api/admin/corrections")
      .set("Cookie", moderator.cookie)
      .expect(200);
    const serializedQueue = JSON.stringify(queue.body);
    expect(serializedQueue).not.toContain(reviewer.id);
    expect(serializedQueue).not.toContain(reviewer.email);
    expect(serializedQueue).not.toMatch(
      /verificationId|proofType|storageKey|contentSha256/i
    );
    await resolve(app, administrator.cookie, dispute.id, {
      outcome: "REJECTED",
      publicDecisionSummary:
        "The private dispute did not justify changing or removing the published tenant account."
    }).expect(201);
    const notices = await request(app.getHttpServer())
      .get("/api/account/notices")
      .set("Cookie", reviewer.cookie)
      .expect(200);
    expect(notices.body.notices[0].message).toContain(
      "identity and verification details were not shared"
    );
    expect(JSON.stringify(notices.body)).not.toContain(representative.id);
  });

  it("moderates one labeled owner response without changing the tenant account or rating", async () => {
    const submitted = await request(app.getHttpServer())
      .post(`/api/reviews/${reviewId}/responses`)
      .set("Cookie", representative.cookie)
      .send({
        body: "I know the reviewer, and management says the fictional repair was completed."
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/reviews/${reviewId}/responses`)
      .set("Cookie", representative.cookie)
      .send({
        body: "A second response must not create an argument thread beneath the review."
      })
      .expect(409);
    await request(app.getHttpServer())
      .post(`/api/admin/responses/${submitted.body.id}/moderate`)
      .set("Cookie", moderator.cookie)
      .send({
        action: "APPROVE",
        note: "Unsafe identity speculation must not be published unchanged.",
        publicBody: null
      })
      .expect(409);
    await request(app.getHttpServer())
      .post(`/api/admin/responses/${submitted.body.id}/moderate`)
      .set("Cookie", moderator.cookie)
      .send({
        action: "APPROVE_WITH_REDACTIONS",
        note: "Identity speculation was removed before public publication.",
        publicBody:
          "Management reports that the fictional repair was completed and can provide a dated work order."
      })
      .expect(201);

    const publicReviews = publicReviewListSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/properties/${propertyId}/reviews`)
          .expect(200)
      ).body
    );
    const published = publicReviews.reviews.find(
      (review) => review.id === reviewId
    );
    expect(published?.ownerResponse).toMatchObject({
      body: expect.stringContaining("dated work order"),
      label: "Owner or manager response"
    });
    expect(JSON.stringify(published)).not.toMatch(
      /I know the reviewer|authorUserId|claimId|moderation|verificationId/i
    );
    expect(published?.ratings).toEqual([]);
    expect(
      (
        await request(app.getHttpServer())
          .get("/api/account/notices")
          .set("Cookie", reviewer.cookie)
          .expect(200)
      ).body.notices
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ noticeType: "OWNER_RESPONSE_PUBLISHED" })
      ])
    );
  });

  it("generates deterministic plain-language questions with a cited trigger for every rule output", async () => {
    const buildingResponse = beforeYouSignQuestionsResponseSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/properties/${propertyId}/questions`)
          .expect(200)
      ).body
    );
    expect(buildingResponse.ruleVersion).toBe("2026-07-23.1");
    expect(buildingResponse.questions).toEqual(expect.any(Array));

    const response = beforeYouSignQuestionsResponseSchema.parse(
      (
        await request(app.getHttpServer())
          .get(`/api/properties/${propertyId}/questions?unitId=${unit3BId}`)
          .expect(200)
      ).body
    );
    expect(response.ruleVersion).toBe("2026-07-23.1");
    expect(response.questions.map((question) => question.id)).toEqual(
      expect.arrayContaining([
        `active-record-${officialRecordId}`,
        "unknown-record-60000000-0000-4000-8000-000000000003",
        "rent-coverage-70000000-0000-4000-8000-000000000002",
        "reported-rent-70000000-0000-4000-8000-000000000002"
      ])
    );
    for (const item of response.questions) {
      expect(item.triggers.length).toBeGreaterThan(0);
      expect(item.whatItSays).not.toBe("");
      expect(item.mayMean).not.toBe("");
      expect(item.doesNotProve).not.toBe("");
      expect(item.verifyAt.label).not.toBe("");
      expect(item.prompt.toLowerCase()).toMatch(/ask|confirm|verify|open/);
      expect(
        `${item.prompt} ${item.whatItSays} ${item.mayMean}`.toLowerCase()
      ).not.toMatch(/\b(is legal|is illegal|safe|unsafe)\b/);
    }
  });

  it("serves a centrally managed directory with distinct emergency and official resources", async () => {
    const directory = tenantResourceListSchema.parse(
      (await request(app.getHttpServer()).get("/api/resources").expect(200))
        .body
    );
    expect(directory.resources).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          category: "EMERGENCY",
          isEmergency: true,
          name: "Emergency services (911)"
        }),
        expect.objectContaining({
          isOfficial: true,
          slug: "berkeley-rent-board"
        })
      ])
    );
    await request(app.getHttpServer())
      .get("/api/admin/resources")
      .set("Cookie", requester.cookie)
      .expect(403);
    const resource = await request(app.getHttpServer())
      .post("/api/admin/resources")
      .set("Cookie", administrator.cookie)
      .send({
        active: false,
        availabilityNote: "Fictional inactive maintenance test.",
        category: "MEDIATION",
        description:
          "A fictional inactive entry proves administrators can maintain the directory.",
        isEmergency: false,
        isOfficial: false,
        name: "Fictional mediation directory entry",
        phone: null,
        reviewedAt: new Date().toISOString(),
        slug: `fictional-mediation-${suffix}`,
        sortOrder: 9999,
        url: "https://example.invalid/mediation"
      })
      .expect(201);
    expect(resource.body.active).toBe(false);
    expect(
      (
        await request(app.getHttpServer()).get("/api/resources").expect(200)
      ).body.resources.map((item: { id: string }) => item.id)
    ).not.toContain(resource.body.id);
  });

  it("keeps mobile tour notes account-private and outside all public payloads", async () => {
    const checklist = tourChecklistSchema.parse(
      (
        await request(app.getHttpServer())
          .get(
            `/api/properties/${propertyId}/tour-checklist?unitId=${unit3BId}`
          )
          .set("Cookie", requester.cookie)
          .expect(200)
      ).body
    );
    expect(checklist.items.length).toBe(7);
    const privateNote = `PRIVATE-TOUR-NOTE-${suffix}`;
    const updated = tourChecklistSchema.parse(
      (
        await request(app.getHttpServer())
          .patch(
            `/api/tour-checklists/${checklist.id}/items/${checklist.items[0]!.itemKey}`
          )
          .set("Cookie", requester.cookie)
          .send({ completed: true, privateNote })
          .expect(200)
      ).body
    );
    expect(updated.items[0]).toMatchObject({ completed: true, privateNote });
    await request(app.getHttpServer())
      .patch(
        `/api/tour-checklists/${checklist.id}/items/${checklist.items[0]!.itemKey}`
      )
      .set("Cookie", other.cookie)
      .send({ completed: false, privateNote: "Attempted overwrite" })
      .expect(404);
    const publicPayloads = await Promise.all([
      request(app.getHttpServer()).get(`/api/properties/${propertyId}`),
      request(app.getHttpServer()).get(
        `/api/properties/${propertyId}/questions?unitId=${unit3BId}`
      ),
      request(app.getHttpServer()).get(`/api/properties/${propertyId}/reviews`),
      request(app.getHttpServer()).get("/api/resources")
    ]);
    expect(
      JSON.stringify(publicPayloads.map((item) => item.body))
    ).not.toContain(privateNote);
    expect(JSON.stringify(publicPayloads.map((item) => item.body))).not.toMatch(
      /privateNote|tourChecklist/i
    );
  });
});
