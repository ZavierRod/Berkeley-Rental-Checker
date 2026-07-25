"use client";

import React from "react";
import Link from "next/link";
import { useEffect, useState } from "react";

import {
  publicSharedReportSchema,
  type PublicReportSnapshot
} from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";
type Shared = ReturnType<typeof publicSharedReportSchema.parse>;

function words(value: string) {
  return value.toLowerCase().replaceAll("_", " ");
}

export function SharedReport({ token }: { token: string }) {
  const [shared, setShared] = useState<Shared | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    void fetch(
      `${apiOrigin}/api/shared-reports/${encodeURIComponent(token)}`
    ).then(async (response) => {
      if (!response.ok) {
        setUnavailable(true);
        return;
      }
      setShared(publicSharedReportSchema.parse(await response.json()));
    });
  }, [token]);

  if (unavailable)
    return (
      <main className="report-state">
        <h1>Shared report unavailable</h1>
        <p>The link is invalid, expired, or was revoked by its owner.</p>
        <Link href="/">Open current public search</Link>
      </main>
    );
  if (shared === null)
    return (
      <main aria-busy="true" className="report-state">
        <h1>Loading stable report snapshot…</h1>
      </main>
    );

  return <Snapshot shared={shared} snapshot={shared.snapshot} />;
}

function Snapshot({
  shared,
  snapshot
}: {
  shared: Shared;
  snapshot: PublicReportSnapshot;
}) {
  const evidence = snapshot.evidence;
  return (
    <main className="shared-report-shell">
      <div className="demo-banner">{snapshot.property.demoNotice}</div>
      <p className="eyebrow">Stable public report snapshot</p>
      <h1>{snapshot.property.address.display}</h1>
      <p>
        {snapshot.scope.type === "UNIT" ? "Unit-scoped" : "Building-scoped"} ·
        captured{" "}
        {new Intl.DateTimeFormat("en-US", {
          dateStyle: "medium",
          timeStyle: "short"
        }).format(new Date(snapshot.capturedAt))}
      </p>
      <aside
        className={
          shared.changedSinceSnapshot
            ? "snapshot-change snapshot-change--changed"
            : "snapshot-change"
        }
        role="status"
      >
        <strong>
          {shared.changedSinceSnapshot
            ? "The current report changed after this snapshot."
            : "No later evidence change is currently detected."}
        </strong>
        <p>
          This page remains frozen. Open the current report to inspect any newer
          evidence; nothing here changes silently.
        </p>
      </aside>
      <section className="summary-axis-grid">
        <article>
          <span>Evidence summary</span>
          <strong>{words(evidence.evidenceSummary.label)}</strong>
          <p>{evidence.evidenceSummary.meaning}</p>
        </article>
        <article>
          <span>Data confidence</span>
          <strong>{words(evidence.dataConfidence.label)}</strong>
          <p>{evidence.dataConfidence.meaning}</p>
        </article>
      </section>
      <section className="report-section">
        <h2>Frozen public evidence</h2>
        <p>
          {snapshot.property.officialRecords.length} official records ·{" "}
          {snapshot.reviews.reviews.length} public verified experiences ·{" "}
          {snapshot.property.sourceCoverage.length} source-coverage entries
        </p>
        <p>
          Rule {evidence.ruleVersion}; official-record window{" "}
          {evidence.methodology.officialRecordWindowMonths} months; tenant
          experience window {evidence.methodology.tenantExperienceWindowMonths}{" "}
          months.
        </p>
      </section>
      <p>
        Link expires{" "}
        {new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(
          new Date(shared.expiresAt)
        )}
        .
      </p>
      <Link
        href={`/property/${snapshot.property.id}${
          snapshot.scope.unitId ? `?unitId=${snapshot.scope.unitId}` : ""
        }`}
      >
        Open current public report
      </Link>
    </main>
  );
}
