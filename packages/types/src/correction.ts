import { z } from "zod";

export const correctionRequestTypeSchema = z.enum([
  "FIELD_CORRECTION",
  "RESOLUTION_EVIDENCE",
  "ENTITY_LINK",
  "REVIEW_DISPUTE",
  "PROFILE_CLAIM"
]);

export const correctionRequestStatusSchema = z.enum([
  "SUBMITTED",
  "UNDER_REVIEW",
  "NEEDS_INFORMATION",
  "ACCEPTED",
  "PARTIALLY_ACCEPTED",
  "REJECTED",
  "WITHDRAWN"
]);

export const correctionTargetTypeSchema = z.enum([
  "PROPERTY",
  "OFFICIAL_RECORD",
  "RENT_RECORD",
  "PROPERTY_RELATIONSHIP",
  "ORGANIZATION",
  "REVIEW"
]);

export const correctionResolutionOutcomeSchema = z.enum([
  "ACCEPTED",
  "PARTIALLY_ACCEPTED",
  "REJECTED",
  "REQUEST_MORE_INFORMATION"
]);

const targetIdFields = {
  officialRecordId: z.uuid().nullable().default(null),
  organizationId: z.uuid().nullable().default(null),
  propertyId: z.uuid().nullable().default(null),
  propertyRelationshipId: z.uuid().nullable().default(null),
  rentRecordId: z.uuid().nullable().default(null),
  reviewId: z.uuid().nullable().default(null)
};

const expectedTarget: Record<
  z.infer<typeof correctionRequestTypeSchema>,
  z.infer<typeof correctionTargetTypeSchema>
> = {
  ENTITY_LINK: "PROPERTY_RELATIONSHIP",
  FIELD_CORRECTION: "PROPERTY",
  PROFILE_CLAIM: "ORGANIZATION",
  RESOLUTION_EVIDENCE: "OFFICIAL_RECORD",
  REVIEW_DISPUTE: "REVIEW"
};

export const correctionCreateInputSchema = z
  .object({
    ...targetIdFields,
    disputedField: z.string().trim().min(1).max(120).nullable().default(null),
    explanation: z.string().trim().min(20).max(3_000),
    proposedValue: z
      .union([
        z.string().trim().max(1_000),
        z.number().finite(),
        z.boolean(),
        z.record(z.string(), z.unknown())
      ])
      .nullable()
      .default(null),
    requestType: correctionRequestTypeSchema,
    targetType: correctionTargetTypeSchema
  })
  .strict()
  .superRefine((value, context) => {
    const ids = {
      OFFICIAL_RECORD: value.officialRecordId,
      ORGANIZATION: value.organizationId,
      PROPERTY: value.propertyId,
      PROPERTY_RELATIONSHIP: value.propertyRelationshipId,
      RENT_RECORD: value.rentRecordId,
      REVIEW: value.reviewId
    };
    const present = Object.entries(ids).filter(([, id]) => id !== null);
    if (present.length !== 1 || present[0]?.[0] !== value.targetType) {
      context.addIssue({
        code: "custom",
        message: "Provide exactly the ID that matches the correction target.",
        path: ["targetType"]
      });
    }
    const requiredTarget =
      value.requestType === "FIELD_CORRECTION"
        ? value.targetType
        : expectedTarget[value.requestType];
    if (
      value.requestType !== "FIELD_CORRECTION" &&
      requiredTarget !== value.targetType
    ) {
      context.addIssue({
        code: "custom",
        message: "The request type does not match this target.",
        path: ["requestType"]
      });
    }
    if (
      value.requestType === "FIELD_CORRECTION" &&
      !["PROPERTY", "OFFICIAL_RECORD", "RENT_RECORD"].includes(value.targetType)
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Field corrections may target a property, official record, or rent record.",
        path: ["targetType"]
      });
    }
    if (
      ["FIELD_CORRECTION", "ENTITY_LINK"].includes(value.requestType) &&
      value.disputedField === null
    ) {
      context.addIssue({
        code: "custom",
        message: "Name the field or relationship attribute being challenged.",
        path: ["disputedField"]
      });
    }
  });

export const correctionEvidenceUploadSchema = z
  .object({
    contentBase64: z.string().min(4).max(7_500_000),
    contentType: z.enum(["application/pdf", "image/jpeg", "image/png"])
  })
  .strict();

export const correctionReviewInputSchema = z
  .object({
    action: z.enum(["START_REVIEW", "REQUEST_MORE_INFORMATION"]),
    note: z.string().trim().min(10).max(2_000)
  })
  .strict();

export const correctionResolveInputSchema = z
  .object({
    appliedValue: z
      .union([
        z.string().trim().max(1_000),
        z.number().finite(),
        z.boolean(),
        z.record(z.string(), z.unknown())
      ])
      .nullable()
      .default(null),
    outcome: z.enum(["ACCEPTED", "PARTIALLY_ACCEPTED", "REJECTED"]),
    privateNotes: z.string().trim().min(10).max(2_000),
    publicDecisionSummary: z.string().trim().min(10).max(1_000),
    relationshipReviewState: z
      .enum(["CONFIRMED", "SOURCE_REPORTED", "POSSIBLE", "REJECTED"])
      .nullable()
      .default(null)
  })
  .strict();

export const correctionSupplementInputSchema = z
  .object({ explanation: z.string().trim().min(20).max(3_000) })
  .strict();

export const publicMaterialChangeSchema = z.object({
  effectiveAt: z.iso.datetime(),
  id: z.uuid(),
  summary: z.string(),
  targetLabel: z.string()
});

export const publicCorrectionContextSchema = z.object({
  materialChanges: z.array(publicMaterialChangeSchema),
  underReview: z.boolean(),
  underReviewCount: z.number().int().nonnegative()
});

export const privateCorrectionSchema = z.object({
  createdAt: z.iso.datetime(),
  disputedField: z.string().nullable(),
  evidence: z.array(
    z.object({
      byteSize: z.number().int().positive(),
      contentType: z.string(),
      id: z.uuid(),
      malwareScanStatus: z.enum(["PENDING", "CLEAN"]),
      uploadedAt: z.iso.datetime()
    })
  ),
  explanation: z.string(),
  id: z.uuid(),
  proposedValue: z
    .union([
      z.string(),
      z.number(),
      z.boolean(),
      z.record(z.string(), z.unknown())
    ])
    .nullable()
    .default(null),
  requestType: correctionRequestTypeSchema,
  resolution: z
    .object({
      outcome: correctionResolutionOutcomeSchema,
      publicDecisionSummary: z.string()
    })
    .nullable(),
  status: correctionRequestStatusSchema,
  targetId: z.uuid(),
  targetType: correctionTargetTypeSchema,
  updatedAt: z.iso.datetime()
});

export const ownerResponseStatusSchema = z.enum([
  "PENDING_MODERATION",
  "CHANGES_REQUESTED",
  "PUBLISHED",
  "REJECTED",
  "REMOVED"
]);

export const ownerResponseCreateInputSchema = z
  .object({ body: z.string().trim().min(20).max(2_000) })
  .strict();

export const ownerResponseModerationInputSchema = z
  .object({
    action: z.enum([
      "APPROVE",
      "APPROVE_WITH_REDACTIONS",
      "REQUEST_CHANGES",
      "REJECT",
      "REMOVE"
    ]),
    note: z.string().trim().min(10).max(1_000),
    publicBody: z.string().trim().min(20).max(2_000).nullable().default(null)
  })
  .strict();

export const publicOwnerResponseSchema = z.object({
  body: z.string(),
  label: z.literal("Owner or manager response"),
  publishedAt: z.iso.datetime()
});

export type CorrectionCreateInput = z.infer<typeof correctionCreateInputSchema>;
export type CorrectionResolveInput = z.infer<
  typeof correctionResolveInputSchema
>;
export type PrivateCorrection = z.infer<typeof privateCorrectionSchema>;
export type PublicCorrectionContext = z.infer<
  typeof publicCorrectionContextSchema
>;
