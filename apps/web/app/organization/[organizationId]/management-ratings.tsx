"use client";

import React from "react";
import { useEffect, useState } from "react";

import {
  managementRatingAggregateSchema,
  type ManagementRatingAggregate
} from "@repo/types";
import { EvidenceLabel } from "@repo/ui";

import { PublicReviewList } from "../../public-review-list";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

function label(value: string) {
  return value.toLowerCase().replaceAll("_", " ");
}

export function ManagementRatings({
  organizationId
}: {
  organizationId: string;
}) {
  const [ratings, setRatings] = useState<ManagementRatingAggregate | null>(
    null
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(
          `${apiOrigin}/api/organizations/${organizationId}/ratings`
        );
        if (!response.ok) throw new Error();
        setRatings(
          managementRatingAggregateSchema.parse(await response.json())
        );
      } catch {
        setFailed(true);
      }
    }
    void load();
  }, [organizationId]);

  return (
    <>
      <section className="report-section management-ratings">
        <div className="section-heading">
          <p className="eyebrow">Property- and tenancy-linked ratings</p>
          <h2>Verified management dimensions</h2>
        </div>
        {failed ? (
          <p role="alert">Rating context is unavailable. No score is shown.</p>
        ) : ratings === null ? (
          <p aria-busy="true">Loading rating context…</p>
        ) : (
          <>
            <div className="profile-metrics">
              <article>
                <span>Eligible verified experiences</span>
                <strong>{ratings.eligibleReviewCount}</strong>
              </article>
              <article>
                <span>Represented properties</span>
                <strong>{ratings.propertyCoverageCount}</strong>
              </article>
              <article>
                <span>Tenancy years covered</span>
                <strong>
                  {ratings.dateRange.from === null
                    ? "No eligible data"
                    : `${ratings.dateRange.from}–${ratings.dateRange.to}`}
                </strong>
              </article>
              <article>
                <span>Most recent publication</span>
                <strong>
                  {ratings.mostRecentPublishedAt
                    ? new Date(
                        ratings.mostRecentPublishedAt
                      ).toLocaleDateString()
                    : "No eligible data"}
                </strong>
              </article>
            </div>
            {ratings.limitedData ? (
              <p className="source-warning source-warning--light">
                <EvidenceLabel tone="confidence">Limited data</EvidenceLabel>{" "}
                Averages and distributions are suppressed until at least{" "}
                {ratings.methodology.minimumSample} eligible experiences are
                published.
              </p>
            ) : (
              <div className="rating-aggregate-grid">
                {ratings.dimensions.map((dimension) => (
                  <article key={dimension.dimension}>
                    <h3>{label(dimension.dimension)}</h3>
                    <strong>{dimension.average} of 5</strong>
                    <p>
                      Distribution 1→5:{" "}
                      {dimension.distribution
                        ? Object.values(dimension.distribution).join(" / ")
                        : "suppressed"}
                    </p>
                  </article>
                ))}
              </div>
            )}
            <p>
              {ratings.excludedRelationshipReviewCount} published management
              experience(s) are excluded because the organization-property
              relationship was not confirmed for the tenancy period.
            </p>
            <details>
              <summary>Aggregation rules</summary>
              <p>{ratings.methodology.relationshipRule}.</p>
              <p>{ratings.methodology.verificationRule}.</p>
              <p>
                There is no combined landlord score, ranking, or paid placement.
              </p>
            </details>
          </>
        )}
      </section>
      <PublicReviewList
        endpoint={`/api/organizations/${organizationId}/reviews`}
        title="Underlying verified management experiences"
      />
    </>
  );
}
