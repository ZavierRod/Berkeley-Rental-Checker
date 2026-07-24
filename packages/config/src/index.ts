import { z } from "zod";

const apiEnvSchema = z
  .object({
    API_PORT: z.coerce.number().int().positive().default(3001),
    AUTH_COOKIE_NAME: z
      .string()
      .regex(/^[A-Za-z0-9_-]{1,40}$/)
      .default("brc_session"),
    AUTH_SESSION_DAYS: z.coerce.number().int().min(1).max(30).default(7),
    DATABASE_URL: z.string().min(1),
    LOCAL_AUTH_ENABLED: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    MANAGEMENT_RATING_MINIMUM_SAMPLE: z.coerce
      .number()
      .int()
      .min(3)
      .max(20)
      .default(3),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PRIVATE_STORAGE_PROVIDER: z
      .enum(["encrypted-memory"])
      .default("encrypted-memory"),
    VERIFICATION_RETENTION_INTERVAL_MINUTES: z.coerce
      .number()
      .int()
      .min(5)
      .max(1440)
      .default(60),
    WEB_ORIGIN: z.url().default("http://localhost:3000")
  })
  .superRefine((value, context) => {
    if (
      value.NODE_ENV === "production" &&
      value.PRIVATE_STORAGE_PROVIDER === "encrypted-memory"
    ) {
      context.addIssue({
        code: "custom",
        message:
          "The process-local private storage adapter is forbidden in production.",
        path: ["PRIVATE_STORAGE_PROVIDER"]
      });
    }
  });

export type ApiEnv = z.infer<typeof apiEnvSchema>;

export function getApiEnv(
  environment: Record<string, string | undefined>
): ApiEnv {
  return apiEnvSchema.parse(environment);
}
