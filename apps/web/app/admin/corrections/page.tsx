"use client";

import React from "react";
import { FormEvent, useEffect, useState } from "react";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

interface QueueItem {
  id: string;
  requestType: string;
  status: string;
  targetLabel: string;
  explanation: string;
  evidence: Array<{ id: string; contentType: string; byteSize: number }>;
}

interface ResponseItem {
  body: string;
  id: string;
  organizationName: string;
  status: string;
}

export default function AdminCorrectionsPage() {
  const [corrections, setCorrections] = useState<QueueItem[]>([]);
  const [responses, setResponses] = useState<ResponseItem[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const [correctionResponse, ownerResponse] = await Promise.all([
      fetch(`${apiOrigin}/api/admin/corrections`, {
        credentials: "include"
      }),
      fetch(`${apiOrigin}/api/admin/responses`, {
        credentials: "include"
      })
    ]);
    if (!correctionResponse.ok || !ownerResponse.ok) {
      setMessage("Administrator or moderator access is required.");
      return;
    }
    setCorrections((await correctionResponse.json()).corrections);
    setResponses((await ownerResponse.json()).responses);
  }

  useEffect(() => {
    void load();
  }, []);

  async function resolve(
    event: FormEvent<HTMLFormElement>,
    correctionId: string
  ) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const response = await fetch(
      `${apiOrigin}/api/admin/corrections/${correctionId}/resolve`,
      {
        body: JSON.stringify({
          appliedValue: null,
          outcome: data.get("outcome"),
          privateNotes: data.get("privateNotes"),
          publicDecisionSummary: data.get("publicDecisionSummary"),
          relationshipReviewState: data.get("relationshipReviewState") || null
        }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST"
      }
    );
    setMessage(
      response.ok
        ? "Correction resolved with audit history."
        : "Resolution failed. Check authorization, conflict rules, and required relationship state."
    );
    if (response.ok) void load();
  }

  async function moderate(
    event: FormEvent<HTMLFormElement>,
    responseId: string
  ) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const response = await fetch(
      `${apiOrigin}/api/admin/responses/${responseId}/moderate`,
      {
        body: JSON.stringify({
          action: data.get("action"),
          note: data.get("note"),
          publicBody: data.get("publicBody") || null
        }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST"
      }
    );
    setMessage(
      response.ok ? "Response moderation recorded." : "Moderation failed."
    );
    if (response.ok) void load();
  }

  return (
    <main className="admin-shell">
      <h1>Corrections, claims, and responses</h1>
      <p>
        Private evidence and submitter context stay in this restricted workflow.
        Public decisions must describe material changes without revealing
        evidence or reviewer identity.
      </p>
      {message ? <p role="status">{message}</p> : null}
      <section>
        <h2>Correction queue</h2>
        {corrections.length === 0 ? <p>No open corrections.</p> : null}
        {corrections.map((item) => (
          <article key={item.id}>
            <h3>
              {item.requestType.replaceAll("_", " ")} · {item.targetLabel}
            </h3>
            <p>{item.explanation}</p>
            <p>
              {item.evidence.length} private evidence{" "}
              {item.evidence.length === 1 ? "file" : "files"}
            </p>
            <form onSubmit={(event) => void resolve(event, item.id)}>
              <label>
                Outcome
                <select name="outcome">
                  <option value="ACCEPTED">Accept</option>
                  <option value="PARTIALLY_ACCEPTED">Partially accept</option>
                  <option value="REJECTED">Reject</option>
                </select>
              </label>
              <label>
                Relationship state when applicable
                <select name="relationshipReviewState">
                  <option value="">Not applicable</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="SOURCE_REPORTED">Source reported</option>
                  <option value="POSSIBLE">Possible</option>
                  <option value="REJECTED">Rejected link</option>
                </select>
              </label>
              <label>
                Public decision summary
                <textarea
                  maxLength={1000}
                  minLength={10}
                  name="publicDecisionSummary"
                  required
                />
              </label>
              <label>
                Private reviewer notes
                <textarea
                  maxLength={2000}
                  minLength={10}
                  name="privateNotes"
                  required
                />
              </label>
              <button type="submit">Resolve with audit event</button>
            </form>
          </article>
        ))}
      </section>
      <section>
        <h2>Owner or manager responses</h2>
        {responses.length === 0 ? <p>No pending responses.</p> : null}
        {responses.map((item) => (
          <article key={item.id}>
            <h3>{item.organizationName}</h3>
            <p>{item.body}</p>
            <form onSubmit={(event) => void moderate(event, item.id)}>
              <label>
                Action
                <select name="action">
                  <option value="APPROVE">Approve unchanged</option>
                  <option value="APPROVE_WITH_REDACTIONS">
                    Approve redacted text
                  </option>
                  <option value="REQUEST_CHANGES">Request changes</option>
                  <option value="REJECT">Reject</option>
                </select>
              </label>
              <label>
                Redacted public text when applicable
                <textarea maxLength={2000} name="publicBody" />
              </label>
              <label>
                Moderation note
                <textarea
                  maxLength={1000}
                  minLength={10}
                  name="note"
                  required
                />
              </label>
              <button type="submit">Record moderation action</button>
            </form>
          </article>
        ))}
      </section>
    </main>
  );
}
