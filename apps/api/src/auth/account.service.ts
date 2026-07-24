import { Inject, Injectable } from "@nestjs/common";

import { prisma } from "@repo/db";
import {
  accountExportSchema,
  authenticatedUserSchema,
  type RoleUpdateInput,
  type UserProfileUpdateInput
} from "@repo/types";

import { ReviewsService } from "../reviews/reviews.service.js";
import { VerificationsService } from "../verifications/verifications.service.js";

@Injectable()
export class AccountService {
  constructor(
    @Inject(VerificationsService)
    private readonly verifications: VerificationsService,
    @Inject(ReviewsService)
    private readonly reviews: ReviewsService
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
    const [user, privateExperiences, verificationMetadata] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        include: {
          accountAuditEvents: { orderBy: { createdAt: "asc" } },
          profile: true,
          sessions: { orderBy: { createdAt: "asc" } }
        },
        where: { id: userId }
      }),
      this.reviews.list(userId),
      prisma.tenancyVerification.findMany({
        orderBy: { createdAt: "asc" },
        where: { review: { userId } }
      })
    ]);
    return accountExportSchema.parse({
      audit: user.accountAuditEvents.map((event) => ({
        action: event.action,
        createdAt: event.createdAt.toISOString()
      })),
      exportedAt: new Date().toISOString(),
      privateExperiences: privateExperiences.reviews,
      profile: user.profile,
      sessions: user.sessions.map((session) => ({
        createdAt: session.createdAt.toISOString(),
        expiresAt: session.expiresAt.toISOString(),
        id: session.id,
        lastUsedAt: session.lastUsedAt.toISOString(),
        revokedAt: session.revokedAt?.toISOString() ?? null
      })),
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
    await prisma.$transaction(async (transaction) => {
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
            privateVerificationObjectsRemoved: deletedVerifications,
            profileRemoved: true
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
