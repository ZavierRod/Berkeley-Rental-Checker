import { z } from "zod";

export const relationshipReviewStateSchema = z.enum([
  "CONFIRMED",
  "SOURCE_REPORTED",
  "POSSIBLE",
  "REJECTED"
]);

export const publicRelationshipReviewStateSchema =
  relationshipReviewStateSchema.exclude(["REJECTED"]);

export const relationshipMatchMethodSchema = z.enum([
  "DIRECT_OFFICIAL_RECORD",
  "EXACT_IDENTIFIER",
  "NAME_AND_ADDRESS",
  "SELF_REPORTED",
  "MANUAL_REVIEW",
  "OTHER"
]);

export const propertyRelationshipRoleSchema = z.enum([
  "LEGAL_OWNER",
  "MAILING_OWNER",
  "LLC",
  "MANAGER",
  "LEASING_AGENT"
]);

export const organizationRelationshipRoleSchema = z.enum([
  "PARENT_COMPANY",
  "LLC",
  "AFFILIATE"
]);

const sourceSchema = z.object({
  date: z.iso.date().nullable(),
  name: z.string(),
  url: z.string()
});

const validitySchema = z.object({
  from: z.iso.date().nullable(),
  to: z.iso.date().nullable()
});

const publicEntitySchema = z.discriminatedUnion("type", [
  z.object({
    displayName: z.string(),
    entityType: z.string(),
    id: z.uuid(),
    jurisdiction: z.string().nullable(),
    type: z.literal("ORGANIZATION")
  }),
  z.object({
    displayName: z.string(),
    id: z.uuid(),
    type: z.literal("PERSON")
  })
]);

export const publicPropertyRelationshipSchema = z.object({
  confidence: z.number().min(0).max(1).nullable(),
  entity: publicEntitySchema,
  id: z.uuid(),
  isCurrent: z.boolean(),
  matchMethod: relationshipMatchMethodSchema,
  reviewState: publicRelationshipReviewStateSchema,
  role: propertyRelationshipRoleSchema,
  source: sourceSchema,
  validity: validitySchema,
  wording: z.string()
});

export const publicOrganizationRelationshipSchema = z.object({
  childOrganizationId: z.uuid(),
  confidence: z.number().min(0).max(1).nullable(),
  id: z.uuid(),
  isCurrent: z.boolean(),
  matchMethod: relationshipMatchMethodSchema,
  parent: z.object({
    displayName: z.string(),
    entityType: z.string(),
    id: z.uuid(),
    jurisdiction: z.string().nullable()
  }),
  reviewState: publicRelationshipReviewStateSchema,
  role: organizationRelationshipRoleSchema,
  source: sourceSchema,
  validity: validitySchema,
  wording: z.string()
});

export const publicRelationshipGraphSchema = z.object({
  organizationRelationships: z.array(publicOrganizationRelationshipSchema),
  propertyRelationships: z.array(publicPropertyRelationshipSchema)
});

const dateRangeRefinement = <
  T extends { validFrom?: string | null; validTo?: string | null }
>(
  value: T,
  context: z.RefinementCtx
) => {
  if (
    value.validFrom &&
    value.validTo &&
    value.validTo.localeCompare(value.validFrom) < 0
  ) {
    context.addIssue({
      code: "custom",
      message: "validTo must be on or after validFrom.",
      path: ["validTo"]
    });
  }
};

const relationshipFields = {
  confidence: z.number().min(0).max(1).nullable().optional(),
  dataSourceId: z.uuid(),
  isFictional: z.literal(true),
  matchMethod: relationshipMatchMethodSchema,
  reviewNotes: z.string().trim().max(2_000).nullable().optional(),
  reviewState: relationshipReviewStateSchema,
  sourceDate: z.iso.date().nullable().optional(),
  sourceName: z.string().trim().min(1).max(160),
  sourceUrl: z.url().max(1_000),
  validFrom: z.iso.date().nullable().optional(),
  validTo: z.iso.date().nullable().optional()
};

export const propertyRelationshipCreateSchema = z
  .object({
    ...relationshipFields,
    propertyId: z.uuid(),
    role: propertyRelationshipRoleSchema,
    subject: z.discriminatedUnion("type", [
      z.object({ id: z.uuid(), type: z.literal("ORGANIZATION") }),
      z.object({ id: z.uuid(), type: z.literal("PERSON") })
    ])
  })
  .superRefine(dateRangeRefinement);

export const organizationRelationshipCreateSchema = z
  .object({
    ...relationshipFields,
    childOrganizationId: z.uuid(),
    parentOrganizationId: z.uuid(),
    role: organizationRelationshipRoleSchema
  })
  .superRefine((value, context) => {
    dateRangeRefinement(value, context);
    if (value.childOrganizationId === value.parentOrganizationId) {
      context.addIssue({
        code: "custom",
        message: "An organization cannot be its own parent.",
        path: ["parentOrganizationId"]
      });
    }
  });

export const relationshipReviewInputSchema = z.object({
  notes: z.string().trim().min(1).max(2_000),
  reviewState: relationshipReviewStateSchema,
  reviewer: z.string().trim().min(1).max(160)
});

export type PublicRelationshipGraph = z.infer<
  typeof publicRelationshipGraphSchema
>;
export type PropertyRelationshipCreateInput = z.infer<
  typeof propertyRelationshipCreateSchema
>;
export type OrganizationRelationshipCreateInput = z.infer<
  typeof organizationRelationshipCreateSchema
>;
export type RelationshipReviewInput = z.infer<
  typeof relationshipReviewInputSchema
>;
