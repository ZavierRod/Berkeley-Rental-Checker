import { createHash, randomBytes } from "node:crypto";

import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException
} from "@nestjs/common";

import { prisma } from "@repo/db";
import {
  privateVerificationSchema,
  type AuthenticatedUser,
  type VerificationInitiateInput,
  type VerificationUploadInput
} from "@repo/types";

import { PrivateObjectStorage } from "./private-object-storage.js";

const uploadGrantMinutes = 15;
const maximumRetentionDays = 90;
const allowedContentTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png"
]);

export const verificationRedactionGuidance = [
  "Keep the rental address and approximate tenancy period visible.",
  "Redact legal names, signatures, account numbers, payment details, phone numbers, email addresses, and unrelated addresses.",
  "Upload only the page needed to show tenancy. Do not include identification documents.",
  "The document remains private, is excluded from analytics, and is automatically deleted under the provisional retention policy."
];

function addMinutes(value: Date, minutes: number) {
  return new Date(value.getTime() + minutes * 60 * 1000);
}

function addDays(value: Date, days: number) {
  return new Date(value.getTime() + days * 24 * 60 * 60 * 1000);
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function randomToken() {
  return randomBytes(32).toString("base64url");
}

function inaccessible() {
  return new NotFoundException({
    error: {
      code: "VERIFICATION_NOT_FOUND",
      message: "The private verification was not found."
    }
  });
}

function serialize(verification: {
  byteSize: number | null;
  contentType: string | null;
  createdAt: Date;
  decision: string;
  deleteAfter: Date;
  deletedAt: Date | null;
  id: string;
  malwareScanStatus: string;
  proofType: string;
  reviewId: string;
  status: string;
  uploadedAt: Date | null;
}) {
  return privateVerificationSchema.parse({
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
  });
}

function decodeBase64(value: string) {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(value) || value.length % 4 !== 0) {
    throw new BadRequestException({
      error: {
        code: "INVALID_UPLOAD",
        message: "The private upload payload is not valid base64."
      }
    });
  }
  const decoded = Buffer.from(value, "base64");
  if (decoded.toString("base64") !== value) {
    throw new BadRequestException({
      error: {
        code: "INVALID_UPLOAD",
        message: "The private upload payload is not valid base64."
      }
    });
  }
  return decoded;
}

function detectedContentType(content: Buffer) {
  if (content.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  if (
    content.length >= 3 &&
    content[0] === 0xff &&
    content[1] === 0xd8 &&
    content[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    content.length >= 8 &&
    content
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  return null;
}

function canReview(role: AuthenticatedUser["role"]) {
  return role === "MODERATOR" || role === "ADMINISTRATOR";
}

@Injectable()
export class VerificationsService {
  constructor(
    @Inject(PrivateObjectStorage)
    private readonly storage: PrivateObjectStorage
  ) {}

  async initiate(
    userId: string,
    reviewId: string,
    input: VerificationInitiateInput
  ) {
    const review = await prisma.review.findFirst({
      select: { id: true, status: true },
      where: { id: reviewId, userId }
    });
    if (review === null) throw inaccessible();
    if (review.status !== "PENDING_VERIFICATION") {
      throw new ConflictException({
        error: {
          code: "REVIEW_NOT_SUBMITTED",
          message: "Submit the private experience before adding verification."
        }
      });
    }
    if (!allowedContentTypes.has(input.contentType)) {
      throw new BadRequestException({
        error: {
          code: "UNSUPPORTED_FILE_TYPE",
          message: "Only PDF, JPEG, and PNG evidence is accepted."
        }
      });
    }

    const token = randomToken();
    const now = new Date();
    const expiresAt = addMinutes(now, uploadGrantMinutes);
    const verification = await prisma.$transaction(async (transaction) => {
      const created = await transaction.tenancyVerification.create({
        data: {
          deleteAfter: expiresAt,
          proofType: input.proofType,
          reviewId
        }
      });
      await transaction.verificationUploadGrant.create({
        data: {
          declaredSize: input.sizeBytes,
          declaredType: input.contentType,
          expiresAt,
          tokenHash: hashToken(token),
          verificationId: created.id
        }
      });
      await transaction.verificationAccessEvent.create({
        data: {
          action: "CREATED",
          actor: `user:${userId}`,
          actorUserId: userId,
          reason: "owner initiated private tenancy verification",
          verificationId: created.id
        }
      });
      return created;
    });

    return {
      redactionGuidance: verificationRedactionGuidance,
      upload: { expiresAt: expiresAt.toISOString(), token },
      verification: serialize(verification)
    };
  }

  async upload(
    userId: string,
    verificationId: string,
    input: VerificationUploadInput
  ) {
    const verification = await prisma.tenancyVerification.findFirst({
      include: {
        review: { select: { userId: true } },
        uploadGrants: {
          orderBy: { createdAt: "desc" },
          take: 1,
          where: { tokenHash: hashToken(input.uploadToken) }
        }
      },
      where: { id: verificationId, review: { userId } }
    });
    if (verification === null) throw inaccessible();
    const grant = verification.uploadGrants[0];
    if (
      grant === undefined ||
      grant.consumedAt !== null ||
      grant.expiresAt <= new Date() ||
      verification.status !== "AWAITING_UPLOAD"
    ) {
      throw new NotFoundException({
        error: {
          code: "UPLOAD_GRANT_INVALID",
          message: "The private upload grant is invalid or expired."
        }
      });
    }

    const content = decodeBase64(input.contentBase64);
    if (content.byteLength !== grant.declaredSize) {
      throw new UnprocessableEntityException({
        error: {
          code: "UPLOAD_SIZE_MISMATCH",
          message: "The uploaded file size does not match the approved size."
        }
      });
    }
    const detected = detectedContentType(content);
    if (detected === null || detected !== grant.declaredType) {
      throw new UnprocessableEntityException({
        error: {
          code: "UPLOAD_TYPE_MISMATCH",
          message:
            "The file signature does not match the approved PDF, JPEG, or PNG type."
        }
      });
    }

    const storageKey = `private-verifications/${verification.id}/${randomToken()}`;
    await this.storage.put(storageKey, content);
    try {
      const now = new Date();
      const updated = await prisma.$transaction(async (transaction) => {
        const consumed = await transaction.verificationUploadGrant.updateMany({
          data: { consumedAt: now },
          where: {
            consumedAt: null,
            expiresAt: { gt: now },
            id: grant.id
          }
        });
        if (consumed.count === 0) {
          throw new ConflictException({
            error: {
              code: "UPLOAD_GRANT_CONSUMED",
              message: "The private upload grant has already been used."
            }
          });
        }
        const record = await transaction.tenancyVerification.update({
          data: {
            byteSize: content.byteLength,
            contentSha256: createHash("sha256").update(content).digest("hex"),
            contentType: detected,
            deleteAfter: addDays(now, maximumRetentionDays),
            status: "PENDING_SCAN",
            storageKey,
            uploadedAt: now
          },
          where: { id: verification.id, status: "AWAITING_UPLOAD" }
        });
        await transaction.verificationAccessEvent.create({
          data: {
            action: "UPLOAD_COMPLETED",
            actor: `user:${userId}`,
            actorUserId: userId,
            reason: "owner completed encrypted private upload",
            verificationId: verification.id
          }
        });
        return record;
      });
      return serialize(updated);
    } catch (error) {
      await this.storage.delete(storageKey);
      throw error;
    }
  }

  async metadata(
    actor: AuthenticatedUser,
    verificationId: string,
    reason = "authorized metadata access"
  ) {
    const verification = await prisma.tenancyVerification.findUnique({
      include: { review: { select: { userId: true } } },
      where: { id: verificationId }
    });
    if (
      verification === null ||
      (verification.review.userId !== actor.id && !canReview(actor.role))
    ) {
      throw inaccessible();
    }
    await prisma.verificationAccessEvent.create({
      data: {
        action: "METADATA_VIEWED",
        actor: `user:${actor.id}`,
        actorUserId: actor.id,
        reason,
        verificationId
      }
    });
    return serialize(verification);
  }

  async privateContent(actor: AuthenticatedUser, verificationId: string) {
    const verification = await prisma.tenancyVerification.findUnique({
      include: { review: { select: { userId: true } } },
      where: { id: verificationId }
    });
    if (
      verification === null ||
      (verification.review.userId !== actor.id && !canReview(actor.role))
    ) {
      throw inaccessible();
    }
    if (
      verification.status !== "PENDING_REVIEW" ||
      verification.malwareScanStatus !== "CLEAN" ||
      verification.storageKey === null
    ) {
      throw new ConflictException({
        error: {
          code: "PRIVATE_CONTENT_UNAVAILABLE",
          message: "Private evidence is unavailable until its scan is clean."
        }
      });
    }
    const content = await this.storage.read(verification.storageKey);
    if (content === null) {
      throw new ConflictException({
        error: {
          code: "PRIVATE_CONTENT_UNAVAILABLE",
          message: "Private evidence is no longer available."
        }
      });
    }
    await prisma.verificationAccessEvent.create({
      data: {
        action: "CONTENT_ACCESSED",
        actor: `user:${actor.id}`,
        actorUserId: actor.id,
        reason:
          verification.review.userId === actor.id
            ? "owner retrieved clean private evidence"
            : "authorized verifier retrieved clean private evidence",
        verificationId
      }
    });
    return {
      contentBase64: content.toString("base64"),
      contentType: verification.contentType
    };
  }

  async moderationQueue() {
    const verifications = await prisma.tenancyVerification.findMany({
      include: {
        review: {
          select: {
            id: true,
            property: { select: { displayAddress: true, id: true } }
          }
        }
      },
      orderBy: { createdAt: "asc" },
      where: { deletedAt: null }
    });
    return {
      verifications: verifications.map((verification) => ({
        ...serialize(verification),
        property: {
          address: verification.review.property.displayAddress,
          id: verification.review.property.id
        }
      }))
    };
  }

  async updateScan(
    actorUserId: string,
    verificationId: string,
    result: "CLEAN" | "REJECTED"
  ) {
    const existing = await prisma.tenancyVerification.findUnique({
      where: { id: verificationId }
    });
    if (
      existing === null ||
      existing.status !== "PENDING_SCAN" ||
      existing.storageKey === null
    ) {
      throw inaccessible();
    }
    if (result === "REJECTED") {
      await this.storage.delete(existing.storageKey);
      const now = new Date();
      return prisma.$transaction(async (transaction) => {
        const updated = await transaction.tenancyVerification.update({
          data: {
            byteSize: null,
            contentSha256: null,
            contentType: null,
            deletedAt: now,
            malwareScanStatus: "REJECTED",
            status: "DELETED",
            storageKey: null,
            uploadedAt: null
          },
          where: { id: verificationId }
        });
        await transaction.verificationUploadGrant.deleteMany({
          where: { verificationId }
        });
        await transaction.verificationAccessEvent.createMany({
          data: [
            {
              action: "SCAN_UPDATED",
              actor: `user:${actorUserId}`,
              actorUserId,
              reason: "authorized malware scan marked evidence rejected",
              verificationId
            },
            {
              action: "DELETED",
              actor: `user:${actorUserId}`,
              actorUserId,
              reason: "malware-rejected evidence deleted",
              verificationId
            }
          ]
        });
        return serialize(updated);
      });
    }
    const updated = await prisma.$transaction(async (transaction) => {
      const record = await transaction.tenancyVerification.update({
        data: {
          malwareScanStatus: "CLEAN",
          status: "PENDING_REVIEW"
        },
        where: { id: verificationId }
      });
      await transaction.verificationAccessEvent.create({
        data: {
          action: "SCAN_UPDATED",
          actor: `user:${actorUserId}`,
          actorUserId,
          reason: "authorized malware scan marked evidence clean",
          verificationId
        }
      });
      return record;
    });
    return serialize(updated);
  }

  async decideTenancy(
    actorUserId: string,
    reviewId: string,
    verificationId: string,
    decision: "ACCEPTED" | "REJECTED"
  ) {
    const verification = await prisma.tenancyVerification.findFirst({
      where: {
        decision: "PENDING",
        id: verificationId,
        malwareScanStatus: "CLEAN",
        reviewId,
        status: "PENDING_REVIEW"
      }
    });
    if (verification === null) {
      throw new ConflictException({
        error: {
          code: "VERIFICATION_NOT_REVIEWABLE",
          message: "Only clean, pending evidence can receive a decision."
        }
      });
    }
    const now = new Date();
    const thirtyDayDeadline = addDays(now, 30);
    const ninetyDayDeadline = verification.uploadedAt
      ? addDays(verification.uploadedAt, 90)
      : thirtyDayDeadline;
    const deleteAfter =
      thirtyDayDeadline < ninetyDayDeadline
        ? thirtyDayDeadline
        : ninetyDayDeadline;

    if (decision === "REJECTED" && verification.storageKey !== null) {
      await this.storage.delete(verification.storageKey);
    }
    const updated = await prisma.$transaction(async (transaction) => {
      const record = await transaction.tenancyVerification.update({
        data:
          decision === "ACCEPTED"
            ? {
                decision,
                deleteAfter,
                reviewedAt: now,
                reviewedByUserId: actorUserId
              }
            : {
                byteSize: null,
                contentSha256: null,
                contentType: null,
                decision,
                deleteAfter: now,
                deletedAt: now,
                reviewedAt: now,
                reviewedByUserId: actorUserId,
                status: "DELETED",
                storageKey: null,
                uploadedAt: null
              },
        where: { id: verificationId }
      });
      if (decision === "REJECTED") {
        await transaction.verificationUploadGrant.deleteMany({
          where: { verificationId }
        });
        await transaction.verificationAccessEvent.create({
          data: {
            action: "DELETED",
            actor: `user:${actorUserId}`,
            actorUserId,
            reason: "verification rejection deleted private evidence",
            verificationId
          }
        });
      }
      return record;
    });
    return serialize(updated);
  }

  async runRetention(now = new Date()) {
    const candidates = await prisma.tenancyVerification.findMany({
      include: { review: { select: { userId: true } } },
      where: {
        deletedAt: null,
        deleteAfter: { lte: now },
        OR: [
          { retentionExtendedUntil: null },
          { retentionExtendedUntil: { lte: now } }
        ]
      }
    });
    let deleted = 0;
    for (const verification of candidates) {
      if (verification.storageKey !== null) {
        await this.storage.delete(verification.storageKey);
      }
      const result = await prisma.tenancyVerification.updateMany({
        data: {
          byteSize: null,
          contentSha256: null,
          contentType: null,
          deletedAt: now,
          status: "DELETED",
          storageKey: null,
          uploadedAt: null
        },
        where: { deletedAt: null, id: verification.id }
      });
      if (result.count > 0) {
        deleted += 1;
        await prisma.verificationUploadGrant.deleteMany({
          where: { verificationId: verification.id }
        });
        await prisma.verificationAccessEvent.create({
          data: {
            action: "DELETED",
            actor: "system:retention",
            reason: "automatic retention deadline reached",
            verificationId: verification.id
          }
        });
      }
    }
    return { deleted, evaluatedAt: now.toISOString() };
  }

  async deleteForUser(userId: string, now = new Date()) {
    const verifications = await prisma.tenancyVerification.findMany({
      select: { id: true, storageKey: true },
      where: { deletedAt: null, review: { userId } }
    });
    for (const verification of verifications) {
      if (verification.storageKey !== null) {
        await this.storage.delete(verification.storageKey);
      }
      await prisma.tenancyVerification.updateMany({
        data: {
          byteSize: null,
          contentSha256: null,
          contentType: null,
          deletedAt: now,
          status: "DELETED",
          storageKey: null,
          uploadedAt: null
        },
        where: { deletedAt: null, id: verification.id }
      });
      await prisma.verificationUploadGrant.deleteMany({
        where: { verificationId: verification.id }
      });
      await prisma.verificationAccessEvent.create({
        data: {
          action: "DELETED",
          actor: `user:${userId}`,
          actorUserId: userId,
          reason: "account deletion removed private evidence",
          verificationId: verification.id
        }
      });
    }
    return verifications.length;
  }
}
