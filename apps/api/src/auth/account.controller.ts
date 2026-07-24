import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Req,
  Res,
  UseGuards
} from "@nestjs/common";
import { z } from "zod";

import {
  roleUpdateInputSchema,
  userProfileUpdateInputSchema
} from "@repo/types";

import { AccountService } from "./account.service.js";
import {
  type AuthenticatedRequest,
  RequireRoles,
  SessionAuthGuard
} from "./auth.guard.js";
import { authCookieName, type CookieResponse } from "./session.service.js";

function invalid(issues: string[]) {
  return new BadRequestException({
    error: {
      code: "VALIDATION_ERROR",
      issues,
      message: "Account input validation failed."
    }
  });
}

@Controller("account")
@UseGuards(SessionAuthGuard)
export class AccountController {
  constructor(
    @Inject(AccountService) private readonly accounts: AccountService
  ) {}

  @Get()
  profile(@Req() request: AuthenticatedRequest) {
    return this.accounts.profile(request.auth.user.id);
  }

  @Patch("profile")
  updateProfile(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    const parsed = userProfileUpdateInputSchema.safeParse(body);
    if (!parsed.success) {
      throw invalid(parsed.error.issues.map((issue) => issue.message));
    }
    return this.accounts.updateProfile(request.auth.user.id, parsed.data);
  }

  @Get("export")
  export(@Req() request: AuthenticatedRequest) {
    return this.accounts.export(request.auth.user.id);
  }

  @Delete()
  async delete(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: CookieResponse
  ) {
    await this.accounts.delete(request.auth.user.id);
    response.clearCookie(authCookieName(), {
      httpOnly: true,
      path: "/",
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production"
    });
    return { deleted: true };
  }
}

@Controller("internal/users")
@UseGuards(SessionAuthGuard)
@RequireRoles("ADMINISTRATOR")
export class UserAdministrationController {
  constructor(
    @Inject(AccountService) private readonly accounts: AccountService
  ) {}

  @Patch(":userId/role")
  updateRole(
    @Req() request: AuthenticatedRequest,
    @Param("userId") userId: string,
    @Body() body: unknown
  ) {
    const id = z.string().uuid().safeParse(userId);
    const role = roleUpdateInputSchema.safeParse(body);
    if (!id.success || !role.success) {
      throw invalid([
        ...(id.success ? [] : ["User ID must be a valid UUID."]),
        ...(role.success ? [] : role.error.issues.map((issue) => issue.message))
      ]);
    }
    return this.accounts.updateRole(request.auth.user.id, id.data, role.data);
  }
}

@Controller("internal/moderation")
@UseGuards(SessionAuthGuard)
@RequireRoles("MODERATOR", "ADMINISTRATOR")
export class ModerationFoundationController {
  @Get("access-check")
  accessCheck(@Req() request: AuthenticatedRequest) {
    return {
      authorized: true,
      role: request.auth.user.role
    };
  }
}
