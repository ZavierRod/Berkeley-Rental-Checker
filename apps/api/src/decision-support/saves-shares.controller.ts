import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards
} from "@nestjs/common";
import { z } from "zod";

import {
  compareSavedPropertiesInputSchema,
  reportShareCreateSchema,
  savedPropertyCreateSchema,
  savedPropertyUpdateSchema
} from "@repo/types";

import {
  type AuthenticatedRequest,
  SessionAuthGuard
} from "../auth/auth.guard.js";
import { SavesSharesService } from "./saves-shares.service.js";

const idSchema = z.string().uuid();
const shareTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
function id(value: string) {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw new BadRequestException("Invalid ID.");
  return parsed.data;
}
function parse<T>(
  schema: {
    safeParse(
      value: unknown
    ):
      | { success: true; data: T }
      | { success: false; error: { issues: Array<{ message: string }> } };
  },
  value: unknown
): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new BadRequestException({
      error: {
        code: "VALIDATION_ERROR",
        issues: parsed.error.issues.map((issue) => issue.message),
        message: "Decision-support validation failed."
      }
    });
  return parsed.data;
}

@Controller()
export class SavesSharesController {
  constructor(
    @Inject(SavesSharesService)
    private readonly savesShares: SavesSharesService
  ) {}

  @Get("saved-properties")
  @UseGuards(SessionAuthGuard)
  list(@Req() request: AuthenticatedRequest) {
    return this.savesShares.list(request.auth.user.id);
  }

  @Post("saved-properties")
  @UseGuards(SessionAuthGuard)
  save(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.savesShares.save(
      request.auth.user.id,
      parse(savedPropertyCreateSchema, body)
    );
  }

  @Patch("saved-properties/:savedPropertyId")
  @UseGuards(SessionAuthGuard)
  update(
    @Req() request: AuthenticatedRequest,
    @Param("savedPropertyId") savedPropertyId: string,
    @Body() body: unknown
  ) {
    return this.savesShares.update(
      request.auth.user.id,
      id(savedPropertyId),
      parse(savedPropertyUpdateSchema, body)
    );
  }

  @Delete("saved-properties/:savedPropertyId")
  @UseGuards(SessionAuthGuard)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param("savedPropertyId") savedPropertyId: string
  ) {
    return this.savesShares.remove(request.auth.user.id, id(savedPropertyId));
  }

  @Post("saved-properties/compare")
  @UseGuards(SessionAuthGuard)
  compare(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.savesShares.compare(
      request.auth.user.id,
      parse(compareSavedPropertiesInputSchema, body).savedPropertyIds
    );
  }

  @Post("report-shares")
  @UseGuards(SessionAuthGuard)
  createShare(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.savesShares.createShare(
      request.auth.user.id,
      parse(reportShareCreateSchema, body)
    );
  }

  @Get("account/report-shares")
  @UseGuards(SessionAuthGuard)
  shares(@Req() request: AuthenticatedRequest) {
    return this.savesShares.shares(request.auth.user.id);
  }

  @Delete("report-shares/:shareId")
  @UseGuards(SessionAuthGuard)
  revoke(
    @Req() request: AuthenticatedRequest,
    @Param("shareId") shareId: string
  ) {
    return this.savesShares.revoke(request.auth.user.id, id(shareId));
  }

  @Get("shared-reports/:token")
  publicShare(@Param("token") token: string) {
    const parsed = shareTokenSchema.safeParse(token);
    if (!parsed.success)
      throw new NotFoundException("Shared report is unavailable.");
    return this.savesShares.publicShare(parsed.data);
  }
}
