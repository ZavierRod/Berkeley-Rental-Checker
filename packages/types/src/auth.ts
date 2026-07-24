import { z } from "zod";

import { privateReviewSchema, privateVerificationSchema } from "./review.js";

export const userRoleSchema = z.enum(["USER", "MODERATOR", "ADMINISTRATOR"]);
export const userStatusSchema = z.enum(["ACTIVE", "DELETED"]);

const emailSchema = z.string().trim().email().max(320);
const passwordSchema = z
  .string()
  .min(12)
  .max(128)
  .refine((value) => /[a-z]/.test(value), {
    message: "Password must include a lowercase letter."
  })
  .refine((value) => /[A-Z]/.test(value), {
    message: "Password must include an uppercase letter."
  })
  .refine((value) => /\d/.test(value), {
    message: "Password must include a number."
  });

export const localRegisterInputSchema = z
  .object({
    displayName: z.string().trim().min(1).max(120),
    email: emailSchema,
    password: passwordSchema
  })
  .strict();

export const localLoginInputSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1).max(128)
  })
  .strict();

export const userProfileUpdateInputSchema = z
  .object({
    displayName: z.string().trim().min(1).max(120),
    locale: z
      .string()
      .trim()
      .regex(/^[a-z]{2}(?:-[A-Z]{2})?$/)
      .max(20)
  })
  .strict();

export const roleUpdateInputSchema = z
  .object({
    role: userRoleSchema
  })
  .strict();

export const authenticatedUserSchema = z.object({
  email: emailSchema,
  id: z.uuid(),
  profile: z.object({
    displayName: z.string(),
    locale: z.string()
  }),
  role: userRoleSchema,
  status: z.literal("ACTIVE")
});

export const sessionResponseSchema = z.object({
  authenticated: z.literal(true),
  user: authenticatedUserSchema
});

export const accountExportSchema = z.object({
  audit: z.array(
    z.object({
      action: z.string(),
      createdAt: z.iso.datetime()
    })
  ),
  exportedAt: z.iso.datetime(),
  privateExperiences: z.array(privateReviewSchema),
  profile: z.object({
    displayName: z.string(),
    locale: z.string()
  }),
  sessions: z.array(
    z.object({
      createdAt: z.iso.datetime(),
      expiresAt: z.iso.datetime(),
      id: z.uuid(),
      lastUsedAt: z.iso.datetime(),
      revokedAt: z.iso.datetime().nullable()
    })
  ),
  verificationMetadata: z.array(privateVerificationSchema),
  user: z.object({
    createdAt: z.iso.datetime(),
    email: emailSchema,
    id: z.uuid(),
    role: userRoleSchema,
    status: z.literal("ACTIVE")
  })
});

export type AuthenticatedUser = z.infer<typeof authenticatedUserSchema>;
export type LocalLoginInput = z.infer<typeof localLoginInputSchema>;
export type LocalRegisterInput = z.infer<typeof localRegisterInputSchema>;
export type RoleUpdateInput = z.infer<typeof roleUpdateInputSchema>;
export type UserProfileUpdateInput = z.infer<
  typeof userProfileUpdateInputSchema
>;
