import { z } from "zod";

import {
  publicMaterialChangeSchema,
  publicOwnerResponseSchema
} from "./correction.js";

export const reviewScopeSchema = z.enum(["UNIT", "BUILDING", "MANAGEMENT"]);
export const tenantStatusSchema = z.enum(["CURRENT", "FORMER"]);
export const reviewStatusSchema = z.enum([
  "DRAFT",
  "PENDING_VERIFICATION",
  "PENDING_MODERATION",
  "CHANGES_REQUESTED",
  "ESCALATED",
  "PUBLISHED",
  "REJECTED",
  "REMOVED"
]);

export const managementRatingDimensionSchema = z.enum([
  "MAINTENANCE_RESPONSIVENESS",
  "COMMUNICATION",
  "PROFESSIONALISM",
  "PRIVACY_AND_ENTRY_NOTICE",
  "LEASE_CLARITY",
  "DEPOSIT_HANDLING",
  "RENT_AND_FEE_PRACTICES",
  "OVERALL_MANAGEMENT_EXPERIENCE"
]);

const managementRatingInputSchema = z
  .object({
    dimension: managementRatingDimensionSchema,
    value: z.number().int().min(1).max(5)
  })
  .strict();

export const reviewQuestionSchema = z.enum([
  "MAINTENANCE_RESPONSE",
  "REPAIR_QUALITY",
  "EMERGENCY_RESPONSE",
  "COMMUNICATION",
  "PESTS",
  "MOLD_OR_MOISTURE",
  "PLUMBING",
  "HEATING",
  "ELECTRICAL",
  "APPLIANCES",
  "WINDOWS_AND_INSULATION",
  "SECURITY_DEPOSIT_RETURN",
  "SURPRISE_CHARGES",
  "UTILITY_ACCURACY",
  "APPLICATION_FEES",
  "LATE_FEES",
  "MOVE_OUT_CHARGES",
  "LISTING_ACCURACY",
  "ENTRY_NOTICE",
  "SUBLETTING_POLICY",
  "ROOMMATE_REPLACEMENT",
  "LEASE_CLARITY",
  "RENEWAL_PROCESS",
  "NOISE",
  "LAUNDRY_RELIABILITY",
  "INTERNET_RELIABILITY",
  "CELLULAR_RECEPTION",
  "SUMMER_SUBLETTING",
  "PACKAGE_SECURITY",
  "BICYCLE_STORAGE"
]);

export const reviewCategorySchema = z.enum([
  "MAINTENANCE",
  "UNIT_CONDITION",
  "FINANCIAL",
  "LEASE_AND_MANAGEMENT",
  "STUDENT_LIVING"
]);

export const reviewFrequencySchema = z.enum([
  "ONCE",
  "OCCASIONAL",
  "RECURRING",
  "CONTINUOUS",
  "UNKNOWN"
]);
export const reviewReportStateSchema = z.enum([
  "NOT_APPLICABLE",
  "NOT_REPORTED",
  "REPORTED"
]);
export const reviewResponseSpeedSchema = z.enum([
  "SAME_DAY",
  "WITHIN_WEEK",
  "OVER_WEEK",
  "NO_RESPONSE",
  "UNKNOWN"
]);
export const reviewResolutionSchema = z.enum([
  "RESOLVED",
  "PARTIALLY_RESOLVED",
  "NOT_RESOLVED",
  "UNKNOWN",
  "NOT_APPLICABLE"
]);
export const reviewEventScopeSchema = z.enum([
  "UNIT",
  "BUILDING",
  "MANAGEMENT",
  "UNKNOWN"
]);

const questionCategory: Record<
  z.infer<typeof reviewQuestionSchema>,
  z.infer<typeof reviewCategorySchema>
> = {
  APPLIANCES: "UNIT_CONDITION",
  APPLICATION_FEES: "FINANCIAL",
  BICYCLE_STORAGE: "STUDENT_LIVING",
  CELLULAR_RECEPTION: "STUDENT_LIVING",
  COMMUNICATION: "MAINTENANCE",
  ELECTRICAL: "UNIT_CONDITION",
  EMERGENCY_RESPONSE: "MAINTENANCE",
  ENTRY_NOTICE: "LEASE_AND_MANAGEMENT",
  HEATING: "UNIT_CONDITION",
  INTERNET_RELIABILITY: "STUDENT_LIVING",
  LATE_FEES: "FINANCIAL",
  LAUNDRY_RELIABILITY: "STUDENT_LIVING",
  LEASE_CLARITY: "LEASE_AND_MANAGEMENT",
  LISTING_ACCURACY: "LEASE_AND_MANAGEMENT",
  MAINTENANCE_RESPONSE: "MAINTENANCE",
  MOLD_OR_MOISTURE: "UNIT_CONDITION",
  MOVE_OUT_CHARGES: "FINANCIAL",
  NOISE: "STUDENT_LIVING",
  PACKAGE_SECURITY: "STUDENT_LIVING",
  PESTS: "UNIT_CONDITION",
  PLUMBING: "UNIT_CONDITION",
  RENEWAL_PROCESS: "LEASE_AND_MANAGEMENT",
  REPAIR_QUALITY: "MAINTENANCE",
  ROOMMATE_REPLACEMENT: "LEASE_AND_MANAGEMENT",
  SECURITY_DEPOSIT_RETURN: "FINANCIAL",
  SUBLETTING_POLICY: "LEASE_AND_MANAGEMENT",
  SUMMER_SUBLETTING: "STUDENT_LIVING",
  SURPRISE_CHARGES: "FINANCIAL",
  UTILITY_ACCURACY: "FINANCIAL",
  WINDOWS_AND_INSULATION: "UNIT_CONDITION"
};

const monthSchema = z
  .string()
  .regex(/^\d{4}-(?:0[1-9]|1[0-2])$/, "Use an approximate month as YYYY-MM.");

const detailInputSchema = z
  .object({
    category: reviewCategorySchema,
    comment: z.string().trim().max(1_500).nullable().default(null),
    eventOccurred: z.boolean(),
    eventScope: reviewEventScopeSchema.nullable().default(null),
    frequency: reviewFrequencySchema.nullable().default(null),
    question: reviewQuestionSchema,
    recurred: z.boolean().nullable().default(null),
    reportedToManagement: reviewReportStateSchema.nullable().default(null),
    resolution: reviewResolutionSchema.nullable().default(null),
    responseSpeed: reviewResponseSpeedSchema.nullable().default(null)
  })
  .strict()
  .superRefine((value, context) => {
    if (questionCategory[value.question] !== value.category) {
      context.addIssue({
        code: "custom",
        message: "The structured question does not belong to this category.",
        path: ["category"]
      });
    }
    if (value.eventOccurred && value.frequency === null) {
      context.addIssue({
        code: "custom",
        message: "How often the event occurred is required.",
        path: ["frequency"]
      });
    }
    if (value.eventOccurred && value.eventScope === null) {
      context.addIssue({
        code: "custom",
        message: "The event scope is required.",
        path: ["eventScope"]
      });
    }
    if (
      value.reportedToManagement !== "REPORTED" &&
      value.responseSpeed !== null
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Response speed only applies to an event reported to management.",
        path: ["responseSpeed"]
      });
    }
  });

const reviewContextFields = {
  anonymousDisplayName: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(
      /^(?!.*@)(?!.*\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b)[\p{L}\p{N} .'-]+$/u,
      "Use a non-identifying display name without contact information."
    )
    .default("Verified tenant"),
  details: z.array(detailInputSchema).max(40).default([]),
  hideUnitPublicly: z.boolean().default(true),
  monthlyRentMaximumCents: z.number().int().min(0).max(10_000_000).nullable(),
  monthlyRentMinimumCents: z.number().int().min(0).max(10_000_000).nullable(),
  organizationId: z.uuid().nullable(),
  organizationRole: z
    .enum(["LEGAL_OWNER", "MAILING_OWNER", "LLC", "MANAGER", "LEASING_AGENT"])
    .nullable(),
  propertyId: z.uuid(),
  roommateCount: z.number().int().min(0).max(50).nullable(),
  ratings: z.array(managementRatingInputSchema).max(8).default([]),
  scope: reviewScopeSchema,
  tenantStatus: tenantStatusSchema,
  tenancyEndMonth: monthSchema.nullable(),
  tenancyStartMonth: monthSchema,
  unitId: z.uuid().nullable(),
  unitType: z.string().trim().min(1).max(80).nullable()
};

function validateReviewContext(
  value: {
    details: Array<{ question: string }>;
    monthlyRentMaximumCents: number | null;
    monthlyRentMinimumCents: number | null;
    organizationId: string | null;
    organizationRole: string | null;
    ratings: Array<{ dimension: string; value: number }>;
    scope: z.infer<typeof reviewScopeSchema>;
    tenantStatus: z.infer<typeof tenantStatusSchema>;
    tenancyEndMonth: string | null;
    tenancyStartMonth: string;
    unitId: string | null;
  },
  context: z.RefinementCtx
) {
  if (value.scope === "UNIT" && value.unitId === null) {
    context.addIssue({
      code: "custom",
      message: "A unit-scoped experience requires a unit.",
      path: ["unitId"]
    });
  }
  if (value.scope !== "UNIT" && value.unitId !== null) {
    context.addIssue({
      code: "custom",
      message: "Only a unit-scoped experience may select a unit.",
      path: ["unitId"]
    });
  }
  if (
    value.scope === "MANAGEMENT" &&
    (value.organizationId === null || value.organizationRole === null)
  ) {
    context.addIssue({
      code: "custom",
      message:
        "A management-scoped experience requires an organization and documented role.",
      path: ["organizationId"]
    });
  }
  const dimensions = value.ratings.map((rating) => rating.dimension);
  if (new Set(dimensions).size !== dimensions.length) {
    context.addIssue({
      code: "custom",
      message: "Each management rating dimension may appear only once.",
      path: ["ratings"]
    });
  }
  if (value.scope !== "MANAGEMENT" && value.ratings.length > 0) {
    context.addIssue({
      code: "custom",
      message: "Ratings require management, property, and tenancy context.",
      path: ["ratings"]
    });
  }
  if (
    value.scope === "MANAGEMENT" &&
    value.ratings.length > 0 &&
    value.ratings.length !== managementRatingDimensionSchema.options.length
  ) {
    context.addIssue({
      code: "custom",
      message: "Answer every management dimension for a management experience.",
      path: ["ratings"]
    });
  }
  if (
    value.scope !== "MANAGEMENT" &&
    (value.organizationId !== null || value.organizationRole !== null)
  ) {
    context.addIssue({
      code: "custom",
      message:
        "Only a management-scoped experience may select an organization.",
      path: ["organizationId"]
    });
  }
  if (value.tenantStatus === "CURRENT" && value.tenancyEndMonth !== null) {
    context.addIssue({
      code: "custom",
      message: "A current tenancy cannot have an end month.",
      path: ["tenancyEndMonth"]
    });
  }
  if (value.tenantStatus === "FORMER" && value.tenancyEndMonth === null) {
    context.addIssue({
      code: "custom",
      message: "A former tenancy requires an approximate end month.",
      path: ["tenancyEndMonth"]
    });
  }
  if (
    value.tenancyEndMonth !== null &&
    value.tenancyEndMonth < value.tenancyStartMonth
  ) {
    context.addIssue({
      code: "custom",
      message: "The tenancy end month cannot precede the start month.",
      path: ["tenancyEndMonth"]
    });
  }
  if (
    (value.monthlyRentMinimumCents === null) !==
    (value.monthlyRentMaximumCents === null)
  ) {
    context.addIssue({
      code: "custom",
      message: "Provide both ends of the monthly rent range or neither.",
      path: ["monthlyRentMaximumCents"]
    });
  }
  if (
    value.monthlyRentMinimumCents !== null &&
    value.monthlyRentMaximumCents !== null &&
    value.monthlyRentMaximumCents < value.monthlyRentMinimumCents
  ) {
    context.addIssue({
      code: "custom",
      message: "The rent maximum cannot be below the minimum.",
      path: ["monthlyRentMaximumCents"]
    });
  }
  const questions = value.details.map((detail) => detail.question);
  if (new Set(questions).size !== questions.length) {
    context.addIssue({
      code: "custom",
      message: "Each structured question may appear only once.",
      path: ["details"]
    });
  }
}

export const reviewCreateInputSchema = z
  .object(reviewContextFields)
  .strict()
  .superRefine(validateReviewContext);

export const reviewSaveInputSchema = z
  .object({
    ...reviewContextFields,
    revision: z.number().int().min(1)
  })
  .strict()
  .superRefine(validateReviewContext);

export const reviewSubmitInputSchema = z
  .object({ revision: z.number().int().min(1) })
  .strict();

export const privateReviewDetailSchema = detailInputSchema.extend({
  id: z.uuid()
});

export const privateReviewSchema = z.object({
  anonymousDisplayName: z.string(),
  createdAt: z.iso.datetime(),
  details: z.array(privateReviewDetailSchema),
  id: z.uuid(),
  hideUnitPublicly: z.boolean(),
  monthlyRentMaximumCents: z.number().nullable(),
  monthlyRentMinimumCents: z.number().nullable(),
  organization: z
    .object({ id: z.uuid(), name: z.string(), role: z.string() })
    .nullable(),
  property: z.object({ address: z.string(), id: z.uuid() }),
  revision: z.number().int().positive(),
  ratings: z.array(managementRatingInputSchema),
  roommateCount: z.number().nullable(),
  scope: reviewScopeSchema,
  status: reviewStatusSchema,
  submittedAt: z.iso.datetime().nullable(),
  tenantStatus: tenantStatusSchema,
  tenancyEndMonth: monthSchema.nullable(),
  tenancyStartMonth: monthSchema,
  unit: z.object({ id: z.uuid(), label: z.string() }).nullable(),
  unitType: z.string().nullable(),
  updatedAt: z.iso.datetime()
});

export const proofTypeSchema = z.enum([
  "REDACTED_LEASE",
  "REDACTED_UTILITY_BILL",
  "REDACTED_RENT_RECEIPT",
  "REDACTED_OFFICIAL_MAIL",
  "MODERATOR_APPROVED_OTHER"
]);
export const malwareScanStatusSchema = z.enum(["PENDING", "CLEAN", "REJECTED"]);
export const tenancyVerificationStatusSchema = z.enum([
  "AWAITING_UPLOAD",
  "PENDING_SCAN",
  "PENDING_REVIEW",
  "DELETED"
]);
export const tenancyVerificationDecisionSchema = z.enum([
  "PENDING",
  "ACCEPTED",
  "REJECTED"
]);

export const verificationInitiateInputSchema = z
  .object({
    contentType: z.enum(["application/pdf", "image/jpeg", "image/png"]),
    proofType: proofTypeSchema,
    sizeBytes: z
      .number()
      .int()
      .min(1)
      .max(5 * 1024 * 1024)
  })
  .strict()
  .superRefine((value, context) => {
    if (value.proofType === "MODERATOR_APPROVED_OTHER") {
      context.addIssue({
        code: "custom",
        message:
          "Other proof requires a documented moderator approval workflow that is not enabled yet.",
        path: ["proofType"]
      });
    }
  });

export const verificationUploadInputSchema = z
  .object({
    contentBase64: z.string().min(4).max(7_500_000),
    uploadToken: z.string().min(32).max(256)
  })
  .strict();

export const verificationScanInputSchema = z
  .object({
    result: z.enum(["CLEAN", "REJECTED"])
  })
  .strict();

export const verificationAccessInputSchema = z
  .object({ accessToken: z.string().min(32).max(256) })
  .strict();

export const privateVerificationSchema = z.object({
  byteSize: z.number().int().nullable(),
  contentType: z.string().nullable(),
  createdAt: z.iso.datetime(),
  deleteAfter: z.iso.datetime(),
  deletedAt: z.iso.datetime().nullable(),
  id: z.uuid(),
  malwareScanStatus: malwareScanStatusSchema,
  proofType: proofTypeSchema,
  decision: tenancyVerificationDecisionSchema,
  reviewId: z.uuid(),
  status: tenancyVerificationStatusSchema,
  uploadedAt: z.iso.datetime().nullable()
});

export const moderationActionSchema = z.enum([
  "ACCEPT_VERIFICATION",
  "REJECT_VERIFICATION",
  "APPROVE",
  "APPROVE_WITH_REDACTIONS",
  "REQUEST_CHANGES",
  "REJECT",
  "ESCALATE",
  "REMOVE"
]);

export const moderationInputSchema = z
  .object({
    action: moderationActionSchema,
    note: z.string().trim().min(3).max(1_000),
    redactions: z
      .array(
        z
          .object({
            detailId: z.uuid(),
            replacement: z.string().trim().max(1_500).nullable()
          })
          .strict()
      )
      .max(40)
      .default([]),
    verificationId: z.uuid().nullable().default(null)
  })
  .strict();

export const reviewReportInputSchema = z
  .object({
    category: z.enum([
      "PERSONAL_INFORMATION",
      "THREAT_OR_HARASSMENT",
      "UNSUPPORTED_ACCUSATION",
      "NOT_RELEVANT",
      "OTHER"
    ]),
    details: z.string().trim().min(10).max(1_000)
  })
  .strict();

const publicReviewDetailSchema = detailInputSchema.safeExtend({
  comment: z.string().nullable()
});

export const publicVerifiedReviewSchema = z.object({
  anonymousDisplayName: z.string(),
  details: z.array(publicReviewDetailSchema),
  hideUnitPublicly: z.boolean(),
  id: z.uuid(),
  organization: z
    .object({ id: z.uuid(), name: z.string(), role: z.string() })
    .nullable(),
  property: z.object({ address: z.string(), id: z.uuid() }),
  publicTenancyPeriod: z.object({
    endYear: z.number().int().nullable(),
    startYear: z.number().int()
  }),
  publishedAt: z.iso.datetime(),
  materialChanges: z.array(publicMaterialChangeSchema).default([]),
  ownerResponse: publicOwnerResponseSchema.nullable().default(null),
  ratings: z.array(managementRatingInputSchema),
  scope: reviewScopeSchema,
  tenantStatus: tenantStatusSchema,
  unit: z.object({ id: z.uuid(), label: z.string() }).nullable(),
  unitType: z.string().nullable(),
  underReview: z.boolean().default(false),
  verificationLabel: z.literal("Tenancy verified; claims moderated")
});

export const publicReviewListSchema = z.object({
  reviews: z.array(publicVerifiedReviewSchema)
});

const ratingDistributionSchema = z.object({
  "1": z.number().int().nonnegative(),
  "2": z.number().int().nonnegative(),
  "3": z.number().int().nonnegative(),
  "4": z.number().int().nonnegative(),
  "5": z.number().int().nonnegative()
});

export const managementRatingAggregateSchema = z.object({
  dateRange: z.object({
    from: z.number().int().nullable(),
    to: z.number().int().nullable()
  }),
  dimensions: z.array(
    z.object({
      average: z.number().min(1).max(5).nullable(),
      dimension: managementRatingDimensionSchema,
      distribution: ratingDistributionSchema.nullable()
    })
  ),
  eligibleReviewCount: z.number().int().nonnegative(),
  excludedRelationshipReviewCount: z.number().int().nonnegative(),
  limitedData: z.boolean(),
  methodology: z.object({
    minimumSample: z.number().int().positive(),
    relationshipRule: z.literal(
      "CONFIRMED relationship overlapping the approximate tenancy"
    ),
    verificationRule: z.literal(
      "Accepted tenancy verification and published moderation decision"
    )
  }),
  mostRecentPublishedAt: z.iso.datetime().nullable(),
  organizationId: z.uuid(),
  propertyCoverageCount: z.number().int().nonnegative(),
  underlyingReviews: z.array(publicVerifiedReviewSchema)
});

export const verificationInitiateResponseSchema = z.object({
  redactionGuidance: z.array(z.string()),
  upload: z.object({
    expiresAt: z.iso.datetime(),
    token: z.string()
  }),
  verification: privateVerificationSchema
});

export type ReviewCreateInput = z.infer<typeof reviewCreateInputSchema>;
export type ReviewSaveInput = z.infer<typeof reviewSaveInputSchema>;
export type ReviewSubmitInput = z.infer<typeof reviewSubmitInputSchema>;
export type PrivateReview = z.infer<typeof privateReviewSchema>;
export type VerificationInitiateInput = z.infer<
  typeof verificationInitiateInputSchema
>;
export type VerificationUploadInput = z.infer<
  typeof verificationUploadInputSchema
>;
export type ModerationInput = z.infer<typeof moderationInputSchema>;
export type PublicVerifiedReview = z.infer<typeof publicVerifiedReviewSchema>;
export type ManagementRatingAggregate = z.infer<
  typeof managementRatingAggregateSchema
>;
