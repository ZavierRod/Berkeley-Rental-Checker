import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from "@nestjs/common";

import { Prisma, prisma } from "@repo/db";
import type { AuthenticatedUser } from "@repo/types";

import { reviewTextSafetyFlags } from "../moderation/moderation.service.js";

const responseOnlyUnsafePatterns = [
  /\b(?:I know|identify|contact|track down|real name|student name)\b/i,
  /\b(?:home address|social media|employer|class schedule)\b/i,
  /\b(?:idiot|moron|liar|hate speech)\b/i
];

function unsafe(body: string) {
  const sharedFlags = reviewTextSafetyFlags([body]);
  return (
    sharedFlags.pii.length > 0 ||
    sharedFlags.serious.length > 0 ||
    responseOnlyUnsafePatterns.some((pattern) => pattern.test(body))
  );
}

function notFound() {
  return new NotFoundException("Owner or manager response not found.");
}

@Injectable()
export class OwnerResponsesService {
  async create(actor: AuthenticatedUser, reviewId: string, body: string) {
    const review = await prisma.review.findFirst({
      select: { id: true, organizationId: true },
      where: {
        id: reviewId,
        organizationId: { not: null },
        publication: { removedAt: null },
        status: "PUBLISHED"
      }
    });
    if (review?.organizationId === null || review === null) throw notFound();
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
            "A verified claim for this organization is required to respond."
        }
      });
    }
    const existing = await prisma.ownerResponse.findUnique({
      where: {
        reviewId_organizationId: {
          organizationId: review.organizationId,
          reviewId
        }
      }
    });
    if (existing !== null) {
      throw new ConflictException(
        "Only one owner or manager response is permitted for this review."
      );
    }
    const response = await prisma.ownerResponse.create({
      data: {
        authorUserId: actor.id,
        body,
        claimId: claim.id,
        organizationId: review.organizationId,
        reviewId
      }
    });
    await prisma.auditLog.create({
      data: {
        action: "SUBMITTED",
        actorUserId: actor.id,
        afterPayload: {
          organizationId: response.organizationId,
          status: response.status
        },
        beforePayload: Prisma.JsonNull,
        entityId: response.id,
        entityType: "OWNER_RESPONSE"
      }
    });
    return { id: response.id, status: response.status };
  }

  async update(actor: AuthenticatedUser, responseId: string, body: string) {
    const response = await prisma.ownerResponse.findFirst({
      where: { authorUserId: actor.id, id: responseId }
    });
    if (response === null) throw notFound();
    if (response.status !== "CHANGES_REQUESTED") {
      throw new ConflictException("Changes were not requested.");
    }
    const updated = await prisma.ownerResponse.update({
      data: {
        body,
        publicBody: null,
        status: "PENDING_MODERATION",
        submittedAt: new Date()
      },
      where: { id: response.id }
    });
    await prisma.auditLog.create({
      data: {
        action: "RESUBMITTED",
        actorUserId: actor.id,
        afterPayload: { status: updated.status },
        beforePayload: { status: response.status },
        entityId: response.id,
        entityType: "OWNER_RESPONSE"
      }
    });
    return { id: updated.id, status: updated.status };
  }

  async queue() {
    const responses = await prisma.ownerResponse.findMany({
      include: {
        moderationEvents: { orderBy: { createdAt: "asc" } },
        organization: { select: { displayName: true } },
        review: {
          select: { publication: { select: { publicPayload: true } } }
        }
      },
      orderBy: { submittedAt: "asc" },
      where: {
        status: { in: ["PENDING_MODERATION", "CHANGES_REQUESTED"] }
      }
    });
    return {
      responses: responses.map((response) => ({
        body: response.body,
        history: response.moderationEvents,
        id: response.id,
        organizationName: response.organization.displayName,
        publicReview: response.review.publication?.publicPayload ?? null,
        status: response.status
      }))
    };
  }

  async moderate(
    actor: AuthenticatedUser,
    responseId: string,
    input: {
      action:
        | "APPROVE"
        | "APPROVE_WITH_REDACTIONS"
        | "REQUEST_CHANGES"
        | "REJECT"
        | "REMOVE";
      note: string;
      publicBody: string | null;
    }
  ) {
    const response = await prisma.ownerResponse.findUnique({
      include: { review: { select: { userId: true } } },
      where: { id: responseId }
    });
    if (response === null) throw notFound();
    if (response.authorUserId === actor.id) {
      throw new ForbiddenException({
        error: {
          code: "CONFLICT_OF_INTEREST",
          message: "A responder cannot moderate their own response."
        }
      });
    }
    let newStatus = response.status;
    let publicBody: string | null = null;
    if (input.action === "REMOVE") {
      if (response.status !== "PUBLISHED")
        throw new ConflictException(
          "Only a published response can be removed."
        );
      newStatus = "REMOVED";
    } else if (input.action === "REQUEST_CHANGES") {
      newStatus = "CHANGES_REQUESTED";
    } else if (input.action === "REJECT") {
      newStatus = "REJECTED";
    } else {
      if (response.status !== "PENDING_MODERATION") {
        throw new ConflictException("Only pending responses can be approved.");
      }
      if (input.action === "APPROVE") {
        if (unsafe(response.body))
          throw new ConflictException(
            "Flagged response text must be redacted or rejected."
          );
        publicBody = response.body;
      } else {
        if (input.publicBody === null || unsafe(input.publicBody))
          throw new ConflictException(
            "Provide privacy-safe redacted public text."
          );
        publicBody = input.publicBody;
      }
      newStatus = "PUBLISHED";
    }
    const now = new Date();
    const operations: Prisma.PrismaPromise<unknown>[] = [
      prisma.ownerResponse.update({
        data: {
          publicBody,
          publishedAt: newStatus === "PUBLISHED" ? now : null,
          removedAt: newStatus === "REMOVED" ? now : null,
          status: newStatus
        },
        where: { id: response.id }
      }),
      prisma.ownerResponseModerationEvent.create({
        data: {
          action: input.action,
          actorUserId: actor.id,
          newStatus,
          note: input.note,
          previousStatus: response.status,
          redactions:
            input.action === "APPROVE_WITH_REDACTIONS"
              ? { publicBody: input.publicBody }
              : Prisma.JsonNull,
          responseId: response.id
        }
      }),
      prisma.auditLog.create({
        data: {
          action: input.action,
          actorUserId: actor.id,
          afterPayload: { status: newStatus },
          beforePayload: { status: response.status },
          entityId: response.id,
          entityType: "OWNER_RESPONSE",
          publicSummary:
            newStatus === "PUBLISHED"
              ? "An owner or manager response was published."
              : newStatus === "REMOVED"
                ? "An owner or manager response was removed."
                : null
        }
      })
    ];
    if (newStatus === "PUBLISHED") {
      operations.push(
        prisma.userNotice.create({
          data: {
            correctionId: response.id,
            message:
              "A moderated owner or manager response was added beneath your published review. It does not change your account or rating, and your identity was not shared.",
            noticeType: "OWNER_RESPONSE_PUBLISHED",
            userId: response.review.userId
          }
        })
      );
    }
    await prisma.$transaction(operations);
    return { id: response.id, status: newStatus };
  }
}
