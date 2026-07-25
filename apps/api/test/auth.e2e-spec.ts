import { createHash, randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma, seedFictionalProperties } from "@repo/db";
import {
  accountExportSchema,
  authenticatedUserSchema,
  sessionResponseSchema
} from "@repo/types";

import { AppModule } from "../src/app.module.js";

const password = "FictionalPass123";
const createdUserIds: string[] = [];
const runId = randomUUID();
const regularEmail = `regular.user.${runId}@example.invalid`;
const regularEmailDisplay = `Regular.User.${runId}@Example.invalid`;
const moderatorTargetEmail = `moderator-target.${runId}@example.invalid`;

function sessionCookie(response: request.Response) {
  const header = response.headers["set-cookie"];
  const value = Array.isArray(header) ? header[0] : header;
  if (!value) throw new Error("Expected a session cookie.");
  return {
    cookie: value.split(";")[0]!,
    full: value,
    token: value.split(";")[0]!.split("=")[1]!
  };
}

describe("local authentication and account foundation", () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.LOCAL_AUTH_ENABLED = "true";
    process.env.AUTH_COOKIE_NAME = "brc_session";
    process.env.AUTH_SESSION_DAYS = "7";
    await seedFictionalProperties(prisma);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } }
      });
    }
    await app.close();
  });

  it("keeps public property and organization research anonymous", async () => {
    await request(app.getHttpServer())
      .get("/api/properties/10000000-0000-4000-8000-000000000001")
      .expect(200);
    await request(app.getHttpServer())
      .get("/api/organizations/90000000-0000-4000-8000-000000000003")
      .expect(200);
  });

  it("rejects unauthenticated protected and role-gated requests", async () => {
    expect(
      (await request(app.getHttpServer()).get("/api/auth/session").expect(401))
        .body.error.code
    ).toBe("AUTH_REQUIRED");
    await request(app.getHttpServer()).get("/api/account").expect(401);
    await request(app.getHttpServer())
      .get("/api/internal/moderation/access-check")
      .expect(401);
  });

  it("validates registration and rejects role injection", async () => {
    await request(app.getHttpServer())
      .post("/api/auth/local/register")
      .send({
        displayName: "Injected Admin",
        email: "injected-admin@example.invalid",
        password,
        role: "ADMINISTRATOR"
      })
      .expect(400);
    await request(app.getHttpServer())
      .post("/api/auth/local/register")
      .send({
        displayName: "Weak Password",
        email: "weak@example.invalid",
        password: "short"
      })
      .expect(400);
  });

  it("registers with a hashed credential and opaque hashed session cookie", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/auth/local/register")
      .send({
        displayName: "Fictional Regular User",
        email: regularEmailDisplay,
        password
      })
      .expect(201);
    const session = sessionResponseSchema.parse(response.body);
    const cookie = sessionCookie(response);
    createdUserIds.push(session.user.id);

    expect(session.user).toMatchObject({
      email: regularEmailDisplay,
      role: "USER",
      status: "ACTIVE"
    });
    expect(cookie.full).toContain("HttpOnly");
    expect(cookie.full).toContain("SameSite=Strict");
    expect(cookie.full).toContain("Path=/");
    expect(JSON.stringify(response.body)).not.toMatch(
      /password|credential|token|hash/i
    );

    const identity = await prisma.authenticationIdentity.findFirstOrThrow({
      where: { userId: session.user.id }
    });
    const storedSession = await prisma.userSession.findFirstOrThrow({
      where: { userId: session.user.id }
    });
    expect(identity.credentialHash).toMatch(/^scrypt\$/);
    expect(identity.credentialHash).not.toContain(password);
    expect(storedSession.tokenHash).toBe(
      createHash("sha256").update(cookie.token).digest("hex")
    );
    expect(storedSession.tokenHash).not.toBe(cookie.token);

    await request(app.getHttpServer())
      .post("/api/auth/local/register")
      .send({
        displayName: "Duplicate",
        email: regularEmail,
        password
      })
      .expect(409);
  });

  it("uses generic login failure, restores a session, and revokes it on logout", async () => {
    const failed = await request(app.getHttpServer())
      .post("/api/auth/local/login")
      .send({
        email: regularEmail,
        password: "WrongPassword999"
      })
      .expect(401);
    expect(failed.body.error).toEqual({
      code: "INVALID_CREDENTIALS",
      message: "Email or password is invalid."
    });

    const login = await request(app.getHttpServer())
      .post("/api/auth/local/login")
      .send({ email: regularEmail, password })
      .expect(201);
    const cookie = sessionCookie(login);
    const session = sessionResponseSchema.parse(login.body);

    await request(app.getHttpServer())
      .get("/api/auth/session")
      .set("Cookie", cookie.cookie)
      .expect(200);
    const logout = await request(app.getHttpServer())
      .post("/api/auth/logout")
      .set("Cookie", cookie.cookie)
      .expect(201);
    expect(String(logout.headers["set-cookie"])).toContain("brc_session=;");
    await request(app.getHttpServer())
      .get("/api/auth/session")
      .set("Cookie", cookie.cookie)
      .expect(401);
    expect(
      await prisma.userSession.count({
        where: { revokedAt: { not: null }, userId: session.user.id }
      })
    ).toBeGreaterThan(0);
  });

  it("forbids regular users from moderation and role escalation", async () => {
    const login = await request(app.getHttpServer())
      .post("/api/auth/local/login")
      .send({ email: regularEmail, password })
      .expect(201);
    const cookie = sessionCookie(login).cookie;
    const user = sessionResponseSchema.parse(login.body).user;

    await request(app.getHttpServer())
      .get("/api/internal/moderation/access-check")
      .set("Cookie", cookie)
      .expect(403);
    await request(app.getHttpServer())
      .patch(`/api/internal/users/${user.id}/role`)
      .set("Cookie", cookie)
      .send({ role: "ADMINISTRATOR" })
      .expect(403);
    await request(app.getHttpServer())
      .patch("/api/account/profile")
      .set("Cookie", cookie)
      .send({
        displayName: "Escalation Attempt",
        locale: "en-US",
        role: "ADMINISTRATOR"
      })
      .expect(400);
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).role
    ).toBe("USER");
  });

  it("allows only an administrator to grant a moderator role", async () => {
    const targetResponse = await request(app.getHttpServer())
      .post("/api/auth/local/register")
      .send({
        displayName: "Fictional Moderator Target",
        email: moderatorTargetEmail,
        password
      })
      .expect(201);
    const target = sessionResponseSchema.parse(targetResponse.body).user;
    const targetCookie = sessionCookie(targetResponse).cookie;
    createdUserIds.push(target.id);

    const adminId = createdUserIds[0]!;
    await prisma.user.update({
      data: { role: "ADMINISTRATOR" },
      where: { id: adminId }
    });
    const adminLogin = await request(app.getHttpServer())
      .post("/api/auth/local/login")
      .send({ email: regularEmail, password })
      .expect(201);
    const adminCookie = sessionCookie(adminLogin).cookie;

    const promoted = await request(app.getHttpServer())
      .patch(`/api/internal/users/${target.id}/role`)
      .set("Cookie", adminCookie)
      .send({ role: "MODERATOR" })
      .expect(200);
    expect(authenticatedUserSchema.parse(promoted.body).role).toBe("MODERATOR");

    const access = await request(app.getHttpServer())
      .get("/api/internal/moderation/access-check")
      .set("Cookie", targetCookie)
      .expect(200);
    expect(access.body).toEqual({ authorized: true, role: "MODERATOR" });
  });

  it("updates, exports, expires, and deletes an account without sensitive hashes", async () => {
    const targetId = createdUserIds[1]!;
    const login = await request(app.getHttpServer())
      .post("/api/auth/local/login")
      .send({ email: moderatorTargetEmail, password })
      .expect(201);
    const cookie = sessionCookie(login).cookie;

    const updated = await request(app.getHttpServer())
      .patch("/api/account/profile")
      .set("Cookie", cookie)
      .send({ displayName: "Updated Private Name", locale: "en-US" })
      .expect(200);
    expect(
      authenticatedUserSchema.parse(updated.body).profile.displayName
    ).toBe("Updated Private Name");

    const exported = await request(app.getHttpServer())
      .get("/api/account/export")
      .set("Cookie", cookie)
      .expect(200);
    expect(accountExportSchema.parse(exported.body).user.id).toBe(targetId);
    expect(JSON.stringify(exported.body)).not.toMatch(
      /credentialHash|tokenHash|password/i
    );

    const expiring = await request(app.getHttpServer())
      .post("/api/auth/local/login")
      .send({ email: moderatorTargetEmail, password })
      .expect(201);
    const expiringCookie = sessionCookie(expiring);
    const session = await prisma.userSession.findUniqueOrThrow({
      where: {
        tokenHash: createHash("sha256")
          .update(expiringCookie.token)
          .digest("hex")
      }
    });
    await prisma.userSession.update({
      data: { expiresAt: new Date(session.createdAt.getTime() + 1) },
      where: { id: session.id }
    });
    await request(app.getHttpServer())
      .get("/api/auth/session")
      .set("Cookie", expiringCookie.cookie)
      .expect(401);

    await request(app.getHttpServer())
      .delete("/api/account")
      .set("Cookie", cookie)
      .expect(200);
    const deleted = await prisma.user.findUniqueOrThrow({
      where: { id: targetId }
    });
    expect(deleted).toMatchObject({ role: "MODERATOR", status: "DELETED" });
    expect(deleted.email).toBe(`deleted-${targetId}@example.invalid`);
    expect(
      await prisma.authenticationIdentity.count({ where: { userId: targetId } })
    ).toBe(0);
    expect(
      await prisma.userProfile.count({ where: { userId: targetId } })
    ).toBe(0);
    await request(app.getHttpServer())
      .get("/api/auth/session")
      .set("Cookie", cookie)
      .expect(401);
  });
});
