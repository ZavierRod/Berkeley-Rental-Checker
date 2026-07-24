import { Injectable } from "@nestjs/common";

import { Prisma, prisma } from "@repo/db";
import type {
  OrganizationRelationshipCreateInput,
  PropertyRelationshipCreateInput,
  RelationshipReviewInput
} from "@repo/types";

function relationshipSnapshot(relationship: {
  confidence: Prisma.Decimal | null;
  matchMethod: string;
  reviewState: string;
  role: string;
}) {
  return {
    confidence: relationship.confidence?.toNumber() ?? null,
    matchMethod: relationship.matchMethod,
    reviewState: relationship.reviewState,
    role: relationship.role
  };
}

@Injectable()
export class RelationshipsService {
  async queue() {
    const [propertyRelationships, organizationRelationships] =
      await Promise.all([
        prisma.propertyRelationship.findMany({
          include: {
            auditEvents: { orderBy: { createdAt: "asc" } },
            organization: true,
            person: true,
            property: { select: { displayAddress: true } }
          },
          orderBy: { createdAt: "asc" },
          where: { isFictional: true }
        }),
        prisma.organizationRelationship.findMany({
          include: {
            auditEvents: { orderBy: { createdAt: "asc" } },
            childOrganization: true,
            parentOrganization: true
          },
          orderBy: { createdAt: "asc" },
          where: { isFictional: true }
        })
      ]);

    return {
      demoData: true,
      organizationRelationships: organizationRelationships.map((item) => ({
        ...item,
        confidence: item.confidence?.toNumber() ?? null
      })),
      propertyRelationships: propertyRelationships.map((item) => ({
        ...item,
        confidence: item.confidence?.toNumber() ?? null
      }))
    };
  }

  async createProperty(input: PropertyRelationshipCreateInput) {
    return prisma.$transaction(async (transaction) => {
      const relationship = await transaction.propertyRelationship.create({
        data: {
          confidence: input.confidence,
          dataSourceId: input.dataSourceId,
          isFictional: true,
          matchMethod: input.matchMethod,
          organizationId:
            input.subject.type === "ORGANIZATION" ? input.subject.id : null,
          personId: input.subject.type === "PERSON" ? input.subject.id : null,
          propertyId: input.propertyId,
          reviewNotes: input.reviewNotes,
          reviewState: input.reviewState,
          reviewedAt: input.reviewState === "POSSIBLE" ? undefined : new Date(),
          reviewer: input.reviewState === "POSSIBLE" ? undefined : "admin-api",
          role: input.role,
          sourceDate: input.sourceDate ? new Date(input.sourceDate) : undefined,
          sourceName: input.sourceName,
          sourceUrl: input.sourceUrl,
          validFrom: input.validFrom ? new Date(input.validFrom) : undefined,
          validTo: input.validTo ? new Date(input.validTo) : undefined
        }
      });
      await transaction.relationshipAuditEvent.create({
        data: {
          action: input.reviewState === "REJECTED" ? "REJECTED" : "CREATED",
          actor: "admin-api",
          newState: relationship.reviewState,
          notes: relationship.reviewNotes,
          propertyRelationshipId: relationship.id,
          snapshot: relationshipSnapshot(relationship)
        }
      });
      return { ...relationship, confidence: input.confidence ?? null };
    });
  }

  async createOrganization(input: OrganizationRelationshipCreateInput) {
    return prisma.$transaction(async (transaction) => {
      const relationship = await transaction.organizationRelationship.create({
        data: {
          childOrganizationId: input.childOrganizationId,
          confidence: input.confidence,
          isFictional: true,
          matchMethod: input.matchMethod,
          parentOrganizationId: input.parentOrganizationId,
          reviewNotes: input.reviewNotes,
          reviewState: input.reviewState,
          reviewedAt: input.reviewState === "POSSIBLE" ? undefined : new Date(),
          reviewer: input.reviewState === "POSSIBLE" ? undefined : "admin-api",
          role: input.role,
          sourceDate: input.sourceDate ? new Date(input.sourceDate) : undefined,
          sourceName: input.sourceName,
          sourceUrl: input.sourceUrl,
          validFrom: input.validFrom ? new Date(input.validFrom) : undefined,
          validTo: input.validTo ? new Date(input.validTo) : undefined
        }
      });
      await transaction.relationshipAuditEvent.create({
        data: {
          action: input.reviewState === "REJECTED" ? "REJECTED" : "CREATED",
          actor: "admin-api",
          newState: relationship.reviewState,
          notes: relationship.reviewNotes,
          organizationRelationshipId: relationship.id,
          snapshot: relationshipSnapshot(relationship)
        }
      });
      return { ...relationship, confidence: input.confidence ?? null };
    });
  }

  async reviewProperty(id: string, input: RelationshipReviewInput) {
    return prisma.$transaction(async (transaction) => {
      const previous = await transaction.propertyRelationship.findFirst({
        where: { id, isFictional: true }
      });
      if (previous === null) return null;
      const relationship = await transaction.propertyRelationship.update({
        data: {
          reviewNotes: input.notes,
          reviewState: input.reviewState,
          reviewedAt: new Date(),
          reviewer: input.reviewer
        },
        where: { id }
      });
      await transaction.relationshipAuditEvent.create({
        data: {
          action: input.reviewState === "REJECTED" ? "REJECTED" : "REVIEWED",
          actor: input.reviewer,
          newState: input.reviewState,
          notes: input.notes,
          previousState: previous.reviewState,
          propertyRelationshipId: id,
          snapshot: relationshipSnapshot(relationship)
        }
      });
      return {
        ...relationship,
        confidence: relationship.confidence?.toNumber() ?? null
      };
    });
  }

  async reviewOrganization(id: string, input: RelationshipReviewInput) {
    return prisma.$transaction(async (transaction) => {
      const previous = await transaction.organizationRelationship.findFirst({
        where: { id, isFictional: true }
      });
      if (previous === null) return null;
      const relationship = await transaction.organizationRelationship.update({
        data: {
          reviewNotes: input.notes,
          reviewState: input.reviewState,
          reviewedAt: new Date(),
          reviewer: input.reviewer
        },
        where: { id }
      });
      await transaction.relationshipAuditEvent.create({
        data: {
          action: input.reviewState === "REJECTED" ? "REJECTED" : "REVIEWED",
          actor: input.reviewer,
          newState: input.reviewState,
          notes: input.notes,
          organizationRelationshipId: id,
          previousState: previous.reviewState,
          snapshot: relationshipSnapshot(relationship)
        }
      });
      return {
        ...relationship,
        confidence: relationship.confidence?.toNumber() ?? null
      };
    });
  }
}
