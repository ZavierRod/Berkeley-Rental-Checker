import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException
} from "@nestjs/common";

import { prisma } from "@repo/db";
import {
  privateReviewSchema,
  type ReviewCreateInput,
  type ReviewSaveInput
} from "@repo/types";

const privateReviewInclude = {
  details: { orderBy: { createdAt: "asc" as const } },
  organization: true,
  property: true,
  ratings: { orderBy: { dimension: "asc" as const } },
  unit: true
};

function monthDate(value: string) {
  return new Date(`${value}-01T00:00:00.000Z`);
}

function displayMonth(value: Date) {
  return value.toISOString().slice(0, 7);
}

function unavailable() {
  return new NotFoundException({
    error: {
      code: "REVIEW_NOT_FOUND",
      message: "The private experience was not found."
    }
  });
}

function serializeReview(review: {
  anonymousDisplayName: string;
  createdAt: Date;
  details: Array<{
    category: string;
    comment: string | null;
    eventOccurred: boolean;
    eventScope: string | null;
    frequency: string | null;
    id: string;
    question: string;
    recurred: boolean | null;
    reportedToManagement: string | null;
    resolution: string | null;
    responseSpeed: string | null;
  }>;
  id: string;
  hideUnitPublicly: boolean;
  monthlyRentMaximumCents: number | null;
  monthlyRentMinimumCents: number | null;
  organization: { displayName: string; id: string } | null;
  organizationRole: string | null;
  property: { displayAddress: string; id: string };
  revision: number;
  ratings: Array<{ dimension: string; value: number }>;
  roommateCount: number | null;
  scope: string;
  status: string;
  submittedAt: Date | null;
  tenantStatus: string;
  tenancyEndMonth: Date | null;
  tenancyStartMonth: Date;
  unit: { id: string; unitLabel: string } | null;
  unitType: string | null;
  updatedAt: Date;
}) {
  return privateReviewSchema.parse({
    anonymousDisplayName: review.anonymousDisplayName,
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
    id: review.id,
    hideUnitPublicly: review.hideUnitPublicly,
    monthlyRentMaximumCents: review.monthlyRentMaximumCents,
    monthlyRentMinimumCents: review.monthlyRentMinimumCents,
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
    revision: review.revision,
    ratings: review.ratings.map(({ dimension, value }) => ({
      dimension,
      value
    })),
    roommateCount: review.roommateCount,
    scope: review.scope,
    status: review.status,
    submittedAt: review.submittedAt?.toISOString() ?? null,
    tenantStatus: review.tenantStatus,
    tenancyEndMonth:
      review.tenancyEndMonth === null
        ? null
        : displayMonth(review.tenancyEndMonth),
    tenancyStartMonth: displayMonth(review.tenancyStartMonth),
    unit:
      review.unit === null
        ? null
        : { id: review.unit.id, label: review.unit.unitLabel },
    unitType: review.unitType,
    updatedAt: review.updatedAt.toISOString()
  });
}

function detailData(input: ReviewCreateInput | ReviewSaveInput) {
  return input.details.map((detail) => ({
    category: detail.category,
    comment: detail.comment,
    eventOccurred: detail.eventOccurred,
    eventScope: detail.eventScope,
    frequency: detail.frequency,
    question: detail.question,
    recurred: detail.recurred,
    reportedToManagement: detail.reportedToManagement,
    resolution: detail.resolution,
    responseSpeed: detail.responseSpeed
  }));
}

function reviewData(input: ReviewCreateInput | ReviewSaveInput) {
  return {
    anonymousDisplayName: input.anonymousDisplayName,
    hideUnitPublicly: input.hideUnitPublicly,
    monthlyRentMaximumCents: input.monthlyRentMaximumCents,
    monthlyRentMinimumCents: input.monthlyRentMinimumCents,
    organizationId: input.organizationId,
    organizationRole: input.organizationRole,
    propertyId: input.propertyId,
    roommateCount: input.roommateCount,
    scope: input.scope,
    tenantStatus: input.tenantStatus,
    tenancyEndMonth:
      input.tenancyEndMonth === null ? null : monthDate(input.tenancyEndMonth),
    tenancyStartMonth: monthDate(input.tenancyStartMonth),
    unitId: input.unitId,
    unitType: input.unitType
  };
}

function ratingData(input: ReviewCreateInput | ReviewSaveInput) {
  return input.ratings.map((rating) => ({
    dimension: rating.dimension,
    value: rating.value
  }));
}

@Injectable()
export class ReviewsService {
  private async validateTargets(input: ReviewCreateInput | ReviewSaveInput) {
    const property = await prisma.property.findUnique({
      select: { id: true },
      where: { id: input.propertyId }
    });
    if (property === null) {
      throw new UnprocessableEntityException({
        error: {
          code: "INVALID_PROPERTY_CONTEXT",
          message: "The selected property context is unavailable."
        }
      });
    }

    if (input.unitId !== null) {
      const unit = await prisma.unit.findFirst({
        select: { id: true },
        where: { id: input.unitId, propertyId: input.propertyId }
      });
      if (unit === null) {
        throw new UnprocessableEntityException({
          error: {
            code: "INVALID_UNIT_CONTEXT",
            message: "The selected unit does not belong to this property."
          }
        });
      }
    }

    if (input.organizationId !== null && input.organizationRole !== null) {
      const tenancyEnd = input.tenancyEndMonth
        ? monthDate(input.tenancyEndMonth)
        : new Date();
      const relationship = await prisma.propertyRelationship.findFirst({
        select: { id: true },
        where: {
          organizationId: input.organizationId,
          propertyId: input.propertyId,
          reviewState: { in: ["CONFIRMED", "SOURCE_REPORTED"] },
          role: input.organizationRole,
          AND: [
            {
              OR: [{ validFrom: null }, { validFrom: { lte: tenancyEnd } }]
            },
            {
              OR: [
                { validTo: null },
                { validTo: { gte: monthDate(input.tenancyStartMonth) } }
              ]
            }
          ]
        }
      });
      if (relationship === null) {
        throw new UnprocessableEntityException({
          error: {
            code: "INVALID_MANAGEMENT_RELATIONSHIP",
            message:
              "The selected organization and role are not a reviewed relationship for this property and tenancy period."
          }
        });
      }
    }
  }

  async create(userId: string, input: ReviewCreateInput) {
    await this.validateTargets(input);
    const review = await prisma.review.create({
      data: {
        ...reviewData(input),
        details: { create: detailData(input) },
        ratings: { create: ratingData(input) },
        userId
      },
      include: privateReviewInclude
    });
    return serializeReview(review);
  }

  async list(userId: string) {
    const reviews = await prisma.review.findMany({
      include: privateReviewInclude,
      orderBy: { updatedAt: "desc" },
      where: { userId }
    });
    return { reviews: reviews.map(serializeReview) };
  }

  async find(userId: string, reviewId: string) {
    const review = await prisma.review.findFirst({
      include: privateReviewInclude,
      where: { id: reviewId, userId }
    });
    if (review === null) throw unavailable();
    return serializeReview(review);
  }

  async save(userId: string, reviewId: string, input: ReviewSaveInput) {
    await this.validateTargets(input);
    const updated = await prisma.$transaction(async (transaction) => {
      const result = await transaction.review.updateMany({
        data: {
          ...reviewData(input),
          revision: { increment: 1 }
        },
        where: {
          id: reviewId,
          revision: input.revision,
          status: { in: ["DRAFT", "CHANGES_REQUESTED"] },
          userId
        }
      });
      if (result.count === 0) {
        const existing = await transaction.review.findFirst({
          select: { revision: true, status: true },
          where: { id: reviewId, userId }
        });
        if (existing === null) throw unavailable();
        throw new ConflictException({
          error: {
            code: ["DRAFT", "CHANGES_REQUESTED"].includes(existing.status)
              ? "STALE_REVIEW_REVISION"
              : "REVIEW_ALREADY_SUBMITTED",
            message: ["DRAFT", "CHANGES_REQUESTED"].includes(existing.status)
              ? "This draft changed elsewhere. Reload it before saving."
              : "A submitted experience cannot be edited."
          }
        });
      }
      await transaction.reviewDetail.deleteMany({ where: { reviewId } });
      await transaction.managementRating.deleteMany({ where: { reviewId } });
      if (input.details.length > 0) {
        await transaction.reviewDetail.createMany({
          data: detailData(input).map((detail) => ({ ...detail, reviewId }))
        });
      }
      if (input.ratings.length > 0) {
        await transaction.managementRating.createMany({
          data: ratingData(input).map((rating) => ({ ...rating, reviewId }))
        });
      }
      return transaction.review.findUniqueOrThrow({
        include: privateReviewInclude,
        where: { id: reviewId }
      });
    });
    return serializeReview(updated);
  }

  async submit(userId: string, reviewId: string, revision: number) {
    const existing = await prisma.review.findFirst({
      include: { details: { select: { id: true } } },
      where: { id: reviewId, userId }
    });
    if (existing === null) throw unavailable();
    if (!["DRAFT", "CHANGES_REQUESTED"].includes(existing.status)) {
      throw new ConflictException({
        error: {
          code: "REVIEW_ALREADY_SUBMITTED",
          message: "This experience has already been submitted."
        }
      });
    }
    if (existing.details.length === 0) {
      throw new UnprocessableEntityException({
        error: {
          code: "STRUCTURED_DETAIL_REQUIRED",
          message:
            "Answer at least one event-oriented question before submitting."
        }
      });
    }
    const acceptedVerification = await prisma.tenancyVerification.findFirst({
      select: { id: true },
      where: { decision: "ACCEPTED", reviewId }
    });
    const result = await prisma.review.updateMany({
      data: {
        revision: { increment: 1 },
        status:
          acceptedVerification === null
            ? "PENDING_VERIFICATION"
            : "PENDING_MODERATION",
        submittedAt: new Date()
      },
      where: {
        id: reviewId,
        revision,
        status: { in: ["DRAFT", "CHANGES_REQUESTED"] },
        userId
      }
    });
    if (result.count === 0) {
      throw new ConflictException({
        error: {
          code: "STALE_REVIEW_REVISION",
          message: "This draft changed elsewhere. Reload it before submitting."
        }
      });
    }
    return this.find(userId, reviewId);
  }
}
