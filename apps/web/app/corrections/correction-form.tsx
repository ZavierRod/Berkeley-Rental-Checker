"use client";

import React from "react";
import Link from "next/link";
import { FormEvent, useState } from "react";

import { privateCorrectionSchema, type PrivateCorrection } from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

const targetIdName: Record<string, string> = {
  OFFICIAL_RECORD: "officialRecordId",
  ORGANIZATION: "organizationId",
  PROPERTY: "propertyId",
  PROPERTY_RELATIONSHIP: "propertyRelationshipId",
  RENT_RECORD: "rentRecordId",
  REVIEW: "reviewId"
};

export function CorrectionForm({
  initial
}: {
  initial: Record<string, string | undefined>;
}) {
  const inferredType =
    initial.requestType ??
    (initial.organizationId ? "PROFILE_CLAIM" : "FIELD_CORRECTION");
  const inferredTarget =
    initial.targetType ??
    (initial.organizationId ? "ORGANIZATION" : "PROPERTY");
  const [requestType, setRequestType] = useState(inferredType);
  const [targetType, setTargetType] = useState(inferredTarget);
  const [created, setCreated] = useState<PrivateCorrection | null>(null);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const idName = targetIdName[targetType] ?? "propertyId";
    const suppliedId =
      initial[idName] ?? String(data.get("targetId") ?? "").trim();
    const body: Record<string, unknown> = {
      disputedField: String(data.get("disputedField") ?? "").trim() || null,
      explanation: data.get("explanation"),
      officialRecordId: null,
      organizationId: null,
      propertyId: null,
      propertyRelationshipId: null,
      proposedValue: String(data.get("proposedValue") ?? "").trim() || null,
      rentRecordId: null,
      requestType,
      reviewId: null,
      targetType
    };
    body[idName] = suppliedId;
    const response = await fetch(`${apiOrigin}/api/corrections`, {
      body: JSON.stringify(body),
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    if (!response.ok) {
      setMessage(
        response.status === 401
          ? "Sign in before submitting a correction."
          : response.status === 403
            ? "A verified profile claim is required for this private dispute."
            : "Check the target, request type, and explanation."
      );
      return;
    }
    setCreated(privateCorrectionSchema.parse(await response.json()));
    setMessage(
      "Correction submitted privately. Source-backed information has not been silently changed."
    );
  }

  async function uploadEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!created) return;
    const data = new FormData(event.currentTarget);
    const file = data.get("evidence");
    if (!(file instanceof File)) return;
    const contentBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error);
      reader.onload = () =>
        resolve(String(reader.result).split(",", 2)[1] ?? "");
      reader.readAsDataURL(file);
    });
    const response = await fetch(
      `${apiOrigin}/api/corrections/${created.id}/evidence`,
      {
        body: JSON.stringify({
          contentBase64,
          contentType: file.type
        }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST"
      }
    );
    setMessage(
      response.ok
        ? "Private evidence uploaded. It is not part of the public correction history."
        : "Evidence must be a valid PDF, JPEG, or PNG no larger than 5 MiB."
    );
  }

  return (
    <main className="form-shell correction-form-shell">
      <p className="eyebrow">Auditable correction and dispute workflow</p>
      <h1>Challenge or update material information</h1>
      <p>
        Select the precise field or relationship, explain the requested change,
        and optionally upload private evidence. Disagreement does not
        automatically remove a record or review. Accepted material changes
        create visible history.
      </p>
      {!created ? (
        <form onSubmit={submit}>
          <label>
            Request type
            <select
              onChange={(event) => setRequestType(event.currentTarget.value)}
              value={requestType}
            >
              <option value="FIELD_CORRECTION">Field correction</option>
              <option value="RESOLUTION_EVIDENCE">
                Submit resolution evidence
              </option>
              <option value="ENTITY_LINK">Entity-link correction</option>
              <option value="REVIEW_DISPUTE">Private review dispute</option>
              <option value="PROFILE_CLAIM">
                Claim owner or manager profile
              </option>
            </select>
          </label>
          <label>
            Target type
            <select
              onChange={(event) => setTargetType(event.currentTarget.value)}
              value={targetType}
            >
              <option value="PROPERTY">Property</option>
              <option value="OFFICIAL_RECORD">Official record</option>
              <option value="RENT_RECORD">Rent record</option>
              <option value="PROPERTY_RELATIONSHIP">
                Property relationship
              </option>
              <option value="ORGANIZATION">Organization profile</option>
              <option value="REVIEW">Tenant review</option>
            </select>
          </label>
          <label>
            Target ID
            <input
              defaultValue={initial[targetIdName[targetType] ?? "propertyId"]}
              name="targetId"
              required
            />
          </label>
          <label>
            Disputed field or relationship attribute
            <input maxLength={120} name="disputedField" />
          </label>
          <label>
            Requested value or clarification
            <input maxLength={1000} name="proposedValue" />
          </label>
          <label>
            Explanation
            <textarea
              maxLength={3000}
              minLength={20}
              name="explanation"
              required
            />
          </label>
          <button type="submit">Submit private request</button>
        </form>
      ) : (
        <section>
          <h2>Request received</h2>
          <p>
            Status: <strong>{created.status.toLowerCase()}</strong>
          </p>
          <form onSubmit={uploadEvidence}>
            <label>
              Optional private supporting evidence
              <input
                accept="application/pdf,image/jpeg,image/png"
                name="evidence"
                required
                type="file"
              />
            </label>
            <button type="submit">Upload private evidence</button>
          </form>
        </section>
      )}
      {message ? <p role="status">{message}</p> : null}
      <p>
        Reviewer identity, verification details, and uploaded evidence are
        excluded from public correction status and change history.
      </p>
      <Link href="/">Return to search</Link>
    </main>
  );
}
