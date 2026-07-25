import { z } from "zod";

import { publicCorrectionContextSchema } from "./correction.js";
import { publicPropertySchema } from "./property.js";
import { publicReviewListSchema } from "./review.js";

const nullableId = z.uuid().nullable();
const privateText = (maximum: number) =>
  z.string().trim().max(maximum).nullable();

export const savedPropertyStateSchema = z.enum([
  "SAVED",
  "SHORTLISTED",
  "ARCHIVED"
]);

const privateHuntingDetailsSchema = z.object({
  applicationDeadline: z.iso.datetime().nullable(),
  askingRentCents: z.number().int().min(0).max(100_000_000).nullable(),
  listingUrl: z.url({ protocol: /^https$/ }).nullable(),
  privateNotes: privateText(4_000),
  tourAt: z.iso.datetime().nullable()
});

export const savedPropertyCreateSchema = privateHuntingDetailsSchema.extend({
  applicationDeadline: z.iso.datetime().nullable().default(null),
  askingRentCents: z
    .number()
    .int()
    .min(0)
    .max(100_000_000)
    .nullable()
    .default(null),
  listingUrl: z
    .url({ protocol: /^https$/ })
    .nullable()
    .default(null),
  privateNotes: privateText(4_000).default(null),
  propertyId: z.uuid(),
  state: savedPropertyStateSchema.default("SAVED"),
  tourAt: z.iso.datetime().nullable().default(null),
  unitId: nullableId.default(null)
});

export const savedPropertyUpdateSchema = privateHuntingDetailsSchema
  .extend({ state: savedPropertyStateSchema })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one saved-property field."
  });

export const privateSavedPropertySchema = privateHuntingDetailsSchema.extend({
  address: z.string(),
  createdAt: z.iso.datetime(),
  id: z.uuid(),
  propertyId: z.uuid(),
  state: savedPropertyStateSchema,
  unit: z
    .object({
      id: z.uuid(),
      label: z.string()
    })
    .nullable(),
  updatedAt: z.iso.datetime()
});

export const evidenceSummaryLabelSchema = z.enum([
  "MULTIPLE_CURRENT_SIGNALS",
  "CURRENT_SIGNAL",
  "HISTORICAL_SIGNALS_ONLY",
  "NO_SIGNALS_IN_AVAILABLE_EVIDENCE"
]);
export const dataConfidenceLabelSchema = z.enum(["HIGH", "MEDIUM", "LOW"]);

export const evidenceCalculationInputSchema = z.object({
  asOf: z.iso.datetime(),
  officialRecords: z.object({
    active: z.number().int().nonnegative(),
    resolvedInWindow: z.number().int().nonnegative(),
    unknown: z.number().int().nonnegative()
  }),
  propertyId: z.uuid(),
  relationships: z.object({
    confirmedCurrent: z.number().int().nonnegative(),
    limitedCurrent: z.number().int().nonnegative()
  }),
  sourceCoverage: z.object({
    current: z.number().int().nonnegative(),
    expected: z.number().int().nonnegative(),
    missing: z.number().int().nonnegative(),
    sources: z.array(
      z.object({
        isStale: z.boolean().nullable(),
        name: z.string(),
        scope: z.enum(["PROPERTY", "UNIT"]),
        state: z.enum([
          "FOUND",
          "NO_MATCHING_DATA",
          "PARTIAL",
          "UNAVAILABLE",
          "NOT_CHECKED",
          "ERROR"
        ])
      })
    ),
    stale: z.number().int().nonnegative(),
    usable: z.number().int().nonnegative()
  }),
  tenantExperiences: z.object({
    currentConcernEvents: z.number().int().nonnegative(),
    currentConcernReviews: z.number().int().nonnegative(),
    publishedReviews: z.number().int().nonnegative(),
    resolvedConcernReviews: z.number().int().nonnegative()
  }),
  unitId: nullableId
});

const evidenceComponentsSchema = evidenceCalculationInputSchema
  .pick({
    officialRecords: true,
    relationships: true,
    sourceCoverage: true,
    tenantExperiences: true
  })
  .extend({
    confidenceComponents: z.object({
      freshness: z.enum(["CURRENT", "MIXED", "STALE_OR_UNKNOWN"]),
      relationshipMatch: z.enum(["CONFIRMED", "LIMITED", "UNAVAILABLE"]),
      sampleSize: z.enum(["SUFFICIENT", "LIMITED", "NONE"]),
      sourceCoverage: z.enum(["COMPLETE", "PARTIAL", "MISSING"])
    })
  });

export const evidenceSummaryMethodologySchema = z.object({
  confidenceRule: z.string(),
  evidenceRule: z.string(),
  officialRecordWindowMonths: z.number().int().positive(),
  tenantExperienceWindowMonths: z.number().int().positive()
});

export const evidenceSummarySnapshotSchema = z.object({
  asOf: z.iso.datetime(),
  components: evidenceComponentsSchema,
  dataConfidence: z.object({
    label: dataConfidenceLabelSchema,
    meaning: z.string()
  }),
  evidenceSummary: z.object({
    label: evidenceSummaryLabelSchema,
    meaning: z.string()
  }),
  id: z.uuid(),
  inputFingerprint: z.string().regex(/^[0-9a-f]{64}$/),
  methodology: evidenceSummaryMethodologySchema,
  propertyId: z.uuid(),
  ruleVersion: z.string(),
  unitId: nullableId
});

export const evidenceSummaryHistorySchema = z.object({
  snapshots: z.array(evidenceSummarySnapshotSchema)
});

export const compareSavedPropertiesInputSchema = z
  .object({
    savedPropertyIds: z.array(z.uuid()).min(2).max(3)
  })
  .refine(
    (value) =>
      new Set(value.savedPropertyIds).size === value.savedPropertyIds.length,
    { message: "Choose two or three different saved properties." }
  );

export const savedPropertyComparisonSchema = z.object({
  comparedAt: z.iso.datetime(),
  entries: z
    .array(
      z.object({
        evidence: evidenceSummarySnapshotSchema,
        property: publicPropertySchema,
        saved: privateSavedPropertySchema
      })
    )
    .min(2)
    .max(3)
});

export const reportShareCreateSchema = z.object({
  expiresInDays: z.number().int().min(1).max(90).default(30),
  propertyId: z.uuid(),
  unitId: nullableId.default(null)
});

export const publicReportSnapshotSchema = z.object({
  capturedAt: z.iso.datetime(),
  correctionContext: publicCorrectionContextSchema,
  evidence: evidenceSummarySnapshotSchema,
  property: publicPropertySchema,
  reviews: publicReviewListSchema,
  scope: z.object({
    propertyId: z.uuid(),
    type: z.enum(["PROPERTY", "UNIT"]),
    unitId: nullableId
  })
});

export const privateReportShareSchema = z.object({
  asOf: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  id: z.uuid(),
  propertyId: z.uuid(),
  revokedAt: z.iso.datetime().nullable(),
  unitId: nullableId
});

export const reportShareCreatedSchema = privateReportShareSchema.extend({
  token: z.string().min(32)
});

export const publicSharedReportSchema = z.object({
  changedSinceSnapshot: z.boolean(),
  currentAsOf: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  snapshot: publicReportSnapshotSchema
});

export const evidenceSummaryRuleVersion = "2026-07-24.1";
export const evidenceSummaryMethodology = {
  confidenceRule:
    "HIGH requires complete current source coverage, a confirmed current entity relationship, and at least three published experiences. MEDIUM requires usable current coverage plus either a relationship match or at least one experience. All other cases are LOW.",
  evidenceRule:
    "Multiple current signals means at least two current official records, two distinct tenant reviews with current concerns, or one of each. One current source or review is CURRENT_SIGNAL. Resolved evidence alone is historical. Missing data never counts as a signal.",
  officialRecordWindowMonths: 36,
  tenantExperienceWindowMonths: 24
} as const;

export function calculateEvidenceOutputs(
  input: z.infer<typeof evidenceCalculationInputSchema>
) {
  const parsed = evidenceCalculationInputSchema.parse(input);
  const currentOfficial =
    parsed.officialRecords.active + parsed.officialRecords.unknown;
  const currentTenant = parsed.tenantExperiences.currentConcernReviews;
  const hasMultipleCurrentSignals =
    currentOfficial >= 2 ||
    currentTenant >= 2 ||
    (currentOfficial >= 1 && currentTenant >= 1);
  const hasCurrentSignal = currentOfficial + currentTenant > 0;
  const hasHistory =
    parsed.officialRecords.resolvedInWindow > 0 ||
    parsed.tenantExperiences.resolvedConcernReviews > 0;
  const evidenceLabel = hasMultipleCurrentSignals
    ? "MULTIPLE_CURRENT_SIGNALS"
    : hasCurrentSignal
      ? "CURRENT_SIGNAL"
      : hasHistory
        ? "HISTORICAL_SIGNALS_ONLY"
        : "NO_SIGNALS_IN_AVAILABLE_EVIDENCE";

  const sourceCoverage =
    parsed.sourceCoverage.expected > 0 &&
    parsed.sourceCoverage.usable === parsed.sourceCoverage.expected
      ? "COMPLETE"
      : parsed.sourceCoverage.usable > 0
        ? "PARTIAL"
        : "MISSING";
  const freshness =
    parsed.sourceCoverage.usable > 0 &&
    parsed.sourceCoverage.current === parsed.sourceCoverage.usable &&
    parsed.sourceCoverage.stale === 0
      ? "CURRENT"
      : parsed.sourceCoverage.current > 0
        ? "MIXED"
        : "STALE_OR_UNKNOWN";
  const relationshipMatch =
    parsed.relationships.confirmedCurrent > 0
      ? "CONFIRMED"
      : parsed.relationships.limitedCurrent > 0
        ? "LIMITED"
        : "UNAVAILABLE";
  const sampleSize =
    parsed.tenantExperiences.publishedReviews >= 3
      ? "SUFFICIENT"
      : parsed.tenantExperiences.publishedReviews > 0
        ? "LIMITED"
        : "NONE";
  const isHigh =
    sourceCoverage === "COMPLETE" &&
    freshness === "CURRENT" &&
    relationshipMatch === "CONFIRMED" &&
    sampleSize === "SUFFICIENT";
  const isMedium =
    parsed.sourceCoverage.usable > 0 &&
    parsed.sourceCoverage.current > 0 &&
    (relationshipMatch !== "UNAVAILABLE" || sampleSize !== "NONE");
  const dataConfidenceLabel = isHigh ? "HIGH" : isMedium ? "MEDIUM" : "LOW";

  return {
    components: {
      confidenceComponents: {
        freshness,
        relationshipMatch,
        sampleSize,
        sourceCoverage
      },
      officialRecords: parsed.officialRecords,
      relationships: parsed.relationships,
      sourceCoverage: parsed.sourceCoverage,
      tenantExperiences: parsed.tenantExperiences
    },
    dataConfidence: {
      label: dataConfidenceLabel,
      meaning: {
        HIGH: "The displayed sources are complete and current for this scope, the entity relationship is confirmed, and the tenant sample meets the published threshold.",
        LOW: "Coverage, freshness, entity matching, or sample size is too limited for strong data confidence.",
        MEDIUM:
          "Some current evidence is available, but at least one confidence component remains limited."
      }[dataConfidenceLabel]
    },
    evidenceSummary: {
      label: evidenceLabel,
      meaning: {
        CURRENT_SIGNAL:
          "One current official-record or distinct verified-tenant signal is available for review.",
        HISTORICAL_SIGNALS_ONLY:
          "Only resolved official records or resolved tenant concerns appear in the displayed time windows.",
        MULTIPLE_CURRENT_SIGNALS:
          "Multiple current official-record or distinct verified-tenant signals are available for review.",
        NO_SIGNALS_IN_AVAILABLE_EVIDENCE:
          "No current or historical signals appear in the evidence currently available. This is not a safety finding."
      }[evidenceLabel]
    },
    methodology: evidenceSummaryMethodology
  } as const;
}

export type EvidenceCalculationInput = z.infer<
  typeof evidenceCalculationInputSchema
>;
export type EvidenceSummarySnapshot = z.infer<
  typeof evidenceSummarySnapshotSchema
>;
export type PrivateSavedProperty = z.infer<typeof privateSavedPropertySchema>;
export type PublicReportSnapshot = z.infer<typeof publicReportSnapshotSchema>;
