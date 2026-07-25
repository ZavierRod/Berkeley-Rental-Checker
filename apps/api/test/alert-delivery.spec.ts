import { createHmac } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

import {
  createDeliveryTestAlert,
  deliverPilotAlert,
  signAlert
} from "../src/operations/alert-delivery.service.js";

const secret = "local-alert-test-secret-with-32-characters";

describe("privacy-safe operational alert delivery", () => {
  it("retries with a stable authenticated payload until acknowledged", async () => {
    const bodies: string[] = [];
    const headers: Headers[] = [];
    const fetcher = vi.fn(
      async (_url: string | URL | Request, init?: RequestInit) => {
        bodies.push(String(init?.body));
        headers.push(new Headers(init?.headers));
        if (bodies.length === 1) return new Response("", { status: 503 });
        return Response.json({
          acknowledged: true,
          alertId: JSON.parse(bodies[1]!).alertId
        });
      }
    );
    const alert = createDeliveryTestAlert("staging");
    const result = await deliverPilotAlert(
      alert,
      { secret, url: "https://alerts.example.test/pilot" },
      { fetcher, sleep: async () => undefined }
    );

    expect(result).toEqual({
      acknowledged: true,
      alertId: alert.alertId,
      attempts: 2
    });
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toBe(bodies[1]);
    expect(headers[0]!.get("x-brc-alert-id")).toBe(alert.alertId);
    expect(headers[0]!.get("x-brc-alert-signature")).toBe(
      headers[1]!.get("x-brc-alert-signature")
    );
    const timestamp = headers[0]!.get("x-brc-alert-timestamp")!;
    expect(headers[0]!.get("x-brc-alert-signature")).toBe(
      signAlert(secret, timestamp, bodies[0]!)
    );
  });

  it("fails after three attempts when acknowledgement is missing or mismatched", async () => {
    const alert = createDeliveryTestAlert();
    const fetcher = vi.fn(async () =>
      Response.json({
        acknowledged: true,
        alertId: "00000000-0000-4000-8000-000000000000"
      })
    );

    await expect(
      deliverPilotAlert(
        alert,
        { secret, url: "https://alerts.example.test/pilot" },
        { fetcher, sleep: async () => undefined }
      )
    ).rejects.toThrow(/not acknowledged after 3 attempts/i);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("keeps the signed payload on a strict content-free allowlist", () => {
    const alert = createDeliveryTestAlert("production");
    expect(Object.keys(alert).sort()).toEqual([
      "alertId",
      "alertType",
      "environment",
      "occurredAt",
      "schemaVersion",
      "severity",
      "state",
      "summaryCode"
    ]);
    expect(JSON.stringify(alert)).not.toMatch(
      /address|body|email|property|query|review|session|token|unit|user/i
    );
    const expected = createHmac("sha256", secret)
      .update(`123.${JSON.stringify(alert)}`)
      .digest("hex");
    expect(signAlert(secret, "123", JSON.stringify(alert))).toBe(
      `v1=${expected}`
    );
  });

  it("rejects runtime payload expansion before making a request", async () => {
    const alert = {
      ...createDeliveryTestAlert(),
      privateBody: "must never leave the process"
    };
    const fetcher = vi.fn();
    await expect(
      deliverPilotAlert(
        alert as unknown as Parameters<typeof deliverPilotAlert>[0],
        { secret, url: "https://alerts.example.test/pilot" },
        { fetcher }
      )
    ).rejects.toThrow(/unsupported fields/i);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
