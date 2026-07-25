import { describe, expect, it } from "vitest";

import { HealthController } from "../src/health/health.controller.js";
import { HealthService } from "../src/health/health.service.js";
import { EncryptedMemoryPrivateObjectStorage } from "../src/verifications/private-object-storage.js";

describe("health endpoint", () => {
  it("reports that the API is healthy", async () => {
    const controller = new HealthController(
      new HealthService(new EncryptedMemoryPrivateObjectStorage())
    );

    expect(controller.getApiHealth()).toEqual({
      service: "api",
      status: "ok"
    });
  });

  it("fails readiness closed without exposing dependency errors", async () => {
    const controller = new HealthController({
      getReadiness: async () => ({
        checks: { database: "unavailable", privateStorage: "ok" },
        service: "api",
        status: "unavailable"
      })
    } as HealthService);

    await expect(controller.getReadiness()).rejects.toMatchObject({
      response: {
        checks: { database: "unavailable", privateStorage: "ok" },
        service: "api",
        status: "unavailable"
      },
      status: 503
    });
  });
});
