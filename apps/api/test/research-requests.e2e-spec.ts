import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma } from "@repo/db";
import { researchRequestResponseSchema } from "@repo/types";

import { AppModule } from "../src/app.module.js";
import { ResearchRequestRateLimiter } from "../src/research-requests/research-request-rate-limiter.js";

const primaryAddress = "9911 Queue Example Street, Berkeley, CA 94704";
const normalizedPrimary = "9911 queue example st berkeley ca 94704";
const throttledAddress = "9922 Throttle Example Road, Berkeley, CA 94703";
const normalizedThrottled = "9922 throttle example rd berkeley ca 94703";

describe("anonymous research requests", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
  });

  afterAll(async () => {
    await prisma.researchRequest.deleteMany({
      where: {
        normalizedAddress: {
          in: [normalizedPrimary, normalizedThrottled]
        }
      }
    });
    await app.close();
  });

  it("queues a normalized anonymous address without publishing a property", async () => {
    const propertyCountBefore = await prisma.property.count();
    const response = await request(app.getHttpServer())
      .post("/api/research-requests")
      .send({ address: primaryAddress })
      .expect(201);
    const result = researchRequestResponseSchema.parse(response.body);

    expect(result.data).toMatchObject({
      created: true,
      normalizedAddress: normalizedPrimary,
      requestCount: 1,
      status: "QUEUED"
    });
    expect(await prisma.property.count()).toBe(propertyCountBefore);
    expect(
      await prisma.researchRequest.findUnique({
        where: { normalizedAddress: normalizedPrimary }
      })
    ).toMatchObject({
      displayAddress: primaryAddress,
      requestCount: 1,
      status: "QUEUED"
    });
  });

  it("consolidates duplicate normalized requests", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/research-requests")
      .send({
        address: "9911 Queue Example St., Berkeley, California 94704"
      })
      .expect(201);
    const result = researchRequestResponseSchema.parse(response.body);

    expect(result.data.created).toBe(false);
    expect(result.data.requestCount).toBe(2);
    expect(
      await prisma.researchRequest.count({
        where: { normalizedAddress: normalizedPrimary }
      })
    ).toBe(1);
  });

  it.each([
    ["missing street number", "Queue Example Street, Berkeley, CA"],
    ["outside Berkeley", "9911 Queue Example Street, Oakland, CA 94607"],
    ["missing California", "9911 Queue Example Street, Berkeley"],
    ["oversized", `9911 ${"x".repeat(230)}, Berkeley, CA`]
  ])("rejects an invalid request: %s", async (_label, address) => {
    const response = await request(app.getHttpServer())
      .post("/api/research-requests")
      .send({ address })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("stores an admin-readable queue without user identity columns", async () => {
    const columns = await prisma.$queryRaw<Array<{ columnName: string }>>`
      SELECT column_name AS "columnName"
      FROM information_schema.columns
      WHERE table_name = 'research_requests'
      ORDER BY column_name
    `;

    expect(columns.map((column) => column.columnName)).toEqual([
      "created_at",
      "display_address",
      "first_requested_at",
      "id",
      "last_requested_at",
      "normalized_address",
      "request_count",
      "status",
      "updated_at"
    ]);
  });

  it("throttles repeated requests without storing the client address", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    })
      .overrideProvider(ResearchRequestRateLimiter)
      .useValue(ResearchRequestRateLimiter.withLimits(1, 60_000))
      .compile();
    const throttledApp = moduleRef.createNestApplication();
    throttledApp.setGlobalPrefix("api");
    await throttledApp.init();

    try {
      await request(throttledApp.getHttpServer())
        .post("/api/research-requests")
        .send({ address: throttledAddress })
        .expect(201);
      const response = await request(throttledApp.getHttpServer())
        .post("/api/research-requests")
        .send({ address: throttledAddress })
        .expect(429);

      expect(response.body.error).toMatchObject({
        code: "RATE_LIMITED",
        retryAfterSeconds: 60
      });
    } finally {
      await throttledApp.close();
    }
  });
});
