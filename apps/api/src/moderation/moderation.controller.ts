import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Req,
  UseGuards
} from "@nestjs/common";
import { z } from "zod";

import { moderationInputSchema } from "@repo/types";

import {
  type AuthenticatedRequest,
  RequireRoles,
  SessionAuthGuard
} from "../auth/auth.guard.js";
import { ModerationService } from "./moderation.service.js";

const idSchema = z.string().uuid();

@Controller("admin/reviews")
@UseGuards(SessionAuthGuard)
@RequireRoles("MODERATOR", "ADMINISTRATOR")
export class ModerationController {
  constructor(
    @Inject(ModerationService)
    private readonly moderation: ModerationService
  ) {}

  @Get("pending")
  queue() {
    return this.moderation.queue();
  }

  @Post(":reviewId/actions")
  act(
    @Req() request: AuthenticatedRequest,
    @Param("reviewId") reviewId: string,
    @Body() body: unknown
  ) {
    const id = idSchema.safeParse(reviewId);
    const input = moderationInputSchema.safeParse(body);
    if (!id.success || !input.success) {
      throw new BadRequestException({
        error: {
          code: "VALIDATION_ERROR",
          message: "Moderation action validation failed."
        }
      });
    }
    return this.moderation.act(request.auth.user, id.data, input.data);
  }
}
