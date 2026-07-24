import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

import type { AuthenticatedUser } from "@repo/types";

import {
  authCookieName,
  SessionService,
  type AuthSession
} from "./session.service.js";

const roleMetadataKey = "required-auth-roles";

export const RequireRoles = (...roles: Array<AuthenticatedUser["role"]>) =>
  SetMetadata(roleMetadataKey, roles);

export interface AuthenticatedRequest {
  auth: AuthSession;
  headers: {
    cookie?: string;
  };
}

function cookieValue(header: string | undefined, name: string) {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return undefined;
}

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(SessionService) private readonly sessions: SessionService
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = cookieValue(request.headers.cookie, authCookieName());
    const session = await this.sessions.authenticate(token);
    if (session === null) {
      throw new UnauthorizedException({
        error: {
          code: "AUTH_REQUIRED",
          message: "A valid session is required."
        }
      });
    }
    const requiredRoles =
      this.reflector.getAllAndOverride<Array<AuthenticatedUser["role"]>>(
        roleMetadataKey,
        [context.getHandler(), context.getClass()]
      ) ?? [];
    if (
      requiredRoles.length > 0 &&
      !requiredRoles.includes(session.user.role)
    ) {
      throw new ForbiddenException({
        error: {
          code: "FORBIDDEN",
          message: "This account does not have the required role."
        }
      });
    }
    request.auth = session;
    return true;
  }
}
