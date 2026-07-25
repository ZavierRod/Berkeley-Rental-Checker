"use client";

import React from "react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { publicReviewListSchema, type PublicVerifiedReview } from "@repo/types";
import { EvidenceLabel } from "@repo/ui";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

function label(value: string) {
  return value.toLowerCase().replaceAll("_", " ");
}

export function PublicReviewList({
  endpoint,
  title = "Verified tenant experiences"
}: {
  endpoint: string;
  title?: string;
}) {
  const [reviews, setReviews] = useState<PublicVerifiedReview[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${apiOrigin}${endpoint}`);
        if (!response.ok) throw new Error();
        setReviews(publicReviewListSchema.parse(await response.json()).reviews);
      } catch {
        setFailed(true);
      }
    }
    void load();
  }, [endpoint]);

  return (
    <section className="report-section public-reviews">
      <div className="section-heading">
        <p className="eyebrow">Anonymous and tenancy verified</p>
        <h2>{title}</h2>
        <p>
          These are moderated tenant accounts, not platform findings. Tenancy
          verification does not verify every reported event.
        </p>
      </div>
      {failed ? (
        <p role="alert">
          Reviews are temporarily unavailable. No conclusion available.
        </p>
      ) : reviews === null ? (
        <p aria-busy="true">Loading verified experiences…</p>
      ) : reviews.length === 0 ? (
        <p className="record-empty">
          No verified, moderated experiences are published for this scope.
          Absence of reviews is not evidence of a positive or negative rental
          experience.
        </p>
      ) : (
        <div className="public-review-grid">
          {reviews.map((review) => (
            <PublicReviewCard key={review.id} review={review} />
          ))}
        </div>
      )}
    </section>
  );
}

function PublicReviewCard({ review }: { review: PublicVerifiedReview }) {
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);

  async function report(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const response = await fetch(
      `${apiOrigin}/api/reviews/${review.id}/reports`,
      {
        body: JSON.stringify({
          category: data.get("category"),
          details: data.get("details")
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST"
      }
    );
    if (response.ok) {
      setReported(true);
      setReporting(false);
    }
  }

  return (
    <article>
      <EvidenceLabel tone="status">{review.verificationLabel}</EvidenceLabel>
      {review.underReview ? (
        <p className="under-review-inline" role="status">
          <strong>Under review:</strong> a material dispute is being assessed.
          The review remains visible while evidence is reviewed.
        </p>
      ) : null}
      <h3>{review.anonymousDisplayName}</h3>
      <p>
        {review.scope.toLowerCase()} experience ·{" "}
        {review.publicTenancyPeriod.startYear}–
        {review.publicTenancyPeriod.endYear ?? "present"}
      </p>
      <p>
        Unit:{" "}
        {review.unit?.label ??
          (review.hideUnitPublicly ? "Hidden by reviewer" : "Not applicable")}
      </p>
      <ul>
        {review.details.map((detail) => (
          <li key={detail.question}>
            <strong>{label(detail.question)}</strong>:{" "}
            {detail.eventOccurred ? "reported as experienced" : "not reported"}
            {detail.comment ? ` — ${detail.comment}` : ""}
          </li>
        ))}
      </ul>
      {review.ratings.length > 0 ? (
        <dl className="rating-dimensions">
          {review.ratings.map((rating) => (
            <div key={rating.dimension}>
              <dt>{label(rating.dimension)}</dt>
              <dd>{rating.value} of 5</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <small>
        Published{" "}
        {new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(
          new Date(review.publishedAt)
        )}
      </small>
      {review.materialChanges.length > 0 ? (
        <details>
          <summary>Material change history</summary>
          <ul>
            {review.materialChanges.map((change) => (
              <li key={change.id}>
                {change.targetLabel}: {change.summary}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {review.ownerResponse ? (
        <aside className="owner-response">
          <EvidenceLabel tone="confidence">
            {review.ownerResponse.label}
          </EvidenceLabel>
          <p>{review.ownerResponse.body}</p>
          <small>
            Published{" "}
            {new Intl.DateTimeFormat("en-US", {
              dateStyle: "medium"
            }).format(new Date(review.ownerResponse.publishedAt))}
          </small>
          <p>
            This moderated response adds context. It does not change the tenant
            account or rating.
          </p>
        </aside>
      ) : null}
      {review.organization ? (
        <p>
          <Link href={`/reviews/${review.id}/respond`}>
            Verified representative response or private dispute
          </Link>
        </p>
      ) : null}
      {reported ? (
        <p role="status">Report received for moderator review.</p>
      ) : null}
      <button onClick={() => setReporting(!reporting)} type="button">
        Report this review
      </button>
      {reporting ? (
        <form className="review-report-form" onSubmit={report}>
          <label>
            Concern
            <select name="category">
              <option value="PERSONAL_INFORMATION">Personal information</option>
              <option value="UNSUPPORTED_ACCUSATION">
                Unsupported accusation
              </option>
              <option value="THREAT_OR_HARASSMENT">Threat or harassment</option>
              <option value="NOT_RELEVANT">Not relevant</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label>
            Details for moderators
            <textarea minLength={10} name="details" required />
          </label>
          <button type="submit">Send private report</button>
        </form>
      ) : null}
    </article>
  );
}
