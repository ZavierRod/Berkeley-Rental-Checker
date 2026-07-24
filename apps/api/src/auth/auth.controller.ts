import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards
} from "@nestjs/common";

import {
  localLoginInputSchema,
  localRegisterInputSchema,
  sessionResponseSchema
} from "@repo/types";

import { AuthenticationProvider } from "./authentication-provider.js";
import type { AuthenticatedRequest } from "./auth.guard.js";
import { SessionAuthGuard } from "./auth.guard.js";
import {
  authCookieName,
  type CookieResponse,
  sessionCookieOptions,
  SessionService
} from "./session.service.js";

function validationError(issues: string[]) {
  return new BadRequestException({
    error: {
      code: "VALIDATION_ERROR",
      issues,
      message: "Authentication input validation failed."
    }
  });
}

@Controller("auth")
export class AuthController {
  constructor(
    @Inject(AuthenticationProvider)
    private readonly provider: AuthenticationProvider,
    @Inject(SessionService)
    private readonly sessions: SessionService
  ) {}

  @Post("local/register")
  async register(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: CookieResponse
  ) {
    const parsed = localRegisterInputSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError(parsed.error.issues.map((issue) => issue.message));
    }
    const result = await this.provider.register(parsed.data);
    const session = await this.sessions.issue(result.userId);
    response.cookie(authCookieName(), session.token, sessionCookieOptions());
    return sessionResponseSchema.parse({
      authenticated: true,
      user: result.user
    });
  }

  @Post("local/login")
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: CookieResponse
  ) {
    const parsed = localLoginInputSchema.safeParse(body);
    if (!parsed.success) {
      throw validationError(parsed.error.issues.map((issue) => issue.message));
    }
    const result = await this.provider.authenticate(parsed.data);
    if (result === null) {
      throw new UnauthorizedException({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Email or password is invalid."
        }
      });
    }
    const session = await this.sessions.issue(result.userId);
    response.cookie(authCookieName(), session.token, sessionCookieOptions());
    return sessionResponseSchema.parse({
      authenticated: true,
      user: result.user
    });
  }

  @Get("session")
  @UseGuards(SessionAuthGuard)
  session(@Req() request: AuthenticatedRequest) {
    return sessionResponseSchema.parse({
      authenticated: true,
      user: request.auth.user
    });
  }

  @Post("logout")
  @UseGuards(SessionAuthGuard)
  async logout(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: CookieResponse
  ) {
    await this.sessions.revoke(request.auth.sessionId, request.auth.user.id);
    response.clearCookie(authCookieName(), {
      httpOnly: true,
      path: "/",
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production"
    });
    return { authenticated: false };
  }
}
