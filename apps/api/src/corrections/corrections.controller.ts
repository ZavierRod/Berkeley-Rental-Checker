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
  correctionCreateInputSchema,
  correctionEvidenceUploadSchema,
  correctionResolveInputSchema,
  correctionReviewInputSchema,
  correctionSupplementInputSchema,
  ownerResponseCreateInputSchema,
  ownerResponseModerationInputSchema
} from "@repo/types";

import {
  type AuthenticatedRequest,
  RequireRoles,
  SessionAuthGuard
} from "../auth/auth.guard.js";
import { CorrectionsService } from "./corrections.service.js";
import { OwnerResponsesService } from "./owner-responses.service.js";

const idSchema = z.string().uuid();
function id(value: string) {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw new BadRequestException("Invalid ID.");
  return parsed.data;
}
function parse<T>(
  schema: {
    safeParse(value: unknown): { success: true; data: T } | { success: false };
  },
  body: unknown
) {
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    throw new BadRequestException({
      error: {
        code: "VALIDATION_ERROR",
        message: "Correction workflow validation failed."
      }
    });
  return parsed.data;
}

@Controller()
export class CorrectionsController {
  constructor(
    @Inject(CorrectionsService)
    private readonly corrections: CorrectionsService,
    @Inject(OwnerResponsesService)
    private readonly responses: OwnerResponsesService
  ) {}

  @Post("corrections")
  @UseGuards(SessionAuthGuard)
  create(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.corrections.create(
      request.auth.user,
      parse(correctionCreateInputSchema, body)
    );
  }

  @Get("account/corrections")
  @UseGuards(SessionAuthGuard)
  mine(@Req() request: AuthenticatedRequest) {
    return this.corrections.mine(request.auth.user.id);
  }

  @Get("account/notices")
  @UseGuards(SessionAuthGuard)
  notices(@Req() request: AuthenticatedRequest) {
    return this.corrections.notices(request.auth.user.id);
  }

  @Patch("account/notices/:noticeId/read")
  @UseGuards(SessionAuthGuard)
  readNotice(
    @Req() request: AuthenticatedRequest,
    @Param("noticeId") noticeId: string
  ) {
    return this.corrections.readNotice(request.auth.user.id, id(noticeId));
  }

  @Patch("corrections/:correctionId")
  @UseGuards(SessionAuthGuard)
  supplement(
    @Req() request: AuthenticatedRequest,
    @Param("correctionId") correctionId: string,
    @Body() body: unknown
  ) {
    return this.corrections.supplement(
      request.auth.user,
      id(correctionId),
      parse(correctionSupplementInputSchema, body).explanation
    );
  }

  @Post("corrections/:correctionId/evidence")
  @UseGuards(SessionAuthGuard)
  evidence(
    @Req() request: AuthenticatedRequest,
    @Param("correctionId") correctionId: string,
    @Body() body: unknown
  ) {
    const input = parse(correctionEvidenceUploadSchema, body);
    return this.corrections.uploadEvidence(
      request.auth.user,
      id(correctionId),
      input.contentType,
      input.contentBase64
    );
  }

  @Post("correction-evidence/:evidenceId/access")
  @UseGuards(SessionAuthGuard)
  accessEvidence(
    @Req() request: AuthenticatedRequest,
    @Param("evidenceId") evidenceId: string,
    @Body() body: unknown
  ) {
    const reason = parse(
      z.object({ reason: z.string().trim().min(10).max(240) }).strict(),
      body
    ).reason;
    return this.corrections.evidence(request.auth.user, id(evidenceId), reason);
  }

  @Patch("admin/correction-evidence/:evidenceId/scan")
  @RequireRoles("MODERATOR", "ADMINISTRATOR")
  @UseGuards(SessionAuthGuard)
  scanEvidence(
    @Req() request: AuthenticatedRequest,
    @Param("evidenceId") evidenceId: string,
    @Body() body: unknown
  ) {
    const input = parse(
      z.object({ result: z.enum(["CLEAN", "REJECTED"]) }).strict(),
      body
    );
    return this.corrections.updateEvidenceScan(
      request.auth.user.id,
      id(evidenceId),
      input.result
    );
  }

  @Get("admin/corrections")
  @RequireRoles("MODERATOR", "ADMINISTRATOR")
  @UseGuards(SessionAuthGuard)
  queue() {
    return this.corrections.queue();
  }

  @Post("admin/corrections/:correctionId/review")
  @RequireRoles("ADMINISTRATOR")
  @UseGuards(SessionAuthGuard)
  review(
    @Req() request: AuthenticatedRequest,
    @Param("correctionId") correctionId: string,
    @Body() body: unknown
  ) {
    const input = parse(correctionReviewInputSchema, body);
    return this.corrections.review(
      request.auth.user,
      id(correctionId),
      input.action,
      input.note
    );
  }

  @Post("admin/corrections/:correctionId/resolve")
  @RequireRoles("ADMINISTRATOR")
  @UseGuards(SessionAuthGuard)
  resolve(
    @Req() request: AuthenticatedRequest,
    @Param("correctionId") correctionId: string,
    @Body() body: unknown
  ) {
    return this.corrections.resolve(
      request.auth.user,
      id(correctionId),
      parse(correctionResolveInputSchema, body)
    );
  }

  @Get("properties/:propertyId/correction-context")
  propertyContext(@Param("propertyId") propertyId: string) {
    return this.corrections.publicContext({ propertyId: id(propertyId) });
  }

  @Get("organizations/:organizationId/correction-context")
  organizationContext(@Param("organizationId") organizationId: string) {
    return this.corrections.publicContext({
      organizationId: id(organizationId)
    });
  }

  @Get("reviews/:reviewId/correction-context")
  reviewContext(@Param("reviewId") reviewId: string) {
    return this.corrections.publicContext({ reviewId: id(reviewId) });
  }

  @Post("reviews/:reviewId/responses")
  @UseGuards(SessionAuthGuard)
  response(
    @Req() request: AuthenticatedRequest,
    @Param("reviewId") reviewId: string,
    @Body() body: unknown
  ) {
    return this.responses.create(
      request.auth.user,
      id(reviewId),
      parse(ownerResponseCreateInputSchema, body).body
    );
  }

  @Patch("responses/:responseId")
  @UseGuards(SessionAuthGuard)
  editResponse(
    @Req() request: AuthenticatedRequest,
    @Param("responseId") responseId: string,
    @Body() body: unknown
  ) {
    return this.responses.update(
      request.auth.user,
      id(responseId),
      parse(ownerResponseCreateInputSchema, body).body
    );
  }

  @Get("admin/responses")
  @RequireRoles("MODERATOR", "ADMINISTRATOR")
  @UseGuards(SessionAuthGuard)
  responseQueue() {
    return this.responses.queue();
  }

  @Post("admin/responses/:responseId/moderate")
  @RequireRoles("MODERATOR", "ADMINISTRATOR")
  @UseGuards(SessionAuthGuard)
  moderateResponse(
    @Req() request: AuthenticatedRequest,
    @Param("responseId") responseId: string,
    @Body() body: unknown
  ) {
    return this.responses.moderate(
      request.auth.user,
      id(responseId),
      parse(ownerResponseModerationInputSchema, body)
    );
  }
}
