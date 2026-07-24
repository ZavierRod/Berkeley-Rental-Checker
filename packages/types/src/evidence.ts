import { z } from "zod";

const requiredText = (maximum: number) => z.string().trim().min(1).max(maximum);
const nullableDate = z.iso.datetime().nullable();

export const officialRecordStatusSchema = z.enum([
  "ACTIVE",
  "RESOLVED",
  "UNKNOWN"
]);
export const officialRecordSeveritySchema = z.enum([
  "INFORMATIONAL",
  "LOW",
  "MEDIUM",
  "HIGH",
  "UNKNOWN"
]);
export const officialRecordScopeSchema = z.discriminatedUnion("type", [
  z.object({
    propertyId: z.uuid(),
    type: z.literal("PROPERTY"),
    unitId: z.null()
  }),
  z.object({
    propertyId: z.uuid(),
    type: z.literal("UNIT"),
    unitId: z.uuid()
  })
]);

export const officialRecordFixtureInputSchema = z
  .object({
    description: requiredText(2_000),
    externalId: requiredText(200),
    openedAt: nullableDate,
    propertyId: z.uuid(),
    rawReference: requiredText(1_000).nullable(),
    resolvedAt: nullableDate,
    retrievedAt: z.iso.datetime(),
    severity: officialRecordSeveritySchema,
    sourceName: requiredText(160),
    sourceUrl: z.url(),
    status: officialRecordStatusSchema,
    title: requiredText(240),
    unitId: z.uuid().nullable()
  })
  .superRefine((record, context) => {
    if (record.status === "RESOLVED" && record.resolvedAt === null) {
      context.addIssue({
        code: "custom",
        message: "A resolved official record requires a resolved date.",
        path: ["resolvedAt"]
      });
    }

    if (
      record.openedAt !== null &&
      record.resolvedAt !== null &&
      new Date(record.resolvedAt) < new Date(record.openedAt)
    ) {
      context.addIssue({
        code: "custom",
        message: "A resolution date cannot precede the opened date.",
        path: ["resolvedAt"]
      });
    }
  });

export const publicOfficialRecordSchema = z.object({
  description: z.string(),
  externalId: z.string(),
  id: z.uuid(),
  isFictional: z.literal(true),
  openedAt: nullableDate,
  parserVersion: z.string(),
  rawReference: z.string().nullable(),
  resolvedAt: nullableDate,
  retrievedAt: z.iso.datetime(),
  scope: officialRecordScopeSchema,
  severity: officialRecordSeveritySchema,
  source: z.object({
    name: z.string(),
    staleAfterHours: z.number().int().positive().nullable(),
    url: z.url()
  }),
  status: officialRecordStatusSchema,
  title: z.string()
});

export const rentCoverageSchema = z.enum([
  "FULLY_COVERED",
  "PARTIALLY_COVERED",
  "EXEMPT_OR_OTHER",
  "UNKNOWN"
]);
export const rentFieldStateSchema = z.enum([
  "REPORTED",
  "BLANK",
  "UNAVAILABLE",
  "NOT_APPLICABLE",
  "UNKNOWN"
]);

const moneyFieldSchema = z
  .object({
    state: rentFieldStateSchema,
    value: z.number().finite().nonnegative().max(10_000_000).nullable()
  })
  .superRefine((field, context) => {
    if ((field.state === "REPORTED") !== (field.value !== null)) {
      context.addIssue({
        code: "custom",
        message: "Only a reported money field may contain a value.",
        path: ["value"]
      });
    }
  });

const dateFieldSchema = z
  .object({
    state: rentFieldStateSchema,
    value: nullableDate
  })
  .superRefine((field, context) => {
    if ((field.state === "REPORTED") !== (field.value !== null)) {
      context.addIssue({
        code: "custom",
        message: "Only a reported date field may contain a value.",
        path: ["value"]
      });
    }
  });

export const rentRecordFixtureInputSchema = z.object({
  apparentRentCeiling: moneyFieldSchema,
  coverage: rentCoverageSchema,
  coverageDetail: requiredText(2_000),
  currentRent: moneyFieldSchema,
  externalId: requiredText(200),
  initialRent: moneyFieldSchema,
  rawReference: requiredText(1_000).nullable(),
  retrievedAt: z.iso.datetime(),
  sourceName: requiredText(160),
  sourceUrl: z.url(),
  tenancyStartDate: dateFieldSchema,
  unitId: z.uuid()
});

export const publicRentRecordSchema = z.object({
  apparentRentCeiling: moneyFieldSchema,
  coverage: rentCoverageSchema,
  coverageDetail: z.string(),
  currentRent: moneyFieldSchema,
  externalId: z.string(),
  id: z.uuid(),
  initialRent: moneyFieldSchema,
  isFictional: z.literal(true),
  parserVersion: z.string(),
  rawReference: z.string().nullable(),
  retrievedAt: z.iso.datetime(),
  source: z.object({
    name: z.string(),
    staleAfterHours: z.number().int().positive().nullable(),
    url: z.url()
  }),
  tenancyStartDate: dateFieldSchema,
  unitId: z.uuid()
});

export const officialRecordsResponseSchema = z.object({
  data: z.object({
    active: z.array(publicOfficialRecordSchema),
    resolved: z.array(publicOfficialRecordSchema),
    timeline: z.array(publicOfficialRecordSchema),
    unknown: z.array(publicOfficialRecordSchema)
  }),
  demoData: z.literal(true),
  propertyId: z.uuid()
});

export const rentRecordResponseSchema = z.object({
  data: publicRentRecordSchema.nullable(),
  demoData: z.literal(true),
  propertyId: z.uuid(),
  unitId: z.uuid()
});

export type OfficialRecordFixtureInput = z.infer<
  typeof officialRecordFixtureInputSchema
>;
export type PublicOfficialRecord = z.infer<typeof publicOfficialRecordSchema>;
export type PublicRentRecord = z.infer<typeof publicRentRecordSchema>;
export type RentRecordFixtureInput = z.infer<
  typeof rentRecordFixtureInputSchema
>;
