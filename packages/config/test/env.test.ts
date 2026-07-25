import { describe, expect, it } from "vitest";

import { getApiEnv } from "../src/index.js";

describe("API environment validation", () => {
  it("coerces the port and applies safe local defaults", () => {
    expect(
      getApiEnv({
        API_PORT: "4100",
        DATABASE_URL: "postgresql://example.test/database"
      })
    ).toMatchObject({
      ALERT_DELIVERY_ENABLED: false,
      API_PORT: 4100,
      API_JSON_BODY_LIMIT_BYTES: 7 * 1024 * 1024,
      AUTH_COOKIE_NAME: "brc_session",
      AUTH_SESSION_DAYS: 7,
      LOCAL_AUTH_ENABLED: false,
      MANAGEMENT_RATING_MINIMUM_SAMPLE: 3,
      NODE_ENV: "development",
      PILOT_EMERGENCY_WRITE_FREEZE: false,
      PRIVATE_STORAGE_PROVIDER: "encrypted-memory",
      OPERATIONAL_LOGS_ENABLED: false,
      TRUST_PROXY_HOPS: 0,
      VERIFICATION_RETENTION_INTERVAL_MINUTES: 60,
      WEB_ORIGIN: "http://localhost:3000"
    });
  });

  it("bounds the automatic private-document retention interval", () => {
    expect(
      getApiEnv({
        DATABASE_URL: "postgresql://example.test/database",
        VERIFICATION_RETENTION_INTERVAL_MINUTES: "15"
      }).VERIFICATION_RETENTION_INTERVAL_MINUTES
    ).toBe(15);
    expect(() =>
      getApiEnv({
        DATABASE_URL: "postgresql://example.test/database",
        VERIFICATION_RETENTION_INTERVAL_MINUTES: "1"
      })
    ).toThrow();
  });

  it("fails closed instead of using process-local document storage in production", () => {
    expect(() =>
      getApiEnv({
        DATABASE_URL: "postgresql://example.test/database",
        NODE_ENV: "production",
        PRIVATE_STORAGE_PROVIDER: "encrypted-memory"
      })
    ).toThrow(/forbidden in production/i);
  });

  it("accepts only a canonical key and explicit non-root directory for encrypted filesystem storage", () => {
    const key = Buffer.alloc(32, 7).toString("base64");
    const journalKey = Buffer.alloc(32, 8).toString("base64");
    expect(
      getApiEnv({
        DATABASE_URL: "postgresql://example.test/database",
        PRIVATE_DELETION_JOURNAL_HMAC_KEY: journalKey,
        PRIVATE_DELETION_JOURNAL_PATH:
          "/var/lib/berkeley-rental/deletion-journal/private-deletions.jsonl",
        PRIVATE_STORAGE_DIRECTORY: "/var/lib/berkeley-rental/private",
        PRIVATE_STORAGE_ENCRYPTION_KEY: key,
        PRIVATE_STORAGE_PROVIDER: "encrypted-filesystem"
      })
    ).toMatchObject({
      PRIVATE_STORAGE_DIRECTORY: "/var/lib/berkeley-rental/private",
      PRIVATE_STORAGE_ENCRYPTION_KEY: key,
      PRIVATE_DELETION_JOURNAL_HMAC_KEY: journalKey,
      PRIVATE_DELETION_JOURNAL_PATH:
        "/var/lib/berkeley-rental/deletion-journal/private-deletions.jsonl",
      PRIVATE_STORAGE_PROVIDER: "encrypted-filesystem"
    });
    for (const [directory, encryptionKey, journalPath, deletionKey] of [
      [
        "/",
        key,
        "/var/lib/berkeley-rental/deletion-journal/private-deletions.jsonl",
        journalKey
      ],
      [
        "relative/private",
        key,
        "/var/lib/berkeley-rental/deletion-journal/private-deletions.jsonl",
        journalKey
      ],
      [
        "/var/lib/berkeley-rental/private",
        "not-a-key",
        "/var/lib/berkeley-rental/deletion-journal/private-deletions.jsonl",
        journalKey
      ],
      [
        "/var/lib/berkeley-rental/private",
        key,
        "/var/lib/berkeley-rental/private/private-deletions.jsonl",
        journalKey
      ],
      [
        "/var/lib/berkeley-rental/private",
        key,
        "/var/lib/berkeley-rental/deletion-journal/private-deletions.jsonl",
        "not-a-key"
      ]
    ]) {
      expect(() =>
        getApiEnv({
          DATABASE_URL: "postgresql://example.test/database",
          PRIVATE_DELETION_JOURNAL_HMAC_KEY: deletionKey,
          PRIVATE_DELETION_JOURNAL_PATH: journalPath,
          PRIVATE_STORAGE_DIRECTORY: directory,
          PRIVATE_STORAGE_ENCRYPTION_KEY: encryptionKey,
          PRIVATE_STORAGE_PROVIDER: "encrypted-filesystem"
        })
      ).toThrow(
        /PRIVATE_STORAGE_DIRECTORY|PRIVATE_STORAGE_ENCRYPTION_KEY|PRIVATE_DELETION_JOURNAL/
      );
    }
  });

  it("requires HTTPS and strong non-placeholder internal tokens in production", () => {
    expect(() =>
      getApiEnv({
        ADMIN_REVIEW_TOKEN: "change-me",
        DATABASE_URL: "postgresql://example.test/database",
        INGESTION_JOB_TOKEN: "fictional-token",
        NODE_ENV: "production",
        PRIVATE_STORAGE_PROVIDER: "encrypted-memory",
        WEB_ORIGIN: "http://pilot.example"
      })
    ).toThrow(/WEB_ORIGIN|ADMIN_REVIEW_TOKEN|INGESTION_JOB_TOKEN/);
  });

  it("bounds body parsing and trusted proxy configuration", () => {
    expect(
      getApiEnv({
        API_JSON_BODY_LIMIT_BYTES: String(6 * 1024 * 1024),
        DATABASE_URL: "postgresql://example.test/database",
        TRUST_PROXY_HOPS: "1"
      })
    ).toMatchObject({
      API_JSON_BODY_LIMIT_BYTES: 6 * 1024 * 1024,
      TRUST_PROXY_HOPS: 1
    });
    expect(() =>
      getApiEnv({
        API_JSON_BODY_LIMIT_BYTES: String(9 * 1024 * 1024),
        DATABASE_URL: "postgresql://example.test/database"
      })
    ).toThrow();
    expect(() =>
      getApiEnv({
        DATABASE_URL: "postgresql://example.test/database",
        TRUST_PROXY_HOPS: "9"
      })
    ).toThrow();
  });

  it("rejects a missing database URL", () => {
    expect(() => getApiEnv({})).toThrow();
  });

  it("validates local-auth switches and bounded session settings", () => {
    expect(
      getApiEnv({
        AUTH_COOKIE_NAME: "local_session",
        AUTH_SESSION_DAYS: "14",
        DATABASE_URL: "postgresql://example.test/database",
        LOCAL_AUTH_ENABLED: "true"
      })
    ).toMatchObject({
      AUTH_COOKIE_NAME: "local_session",
      AUTH_SESSION_DAYS: 14,
      LOCAL_AUTH_ENABLED: true
    });
    expect(() =>
      getApiEnv({
        AUTH_SESSION_DAYS: "365",
        DATABASE_URL: "postgresql://example.test/database"
      })
    ).toThrow();
  });

  it("parses the emergency write-freeze switch explicitly", () => {
    expect(
      getApiEnv({
        DATABASE_URL: "postgresql://example.test/database",
        PILOT_EMERGENCY_WRITE_FREEZE: "true"
      }).PILOT_EMERGENCY_WRITE_FREEZE
    ).toBe(true);
    expect(() =>
      getApiEnv({
        DATABASE_URL: "postgresql://example.test/database",
        PILOT_EMERGENCY_WRITE_FREEZE: "yes"
      })
    ).toThrow();
  });

  it("requires an authenticated HTTPS webhook when production alert delivery is enabled", () => {
    expect(
      getApiEnv({
        ALERT_DELIVERY_ENABLED: "false",
        ALERT_WEBHOOK_SECRET: "",
        ALERT_WEBHOOK_URL: "",
        DATABASE_URL: "postgresql://example.test/database"
      })
    ).toMatchObject({ ALERT_DELIVERY_ENABLED: false });
    expect(
      getApiEnv({
        ALERT_DELIVERY_ENABLED: "true",
        ALERT_WEBHOOK_SECRET: "a".repeat(32),
        ALERT_WEBHOOK_URL: "http://localhost:9999/alerts",
        DATABASE_URL: "postgresql://example.test/database"
      })
    ).toMatchObject({
      ALERT_DELIVERY_ENABLED: true,
      ALERT_WEBHOOK_URL: "http://localhost:9999/alerts"
    });
    expect(() =>
      getApiEnv({
        ALERT_DELIVERY_ENABLED: "true",
        ALERT_WEBHOOK_SECRET: "change-me",
        ALERT_WEBHOOK_URL: "https://alerts.example.test/pilot",
        DATABASE_URL: "postgresql://example.test/database"
      })
    ).toThrow(/ALERT_WEBHOOK_SECRET/);
    expect(() =>
      getApiEnv({
        ALERT_DELIVERY_ENABLED: "true",
        ALERT_WEBHOOK_SECRET: "a".repeat(32),
        ALERT_WEBHOOK_URL: "http://alerts.example.test/pilot",
        ADMIN_REVIEW_TOKEN: "a".repeat(32),
        DATABASE_URL: "postgresql://example.test/database",
        INGESTION_JOB_TOKEN: "b".repeat(32),
        NODE_ENV: "production",
        PRIVATE_STORAGE_PROVIDER: "encrypted-memory",
        WEB_ORIGIN: "https://pilot.example.test"
      })
    ).toThrow(/ALERT_WEBHOOK_URL/);
  });

  it("enforces a privacy-preserving management-rating sample minimum", () => {
    expect(
      getApiEnv({
        DATABASE_URL: "postgresql://example.test/database",
        MANAGEMENT_RATING_MINIMUM_SAMPLE: "5"
      }).MANAGEMENT_RATING_MINIMUM_SAMPLE
    ).toBe(5);
    expect(() =>
      getApiEnv({
        DATABASE_URL: "postgresql://example.test/database",
        MANAGEMENT_RATING_MINIMUM_SAMPLE: "2"
      })
    ).toThrow();
  });
});
