import { z } from "zod";

export const questionTriggerSchema = z.object({
  field: z.string(),
  recordId: z.uuid().nullable(),
  sourceName: z.string(),
  sourceUrl: z.url().nullable(),
  value: z.string()
});

export const beforeYouSignQuestionSchema = z.object({
  doesNotProve: z.string(),
  id: z.string(),
  mayMean: z.string(),
  priority: z.enum(["HIGH", "MEDIUM", "ROUTINE"]),
  prompt: z.string(),
  ruleVersion: z.literal("2026-07-23.1"),
  triggers: z.array(questionTriggerSchema).min(1),
  verifyAt: z.object({
    label: z.string(),
    url: z.url().nullable()
  }),
  whatItSays: z.string()
});

export const beforeYouSignQuestionsResponseSchema = z.object({
  questions: z.array(beforeYouSignQuestionSchema),
  ruleVersion: z.literal("2026-07-23.1")
});

export const tenantResourceCategorySchema = z.enum([
  "EMERGENCY",
  "OFFICIAL",
  "CAMPUS",
  "FAIR_HOUSING",
  "TENANT_ORGANIZATION",
  "MEDIATION",
  "UTILITY_SUPPORT"
]);

export const tenantResourceInputSchema = z
  .object({
    active: z.boolean().default(true),
    availabilityNote: z.string().trim().max(240).nullable().default(null),
    category: tenantResourceCategorySchema,
    description: z.string().trim().min(10).max(500),
    isEmergency: z.boolean().default(false),
    isOfficial: z.boolean().default(false),
    name: z.string().trim().min(2).max(180),
    phone: z.string().trim().max(80).nullable().default(null),
    reviewedAt: z.iso.datetime(),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(100),
    sortOrder: z.number().int().min(0).max(10_000).default(0),
    url: z.url().max(1_000)
  })
  .strict()
  .superRefine((value, context) => {
    if (value.category === "EMERGENCY" && !value.isEmergency) {
      context.addIssue({
        code: "custom",
        message: "Emergency resources must be explicitly marked emergency.",
        path: ["isEmergency"]
      });
    }
  });

export const tenantResourceSchema = tenantResourceInputSchema.extend({
  id: z.uuid()
});

export const tenantResourceListSchema = z.object({
  resources: z.array(tenantResourceSchema)
});

export const tourChecklistItemUpdateSchema = z
  .object({
    completed: z.boolean(),
    privateNote: z.string().trim().max(2_000).nullable()
  })
  .strict();

export const tourChecklistSchema = z.object({
  id: z.uuid(),
  items: z.array(
    z.object({
      completed: z.boolean(),
      itemKey: z.string(),
      label: z.string(),
      privateNote: z.string().nullable(),
      sortOrder: z.number().int().nonnegative()
    })
  ),
  propertyId: z.uuid(),
  unitId: z.uuid().nullable(),
  updatedAt: z.iso.datetime()
});

export type BeforeYouSignQuestion = z.infer<typeof beforeYouSignQuestionSchema>;
export type TenantResourceInput = z.infer<typeof tenantResourceInputSchema>;
export type TourChecklist = z.infer<typeof tourChecklistSchema>;
