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
  privateReviewSchema,
  publicVerifiedReviewSchema,
  type AuthenticatedUser,
  type ModerationInput
} from "@repo/types";

import { VerificationsService } from "../verifications/verifications.service.js";

const seriousPatterns: Array<[string, RegExp]> = [
  ["CRIMINAL_OR_FRAUD", /\b(crime|criminal|fraud|theft|stole|illegal)\b/i],
  [
    "DISCRIMINATION_OR_THREAT",
    /\b(discriminat|harass|retaliat|violence|threat)\w*\b/i
  ],
  [
    "MEDICAL_OR_INJURY",
    /\b(injury|injured|illness|diagnos|medical|poison|caused.*sick)\b/i
  ],
  ["HIGHLY_SENSITIVE", /\b(minor|immigration status)\b/i]
];
const piiPatterns: Array<[string, RegExp]> = [
  ["EMAIL", /\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/],
  ["PHONE", /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/],
  ["URL", /\bhttps?:\/\/\S+/i]
];

export function reviewTextSafetyFlags(comments: Array<string | null>) {
  const text = comments.filter(Boolean).join("\n");
  return {
    pii: piiPatterns
      .filter(([, pattern]) => pattern.test(text))
      .map(([name]) => name),
    serious: seriousPatterns
      .filter(([, pattern]) => pattern.test(text))
      .map(([name]) => name)
  };
}

const queueInclude = {
  details: { orderBy: { createdAt: "asc" as const } },
  moderationActions: { orderBy: { createdAt: "asc" as const } },
  organization: true,
  property: true,
  ratings: { orderBy: { dimension: "asc" as const } },
  unit: true,
  verifications: { orderBy: { createdAt: "desc" as const } }
};

function publicPayload(
  review: Prisma.ReviewGetPayload<{ include: typeof queueInclude }>,
  redactions: ModerationInput["redactions"],
  publishedAt: Date
) {
  const replacements = new Map(
    redactions.map((redaction) => [redaction.detailId, redaction.replacement])
  );
  return publicVerifiedReviewSchema.parse({
    anonymousDisplayName: review.anonymousDisplayName,
    details: review.details.map((detail) => ({
      category: detail.category,
      comment: replacements.has(detail.id)
        ? replacements.get(detail.id)
        : detail.comment,
      eventOccurred: detail.eventOccurred,
      eventScope: detail.eventScope,
      frequency: detail.frequency,
      question: detail.question,
      recurred: detail.recurred,
      reportedToManagement: detail.reportedToManagement,
      resolution: detail.resolution,
      responseSpeed: detail.responseSpeed
    })),
    hideUnitPublicly: review.hideUnitPublicly,
    id: review.id,
    organization:
      review.organization === null
        ? null
        : {
            id: review.organization.id,
            name: review.organization.displayName,
            role: review.organizationRole
          },
    property: {
      address: review.property.displayAddress,
      id: review.property.id
    },
    publicTenancyPeriod: {
      endYear: review.tenancyEndMonth?.getUTCFullYear() ?? null,
      startYear: review.tenancyStartMonth.getUTCFullYear()
    },
    publishedAt: publishedAt.toISOString(),
    ratings: review.ratings.map(({ dimension, value }) => ({
      dimension,
      value
    })),
    scope: review.scope,
    tenantStatus: review.tenantStatus,
    unit:
      review.hideUnitPublicly || review.unit === null
        ? null
        : { id: review.unit.id, label: review.unit.unitLabel },
    unitType: review.unitType,
    verificationLabel: "Tenancy verified; claims moderated"
  });
}

function notFound() {
  return new NotFoundException({
    error: { code: "REVIEW_NOT_FOUND", message: "The review was not found." }
  });
}

@Injectable()
export class ModerationService {
  constructor(
    @Inject(VerificationsService)
    private readonly verifications: VerificationsService
  ) {}

  async queue() {
    const reviews = await prisma.review.findMany({
      include: queueInclude,
      orderBy: { submittedAt: "asc" },
      where: {
        status: {
          in: ["PENDING_VERIFICATION", "PENDING_MODERATION", "ESCALATED"]
        }
      }
    });
    return {
      reviews: reviews.map((review) => ({
        ...privateReviewSchema.parse({
          ...review,
          createdAt: review.createdAt.toISOString(),
          details: review.details.map((detail) => ({
            category: detail.category,
            comment: detail.comment,
            eventOccurred: detail.eventOccurred,
            eventScope: detail.eventScope,
            frequency: detail.frequency,
            id: detail.id,
            question: detail.question,
            recurred: detail.recurred,
            reportedToManagement: detail.reportedToManagement,
            resolution: detail.resolution,
            responseSpeed: detail.responseSpeed
          })),
          organization:
            review.organization === null
              ? null
              : {
                  id: review.organization.id,
                  name: review.organization.displayName,
                  role: review.organizationRole
                },
          property: {
            address: review.property.displayAddress,
            id: review.property.id
          },
          ratings: review.ratings.map(({ dimension, value }) => ({
            dimension,
            value
          })),
          submittedAt: review.submittedAt?.toISOString() ?? null,
          tenancyEndMonth:
            review.tenancyEndMonth?.toISOString().slice(0, 7) ?? null,
          tenancyStartMonth: review.tenancyStartMonth.toISOString().slice(0, 7),
          unit:
            review.unit === null
              ? null
              : { id: review.unit.id, label: review.unit.unitLabel },
          updatedAt: review.updatedAt.toISOString()
        }),
        moderationHistory: review.moderationActions.map((event) => ({
          action: event.action,
          actorUserId: event.actorUserId,
          createdAt: event.createdAt.toISOString(),
          newStatus: event.newStatus,
          note: event.note,
          previousStatus: event.previousStatus,
          redactions: event.redactions,
          seriousFlags: event.seriousFlags
        })),
        safetyFlags: reviewTextSafetyFlags(
          review.details.map((detail) => detail.comment)
        ),
        verifications: review.verifications.map((verification) => ({
          decision: verification.decision,
          id: verification.id,
          malwareScanStatus: verification.malwareScanStatus,
          status: verification.status
        }))
      }))
    };
  }

  async act(
    actor: AuthenticatedUser,
    reviewId: string,
    input: ModerationInput
  ) {
    const review = await prisma.review.findUnique({
      include: queueInclude,
      where: { id: reviewId }
    });
    if (review === null) throw notFound();
    const previousStatus = review.status;
    let newStatus = previousStatus;
    const safetyFlags = reviewTextSafetyFlags(
      review.details.map((detail) => detail.comment)
    );
    let payload: ReturnType<typeof publicPayload> | null = null;

    if (
      input.action === "ACCEPT_VERIFICATION" ||
      input.action === "REJECT_VERIFICATION"
    ) {
      if (input.verificationId === null) {
        throw new UnprocessableEntityException({
          error: {
            code: "VERIFICATION_REQUIRED",
            message: "Select a clean tenancy verification."
          }
        });
      }
      await this.verifications.decideTenancy(
        actor.id,
        reviewId,
        input.verificationId,
        input.action === "ACCEPT_VERIFICATION" ? "ACCEPTED" : "REJECTED"
      );
      newStatus =
        input.action === "ACCEPT_VERIFICATION"
          ? "PENDING_MODERATION"
          : "CHANGES_REQUESTED";
    } else if (input.action === "ESCALATE") {
      if (previousStatus !== "PENDING_MODERATION") {
        throw new ConflictException("Only pending reviews can be escalated.");
      }
      newStatus = "ESCALATED";
    } else if (input.action === "REQUEST_CHANGES") {
      newStatus = "CHANGES_REQUESTED";
    } else if (input.action === "REJECT") {
      newStatus = "REJECTED";
    } else if (input.action === "REMOVE") {
      if (previousStatus !== "PUBLISHED") {
        throw new ConflictException("Only a published review can be removed.");
      }
      newStatus = "REMOVED";
    } else {
      const accepted = review.verifications.some(
        (verification) => verification.decision === "ACCEPTED"
      );
      if (!accepted) {
        throw new ConflictException({
          error: {
            code: "TENANCY_NOT_ACCEPTED",
            message:
              "Accepted tenancy verification is required before publication."
          }
        });
      }
      if (
        previousStatus !== "PENDING_MODERATION" &&
        previousStatus !== "ESCALATED"
      ) {
        throw new ConflictException({
          error: {
            code: "REVIEW_NOT_APPROVABLE",
            message:
              "Only pending moderation or escalated reviews can be approved."
          }
        });
      }
      if (safetyFlags.serious.length > 0 && previousStatus !== "ESCALATED") {
        throw new ConflictException({
          error: {
            code: "SERIOUS_CLAIM_REQUIRES_ESCALATION",
            message: "Serious claims require escalation before publication."
          }
        });
      }
      if (previousStatus === "ESCALATED" && actor.role !== "ADMINISTRATOR") {
        throw new ForbiddenException({
          error: {
            code: "SENIOR_REVIEW_REQUIRED",
            message: "An administrator must resolve an escalated review."
          }
        });
      }
      if (
        input.action === "APPROVE" &&
        (safetyFlags.pii.length > 0 ||
          safetyFlags.serious.length > 0 ||
          input.redactions.length > 0)
      ) {
        throw new ConflictException({
          error: {
            code: "REDACTION_REQUIRED",
            message: "Flagged public text must be safely redacted."
          }
        });
      }
      if (
        input.action === "APPROVE_WITH_REDACTIONS" &&
        input.redactions.length === 0
      ) {
        throw new UnprocessableEntityException({
          error: {
            code: "REDACTION_REQUIRED",
            message: "Provide at least one explicit public-text redaction."
          }
        });
      }
      const detailIds = new Set(review.details.map((detail) => detail.id));
      if (input.redactions.some(({ detailId }) => !detailIds.has(detailId))) {
        throw new UnprocessableEntityException("Invalid redaction target.");
      }
      const now = new Date();
      payload = publicPayload(review, input.redactions, now);
      const postRedactionFlags = reviewTextSafetyFlags(
        payload.details.map((detail) => detail.comment)
      );
      if (
        postRedactionFlags.pii.length > 0 ||
        postRedactionFlags.serious.length > 0
      ) {
        throw new ConflictException({
          error: {
            code: "UNSAFE_PUBLIC_TEXT",
            message: "The proposed public text still contains safety flags."
          }
        });
      }
      newStatus = "PUBLISHED";
    }

    const now = new Date();
    await prisma.$transaction(async (transaction) => {
      if (newStatus === "REMOVED") {
        await transaction.reviewPublication.update({
          data: { removedAt: now },
          where: { reviewId }
        });
      }
      await transaction.review.update({
        data: {
          publishedAt: newStatus === "PUBLISHED" ? now : review.publishedAt,
          status: newStatus
        },
        where: { id: reviewId }
      });
      if (payload !== null) {
        await transaction.reviewPublication.upsert({
          create: {
            anonymousDisplayName: review.anonymousDisplayName,
            hideUnitPublicly: review.hideUnitPublicly,
            publicPayload: payload as unknown as Prisma.InputJsonValue,
            publishedAt: now,
            reviewId
          },
          update: {
            anonymousDisplayName: review.anonymousDisplayName,
            hideUnitPublicly: review.hideUnitPublicly,
            publicPayload: payload as unknown as Prisma.InputJsonValue,
            publishedAt: now,
            removedAt: null,
            version: { increment: 1 }
          },
          where: { reviewId }
        });
      }
      await transaction.reviewModerationAction.create({
        data: {
          action: input.action,
          actorUserId: actor.id,
          newStatus,
          note: input.note,
          previousStatus,
          redactions:
            input.redactions.length === 0
              ? Prisma.JsonNull
              : (input.redactions as unknown as Prisma.InputJsonValue),
          reviewId,
          seriousFlags: safetyFlags as unknown as Prisma.InputJsonValue
        }
      });
    });
    return { reviewId, status: newStatus };
  }
}
