import { Inject, Injectable } from "@nestjs/common";

import { prisma } from "@repo/db";
import {
  accountExportSchema,
  authenticatedUserSchema,
  type RoleUpdateInput,
  type UserProfileUpdateInput
} from "@repo/types";

import { ReviewsService } from "../reviews/reviews.service.js";
import { SavesSharesService } from "../decision-support/saves-shares.service.js";
import { CorrectionsService } from "../corrections/corrections.service.js";
import { VerificationsService } from "../verifications/verifications.service.js";

@Injectable()
export class AccountService {
  constructor(
    @Inject(CorrectionsService)
    private readonly corrections: CorrectionsService,
    @Inject(VerificationsService)
    private readonly verifications: VerificationsService,
    @Inject(ReviewsService)
    private readonly reviews: ReviewsService,
    @Inject(SavesSharesService)
    private readonly savesShares: SavesSharesService
  ) {}

  async profile(userId: string) {
    const user = await prisma.user.findUniqueOrThrow({
      include: { profile: true },
      where: { id: userId }
    });
    return authenticatedUserSchema.parse({
      email: user.email,
      id: user.id,
      profile: user.profile,
      role: user.role,
      status: user.status
    });
  }

  async updateProfile(userId: string, input: UserProfileUpdateInput) {
    await prisma.$transaction([
      prisma.userProfile.update({
        data: input,
        where: { userId }
      }),
      prisma.accountAuditEvent.create({
        data: {
          action: "PROFILE_UPDATED",
          actor: "account-owner",
          metadata: { fields: ["displayName", "locale"] },
          userId
        }
      })
    ]);
    return this.profile(userId);
  }

  async export(userId: string) {
    await prisma.accountAuditEvent.create({
      data: {
        action: "EXPORT_REQUESTED",
        actor: "account-owner",
        userId
      }
    });
    const [
      user,
      privateExperiences,
      privateCorrections,
      verificationMetadata,
      privateSavedProperties,
      reportShares,
      privateTourChecklists,
      notices,
      organizationClaims,
      ownerResponses
    ] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        include: {
          accountAuditEvents: { orderBy: { createdAt: "asc" } },
          profile: true,
          sessions: { orderBy: { createdAt: "asc" } }
        },
        where: { id: userId }
      }),
      this.reviews.list(userId),
      this.corrections.mine(userId),
      prisma.tenancyVerification.findMany({
        orderBy: { createdAt: "asc" },
        where: { review: { userId } }
      }),
      this.savesShares.list(userId),
      this.savesShares.shares(userId),
      prisma.tourChecklist.findMany({
        include: { items: { orderBy: { sortOrder: "asc" } } },
        orderBy: { updatedAt: "asc" },
        where: { userId }
      }),
      prisma.userNotice.findMany({
        orderBy: { createdAt: "asc" },
        where: { userId }
      }),
      prisma.organizationClaim.findMany({
        orderBy: { createdAt: "asc" },
        where: { userId }
      }),
      prisma.ownerResponse.findMany({
        orderBy: { createdAt: "asc" },
        where: { authorUserId: userId }
      })
    ]);
    return accountExportSchema.parse({
      audit: user.accountAuditEvents.map((event) => ({
        action: event.action,
        createdAt: event.createdAt.toISOString()
      })),
      exportedAt: new Date().toISOString(),
      privateExperiences: privateExperiences.reviews,
      privateCorrections: privateCorrections.corrections,
      privateSavedProperties: privateSavedProperties.savedProperties,
      privateTourChecklists: privateTourChecklists.map((checklist) => ({
        id: checklist.id,
        items: checklist.items,
        propertyId: checklist.propertyId,
        unitId: checklist.unitId,
        updatedAt: checklist.updatedAt.toISOString()
      })),
      notices: notices.map((notice) => ({
        createdAt: notice.createdAt.toISOString(),
        message: notice.message,
        noticeType: notice.noticeType,
        readAt: notice.readAt?.toISOString() ?? null
      })),
      organizationClaims: organizationClaims.map((claim) => ({
        createdAt: claim.createdAt.toISOString(),
        organizationId: claim.organizationId,
        revokedAt: claim.revokedAt?.toISOString() ?? null,
        status: claim.status
      })),
      ownerResponses: ownerResponses.map((response) => ({
        body: response.body,
        createdAt: response.createdAt.toISOString(),
        publicBody: response.publicBody,
        status: response.status
      })),
      profile: user.profile,
      sessions: user.sessions.map((session) => ({
        createdAt: session.createdAt.toISOString(),
        expiresAt: session.expiresAt.toISOString(),
        id: session.id,
        lastUsedAt: session.lastUsedAt.toISOString(),
        revokedAt: session.revokedAt?.toISOString() ?? null
      })),
      reportShares: reportShares.shares,
      verificationMetadata: verificationMetadata.map((verification) => ({
        byteSize: verification.byteSize,
        contentType: verification.contentType,
        createdAt: verification.createdAt.toISOString(),
        decision: verification.decision,
        deleteAfter: verification.deleteAfter.toISOString(),
        deletedAt: verification.deletedAt?.toISOString() ?? null,
        id: verification.id,
        malwareScanStatus: verification.malwareScanStatus,
        proofType: verification.proofType,
        reviewId: verification.reviewId,
        status: verification.status,
        uploadedAt: verification.uploadedAt?.toISOString() ?? null
      })),
      user: {
        createdAt: user.createdAt.toISOString(),
        email: user.email,
        id: user.id,
        role: user.role,
        status: user.status
      }
    });
  }

  async delete(userId: string) {
    const deletedAt = new Date();
    const deletedVerifications = await this.verifications.deleteForUser(
      userId,
      deletedAt
    );
    const deletedCorrectionEvidence =
      await this.corrections.deleteEvidenceForUser(userId, deletedAt);
    const minimizedCorrections =
      await this.corrections.minimizeForDeletedUser(userId);
    await prisma.$transaction(async (transaction) => {
      await transaction.publicReportShare.deleteMany({ where: { userId } });
      await transaction.savedProperty.deleteMany({ where: { userId } });
      await transaction.tourChecklist.deleteMany({ where: { userId } });
      await transaction.userNotice.deleteMany({ where: { userId } });
      await transaction.organizationClaim.updateMany({
        data: { revokedAt: deletedAt, status: "REVOKED" },
        where: { revokedAt: null, userId }
      });
      await transaction.ownerResponse.updateMany({
        data: {
          body: "Removed after account deletion.",
          publicBody: null,
          removedAt: deletedAt,
          status: "REMOVED"
        },
        where: { authorUserId: userId }
      });
      await transaction.authenticationIdentity.deleteMany({
        where: { userId }
      });
      await transaction.userProfile.deleteMany({ where: { userId } });
      await transaction.userSession.updateMany({
        data: { revokedAt: deletedAt },
        where: { revokedAt: null, userId }
      });
      await transaction.user.update({
        data: {
          deletedAt,
          email: `deleted-${userId}@example.invalid`,
          normalizedEmail: `deleted-${userId}@example.invalid`,
          status: "DELETED"
        },
        where: { id: userId }
      });
      await transaction.accountAuditEvent.create({
        data: {
          action: "DELETION_COMPLETED",
          actor: "account-owner",
          metadata: {
            credentialsRemoved: true,
            privateCorrectionEvidenceRemoved: deletedCorrectionEvidence,
            privateCorrectionsMinimized: minimizedCorrections,
            privateSavedPropertiesRemoved: true,
            privateTourChecklistsRemoved: true,
            privateVerificationObjectsRemoved: deletedVerifications,
            profileRemoved: true,
            publicShareLinksRevokedAndRemoved: true
          },
          userId
        }
      });
    });
  }

  async updateRole(
    actorUserId: string,
    targetUserId: string,
    input: RoleUpdateInput
  ) {
    return prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        data: { role: input.role },
        include: { profile: true },
        where: { id: targetUserId, status: "ACTIVE" }
      });
      await transaction.accountAuditEvent.create({
        data: {
          action: "ROLE_CHANGED",
          actor: `administrator:${actorUserId}`,
          metadata: { role: input.role },
          userId: targetUserId
        }
      });
      return authenticatedUserSchema.parse({
        email: user.email,
        id: user.id,
        profile: user.profile,
        role: user.role,
        status: user.status
      });
    });
  }
}
