import { z } from "zod";

const apiEnvSchema = z.object({
  API_PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  WEB_ORIGIN: z.url().default("http://localhost:3000")
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;

export function getApiEnv(
  environment: Record<string, string | undefined>
): ApiEnv {
  return apiEnvSchema.parse(environment);
}
