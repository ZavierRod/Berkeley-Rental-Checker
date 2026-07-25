import { createHash, randomUUID } from "node:crypto";

import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException
} from "@nestjs/common";

import { Prisma, prisma } from "@repo/db";
import {
  privateCorrectionSchema,
  publicCorrectionContextSchema,
  type AuthenticatedUser,
  type CorrectionCreateInput,
  type CorrectionResolveInput
} from "@repo/types";

import { PrivateObjectStorage } from "../verifications/private-object-storage.js";

const openStatuses = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "NEEDS_INFORMATION"
] as const;
const publicPendingStatuses = ["UNDER_REVIEW", "NEEDS_INFORMATION"] as const;
const correctionEvidenceRetentionMs = 30 * 24 * 60 * 60 * 1_000;

function targetId(input: CorrectionCreateInput) {
  return (input.propertyId ??
    input.officialRecordId ??
    input.rentRecordId ??
    input.propertyRelationshipId ??
    input.organizationId ??
    input.reviewId)!;
}

function correctionNotFound() {
  return new NotFoundException({
    error: {
      code: "CORRECTION_NOT_FOUND",
      message: "The correction request was not found."
    }
  });
}

function magicMatches(contentType: string, content: Buffer) {
  if (contentType === "application/pdf")
    return content.subarray(0, 5).toString() === "%PDF-";
  if (contentType === "image/png")
    return content
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return (
    content[0] === 0xff &&
    content[1] === 0xd8 &&
    content[content.length - 2] === 0xff &&
    content[content.length - 1] === 0xd9
  );
}

const correctionInclude = {
  evidence: { orderBy: { uploadedAt: "asc" as const } },
  resolution: true
};

type CorrectionRow = Prisma.CorrectionRequestGetPayload<{
  include: typeof correctionInclude;
}>;

function privateCorrection(row: CorrectionRow) {
  const id =
    row.propertyId ??
    row.officialRecordId ??
    row.rentRecordId ??
    row.propertyRelationshipId ??
    row.organizationId ??
    row.reviewId;
  if (id === null) throw new Error("Correction target invariant failed.");
  return privateCorrectionSchema.parse({
    createdAt: row.createdAt.toISOString(),
    disputedField: row.disputedField,
    evidence: row.evidence
      .filter((item) => item.deletedAt === null)
      .map((item) => ({
        byteSize: item.byteSize!,
        contentType: item.contentType!,
        id: item.id,
        malwareScanStatus: item.malwareScanStatus,
        uploadedAt: item.uploadedAt!.toISOString()
      })),
    explanation: row.explanation,
    id: row.id,
    proposedValue: row.proposedValue,
    requestType: row.requestType,
    resolution:
      row.resolution === null
        ? null
        : {
            outcome: row.resolution.outcome,
            publicDecisionSummary: row.resolution.publicDecisionSummary
          },
    status: row.status,
    targetId: id,
    targetType: row.targetType,
    updatedAt: row.updatedAt.toISOString()
  });
}

async function audit(
  actorUserId: string | null,
  entityType: string,
  entityId: string,
  action: string,
  beforePayload: Prisma.InputJsonValue | typeof Prisma.JsonNull,
  afterPayload: Prisma.InputJsonValue | typeof Prisma.JsonNull,
  publicSummary?: string
) {
  await prisma.auditLog.create({
    data: {
      action,
      actorUserId,
      afterPayload,
      beforePayload,
      entityId,
      entityType,
      publicSummary
    }
  });
}

@Injectable()
export class CorrectionsService {
  constructor(
    @Inject(PrivateObjectStorage)
    private readonly storage: PrivateObjectStorage
  ) {}

  private async assertTarget(
    actor: AuthenticatedUser,
    input: CorrectionCreateInput
  ) {
    if (input.targetType === "PROPERTY") {
      return (
        (await prisma.property.findUnique({
          select: { id: true },
          where: { id: input.propertyId! }
        })) !== null
      );
    }
    if (input.targetType === "OFFICIAL_RECORD") {
      return (
        (await prisma.officialRecord.findUnique({
          select: { id: true },
          where: { id: input.officialRecordId! }
        })) !== null
      );
    }
    if (input.targetType === "RENT_RECORD") {
      return (
        (await prisma.rentRecord.findUnique({
          select: { id: true },
          where: { id: input.rentRecordId! }
        })) !== null
      );
    }
    if (input.targetType === "PROPERTY_RELATIONSHIP") {
      return (
        (await prisma.propertyRelationship.findUnique({
          select: { id: true },
          where: { id: input.propertyRelationshipId! }
        })) !== null
      );
    }
    if (input.targetType === "ORGANIZATION") {
      const organization = await prisma.organization.findUnique({
        select: { id: true },
        where: { id: input.organizationId! }
      });
      if (organization === null) return false;
      if (input.requestType === "PROFILE_CLAIM") {
        const existing = await prisma.organizationClaim.findUnique({
          where: {
            organizationId_userId: {
              organizationId: organization.id,
              userId: actor.id
            }
          }
        });
        if (existing?.status === "VERIFIED") {
          throw new ConflictException("This profile is already claimed.");
        }
      }
      return true;
    }
    const review = await prisma.review.findFirst({
      select: { id: true, organizationId: true },
      where: {
        id: input.reviewId!,
        publication: { removedAt: null },
        status: "PUBLISHED"
      }
    });
    if (review === null) return false;
    if (input.requestType === "REVIEW_DISPUTE") {
      if (review.organizationId === null) {
        throw new ConflictException(
          "Only a review involving the claimed organization can be disputed."
        );
      }
      const claim = await prisma.organizationClaim.findUnique({
        where: {
          organizationId_userId: {
            organizationId: review.organizationId,
            userId: actor.id
          }
        }
      });
      if (claim?.status !== "VERIFIED") {
        throw new ForbiddenException({
          error: {
            code: "VERIFIED_PROFILE_CLAIM_REQUIRED",
            message:
              "A verified claim for the reviewed organization is required."
          }
        });
      }
    }
    return true;
  }

  async create(actor: AuthenticatedUser, input: CorrectionCreateInput) {
    if (!(await this.assertTarget(actor, input))) throw correctionNotFound();
    const row = await prisma.correctionRequest.create({
      data: {
        disputedField: input.disputedField,
        explanation: input.explanation,
        officialRecordId: input.officialRecordId,
        organizationId: input.organizationId,
        propertyId: input.propertyId,
        propertyRelationshipId: input.propertyRelationshipId,
        proposedValue:
          input.proposedValue === null
            ? Prisma.JsonNull
            : (input.proposedValue as Prisma.InputJsonValue),
        rentRecordId: input.rentRecordId,
        requestType: input.requestType,
        reviewId: input.reviewId,
        submitterUserId: actor.id,
        targetType: input.targetType
      },
      include: correctionInclude
    });
    await audit(
      actor.id,
      "CORRECTION_REQUEST",
      row.id,
      "SUBMITTED",
      Prisma.JsonNull,
      {
        requestType: row.requestType,
        status: row.status,
        targetId: targetId(input),
        targetType: row.targetType
      }
    );
    return privateCorrection(row);
  }

  async mine(userId: string) {
    const rows = await prisma.correctionRequest.findMany({
      include: correctionInclude,
      orderBy: { createdAt: "desc" },
      where: { submitterUserId: userId }
    });
    return { corrections: rows.map(privateCorrection) };
  }

  async supplement(
    actor: AuthenticatedUser,
    correctionId: string,
    explanation: string
  ) {
    const row = await prisma.correctionRequest.findFirst({
      include: correctionInclude,
      where: { id: correctionId, submitterUserId: actor.id }
    });
    if (row === null) throw correctionNotFound();
    if (row.status !== "NEEDS_INFORMATION") {
      throw new ConflictException("More information was not requested.");
    }
    const updated = await prisma.correctionRequest.update({
      data: {
        explanation: `${row.explanation}\n\nAdditional information:\n${explanation}`,
        publicUnderReview: true,
        status: "UNDER_REVIEW"
      },
      include: correctionInclude,
      where: { id: row.id }
    });
    await audit(
      actor.id,
      "CORRECTION_REQUEST",
      row.id,
      "INFORMATION_SUPPLIED",
      { status: row.status },
      { status: updated.status }
    );
    return privateCorrection(updated);
  }

  async uploadEvidence(
    actor: AuthenticatedUser,
    correctionId: string,
    contentType: string,
    contentBase64: string
  ) {
    const correction = await prisma.correctionRequest.findFirst({
      select: { id: true, status: true },
      where: { id: correctionId, submitterUserId: actor.id }
    });
    if (correction === null) throw correctionNotFound();
    if (
      !openStatuses.includes(correction.status as (typeof openStatuses)[number])
    )
      throw new ConflictException(
        "This correction no longer accepts evidence."
      );
    const content = Buffer.from(contentBase64, "base64");
    if (
      content.length < 1 ||
      content.length > 5 * 1024 * 1024 ||
      content.toString("base64").replace(/=+$/, "") !==
        contentBase64.replace(/=+$/, "") ||
      !magicMatches(contentType, content)
    ) {
      throw new UnprocessableEntityException({
        error: {
          code: "INVALID_PRIVATE_EVIDENCE",
          message:
            "Evidence must be a valid PDF, JPEG, or PNG no larger than 5 MiB."
        }
      });
    }
    const storageKey = `corrections/${correction.id}/${randomUUID()}`;
    await this.storage.put(storageKey, content);
    try {
      const evidence = await prisma.correctionEvidence.create({
        data: {
          byteSize: content.length,
          contentSha256: createHash("sha256").update(content).digest("hex"),
          contentType,
          correctionId,
          deleteAfter: new Date(Date.now() + correctionEvidenceRetentionMs),
          storageKey,
          accessEvents: {
            create: {
              action: "UPLOADED",
              actorUserId: actor.id,
              reason: "Submitted supporting correction evidence"
            }
          }
        }
      });
      await audit(
        actor.id,
        "CORRECTION_EVIDENCE",
        evidence.id,
        "UPLOADED",
        Prisma.JsonNull,
        {
          byteSize: evidence.byteSize,
          contentType: evidence.contentType,
          correctionId
        }
      );
      return {
        byteSize: evidence.byteSize,
        contentType: evidence.contentType,
        id: evidence.id,
        malwareScanStatus: evidence.malwareScanStatus,
        uploadedAt: evidence.uploadedAt!.toISOString()
      };
    } catch (error) {
      await this.storage.delete(storageKey);
      throw error;
    }
  }

  async evidence(actor: AuthenticatedUser, evidenceId: string, reason: string) {
    const evidence = await prisma.correctionEvidence.findUnique({
      include: { correction: true },
      where: { id: evidenceId }
    });
    if (evidence === null || evidence.deletedAt !== null)
      throw correctionNotFound();
    if (
      actor.role === "USER" &&
      evidence.correction.submitterUserId !== actor.id
    ) {
      throw correctionNotFound();
    }
    if (evidence.malwareScanStatus !== "CLEAN") {
      throw new ConflictException({
        error: {
          code: "PRIVATE_EVIDENCE_UNAVAILABLE",
          message: "Private evidence is unavailable until its scan is clean."
        }
      });
    }
    if (evidence.storageKey === null) throw correctionNotFound();
    const content = await this.storage.read(evidence.storageKey);
    if (content === null) throw correctionNotFound();
    await prisma.correctionEvidenceAccessEvent.create({
      data: {
        action: "CONTENT_ACCESSED",
        actorUserId: actor.id,
        evidenceId,
        reason
      }
    });
    return {
      contentBase64: content.toString("base64"),
      contentType: evidence.contentType
    };
  }

  async updateEvidenceScan(
    actorUserId: string,
    evidenceId: string,
    result: "CLEAN" | "REJECTED"
  ) {
    const evidence = await prisma.correctionEvidence.findFirst({
      where: {
        deletedAt: null,
        id: evidenceId,
        malwareScanStatus: "PENDING"
      }
    });
    if (evidence === null || evidence.storageKey === null)
      throw correctionNotFound();
    if (result === "REJECTED") {
      await this.storage.delete(evidence.storageKey);
      return prisma.correctionEvidence.update({
        data: {
          accessEvents: {
            createMany: {
              data: [
                {
                  action: "SCAN_UPDATED",
                  actorUserId,
                  reason: "Authorized malware scan rejected correction evidence"
                },
                {
                  action: "DELETED",
                  actorUserId,
                  reason: "Malware-rejected correction evidence deleted"
                }
              ]
            }
          },
          byteSize: null,
          contentSha256: null,
          contentType: null,
          deletedAt: new Date(),
          malwareScanStatus: "REJECTED",
          storageKey: null,
          uploadedAt: null
        },
        where: { id: evidence.id }
      });
    }
    const updated = await prisma.correctionEvidence.update({
      data: {
        accessEvents: {
          create: {
            action: "SCAN_UPDATED",
            actorUserId,
            reason: "Authorized malware scan marked correction evidence clean"
          }
        },
        malwareScanStatus: "CLEAN"
      },
      where: { id: evidence.id }
    });
    return {
      id: updated.id,
      malwareScanStatus: updated.malwareScanStatus
    };
  }

  async runEvidenceRetention(now = new Date()) {
    const candidates = await prisma.correctionEvidence.findMany({
      select: { id: true, storageKey: true },
      where: { deleteAfter: { lte: now }, deletedAt: null }
    });
    let deleted = 0;
    for (const evidence of candidates) {
      if (evidence.storageKey !== null) {
        await this.storage.delete(evidence.storageKey);
      }
      const result = await prisma.correctionEvidence.updateMany({
        data: {
          byteSize: null,
          contentSha256: null,
          contentType: null,
          deletedAt: now,
          storageKey: null,
          uploadedAt: null
        },
        where: { deletedAt: null, id: evidence.id }
      });
      deleted += result.count;
    }
    return { deleted, evaluatedAt: now.toISOString() };
  }

  async deleteEvidenceForUser(userId: string, now = new Date()) {
    const evidenceRows = await prisma.correctionEvidence.findMany({
      select: { id: true, storageKey: true },
      where: {
        correction: { submitterUserId: userId },
        deletedAt: null
      }
    });
    for (const evidence of evidenceRows) {
      if (evidence.storageKey !== null) {
        await this.storage.delete(evidence.storageKey);
      }
      await prisma.correctionEvidence.updateMany({
        data: {
          byteSize: null,
          contentSha256: null,
          contentType: null,
          deletedAt: now,
          storageKey: null,
          uploadedAt: null
        },
        where: { deletedAt: null, id: evidence.id }
      });
    }
    return evidenceRows.length;
  }

  async minimizeForDeletedUser(userId: string) {
    const privatePlaceholder = "Removed after account deletion.";
    const [withdrawn, minimized] = await prisma.$transaction([
      prisma.correctionRequest.updateMany({
        data: {
          explanation: privatePlaceholder,
          proposedValue: Prisma.JsonNull,
          publicUnderReview: false,
          resolvedAt: null,
          status: "WITHDRAWN"
        },
        where: {
          status: { in: [...openStatuses] },
          submitterUserId: userId
        }
      }),
      prisma.correctionRequest.updateMany({
        data: {
          explanation: privatePlaceholder,
          proposedValue: Prisma.JsonNull
        },
        where: {
          status: { notIn: [...openStatuses] },
          submitterUserId: userId
        }
      })
    ]);
    return withdrawn.count + minimized.count;
  }

  async queue() {
    const rows = await prisma.correctionRequest.findMany({
      include: {
        ...correctionInclude,
        organization: { select: { displayName: true } },
        property: { select: { displayAddress: true } },
        review: {
          select: {
            id: true,
            organizationId: true,
            publication: { select: { publicPayload: true } }
          }
        }
      },
      orderBy: { submittedAt: "asc" },
      where: { status: { in: [...openStatuses] } }
    });
    return {
      corrections: rows.map((row) => ({
        ...privateCorrection(row),
        proposedValue: row.proposedValue,
        publicReview: row.review?.publication?.publicPayload ?? null,
        targetLabel:
          row.property?.displayAddress ??
          row.organization?.displayName ??
          `${row.targetType} ${(
            row.officialRecordId ??
            row.rentRecordId ??
            row.propertyRelationshipId ??
            row.reviewId
          )?.slice(0, 8)}`
      }))
    };
  }

  async review(
    actor: AuthenticatedUser,
    correctionId: string,
    action: "START_REVIEW" | "REQUEST_MORE_INFORMATION",
    note: string
  ) {
    const row = await prisma.correctionRequest.findUnique({
      where: { id: correctionId }
    });
    if (row === null) throw correctionNotFound();
    await this.assertNoConflict(actor, row);
    if (!openStatuses.includes(row.status as (typeof openStatuses)[number])) {
      throw new ConflictException("This correction is already resolved.");
    }
    const status =
      action === "START_REVIEW" ? "UNDER_REVIEW" : "NEEDS_INFORMATION";
    const updated = await prisma.correctionRequest.update({
      data: { publicUnderReview: true, status },
      include: correctionInclude,
      where: { id: row.id }
    });
    await audit(
      actor.id,
      "CORRECTION_REQUEST",
      row.id,
      action,
      { status: row.status },
      { note, status },
      "The submitted correction is under review."
    );
    return privateCorrection(updated);
  }

  private async assertNoConflict(
    actor: AuthenticatedUser,
    row: {
      organizationId: string | null;
      reviewId: string | null;
      submitterUserId: string;
    }
  ) {
    if (row.submitterUserId === actor.id) {
      throw new ForbiddenException({
        error: {
          code: "CONFLICT_OF_INTEREST",
          message: "A submitter cannot review their own request."
        }
      });
    }
    let organizationId = row.organizationId;
    if (organizationId === null && row.reviewId !== null) {
      organizationId =
        (
          await prisma.review.findUnique({
            select: { organizationId: true },
            where: { id: row.reviewId }
          })
        )?.organizationId ?? null;
    }
    if (organizationId !== null) {
      const claim = await prisma.organizationClaim.findUnique({
        where: {
          organizationId_userId: { organizationId, userId: actor.id }
        }
      });
      if (claim?.status === "VERIFIED") {
        throw new ForbiddenException({
          error: {
            code: "CONFLICT_OF_INTEREST",
            message: "A verified representative cannot resolve this request."
          }
        });
      }
    }
  }

  async resolve(
    actor: AuthenticatedUser,
    correctionId: string,
    input: CorrectionResolveInput
  ) {
    const row = await prisma.correctionRequest.findUnique({
      include: {
        officialRecord: { select: { propertyId: true } },
        propertyRelationship: true,
        rentRecord: { select: { unit: { select: { propertyId: true } } } },
        review: {
          select: { organizationId: true, propertyId: true, userId: true }
        }
      },
      where: { id: correctionId }
    });
    if (row === null) throw correctionNotFound();
    await this.assertNoConflict(actor, row);
    if (!openStatuses.includes(row.status as (typeof openStatuses)[number])) {
      throw new ConflictException("This correction is already resolved.");
    }
    if (
      row.requestType === "ENTITY_LINK" &&
      input.outcome !== "REJECTED" &&
      input.relationshipReviewState === null
    ) {
      throw new UnprocessableEntityException(
        "An accepted entity-link correction requires the reviewed relationship state."
      );
    }
    const status =
      input.outcome === "ACCEPTED"
        ? "ACCEPTED"
        : input.outcome === "PARTIALLY_ACCEPTED"
          ? "PARTIALLY_ACCEPTED"
          : "REJECTED";
    const accepted = status !== "REJECTED";
    const now = new Date();
    const propertyId =
      row.propertyId ??
      row.officialRecord?.propertyId ??
      row.rentRecord?.unit.propertyId ??
      row.propertyRelationship?.propertyId ??
      row.review?.propertyId ??
      null;
    const organizationId =
      row.organizationId ??
      row.propertyRelationship?.organizationId ??
      row.review?.organizationId ??
      null;
    await prisma.$transaction(async (transaction) => {
      await transaction.correctionRequest.update({
        data: {
          publicUnderReview: false,
          resolvedAt: now,
          status
        },
        where: { id: row.id }
      });
      await transaction.correctionResolution.create({
        data: {
          appliedValue:
            input.appliedValue === null
              ? Prisma.JsonNull
              : (input.appliedValue as Prisma.InputJsonValue),
          correctionId: row.id,
          outcome: input.outcome,
          privateNotes: input.privateNotes,
          publicDecisionSummary: input.publicDecisionSummary,
          resolverUserId: actor.id
        }
      });
      if (accepted) {
        await transaction.publicMaterialChange.create({
          data: {
            correctionId: row.id,
            organizationId,
            propertyId,
            reviewId: row.reviewId,
            summary: input.publicDecisionSummary,
            targetLabel:
              row.disputedField ??
              row.requestType.replaceAll("_", " ").toLowerCase()
          }
        });
      }
      if (row.requestType === "PROFILE_CLAIM" && accepted) {
        await transaction.organizationClaim.create({
          data: {
            correctionId: row.id,
            organizationId: row.organizationId!,
            userId: row.submitterUserId
          }
        });
      }
      if (
        row.requestType === "ENTITY_LINK" &&
        accepted &&
        row.propertyRelationship !== null
      ) {
        const previousState = row.propertyRelationship.reviewState;
        const newState = input.relationshipReviewState!;
        await transaction.propertyRelationship.update({
          data: {
            reviewState: newState,
            reviewedAt: now,
            reviewer: `user:${actor.id}`,
            reviewNotes: input.publicDecisionSummary
          },
          where: { id: row.propertyRelationship.id }
        });
        await transaction.relationshipAuditEvent.create({
          data: {
            action: "UPDATED",
            actor: `user:${actor.id}`,
            newState,
            notes: input.publicDecisionSummary,
            previousState,
            propertyRelationshipId: row.propertyRelationship.id,
            snapshot: {
              correctionId: row.id,
              newState,
              previousState
            }
          }
        });
      }
      if (row.requestType === "REVIEW_DISPUTE" && row.review !== null) {
        await transaction.userNotice.create({
          data: {
            correctionId: row.id,
            message:
              status === "REJECTED"
                ? "A private dispute involving your published review was reviewed and did not produce a public material change. Your identity and verification details were not shared."
                : "A private dispute involving your published review produced a public material-change entry. Your identity, verification details, and the responder's private evidence remain private.",
            noticeType: "REVIEW_DISPUTE_RESOLVED",
            userId: row.review.userId
          }
        });
      }
      await transaction.auditLog.create({
        data: {
          action: `RESOLVED_${status}`,
          actorUserId: actor.id,
          afterPayload: {
            appliedValue: input.appliedValue,
            status
          } as Prisma.InputJsonObject,
          beforePayload: {
            status: row.status,
            targetType: row.targetType
          },
          entityId: row.id,
          entityType: "CORRECTION_REQUEST",
          publicSummary: input.publicDecisionSummary
        }
      });
    });
    const updated = await prisma.correctionRequest.findUniqueOrThrow({
      include: correctionInclude,
      where: { id: row.id }
    });
    return privateCorrection(updated);
  }

  async notices(userId: string) {
    const rows = await prisma.userNotice.findMany({
      orderBy: { createdAt: "desc" },
      where: { userId }
    });
    return {
      notices: rows.map((notice) => ({
        createdAt: notice.createdAt.toISOString(),
        id: notice.id,
        message: notice.message,
        noticeType: notice.noticeType,
        readAt: notice.readAt?.toISOString() ?? null
      }))
    };
  }

  async readNotice(userId: string, noticeId: string) {
    const result = await prisma.userNotice.updateMany({
      data: { readAt: new Date() },
      where: { id: noticeId, userId }
    });
    if (result.count === 0) throw correctionNotFound();
    return { read: true };
  }

  async publicContext(scope: {
    organizationId?: string;
    propertyId?: string;
    reviewId?: string;
  }) {
    const correctionWhere: Prisma.CorrectionRequestWhereInput =
      scope.organizationId
        ? {
            OR: [
              { organizationId: scope.organizationId },
              {
                propertyRelationship: {
                  organizationId: scope.organizationId
                }
              },
              { review: { organizationId: scope.organizationId } }
            ]
          }
        : scope.propertyId
          ? {
              OR: [
                { propertyId: scope.propertyId },
                { officialRecord: { propertyId: scope.propertyId } },
                { rentRecord: { unit: { propertyId: scope.propertyId } } },
                {
                  propertyRelationship: { propertyId: scope.propertyId }
                },
                { review: { propertyId: scope.propertyId } }
              ]
            }
          : { reviewId: scope.reviewId };
    const materialWhere: Prisma.PublicMaterialChangeWhereInput =
      scope.organizationId
        ? { organizationId: scope.organizationId }
        : scope.propertyId
          ? { propertyId: scope.propertyId }
          : { reviewId: scope.reviewId };
    const [pending, changes] = await Promise.all([
      prisma.correctionRequest.count({
        where: {
          ...correctionWhere,
          publicUnderReview: true,
          status: { in: [...publicPendingStatuses] }
        }
      }),
      prisma.publicMaterialChange.findMany({
        orderBy: { effectiveAt: "desc" },
        where: materialWhere
      })
    ]);
    return publicCorrectionContextSchema.parse({
      materialChanges: changes.map((change) => ({
        effectiveAt: change.effectiveAt.toISOString(),
        id: change.id,
        summary: change.summary,
        targetLabel: change.targetLabel
      })),
      underReview: pending > 0,
      underReviewCount: pending
    });
  }
}
