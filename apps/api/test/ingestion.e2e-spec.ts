import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma } from "@repo/db";
import { ingestionContractVersion, ingestionSummarySchema } from "@repo/types";

import { AppModule } from "../src/app.module.js";

const token = "local-fictional-ingestion-token-change-me";
const sourceSlug = "fictional-ingestion-e2e";
const dryRunSlug = "fictional-ingestion-dry-run-e2e";
const collisionSlug = "real-source-collision-e2e";

function batch(
  jobKey: string,
  records: unknown[],
  overrides: Record<string, unknown> = {}
) {
  return {
    adapterErrors: [],
    adapterVersion: "fixture-1.0.0",
    contractVersion: ingestionContractVersion,
    dryRun: false,
    jobKey,
    parserVersion: "fixture-parser-1.0.0",
    records,
    retrievedAt: "2026-07-23T19:00:00.000Z",
    retryCount: 0,
    source: {
      approvalStatus: "PROTOTYPE_APPROVED",
      baseUrl: "fixture://fictional-ingestion-e2e/v1",
      isFictional: true,
      name: "Fictional ingestion e2e source",
      slug: sourceSlug,
      sourceType: "FICTIONAL_FIXTURE",
      termsNotes: "Synthetic test data only; not an official source."
    },
    ...overrides
  };
}

const firstRecord = {
  externalId: "fixture-001",
  rawPayload: { fictional: true, sourceValue: "A" },
  rawReference: "fixture://fictional-ingestion-e2e/v1#001",
  sourceUpdatedAt: "2026-07-20T00:00:00.000Z",
  values: {
    displayAddress: "1000 Fictional Way, Berkeley, CA 94720",
    unitCount: 4
  }
};
const secondRecord = {
  externalId: "fixture-002",
  values: {
    displayAddress: "2000 Example Avenue, Berkeley, CA 94704",
    unitCount: 2
  }
};

describe("fictional provenance ingestion", () => {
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
    const sources = await prisma.dataSource.findMany({
      select: { id: true },
      where: { slug: { in: [sourceSlug, dryRunSlug, collisionSlug] } }
    });
    const sourceIds = sources.map((source) => source.id);

    await prisma.sourceRecord.deleteMany({
      where: { dataSourceId: { in: sourceIds } }
    });
    await prisma.ingestionRun.deleteMany({
      where: { dataSourceId: { in: sourceIds } }
    });
    await prisma.dataSource.deleteMany({
      where: { id: { in: sourceIds } }
    });
    await app.close();
  });

  it("rejects missing authentication before accepting a batch", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .send(batch("unauthorized", [firstRecord]))
      .expect(401);

    expect(response.body.error.code).toBe("INGESTION_AUTH_REQUIRED");
  });

  it("persists source, run, raw metadata, and normalized provenance", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .set("x-ingestion-token", token)
      .send(batch("initial", [firstRecord, secondRecord]))
      .expect(201);
    const summary = ingestionSummarySchema.parse(response.body);

    expect(summary).toMatchObject({
      recordsCreated: 2,
      recordsFailed: 0,
      recordsRead: 2,
      status: "SUCCEEDED"
    });
    const stored = await prisma.sourceRecord.findFirstOrThrow({
      include: { dataSource: true, ingestionRun: true },
      where: {
        dataSource: { slug: sourceSlug },
        externalId: firstRecord.externalId
      }
    });
    expect(stored).toMatchObject({
      isFictional: true,
      parserVersion: "fixture-parser-1.0.0",
      rawReference: firstRecord.rawReference
    });
    expect(stored.normalizedPayload).toEqual(firstRecord.values);
    expect(stored.rawPayload).toEqual(firstRecord.rawPayload);
    expect(stored.retrievedAt.toISOString()).toBe("2026-07-23T19:00:00.000Z");
    expect(stored.dataSource).toMatchObject({
      approvalStatus: "PROTOTYPE_APPROVED",
      isFictional: true,
      sourceType: "FICTIONAL_FIXTURE"
    });
    expect(stored.ingestionRun.contractVersion).toBe(ingestionContractVersion);
  });

  it("returns the same run for a repeated job key without duplicates", async () => {
    const sourceBefore = await prisma.dataSource.findUniqueOrThrow({
      where: { slug: sourceSlug }
    });
    const before = await prisma.ingestionRun.count({
      where: { dataSource: { slug: sourceSlug } }
    });
    const response = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .set("x-ingestion-token", token)
      .send(batch("initial", [firstRecord, secondRecord]))
      .expect(201);
    const summary = ingestionSummarySchema.parse(response.body);

    expect(summary).toMatchObject({
      recordsCreated: 2,
      status: "SUCCEEDED"
    });
    expect(
      await prisma.ingestionRun.count({
        where: { dataSource: { slug: sourceSlug } }
      })
    ).toBe(before);
    expect(
      await prisma.sourceRecord.count({
        where: { dataSource: { slug: sourceSlug } }
      })
    ).toBe(2);
    expect(
      (
        await prisma.dataSource.findUniqueOrThrow({
          where: { slug: sourceSlug }
        })
      ).updatedAt
    ).toEqual(sourceBefore.updatedAt);
  });

  it("counts unchanged values on a new run and updates changed provenance", async () => {
    const unchangedResponse = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .set("x-ingestion-token", token)
      .send(batch("unchanged", [firstRecord, secondRecord]))
      .expect(201);

    expect(ingestionSummarySchema.parse(unchangedResponse.body)).toMatchObject({
      recordsUnchanged: 2,
      status: "SUCCEEDED"
    });

    const changedRecord = {
      ...firstRecord,
      values: { ...firstRecord.values, unitCount: 5 }
    };
    const updateResponse = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .set("x-ingestion-token", token)
      .send(
        batch("update", [changedRecord], {
          parserVersion: "fixture-parser-1.1.0",
          retrievedAt: "2026-07-23T20:00:00.000Z"
        })
      )
      .expect(201);
    const updated = ingestionSummarySchema.parse(updateResponse.body);

    expect(updated).toMatchObject({
      recordsUpdated: 1,
      status: "SUCCEEDED"
    });
    expect(
      await prisma.sourceRecord.findFirstOrThrow({
        where: {
          dataSource: { slug: sourceSlug },
          externalId: firstRecord.externalId
        }
      })
    ).toMatchObject({
      ingestionRunId: updated.runId,
      normalizedPayload: changedRecord.values,
      parserVersion: "fixture-parser-1.1.0",
      retrievedAt: new Date("2026-07-23T20:00:00.000Z")
    });
  });

  it("records malformed rows and retry errors without corrupting valid rows", async () => {
    const validPartial = {
      externalId: "fixture-003",
      values: { displayAddress: "3000 Synthetic Street, Berkeley, CA 94703" }
    };
    const response = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .set("x-ingestion-token", token)
      .send(
        batch("partial", [{ externalId: "", values: [] }, validPartial], {
          adapterErrors: [
            {
              attempt: 1,
              code: "TEMPORARY_RETRIEVAL_FAILURE",
              message: "Injected fictional retry.",
              retryable: true
            }
          ],
          retryCount: 1
        })
      )
      .expect(201);
    const summary = ingestionSummarySchema.parse(response.body);

    expect(summary).toMatchObject({
      recordsCreated: 1,
      recordsFailed: 1,
      retryCount: 1,
      status: "PARTIAL"
    });
    expect(summary.rowErrors[0]?.code).toBe("MALFORMED_ROW");
    expect(summary.adapterErrors[0]?.attempt).toBe(1);
    expect(
      await prisma.sourceRecord.findFirst({
        where: {
          dataSource: { slug: sourceSlug },
          externalId: validPartial.externalId
        }
      })
    ).not.toBeNull();
  });

  it("reports terminal adapter failure as a failed run", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .set("x-ingestion-token", token)
      .send(
        batch("terminal-failure", [], {
          adapterErrors: [
            {
              attempt: 3,
              code: "TEMPORARY_RETRIEVAL_FAILURE",
              message: "Retry budget exhausted.",
              retryable: true
            }
          ],
          retryCount: 2
        })
      )
      .expect(201);

    expect(ingestionSummarySchema.parse(response.body)).toMatchObject({
      recordsCreated: 0,
      recordsFailed: 0,
      retryCount: 2,
      status: "FAILED"
    });
  });

  it("previews creates and malformed rows without any database mutation", async () => {
    const before = {
      runs: await prisma.ingestionRun.count(),
      sources: await prisma.dataSource.count(),
      values: await prisma.sourceRecord.count()
    };
    const response = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .set("x-ingestion-token", token)
      .send(
        batch("dry-run", [firstRecord, { externalId: 7 }], {
          dryRun: true,
          source: {
            approvalStatus: "PROTOTYPE_APPROVED",
            baseUrl: "fixture://fictional-ingestion-dry-run-e2e/v1",
            isFictional: true,
            name: "Fictional dry-run e2e source",
            slug: dryRunSlug,
            sourceType: "FICTIONAL_FIXTURE",
            termsNotes: "Synthetic test data only."
          }
        })
      )
      .expect(201);
    const summary = ingestionSummarySchema.parse(response.body);

    expect(summary).toMatchObject({
      dataSourceId: null,
      dryRun: true,
      recordsCreated: 1,
      recordsFailed: 1,
      runId: null,
      status: "DRY_RUN"
    });
    expect({
      runs: await prisma.ingestionRun.count(),
      sources: await prisma.dataSource.count(),
      values: await prisma.sourceRecord.count()
    }).toEqual(before);
  });

  it("rejects a real source at the fictional boundary", async () => {
    const realSource = batch("real-source", [firstRecord], {
      source: {
        approvalStatus: "UNKNOWN",
        baseUrl: "https://example.gov/data",
        isFictional: false,
        name: "Unconnected real source",
        slug: "unconnected-real-source",
        sourceType: "OPEN_DATA",
        termsNotes: "Not approved."
      }
    });
    const response = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .set("x-ingestion-token", token)
      .send(realSource)
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(
      await prisma.dataSource.findUnique({
        where: { slug: "unconnected-real-source" }
      })
    ).toBeNull();
  });

  it("cannot overwrite an existing real source with fictional flags", async () => {
    const realSource = await prisma.dataSource.create({
      data: {
        accessMethod: "No access approved",
        approvalStatus: "UNKNOWN",
        baseUrl: "https://example.gov/data",
        enabled: false,
        isFictional: false,
        name: "Unconnected real source",
        parserVersion: "none",
        rawRetentionAllowed: false,
        slug: collisionSlug,
        sourceType: "OPEN_DATA",
        termsNotes: "Terms not reviewed."
      }
    });
    const response = await request(app.getHttpServer())
      .post("/api/internal/ingestion/fictional")
      .set("x-ingestion-token", token)
      .send(
        batch("collision", [firstRecord], {
          source: {
            approvalStatus: "PROTOTYPE_APPROVED",
            baseUrl: "fixture://real-source-collision-e2e/v1",
            isFictional: true,
            name: "Attempted fictional replacement",
            slug: collisionSlug,
            sourceType: "FICTIONAL_FIXTURE",
            termsNotes: "Synthetic."
          }
        })
      )
      .expect(409);

    expect(response.body.error.code).toBe("SOURCE_IDENTITY_CONFLICT");
    expect(
      await prisma.dataSource.findUniqueOrThrow({
        where: { id: realSource.id }
      })
    ).toMatchObject({
      baseUrl: "https://example.gov/data",
      isFictional: false,
      sourceType: "OPEN_DATA"
    });
  });
});
