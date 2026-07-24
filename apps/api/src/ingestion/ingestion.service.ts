import { ConflictException, Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";

import { Prisma, prisma } from "@repo/db";
import {
  ingestionSourceRecordSchema,
  ingestionSummarySchema,
  type FictionalIngestionBatch,
  type IngestionAdapterError,
  type IngestionSummary
} from "@repo/types";

interface RowError {
  code: string;
  externalId: string | null;
  index: number;
  message: string;
}

interface Counters {
  recordsCreated: number;
  recordsFailed: number;
  recordsUnchanged: number;
  recordsUpdated: number;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableJson).join(",")}]`;
  }

  if (value !== null && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, nested]) => `${JSON.stringify(key)}:${stableJson(nested)}`)
      .join(",")}}`;
  }

  return JSON.stringify(value) ?? "null";
}

function payloadHash(value: unknown): string {
  return createHash("sha256").update(stableJson(value)).digest("hex");
}

function extractExternalId(value: unknown): string | null {
  if (
    value !== null &&
    typeof value === "object" &&
    "externalId" in value &&
    typeof value.externalId === "string"
  ) {
    return value.externalId.slice(0, 200);
  }

  return null;
}

function runStatus(
  counters: Counters,
  adapterErrors: IngestionAdapterError[]
): "SUCCEEDED" | "PARTIAL" | "FAILED" {
  const successful =
    counters.recordsCreated +
    counters.recordsUpdated +
    counters.recordsUnchanged;
  const errors = counters.recordsFailed + adapterErrors.length;

  if (errors === 0) {
    return "SUCCEEDED";
  }

  return successful === 0 ? "FAILED" : "PARTIAL";
}

@Injectable()
export class IngestionService {
  async ingest(batch: FictionalIngestionBatch): Promise<IngestionSummary> {
    if (batch.dryRun) {
      return this.preview(batch);
    }

    const existingSource = await prisma.dataSource.findUnique({
      where: { slug: batch.source.slug }
    });

    if (
      existingSource !== null &&
      (!existingSource.isFictional ||
        existingSource.sourceType !== "FICTIONAL_FIXTURE")
    ) {
      throw new ConflictException({
        error: {
          code: "SOURCE_IDENTITY_CONFLICT",
          message:
            "A fictional fixture cannot replace an existing real data source."
        }
      });
    }

    if (existingSource !== null) {
      const existingRun = await prisma.ingestionRun.findUnique({
        where: {
          dataSourceId_jobKey: {
            dataSourceId: existingSource.id,
            jobKey: batch.jobKey
          }
        }
      });

      if (existingRun) {
        return this.summaryFromRun(existingRun);
      }
    }

    const dataSource = await prisma.dataSource.upsert({
      create: {
        accessMethod: "Versioned fictional fixture adapter",
        approvalStatus: batch.source.approvalStatus,
        baseUrl: batch.source.baseUrl,
        enabled: true,
        isFictional: true,
        name: batch.source.name,
        parserVersion: batch.parserVersion,
        rawRetentionAllowed: true,
        slug: batch.source.slug,
        sourceType: batch.source.sourceType,
        termsNotes: batch.source.termsNotes,
        termsReviewedAt: new Date()
      },
      update: {
        accessMethod: "Versioned fictional fixture adapter",
        approvalStatus: batch.source.approvalStatus,
        baseUrl: batch.source.baseUrl,
        enabled: true,
        isFictional: true,
        name: batch.source.name,
        parserVersion: batch.parserVersion,
        rawRetentionAllowed: true,
        sourceType: batch.source.sourceType,
        termsNotes: batch.source.termsNotes,
        termsReviewedAt: new Date()
      },
      where: {
        slug: batch.source.slug
      }
    });
    const run = await prisma.ingestionRun.create({
      data: {
        adapterVersion: batch.adapterVersion,
        contractVersion: batch.contractVersion,
        dataSourceId: dataSource.id,
        jobKey: batch.jobKey,
        parserVersion: batch.parserVersion,
        recordsRead: batch.records.length,
        retrievedAt: new Date(batch.retrievedAt),
        retryCount: batch.retryCount,
        status: "RUNNING"
      }
    });
    const counters: Counters = {
      recordsCreated: 0,
      recordsFailed: 0,
      recordsUnchanged: 0,
      recordsUpdated: 0
    };
    const rowErrors: RowError[] = [];

    for (const [index, candidate] of batch.records.entries()) {
      const parsed = ingestionSourceRecordSchema.safeParse(candidate);

      if (!parsed.success) {
        counters.recordsFailed += 1;
        rowErrors.push({
          code: "MALFORMED_ROW",
          externalId: extractExternalId(candidate),
          index,
          message: parsed.error.issues.map((issue) => issue.message).join("; ")
        });
        continue;
      }

      const row = parsed.data;
      const hash = payloadHash(row.values);

      try {
        const existing = await prisma.sourceRecord.findUnique({
          where: {
            dataSourceId_externalId: {
              dataSourceId: dataSource.id,
              externalId: row.externalId
            }
          }
        });
        const commonData = {
          ingestionRunId: run.id,
          isFictional: true,
          normalizedPayload: row.values as Prisma.InputJsonValue,
          parserVersion: batch.parserVersion,
          payloadHash: hash,
          rawPayload:
            row.rawPayload == null
              ? Prisma.DbNull
              : (row.rawPayload as Prisma.InputJsonValue),
          rawReference: row.rawReference ?? null,
          retrievedAt: new Date(batch.retrievedAt),
          sourceUpdatedAt: row.sourceUpdatedAt
            ? new Date(row.sourceUpdatedAt)
            : null
        };

        if (existing === null) {
          await prisma.sourceRecord.create({
            data: {
              ...commonData,
              dataSourceId: dataSource.id,
              externalId: row.externalId
            }
          });
          counters.recordsCreated += 1;
        } else {
          await prisma.sourceRecord.update({
            data: commonData,
            where: {
              id: existing.id
            }
          });

          if (existing.payloadHash === hash) {
            counters.recordsUnchanged += 1;
          } else {
            counters.recordsUpdated += 1;
          }
        }
      } catch (error) {
        counters.recordsFailed += 1;
        rowErrors.push({
          code: "ROW_PERSISTENCE_ERROR",
          externalId: row.externalId,
          index,
          message:
            error instanceof Error
              ? error.message.slice(0, 1_000)
              : "Unknown error"
        });
      }
    }

    const status = runStatus(counters, batch.adapterErrors);
    const finishedAt = new Date();
    const completed = await prisma.ingestionRun.update({
      data: {
        errorSummary: {
          adapterErrors: batch.adapterErrors,
          rowErrors
        } as unknown as Prisma.InputJsonValue,
        finishedAt,
        metrics: {
          durationMilliseconds: finishedAt.getTime() - run.startedAt.getTime()
        },
        ...counters,
        status
      },
      where: {
        id: run.id
      }
    });

    if (status === "SUCCEEDED" || status === "PARTIAL") {
      await prisma.dataSource.update({
        data: {
          lastSuccessfulAt: new Date(batch.retrievedAt)
        },
        where: {
          id: dataSource.id
        }
      });
    }

    return ingestionSummarySchema.parse({
      adapterErrors: batch.adapterErrors,
      dataSourceId: dataSource.id,
      dryRun: false,
      jobKey: batch.jobKey,
      recordsRead: batch.records.length,
      retryCount: batch.retryCount,
      rowErrors,
      runId: completed.id,
      status,
      ...counters
    });
  }

  private async preview(
    batch: FictionalIngestionBatch
  ): Promise<IngestionSummary> {
    const source = await prisma.dataSource.findUnique({
      where: {
        slug: batch.source.slug
      }
    });
    const counters: Counters = {
      recordsCreated: 0,
      recordsFailed: 0,
      recordsUnchanged: 0,
      recordsUpdated: 0
    };
    const rowErrors: RowError[] = [];

    for (const [index, candidate] of batch.records.entries()) {
      const parsed = ingestionSourceRecordSchema.safeParse(candidate);

      if (!parsed.success) {
        counters.recordsFailed += 1;
        rowErrors.push({
          code: "MALFORMED_ROW",
          externalId: extractExternalId(candidate),
          index,
          message: parsed.error.issues.map((issue) => issue.message).join("; ")
        });
        continue;
      }

      const existing =
        source === null
          ? null
          : await prisma.sourceRecord.findUnique({
              where: {
                dataSourceId_externalId: {
                  dataSourceId: source.id,
                  externalId: parsed.data.externalId
                }
              }
            });

      if (existing === null) {
        counters.recordsCreated += 1;
      } else if (existing.payloadHash === payloadHash(parsed.data.values)) {
        counters.recordsUnchanged += 1;
      } else {
        counters.recordsUpdated += 1;
      }
    }

    return ingestionSummarySchema.parse({
      adapterErrors: batch.adapterErrors,
      dataSourceId: source?.id ?? null,
      dryRun: true,
      jobKey: batch.jobKey,
      recordsRead: batch.records.length,
      retryCount: batch.retryCount,
      rowErrors,
      runId: null,
      status: "DRY_RUN",
      ...counters
    });
  }

  private summaryFromRun(run: {
    dataSourceId: string;
    errorSummary: Prisma.JsonValue | null;
    id: string;
    jobKey: string;
    recordsCreated: number;
    recordsFailed: number;
    recordsRead: number;
    recordsUnchanged: number;
    recordsUpdated: number;
    retryCount: number;
    status: "RUNNING" | "SUCCEEDED" | "PARTIAL" | "FAILED";
  }): IngestionSummary {
    if (run.status === "RUNNING") {
      throw new Error("An ingestion with this job key is still running.");
    }

    const errors =
      run.errorSummary !== null &&
      typeof run.errorSummary === "object" &&
      !Array.isArray(run.errorSummary)
        ? run.errorSummary
        : {};

    return ingestionSummarySchema.parse({
      adapterErrors: "adapterErrors" in errors ? errors.adapterErrors : [],
      dataSourceId: run.dataSourceId,
      dryRun: false,
      jobKey: run.jobKey,
      recordsCreated: run.recordsCreated,
      recordsFailed: run.recordsFailed,
      recordsRead: run.recordsRead,
      recordsUnchanged: run.recordsUnchanged,
      recordsUpdated: run.recordsUpdated,
      retryCount: run.retryCount,
      rowErrors: "rowErrors" in errors ? errors.rowErrors : [],
      runId: run.id,
      status: run.status
    });
  }
}
