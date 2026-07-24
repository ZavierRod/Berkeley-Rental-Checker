import { z } from "zod";

export const sourceCoverageStateSchema = z.enum([
  "FOUND",
  "NO_MATCHING_DATA",
  "PARTIAL",
  "UNAVAILABLE",
  "NOT_CHECKED",
  "ERROR"
]);

export const evidenceChangeTypeSchema = z.enum([
  "ADDED",
  "CHANGED",
  "REMOVED",
  "CORRECTED"
]);

export const publicSourceCoverageSchema = z.object({
  checkedAt: z.iso.datetime().nullable(),
  errorCode: z.string().nullable(),
  isStale: z.boolean().nullable(),
  lastSuccessfulAt: z.iso.datetime().nullable(),
  recordsFound: z.number().int().nonnegative().nullable(),
  scope: z.discriminatedUnion("type", [
    z.object({ propertyId: z.uuid(), type: z.literal("PROPERTY") }),
    z.object({
      propertyId: z.uuid(),
      type: z.literal("UNIT"),
      unitId: z.uuid()
    })
  ]),
  source: z.object({
    name: z.string(),
    staleAfterHours: z.number().int().positive().nullable(),
    targetRefreshHours: z.number().int().positive().nullable(),
    url: z.string()
  }),
  sourceUpdatedAt: z.iso.datetime().nullable(),
  state: sourceCoverageStateSchema,
  statusDetail: z.string()
});

const changePayloadSchema = z.record(z.string(), z.unknown()).nullable();

export const publicEvidenceChangeSchema = z.object({
  after: changePayloadSchema,
  before: changePayloadSchema,
  changeType: evidenceChangeTypeSchema,
  currentIngestionRunId: z.uuid().nullable(),
  entityType: z.string(),
  externalId: z.string(),
  id: z.uuid(),
  observedAt: z.iso.datetime(),
  parserVersion: z.string(),
  previousIngestionRunId: z.uuid().nullable(),
  scope: z.discriminatedUnion("type", [
    z.object({ propertyId: z.uuid(), type: z.literal("PROPERTY") }),
    z.object({
      propertyId: z.uuid(),
      type: z.literal("UNIT"),
      unitId: z.uuid()
    })
  ]),
  source: z.object({ name: z.string(), url: z.string() }),
  summary: z.string()
});

export type PublicSourceCoverage = z.infer<typeof publicSourceCoverageSchema>;
export type PublicEvidenceChange = z.infer<typeof publicEvidenceChangeSchema>;
