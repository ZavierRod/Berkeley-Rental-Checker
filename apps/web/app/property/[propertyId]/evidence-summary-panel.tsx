"use client";

import React from "react";
import Link from "next/link";
import { useEffect, useState } from "react";

import {
  evidenceSummarySnapshotSchema,
  type EvidenceSummarySnapshot
} from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

function label(value: string) {
  return value.toLowerCase().replaceAll("_", " ");
}

export function EvidenceSummaryPanel({
  propertyId,
  unitId
}: {
  propertyId: string;
  unitId: string | null;
}) {
  const [summary, setSummary] = useState<EvidenceSummarySnapshot | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setSummary(null);
    setError(false);
    const query = unitId ? `?unitId=${encodeURIComponent(unitId)}` : "";
    void (async () => {
      try {
        const response = await fetch(
          `${apiOrigin}/api/properties/${encodeURIComponent(propertyId)}/evidence-summary${query}`,
          { signal: controller.signal }
        );
        if (!response?.ok) throw new Error();
        setSummary(evidenceSummarySnapshotSchema.parse(await response.json()));
      } catch (requestError: unknown) {
        if (
          !(requestError instanceof DOMException) ||
          requestError.name !== "AbortError"
        )
          setError(true);
      }
    })();
    return () => controller.abort();
  }, [propertyId, unitId]);

  if (error)
    return (
      <section className="report-section summary-panel" role="status">
        <h2>Evidence summary unavailable</h2>
        <p>No label or confidence conclusion is shown.</p>
      </section>
    );
  if (summary === null)
    return (
      <section
        aria-busy="true"
        className="report-section summary-panel"
        role="status"
      >
        <h2>Calculating transparent summary…</h2>
      </section>
    );

  const components = summary.components;
  return (
    <section
      aria-labelledby="evidence-summary-heading"
      className="report-section summary-panel"
    >
      <div className="section-heading">
        <p className="eyebrow">
          Platform calculation · rule {summary.ruleVersion}
        </p>
        <h2 id="evidence-summary-heading">
          Evidence summary and data confidence
        </h2>
        <p>
          These are separate outputs. Neither is a safety score or property
          ranking.
        </p>
      </div>
      <div className="summary-axis-grid">
        <article>
          <span>Evidence summary</span>
          <strong>{label(summary.evidenceSummary.label)}</strong>
          <p>{summary.evidenceSummary.meaning}</p>
        </article>
        <article>
          <span>Data confidence</span>
          <strong>{label(summary.dataConfidence.label)}</strong>
          <p>{summary.dataConfidence.meaning}</p>
        </article>
      </div>
      <dl className="summary-components">
        <div>
          <dt>Official records · 36 months</dt>
          <dd>
            {components.officialRecords.active} active ·{" "}
            {components.officialRecords.unknown} unknown ·{" "}
            {components.officialRecords.resolvedInWindow} resolved
          </dd>
        </div>
        <div>
          <dt>Verified experiences · 24 months</dt>
          <dd>
            {components.tenantExperiences.publishedReviews} reviews ·{" "}
            {components.tenantExperiences.currentConcernReviews} with current
            concerns
          </dd>
        </div>
        <div>
          <dt>Source coverage</dt>
          <dd>
            {components.sourceCoverage.usable} of{" "}
            {components.sourceCoverage.expected} usable ·{" "}
            {components.sourceCoverage.stale} stale
          </dd>
        </div>
        <div>
          <dt>Confidence components</dt>
          <dd>
            Coverage {label(components.confidenceComponents.sourceCoverage)} ·
            freshness {label(components.confidenceComponents.freshness)} ·
            entity match{" "}
            {label(components.confidenceComponents.relationshipMatch)} · sample{" "}
            {label(components.confidenceComponents.sampleSize)}
          </dd>
        </div>
      </dl>
      <p>
        Snapshot as of{" "}
        {new Intl.DateTimeFormat("en-US", {
          dateStyle: "medium",
          timeZone: "UTC"
        }).format(new Date(summary.asOf))}
        . Missing sources lower confidence; they never improve the evidence
        label.
      </p>
      <details>
        <summary>Source-coverage components used</summary>
        {components.sourceCoverage.sources.length === 0 ? (
          <p>No source-coverage rows are available for this scope.</p>
        ) : (
          <ul>
            {components.sourceCoverage.sources.map((source) => (
              <li key={`${source.name}-${source.scope}`}>
                {source.name} · {label(source.scope)} · {label(source.state)} ·{" "}
                {source.isStale === null
                  ? "freshness unknown"
                  : source.isStale
                    ? "stale"
                    : "current"}
              </li>
            ))}
          </ul>
        )}
      </details>
      <Link href="/methodology/evidence-summary">
        Read the rules and worked fictional examples
      </Link>
    </section>
  );
}
