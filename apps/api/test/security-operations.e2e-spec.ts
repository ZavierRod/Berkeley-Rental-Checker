import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma, seedFictionalProperties } from "@repo/db";

import { AppModule } from "../src/app.module.js";
import { OperationalMetricsService } from "../src/operations/operational-metrics.service.js";

describe("cross-cutting security and privacy-safe operations", () => {
  let app: INestApplication;
  let operationsUserId: string | null = null;

  beforeAll(async () => {
    process.env.WEB_ORIGIN = "http://localhost:3000";
    process.env.OPERATIONAL_LOGS_ENABLED = "false";
    await seedFictionalProperties(prisma);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
  });

  afterAll(async () => {
    if (operationsUserId !== null) {
      await prisma.user.delete({ where: { id: operationsUserId } });
    }
    await app.close();
  });

  it("sets defensive headers, request IDs, cache policy, and readiness checks", async () => {
    const live = await request(app.getHttpServer())
      .get("/api/health/live")
      .expect(200);
    expect(live.headers).toMatchObject({
      "content-security-policy":
        "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "cross-origin-opener-policy": "same-origin",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY"
    });
    expect(live.headers["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f-]{27}$/i
    );
    expect(live.headers["ratelimit-limit"]).toBe("600");

    const readiness = await request(app.getHttpServer())
      .get("/api/health/ready")
      .expect(200);
    expect(readiness.body).toEqual({
      checks: { database: "ok", privateStorage: "ok" },
      service: "api",
      status: "ready"
    });

    const privateResponse = await request(app.getHttpServer())
      .get("/api/account")
      .expect(401);
    expect(privateResponse.headers["cache-control"]).toBe("no-store");
  });

  it("rejects cross-origin and cross-site unsafe requests before parsing input", async () => {
    const crossOrigin = await request(app.getHttpServer())
      .post("/api/research-requests")
      .set("Origin", "https://attacker.example")
      .send({ address: "1 Fictional Way, Berkeley, CA" })
      .expect(403);
    expect(crossOrigin.body.error.code).toBe("CROSS_SITE_WRITE_BLOCKED");

    await request(app.getHttpServer())
      .post("/api/research-requests")
      .set("Sec-Fetch-Site", "cross-site")
      .send({ address: "1 Fictional Way, Berkeley, CA" })
      .expect(403);
  });

  it("freezes every unsafe method while public research stays available", async () => {
    process.env.PILOT_EMERGENCY_WRITE_FREEZE = "true";
    try {
      const blocked = await request(app.getHttpServer())
        .post("/api/research-requests")
        .set("Origin", "http://localhost:3000")
        .send({ address: "1 Fictional Way, Berkeley, CA" })
        .expect(503);
      expect(blocked.headers).toMatchObject({
        "cache-control": "no-store",
        "retry-after": "300",
        "x-pilot-write-mode": "frozen"
      });
      expect(blocked.body.error.code).toBe("PILOT_WRITES_FROZEN");

      await request(app.getHttpServer())
        .get("/api/properties/search")
        .query({ q: "fictional" })
        .expect(200);
      await request(app.getHttpServer()).get("/api/resources").expect(200);
      await request(app.getHttpServer()).get("/api/health/ready").expect(200);
    } finally {
      delete process.env.PILOT_EMERGENCY_WRITE_FREEZE;
    }
  });

  it("treats injection strings as data and rejects unexpected auth fields", async () => {
    const search = await request(app.getHttpServer())
      .get("/api/properties/search")
      .query({ q: "' OR 1=1; DROP TABLE properties; --" })
      .expect(200);
    expect(search.body.data).toEqual([]);

    await request(app.getHttpServer())
      .post("/api/auth/local/register")
      .set("Origin", "http://localhost:3000")
      .send({
        displayName: "<script>alert(1)</script>",
        email: "injection@example.invalid",
        password: "FictionalPass123",
        role: "ADMINISTRATOR"
      })
      .expect(400);
  });

  it("rate-limits bearer-link probing without retaining a raw client address", async () => {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      await request(app.getHttpServer())
        .get(`/api/shared-reports/${"x".repeat(42)}${attempt % 10}`)
        .expect(404);
    }
    const blocked = await request(app.getHttpServer())
      .get(`/api/shared-reports/${"y".repeat(43)}`)
      .expect(429);
    expect(blocked.headers["retry-after"]).toBeDefined();
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
  });

  it("keeps operational metrics aggregate and administrator-only", async () => {
    await request(app.getHttpServer())
      .get("/api/internal/operations/metrics")
      .expect(401);
    const registered = await request(app.getHttpServer())
      .post("/api/auth/local/register")
      .send({
        displayName: "T26 Operations",
        email: `t26-operations-${Date.now()}@example.invalid`,
        password: "FictionalPass123"
      })
      .expect(201);
    operationsUserId = registered.body.user.id as string;
    const cookie = String(registered.headers["set-cookie"]).split(";")[0]!;
    await request(app.getHttpServer())
      .get("/api/internal/operations/metrics")
      .set("Cookie", cookie)
      .expect(403);
    await request(app.getHttpServer())
      .post("/api/internal/operations/alerts/test")
      .set("Cookie", cookie)
      .expect(403);
    await prisma.user.update({
      data: { role: "ADMINISTRATOR" },
      where: { id: operationsUserId }
    });
    const operationalResponse = await request(app.getHttpServer())
      .get("/api/internal/operations/metrics")
      .set("Cookie", cookie)
      .expect(200);
    expect(operationalResponse.body).toHaveProperty("ingestion.statusCounts");
    const disabledAlert = await request(app.getHttpServer())
      .post("/api/internal/operations/alerts/test")
      .set("Cookie", cookie)
      .expect(503);
    expect(disabledAlert.body.error.code).toBe("ALERT_DELIVERY_DISABLED");

    const metrics = app.get(OperationalMetricsService).snapshot();
    const serialized = JSON.stringify({
      abuseBlocks: metrics.abuseBlocks,
      analytics: metrics.analytics,
      requests: metrics.requests
    });
    expect(metrics.privacy).toMatch(/Aggregate counters only/i);
    expect(serialized).not.toMatch(
      /injection@example|attacker\.example|Fictional Way|user-agent|x{20}/i
    );
    expect(metrics.abuseBlocks).toMatchObject({
      cross_site_write: 2,
      "shared-reports": 1
    });
  });

  it("meets seeded pilot API latency budgets and keeps hot-path indexes", async () => {
    const p95 = (samples: number[]) =>
      [...samples].sort((left, right) => left - right)[
        Math.ceil(samples.length * 0.95) - 1
      ]!;
    const measure = async (path: string, count = 20) => {
      await request(app.getHttpServer()).get(path).expect(200);
      const samples: number[] = [];
      for (let index = 0; index < count; index += 1) {
        const start = performance.now();
        await request(app.getHttpServer()).get(path).expect(200);
        samples.push(performance.now() - start);
      }
      return p95(samples);
    };

    expect(
      await measure("/api/properties/10000000-0000-4000-8000-000000000001")
    ).toBeLessThanOrEqual(250);
    expect(
      await measure("/api/properties/search?q=fictional")
    ).toBeLessThanOrEqual(300);
    expect(await measure("/api/health/ready", 10)).toBeLessThanOrEqual(250);

    const indexes = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname
      FROM pg_indexes
      WHERE schemaname = 'public'
    `;
    const names = indexes.map(({ indexname }) => indexname);
    expect(names).toEqual(
      expect.arrayContaining([
        "properties_search_address_trgm_idx",
        "address_aliases_search_address_trgm_idx",
        "official_records_property_status_opened_idx",
        "source_coverage_property_state_idx",
        "reviews_property_status_idx",
        "correction_evidence_retention_idx"
      ])
    );
  });
});
