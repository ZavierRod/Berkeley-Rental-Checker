import { z } from "zod";

const requiredText = (maximum: number) => z.string().trim().min(1).max(maximum);

export const ingestionContractVersion = "1.0" as const;

export const ingestionAdapterErrorSchema = z.object({
  attempt: z.number().int().positive(),
  code: requiredText(80),
  message: requiredText(1_000),
  retryable: z.boolean()
});

export const ingestionSourceRecordSchema = z.object({
  externalId: requiredText(200),
  rawPayload: z.json().nullable().optional(),
  rawReference: requiredText(1_000).nullable().optional(),
  sourceUpdatedAt: z.iso.datetime().nullable().optional(),
  values: z.record(z.string(), z.json())
});

export const fictionalIngestionBatchSchema = z.object({
  adapterErrors: z.array(ingestionAdapterErrorSchema).max(100).default([]),
  adapterVersion: requiredText(80),
  contractVersion: z.literal(ingestionContractVersion),
  dryRun: z.boolean().default(false),
  jobKey: requiredText(200),
  parserVersion: requiredText(80),
  records: z.array(z.unknown()).max(10_000),
  retrievedAt: z.iso.datetime(),
  retryCount: z.number().int().nonnegative().default(0),
  source: z.object({
    approvalStatus: z.literal("PROTOTYPE_APPROVED"),
    baseUrl: requiredText(500).refine(
      (value) => value.startsWith("fixture://"),
      "A fictional fixture source URL must use the fixture:// scheme."
    ),
    isFictional: z.literal(true),
    name: requiredText(160),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    sourceType: z.literal("FICTIONAL_FIXTURE"),
    termsNotes: requiredText(2_000)
  })
});

export const ingestionRowErrorSchema = z.object({
  code: requiredText(80),
  externalId: z.string().nullable(),
  index: z.number().int().nonnegative(),
  message: requiredText(1_000)
});

export const ingestionSummarySchema = z.object({
  adapterErrors: z.array(ingestionAdapterErrorSchema),
  dataSourceId: z.uuid().nullable(),
  dryRun: z.boolean(),
  jobKey: z.string(),
  recordsCreated: z.number().int().nonnegative(),
  recordsFailed: z.number().int().nonnegative(),
  recordsRead: z.number().int().nonnegative(),
  recordsUnchanged: z.number().int().nonnegative(),
  recordsUpdated: z.number().int().nonnegative(),
  retryCount: z.number().int().nonnegative(),
  rowErrors: z.array(ingestionRowErrorSchema),
  runId: z.uuid().nullable(),
  status: z.enum(["DRY_RUN", "SUCCEEDED", "PARTIAL", "FAILED"])
});

export type FictionalIngestionBatch = z.infer<
  typeof fictionalIngestionBatchSchema
>;
export type IngestionAdapterError = z.infer<typeof ingestionAdapterErrorSchema>;
export type IngestionSourceRecord = z.infer<typeof ingestionSourceRecordSchema>;
export type IngestionSummary = z.infer<typeof ingestionSummarySchema>;
