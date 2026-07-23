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
      NODE_ENV: "development",
      WEB_ORIGIN: "http://localhost:3000"
    });
  });

  it("rejects a missing database URL", () => {
    expect(() => getApiEnv({})).toThrow();
  });
});
