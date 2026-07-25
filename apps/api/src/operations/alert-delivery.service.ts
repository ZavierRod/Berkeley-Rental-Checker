import { createHmac, randomUUID } from "node:crypto";

import { Injectable, ServiceUnavailableException } from "@nestjs/common";

import { getApiEnv } from "@repo/config";

type AlertType =
  | "DELIVERY_TEST"
  | "API_READINESS"
  | "API_5XX_RATIO"
  | "API_LATENCY"
  | "DATABASE"
  | "INGESTION"
  | "PRIVATE_STORAGE"
  | "RETENTION_JOB"
  | "ABUSE";
type AlertSeverity = "WARNING" | "PAGE";
type AlertState = "FIRING" | "RESOLVED";

const alertSummaryCodes: Record<AlertType, string> = {
  ABUSE: "ABUSE_THRESHOLD_EXCEEDED",
  API_5XX_RATIO: "API_5XX_RATIO_EXCEEDED",
  API_LATENCY: "API_LATENCY_BUDGET_EXCEEDED",
  API_READINESS: "API_READINESS_FAILED",
  DATABASE: "DATABASE_UNAVAILABLE",
  DELIVERY_TEST: "TEST_ALERT_DELIVERY",
  INGESTION: "INGESTION_FAILED",
  PRIVATE_STORAGE: "PRIVATE_STORAGE_UNAVAILABLE",
  RETENTION_JOB: "RETENTION_JOB_FAILED"
};
const allowedEnvironments = new Set(["local", "staging", "production"]);
const allowedSeverities = new Set(["WARNING", "PAGE"]);
const allowedStates = new Set(["FIRING", "RESOLVED"]);
const alertKeys = [
  "alertId",
  "alertType",
  "environment",
  "occurredAt",
  "schemaVersion",
  "severity",
  "state",
  "summaryCode"
] as const;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface PilotOperationalAlert {
  alertId: string;
  alertType: AlertType;
  environment: "local" | "staging" | "production";
  occurredAt: string;
  schemaVersion: 1;
  severity: AlertSeverity;
  state: AlertState;
  summaryCode: string;
}

export interface AlertDeliveryConfig {
  secret: string;
  url: string;
}

interface DeliveryDependencies {
  fetcher?: typeof fetch;
  sleep?: (milliseconds: number) => Promise<void>;
}

interface AlertAcknowledgement {
  acknowledged: true;
  alertId: string;
}

const retryDelaysMs = [0, 100, 250] as const;
const maxAcknowledgementBytes = 1_024;

function sleep(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

function environmentName(
  value: string | undefined
): PilotOperationalAlert["environment"] {
  if (value === "production" || value === "staging") return value;
  return "local";
}

function assertOperationalAlert(
  value: PilotOperationalAlert
): asserts value is PilotOperationalAlert {
  const keys = Object.keys(value).sort();
  if (
    keys.length !== alertKeys.length ||
    keys.some((key, index) => key !== [...alertKeys].sort()[index])
  ) {
    throw new Error("Operational alert contains unsupported fields.");
  }
  if (
    !uuidPattern.test(value.alertId) ||
    !(value.alertType in alertSummaryCodes) ||
    !allowedEnvironments.has(value.environment) ||
    Number.isNaN(Date.parse(value.occurredAt)) ||
    value.schemaVersion !== 1 ||
    !allowedSeverities.has(value.severity) ||
    !allowedStates.has(value.state) ||
    alertSummaryCodes[value.alertType] !== value.summaryCode
  ) {
    throw new Error("Operational alert did not match the fixed contract.");
  }
}

export function createDeliveryTestAlert(
  environment = process.env.PILOT_ENVIRONMENT
): PilotOperationalAlert {
  return {
    alertId: randomUUID(),
    alertType: "DELIVERY_TEST",
    environment: environmentName(environment),
    occurredAt: new Date().toISOString(),
    schemaVersion: 1,
    severity: "WARNING",
    state: "FIRING",
    summaryCode: "TEST_ALERT_DELIVERY"
  };
}

export function signAlert(secret: string, timestamp: string, body: string) {
  return `v1=${createHmac("sha256", secret)
    .update(`${timestamp}.${body}`)
    .digest("hex")}`;
}

function parseAcknowledgement(
  text: string,
  alertId: string
): AlertAcknowledgement {
  if (Buffer.byteLength(text, "utf8") > maxAcknowledgementBytes) {
    throw new Error("Alert acknowledgement exceeded 1024 bytes.");
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Alert acknowledgement was not valid JSON.");
  }
  if (
    typeof value !== "object" ||
    value === null ||
    (value as Record<string, unknown>).acknowledged !== true ||
    (value as Record<string, unknown>).alertId !== alertId ||
    Object.keys(value).some((key) => !["acknowledged", "alertId"].includes(key))
  ) {
    throw new Error("Alert acknowledgement did not match the alert.");
  }
  return value as unknown as AlertAcknowledgement;
}

export async function deliverPilotAlert(
  alert: PilotOperationalAlert,
  config: AlertDeliveryConfig,
  dependencies: DeliveryDependencies = {}
) {
  assertOperationalAlert(alert);
  const fetcher = dependencies.fetcher ?? fetch;
  const wait = dependencies.sleep ?? sleep;
  const body = JSON.stringify(alert);
  const timestamp = Math.floor(Date.now() / 1_000).toString();
  const signature = signAlert(config.secret, timestamp, body);
  let lastError = "Alert delivery failed.";

  for (const [attemptIndex, delay] of retryDelaysMs.entries()) {
    if (delay > 0) await wait(delay);
    try {
      const response = await fetcher(config.url, {
        body,
        headers: {
          "content-type": "application/json",
          "x-brc-alert-id": alert.alertId,
          "x-brc-alert-signature": signature,
          "x-brc-alert-timestamp": timestamp
        },
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(3_000)
      });
      if (!response.ok) {
        lastError = `Alert receiver returned HTTP ${response.status}.`;
        continue;
      }
      const acknowledgement = parseAcknowledgement(
        await response.text(),
        alert.alertId
      );
      return {
        acknowledged: acknowledgement.acknowledged,
        alertId: alert.alertId,
        attempts: attemptIndex + 1
      };
    } catch (error) {
      lastError =
        error instanceof Error ? error.message : "Alert delivery failed.";
    }
  }

  throw new Error(
    `Alert delivery was not acknowledged after ${retryDelaysMs.length} attempts: ${lastError}`
  );
}

@Injectable()
export class AlertDeliveryService {
  async sendDeliveryTest() {
    const env = getApiEnv(process.env);
    if (
      !env.ALERT_DELIVERY_ENABLED ||
      env.ALERT_WEBHOOK_SECRET === undefined ||
      env.ALERT_WEBHOOK_URL === undefined
    ) {
      throw new ServiceUnavailableException({
        error: {
          code: "ALERT_DELIVERY_DISABLED",
          message: "Operational alert delivery is not configured."
        }
      });
    }
    return deliverPilotAlert(createDeliveryTestAlert(), {
      secret: env.ALERT_WEBHOOK_SECRET,
      url: env.ALERT_WEBHOOK_URL
    });
  }
}
