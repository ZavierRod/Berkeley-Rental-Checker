import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards
} from "@nestjs/common";
import { z } from "zod";

import {
  verificationInitiateInputSchema,
  verificationScanInputSchema,
  verificationUploadInputSchema
} from "@repo/types";

import {
  type AuthenticatedRequest,
  RequireRoles,
  SessionAuthGuard
} from "../auth/auth.guard.js";
import { CorrectionsService } from "../corrections/corrections.service.js";
import { VerificationsService } from "./verifications.service.js";

const idSchema = z.string().uuid();

function invalid(message: string) {
  return new BadRequestException({
    error: { code: "VALIDATION_ERROR", message }
  });
}

function parseId(value: string) {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw invalid("Verification ID must be a valid UUID.");
  return parsed.data;
}

@Controller()
@UseGuards(SessionAuthGuard)
export class VerificationsController {
  constructor(
    @Inject(CorrectionsService)
    private readonly corrections: CorrectionsService,
    @Inject(VerificationsService)
    private readonly verifications: VerificationsService
  ) {}

  @Post("reviews/:reviewId/verifications")
  initiate(
    @Req() request: AuthenticatedRequest,
    @Param("reviewId") reviewId: string,
    @Body() body: unknown
  ) {
    const id = idSchema.safeParse(reviewId);
    const input = verificationInitiateInputSchema.safeParse(body);
    if (!id.success || !input.success) {
      throw invalid("Private verification input validation failed.");
    }
    return this.verifications.initiate(
      request.auth.user.id,
      id.data,
      input.data
    );
  }

  @Post("verifications/:verificationId/upload")
  upload(
    @Req() request: AuthenticatedRequest,
    @Param("verificationId") verificationId: string,
    @Body() body: unknown
  ) {
    const input = verificationUploadInputSchema.safeParse(body);
    if (!input.success) {
      throw invalid("Private upload validation failed.");
    }
    return this.verifications.upload(
      request.auth.user.id,
      parseId(verificationId),
      input.data
    );
  }

  @Get("verifications/:verificationId")
  metadata(
    @Req() request: AuthenticatedRequest,
    @Param("verificationId") verificationId: string
  ) {
    return this.verifications.metadata(
      request.auth.user,
      parseId(verificationId)
    );
  }

  @Post("verifications/:verificationId/private-content")
  privateContent(
    @Req() request: AuthenticatedRequest,
    @Param("verificationId") verificationId: string
  ) {
    return this.verifications.privateContent(
      request.auth.user,
      parseId(verificationId)
    );
  }

  @Get("internal/verifications")
  @RequireRoles("MODERATOR", "ADMINISTRATOR")
  moderationQueue() {
    return this.verifications.moderationQueue();
  }

  @Patch("internal/verifications/:verificationId/scan")
  @RequireRoles("MODERATOR", "ADMINISTRATOR")
  scan(
    @Req() request: AuthenticatedRequest,
    @Param("verificationId") verificationId: string,
    @Body() body: unknown
  ) {
    const input = verificationScanInputSchema.safeParse(body);
    if (!input.success) throw invalid("Scan result validation failed.");
    return this.verifications.updateScan(
      request.auth.user.id,
      parseId(verificationId),
      input.data.result
    );
  }

  @Post("internal/verifications/retention/run")
  @RequireRoles("ADMINISTRATOR")
  async runRetention() {
    const [verifications, correctionEvidence] = await Promise.all([
      this.verifications.runRetention(),
      this.corrections.runEvidenceRetention()
    ]);
    return {
      correctionEvidence,
      deleted: verifications.deleted + correctionEvidence.deleted,
      evaluatedAt: verifications.evaluatedAt,
      verifications
    };
  }
}
