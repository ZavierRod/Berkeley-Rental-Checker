import { Injectable } from "@nestjs/common";
import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@repo/db";
import { authenticatedUserSchema, type AuthenticatedUser } from "@repo/types";

export interface AuthSession {
  sessionId: string;
  user: AuthenticatedUser;
}

export function authCookieName() {
  return process.env.AUTH_COOKIE_NAME ?? "brc_session";
}

export function authSessionDays() {
  const parsed = Number(process.env.AUTH_SESSION_DAYS ?? "7");
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 30 ? parsed : 7;
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    maxAge: authSessionDays() * 24 * 60 * 60 * 1000,
    path: "/",
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production"
  };
}

export interface CookieResponse {
  clearCookie(
    name: string,
    options: Omit<ReturnType<typeof sessionCookieOptions>, "maxAge">
  ): void;
  cookie(
    name: string,
    value: string,
    options: ReturnType<typeof sessionCookieOptions>
  ): void;
}

@Injectable()
export class SessionService {
  async issue(userId: string) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(
      Date.now() + authSessionDays() * 24 * 60 * 60 * 1000
    );
    const session = await prisma.userSession.create({
      data: {
        expiresAt,
        tokenHash: tokenHash(token),
        userId
      }
    });
    await prisma.accountAuditEvent.create({
      data: {
        action: "LOGIN",
        actor: "session-service",
        metadata: { sessionId: session.id },
        userId
      }
    });
    return { expiresAt, sessionId: session.id, token };
  }

  async authenticate(token: string | undefined): Promise<AuthSession | null> {
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
    const session = await prisma.userSession.findUnique({
      include: { user: { include: { profile: true } } },
      where: { tokenHash: tokenHash(token) }
    });
    if (
      session === null ||
      session.revokedAt !== null ||
      session.expiresAt.getTime() <= Date.now() ||
      session.user.status !== "ACTIVE" ||
      session.user.profile === null
    ) {
      return null;
    }
    if (Date.now() - session.lastUsedAt.getTime() > 5 * 60 * 1000) {
      await prisma.userSession.update({
        data: { lastUsedAt: new Date() },
        where: { id: session.id }
      });
    }
    return {
      sessionId: session.id,
      user: authenticatedUserSchema.parse({
        email: session.user.email,
        id: session.user.id,
        profile: session.user.profile,
        role: session.user.role,
        status: session.user.status
      })
    };
  }

  async revoke(sessionId: string, userId: string) {
    await prisma.$transaction([
      prisma.userSession.updateMany({
        data: { revokedAt: new Date() },
        where: { id: sessionId, userId }
      }),
      prisma.accountAuditEvent.create({
        data: {
          action: "LOGOUT",
          actor: "session-service",
          metadata: { sessionId },
          userId
        }
      })
    ]);
  }
}
