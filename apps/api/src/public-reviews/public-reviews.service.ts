import { Injectable, NotFoundException } from "@nestjs/common";

import { prisma } from "@repo/db";
import {
  managementRatingAggregateSchema,
  publicReviewListSchema,
  publicVerifiedReviewSchema,
  type ManagementRatingAggregate,
  type PublicVerifiedReview
} from "@repo/types";

const minimumSample = Number(
  process.env.MANAGEMENT_RATING_MINIMUM_SAMPLE ?? "3"
);

function parsePublication(value: unknown): PublicVerifiedReview {
  return publicVerifiedReviewSchema.parse(value);
}

async function decoratePublication(publication: {
  publicPayload: unknown;
  reviewId: string;
}): Promise<PublicVerifiedReview> {
  const [pending, changes, response] = await Promise.all([
    prisma.correctionRequest.count({
      where: {
        publicUnderReview: true,
        reviewId: publication.reviewId,
        status: { in: ["UNDER_REVIEW", "NEEDS_INFORMATION"] }
      }
    }),
    prisma.publicMaterialChange.findMany({
      orderBy: { effectiveAt: "desc" },
      where: { reviewId: publication.reviewId }
    }),
    prisma.ownerResponse.findFirst({
      orderBy: { publishedAt: "desc" },
      where: {
        publicBody: { not: null },
        removedAt: null,
        reviewId: publication.reviewId,
        status: "PUBLISHED"
      }
    })
  ]);
  return publicVerifiedReviewSchema.parse({
    ...parsePublication(publication.publicPayload),
    materialChanges: changes.map((change) => ({
      effectiveAt: change.effectiveAt.toISOString(),
      id: change.id,
      summary: change.summary,
      targetLabel: change.targetLabel
    })),
    ownerResponse:
      response?.publicBody === null || response === null
        ? null
        : {
            body: response.publicBody,
            label: "Owner or manager response",
            publishedAt: response.publishedAt!.toISOString()
          },
    underReview: pending > 0
  });
}

@Injectable()
export class PublicReviewsService {
  async forProperty(propertyId: string) {
    const exists = await prisma.property.findUnique({
      select: { id: true },
      where: { id: propertyId }
    });
    if (exists === null) throw new NotFoundException("Property not found.");
    const rows = await prisma.reviewPublication.findMany({
      orderBy: { publishedAt: "desc" },
      where: {
        removedAt: null,
        review: { propertyId, status: "PUBLISHED" }
      }
    });
    return publicReviewListSchema.parse({
      reviews: await Promise.all(rows.map(decoratePublication))
    });
  }

  async forPropertyScope(propertyId: string, unitId: string | null) {
    const rows = await prisma.reviewPublication.findMany({
      orderBy: { publishedAt: "desc" },
      where: {
        removedAt: null,
        review: {
          propertyId,
          status: "PUBLISHED",
          ...(unitId === null
            ? { scope: { in: ["BUILDING", "MANAGEMENT"] } }
            : {
                OR: [
                  { scope: { in: ["BUILDING", "MANAGEMENT"] } },
                  { scope: "UNIT", unitId }
                ]
              })
        }
      }
    });
    return publicReviewListSchema.parse({
      reviews: await Promise.all(rows.map(decoratePublication))
    });
  }

  async forOrganization(organizationId: string) {
    const rows = await prisma.reviewPublication.findMany({
      orderBy: { publishedAt: "desc" },
      where: {
        removedAt: null,
        review: { organizationId, scope: "MANAGEMENT", status: "PUBLISHED" }
      }
    });
    return publicReviewListSchema.parse({
      reviews: await Promise.all(rows.map(decoratePublication))
    });
  }

  async report(reviewId: string, input: { category: string; details: string }) {
    const publication = await prisma.reviewPublication.findFirst({
      select: { reviewId: true },
      where: {
        removedAt: null,
        reviewId,
        review: { status: "PUBLISHED" }
      }
    });
    if (publication === null) throw new NotFoundException("Review not found.");
    const report = await prisma.publicReviewReport.create({
      data: {
        category: input.category as
          | "NOT_RELEVANT"
          | "OTHER"
          | "PERSONAL_INFORMATION"
          | "THREAT_OR_HARASSMENT"
          | "UNSUPPORTED_ACCUSATION",
        details: input.details,
        reviewId
      }
    });
    return { id: report.id, received: true };
  }

  async ratings(organizationId: string): Promise<ManagementRatingAggregate> {
    const organization = await prisma.organization.findUnique({
      select: { id: true },
      where: { id: organizationId }
    });
    if (organization === null)
      throw new NotFoundException("Organization not found.");

    const publications = await prisma.reviewPublication.findMany({
      include: {
        review: {
          include: {
            verifications: {
              select: { decision: true },
              where: { decision: "ACCEPTED" }
            }
          }
        }
      },
      orderBy: { publishedAt: "desc" },
      where: {
        removedAt: null,
        review: {
          organizationId,
          scope: "MANAGEMENT",
          status: "PUBLISHED"
        }
      }
    });

    const eligible: typeof publications = [];
    let excludedRelationshipReviewCount = 0;
    for (const publication of publications) {
      const review = publication.review;
      const relationship = await prisma.propertyRelationship.findFirst({
        select: { id: true },
        where: {
          organizationId,
          propertyId: review.propertyId,
          reviewState: "CONFIRMED",
          role: review.organizationRole ?? undefined,
          AND: [
            {
              OR: [
                { validFrom: null },
                { validFrom: { lte: review.tenancyEndMonth ?? new Date() } }
              ]
            },
            {
              OR: [
                { validTo: null },
                { validTo: { gte: review.tenancyStartMonth } }
              ]
            }
          ]
        }
      });
      if (relationship !== null && review.verifications.length > 0) {
        eligible.push(publication);
      } else {
        excludedRelationshipReviewCount += 1;
      }
    }

    const limitedData = eligible.length < minimumSample;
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
    const years = eligible.flatMap((row) => [
      row.review.tenancyStartMonth.getUTCFullYear(),
      row.review.tenancyEndMonth?.getUTCFullYear() ??
        row.review.tenancyStartMonth.getUTCFullYear()
    ]);
    return managementRatingAggregateSchema.parse({
      dateRange: {
        from: years.length === 0 ? null : Math.min(...years),
        to: years.length === 0 ? null : Math.max(...years)
      },
      dimensions: dimensions.map((dimension) => {
        const values = eligible.flatMap((row) => {
          const rating = parsePublication(row.publicPayload).ratings.find(
            (candidate) => candidate.dimension === dimension
          );
          return rating ? [rating.value] : [];
        });
        return {
          average:
            limitedData || values.length === 0
              ? null
              : Math.round(
                  (values.reduce((sum, value) => sum + value, 0) /
                    values.length) *
                    100
                ) / 100,
          dimension,
          distribution: limitedData
            ? null
            : {
                "1": values.filter((value) => value === 1).length,
                "2": values.filter((value) => value === 2).length,
                "3": values.filter((value) => value === 3).length,
                "4": values.filter((value) => value === 4).length,
                "5": values.filter((value) => value === 5).length
              }
        };
      }),
      eligibleReviewCount: eligible.length,
      excludedRelationshipReviewCount,
      limitedData,
      methodology: {
        minimumSample,
        relationshipRule:
          "CONFIRMED relationship overlapping the approximate tenancy",
        verificationRule:
          "Accepted tenancy verification and published moderation decision"
      },
      mostRecentPublishedAt: eligible[0]?.publishedAt.toISOString() ?? null,
      organizationId,
      propertyCoverageCount: new Set(
        eligible.map((row) => row.review.propertyId)
      ).size,
      underlyingReviews: await Promise.all(eligible.map(decoratePublication))
    });
  }
}
