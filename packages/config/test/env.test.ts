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
      API_PORT: 4100,
      AUTH_COOKIE_NAME: "brc_session",
      AUTH_SESSION_DAYS: 7,
      LOCAL_AUTH_ENABLED: false,
      MANAGEMENT_RATING_MINIMUM_SAMPLE: 3,
      NODE_ENV: "development",
      PRIVATE_STORAGE_PROVIDER: "encrypted-memory",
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
