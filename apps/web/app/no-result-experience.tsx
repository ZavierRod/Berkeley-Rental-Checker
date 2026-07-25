"use client";

import React from "react";
import { useState } from "react";
import { ExternalLink, LoaderCircle, Send } from "lucide-react";

import {
  researchRequestInputSchema,
  researchRequestResponseSchema
} from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

type RequestState =
  | { status: "idle" }
  | { status: "pending" }
  | { message: string; normalizedAddress?: string; status: "success" }
  | { message: string; status: "error" | "throttled" };

const officialResources = [
  {
    description: "Check rent-regulation and reported unit information.",
    href: "https://rentboard.berkeleyca.gov/services/unit-information-lookup",
    label: "Berkeley Rent Board unit lookup"
  },
  {
    description: "Search the City’s building and planning permit history.",
    href: "https://berkeleyca.gov/construction-development/permits-design-parameters/permit-process/research-permit-records",
    label: "City of Berkeley permit records"
  },
  {
    description: "Learn how tenants can request a City housing inspection.",
    href: "https://berkeleyca.gov/doing-business/operating-berkeley/landlords/housing-code-inspections",
    label: "Berkeley housing-code inspections"
  }
] as const;

const universalChecklist = [
  "Confirm the exact unit and the company that will handle maintenance.",
  "Ask which utilities, recurring charges, and move-in fees are excluded from rent.",
  "Test water pressure, heat, locks, windows, outlets, and ventilation in person.",
  "Look for moisture, pests, damaged surfaces, and signs of recent cosmetic cover-up.",
  "Ask whether construction or major repairs are planned during the lease.",
  "Get promised repairs, fees, and lease exceptions in writing before paying a deposit."
] as const;

export function NoResultExperience({ address }: { address: string }) {
  const [confirmed, setConfirmed] = useState(false);
  const [requestState, setRequestState] = useState<RequestState>({
    status: "idle"
  });

  async function submitRequest() {
    const parsed = researchRequestInputSchema.safeParse({ address });

    if (!parsed.success) {
      setRequestState({
        message: parsed.error.issues[0]?.message ?? "Enter a valid address.",
        status: "error"
      });
      return;
    }

    setRequestState({ status: "pending" });

    try {
      const response = await fetch(`${apiOrigin}/api/research-requests`, {
        body: JSON.stringify({ address }),
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        method: "POST"
      });

      if (response.status === 429) {
        const payload = (await response.json()) as {
          error?: { message?: string; retryAfterSeconds?: number };
        };
        const retryMinutes = payload.error?.retryAfterSeconds
          ? Math.max(1, Math.ceil(payload.error.retryAfterSeconds / 60))
          : null;

        setRequestState({
          message: `${payload.error?.message ?? "Too many requests."}${retryMinutes ? ` Try again in about ${retryMinutes} minutes.` : ""}`,
          status: "throttled"
        });
        return;
      }

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: { issues?: string[]; message?: string };
        } | null;

        setRequestState({
          message:
            payload?.error?.issues?.[0] ??
            payload?.error?.message ??
            "The research request could not be submitted.",
          status: "error"
        });
        return;
      }

      const payload = researchRequestResponseSchema.parse(
        await response.json()
      );
      setRequestState({
        message: payload.message,
        normalizedAddress: payload.data.normalizedAddress,
        status: "success"
      });
    } catch {
      setRequestState({
        message:
          "The research-request service is temporarily unavailable. No request was queued.",
        status: "error"
      });
    }
  }

  return (
    <section className="no-result-experience" aria-labelledby="no-result-title">
      <div className="no-result-intro">
        <p className="eyebrow">No report match</p>
        <h2 id="no-result-title">
          Confirm the address before requesting research
        </h2>
        <p>
          We did not find an approved pilot report for{" "}
          <strong>{address}</strong>. Check the spelling and any close matches
          first. Missing data is not a clean-history finding.
        </p>
      </div>

      <div className="research-request-card">
        <h3>Request future research anonymously</h3>
        <p>
          This adds the normalized address to an internal, deduplicated queue.
          It does not create or publish a property, and no account or contact
          information is collected.
        </p>
        <label>
          <input
            checked={confirmed}
            disabled={requestState.status === "pending"}
            onChange={(event) => setConfirmed(event.target.checked)}
            type="checkbox"
          />
          <span>
            I confirm this is the Berkeley, CA rental address I intended to
            enter.
          </span>
        </label>
        <button
          disabled={
            !confirmed ||
            requestState.status === "pending" ||
            requestState.status === "success"
          }
          onClick={() => void submitRequest()}
          type="button"
        >
          {requestState.status === "pending" ? (
            <LoaderCircle aria-hidden="true" className="loading-icon" />
          ) : (
            <Send aria-hidden="true" />
          )}
          {requestState.status === "pending"
            ? "Adding request…"
            : requestState.status === "success"
              ? "Request queued"
              : "Request research"}
        </button>
        {requestState.status === "success" ? (
          <div
            className="request-message request-message--success"
            role="status"
          >
            <strong>Request received.</strong>
            <span>{requestState.message}</span>
            {requestState.normalizedAddress ? (
              <small>Queue identity: {requestState.normalizedAddress}</small>
            ) : null}
          </div>
        ) : requestState.status === "error" ||
          requestState.status === "throttled" ? (
          <div className="request-message request-message--error" role="alert">
            <strong>
              {requestState.status === "throttled"
                ? "Request limit reached."
                : "Request not queued."}
            </strong>
            <span>{requestState.message}</span>
          </div>
        ) : null}
      </div>

      <div className="no-result-guidance">
        <section aria-labelledby="official-resources-title">
          <h3 id="official-resources-title">Check official resources now</h3>
          <ul className="official-resource-list">
            {officialResources.map((resource) => (
              <li key={resource.href}>
                <a href={resource.href} rel="noreferrer" target="_blank">
                  <span>
                    <strong>{resource.label}</strong>
                    <small>{resource.description}</small>
                  </span>
                  <ExternalLink aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="universal-checklist-title">
          <h3 id="universal-checklist-title">
            Universal before-you-sign checklist
          </h3>
          <ul className="universal-checklist">
            {universalChecklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
