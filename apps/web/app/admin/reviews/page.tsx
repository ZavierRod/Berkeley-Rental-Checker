"use client";

import React from "react";
import { useCallback, useEffect, useState } from "react";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

interface QueueReview {
  details: Array<{ comment: string | null; id: string; question: string }>;
  id: string;
  moderationHistory: Array<{
    action: string;
    createdAt: string;
    note: string;
  }>;
  property: { address: string };
  safetyFlags: { pii: string[]; serious: string[] };
  status: string;
  verifications: Array<{
    decision: string;
    id: string;
    malwareScanStatus: string;
    status: string;
  }>;
}

export default function ReviewModerationPage() {
  const [reviews, setReviews] = useState<QueueReview[]>([]);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`${apiOrigin}/api/admin/reviews/pending`, {
      credentials: "include"
    });
    if (response.ok) {
      setReviews((await response.json()).reviews as QueueReview[]);
    } else {
      setMessage("Moderator or administrator access is required.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(
    review: QueueReview,
    action: string,
    redactions: Array<{ detailId: string; replacement: string | null }> = []
  ) {
    const verificationId = action.includes("VERIFICATION")
      ? (review.verifications.find(
          (verification) =>
            verification.malwareScanStatus === "CLEAN" &&
            verification.decision === "PENDING"
        )?.id ?? null)
      : null;
    const response = await fetch(
      `${apiOrigin}/api/admin/reviews/${review.id}/actions`,
      {
        body: JSON.stringify({
          action,
          note: `Moderator selected ${action.toLowerCase().replaceAll("_", " ")}.`,
          redactions,
          verificationId
        }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST"
      }
    );
    const result = await response.json();
    setMessage(
      response.ok
        ? `Action recorded: ${action}.`
        : (result.error?.message ?? "Action could not be completed.")
    );
    await load();
  }

  return (
    <main className="review-flow moderation-queue">
      <p className="eyebrow">Restricted trust operations</p>
      <h1>Verified-review moderation queue</h1>
      <p>
        Tenancy verification confirms tenancy only. Review every claim, privacy
        flag, relationship, and proposed public redaction separately.
      </p>
      {message ? <p role="status">{message}</p> : null}
      {reviews.length === 0 ? (
        <p className="record-empty">No reviews currently require action.</p>
      ) : (
        reviews.map((review) => (
          <article className="moderation-card" key={review.id}>
            <h2>{review.property.address}</h2>
            <p>Status: {review.status.toLowerCase().replaceAll("_", " ")}</p>
            <p>
              PII flags: {review.safetyFlags.pii.join(", ") || "none"} · serious
              claim flags: {review.safetyFlags.serious.join(", ") || "none"}
            </p>
            {review.details.map((detail) => (
              <div key={detail.id}>
                <strong>{detail.question}</strong>
                <p>{detail.comment ?? "No free text"}</p>
              </div>
            ))}
            <div className="moderation-actions">
              <button
                onClick={() => void act(review, "ACCEPT_VERIFICATION")}
                type="button"
              >
                Accept verification
              </button>
              <button
                onClick={() => void act(review, "REJECT_VERIFICATION")}
                type="button"
              >
                Reject verification
              </button>
              <button onClick={() => void act(review, "APPROVE")} type="button">
                Approve
              </button>
              <button
                onClick={() =>
                  void act(
                    review,
                    "APPROVE_WITH_REDACTIONS",
                    review.details.map((detail) => ({
                      detailId: detail.id,
                      replacement: null
                    }))
                  )
                }
                type="button"
              >
                Approve with all free text redacted
              </button>
              <button
                onClick={() => void act(review, "REQUEST_CHANGES")}
                type="button"
              >
                Request changes
              </button>
              <button
                onClick={() => void act(review, "ESCALATE")}
                type="button"
              >
                Escalate serious claim
              </button>
              <button onClick={() => void act(review, "REJECT")} type="button">
                Reject
              </button>
            </div>
            <details>
              <summary>Immutable moderation history</summary>
              <ol>
                {review.moderationHistory.map((event) => (
                  <li key={`${event.createdAt}-${event.action}`}>
                    {event.createdAt}: {event.action} — {event.note}
                  </li>
                ))}
              </ol>
            </details>
          </article>
        ))
      )}
    </main>
  );
}
