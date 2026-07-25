import { z } from "zod";
import { isAbsolute, normalize, resolve, sep } from "node:path";

const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional()
);
const optionalUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.url().optional()
);

const apiEnvSchema = z
  .object({
    ALERT_DELIVERY_ENABLED: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    ALERT_WEBHOOK_SECRET: optionalString,
    ALERT_WEBHOOK_URL: optionalUrl,
    API_PORT: z.coerce.number().int().positive().default(3001),
    API_JSON_BODY_LIMIT_BYTES: z.coerce
      .number()
      .int()
      .min(1024)
      .max(8 * 1024 * 1024)
      .default(7 * 1024 * 1024),
    ADMIN_REVIEW_TOKEN: z.string().optional(),
    AUTH_COOKIE_NAME: z
      .string()
      .regex(/^[A-Za-z0-9_-]{1,40}$/)
      .default("brc_session"),
    AUTH_SESSION_DAYS: z.coerce.number().int().min(1).max(30).default(7),
    DATABASE_URL: z.string().min(1),
    INGESTION_JOB_TOKEN: z.string().optional(),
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
    OPERATIONAL_LOGS_ENABLED: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    PILOT_EMERGENCY_WRITE_FREEZE: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    PRIVATE_DELETION_JOURNAL_HMAC_KEY: optionalString,
    PRIVATE_DELETION_JOURNAL_PATH: optionalString,
    PRIVATE_STORAGE_DIRECTORY: optionalString,
    PRIVATE_STORAGE_ENCRYPTION_KEY: optionalString,
    PRIVATE_STORAGE_PROVIDER: z
      .enum(["encrypted-memory", "encrypted-filesystem"])
      .default("encrypted-memory"),
    VERIFICATION_RETENTION_INTERVAL_MINUTES: z.coerce
      .number()
      .int()
      .min(5)
      .max(1440)
      .default(60),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(2).default(0),
    WEB_ORIGIN: z.url().default("http://localhost:3000")
  })
  .superRefine((value, context) => {
    if (value.ALERT_DELIVERY_ENABLED) {
      if (
        value.ALERT_WEBHOOK_SECRET === undefined ||
        value.ALERT_WEBHOOK_SECRET.length < 32 ||
        /change-me|fictional|example/i.test(value.ALERT_WEBHOOK_SECRET)
      ) {
        context.addIssue({
          code: "custom",
          message:
            "ALERT_WEBHOOK_SECRET must be a non-placeholder secret of at least 32 characters when alert delivery is enabled.",
          path: ["ALERT_WEBHOOK_SECRET"]
        });
      }
      if (value.ALERT_WEBHOOK_URL === undefined) {
        context.addIssue({
          code: "custom",
          message:
            "ALERT_WEBHOOK_URL is required when alert delivery is enabled.",
          path: ["ALERT_WEBHOOK_URL"]
        });
      }
    }
    if (
      value.NODE_ENV === "production" &&
      value.ALERT_DELIVERY_ENABLED &&
      !value.ALERT_WEBHOOK_URL?.startsWith("https://")
    ) {
      context.addIssue({
        code: "custom",
        message: "ALERT_WEBHOOK_URL must use HTTPS in production.",
        path: ["ALERT_WEBHOOK_URL"]
      });
    }
    if (
      value.NODE_ENV === "production" &&
      !value.WEB_ORIGIN.startsWith("https://")
    ) {
      context.addIssue({
        code: "custom",
        message: "WEB_ORIGIN must use HTTPS in production.",
        path: ["WEB_ORIGIN"]
      });
    }
    for (const key of ["ADMIN_REVIEW_TOKEN", "INGESTION_JOB_TOKEN"] as const) {
      const token = value[key];
      if (
        value.NODE_ENV === "production" &&
        (token === undefined ||
          token.length < 32 ||
          /change-me|fictional|example/i.test(token))
      ) {
        context.addIssue({
          code: "custom",
          message: `${key} must be a non-placeholder secret of at least 32 characters in production.`,
          path: [key]
        });
      }
    }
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
    if (value.PRIVATE_STORAGE_PROVIDER === "encrypted-filesystem") {
      const directory = value.PRIVATE_STORAGE_DIRECTORY;
      if (
        directory === undefined ||
        !isAbsolute(directory) ||
        normalize(directory) === "/"
      ) {
        context.addIssue({
          code: "custom",
          message:
            "PRIVATE_STORAGE_DIRECTORY must be an explicit absolute non-root path for encrypted filesystem storage.",
          path: ["PRIVATE_STORAGE_DIRECTORY"]
        });
      }
      const encodedKey = value.PRIVATE_STORAGE_ENCRYPTION_KEY;
      let decodedKey: Buffer | null = null;
      try {
        decodedKey =
          encodedKey === undefined ? null : Buffer.from(encodedKey, "base64");
      } catch {
        decodedKey = null;
      }
      if (
        encodedKey === undefined ||
        !/^[A-Za-z0-9+/]{43}=$/.test(encodedKey) ||
        decodedKey?.byteLength !== 32 ||
        decodedKey.toString("base64") !== encodedKey
      ) {
        context.addIssue({
          code: "custom",
          message:
            "PRIVATE_STORAGE_ENCRYPTION_KEY must be exactly 32 bytes encoded as canonical base64.",
          path: ["PRIVATE_STORAGE_ENCRYPTION_KEY"]
        });
      }
      const journalPath = value.PRIVATE_DELETION_JOURNAL_PATH;
      const resolvedDirectory =
        directory === undefined ? undefined : resolve(directory);
      const resolvedJournal =
        journalPath === undefined ? undefined : resolve(journalPath);
      if (
        journalPath === undefined ||
        !isAbsolute(journalPath) ||
        normalize(journalPath) === "/" ||
        (resolvedDirectory !== undefined &&
          resolvedJournal !== undefined &&
          (resolvedJournal === resolvedDirectory ||
            resolvedJournal.startsWith(`${resolvedDirectory}${sep}`)))
      ) {
        context.addIssue({
          code: "custom",
          message:
            "PRIVATE_DELETION_JOURNAL_PATH must be an explicit absolute non-root path outside PRIVATE_STORAGE_DIRECTORY.",
          path: ["PRIVATE_DELETION_JOURNAL_PATH"]
        });
      }
      const encodedJournalKey = value.PRIVATE_DELETION_JOURNAL_HMAC_KEY;
      let decodedJournalKey: Buffer | null = null;
      try {
        decodedJournalKey =
          encodedJournalKey === undefined
            ? null
            : Buffer.from(encodedJournalKey, "base64");
      } catch {
        decodedJournalKey = null;
      }
      if (
        encodedJournalKey === undefined ||
        !/^[A-Za-z0-9+/]{43}=$/.test(encodedJournalKey) ||
        decodedJournalKey?.byteLength !== 32 ||
        decodedJournalKey.toString("base64") !== encodedJournalKey
      ) {
        context.addIssue({
          code: "custom",
          message:
            "PRIVATE_DELETION_JOURNAL_HMAC_KEY must be exactly 32 bytes encoded as canonical base64.",
          path: ["PRIVATE_DELETION_JOURNAL_HMAC_KEY"]
        });
      }
    }
  });

export type ApiEnv = z.infer<typeof apiEnvSchema>;

export function getApiEnv(
  environment: Record<string, string | undefined>
): ApiEnv {
  return apiEnvSchema.parse(environment);
}
