import { describe, expect, it } from "vitest";

import { HealthController } from "../src/health/health.controller.js";
import { HealthService } from "../src/health/health.service.js";

describe("health endpoint", () => {
  it("reports that the API is healthy", async () => {
    const controller = new HealthController(new HealthService());

    expect(controller.getApiHealth()).toEqual({
      service: "api",
      status: "ok"
    });
  });
});
