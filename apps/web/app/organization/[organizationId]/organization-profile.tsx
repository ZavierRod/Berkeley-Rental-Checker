"use client";

import React from "react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import {
  publicOrganizationProfileSchema,
  type PublicOrganizationProfile
} from "@repo/types";
import { EvidenceLabel } from "@repo/ui";
import { ManagementRatings } from "./management-ratings";
import { CorrectionContext } from "../../correction-context";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

type State =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error" }
  | { profile: PublicOrganizationProfile; status: "ready" };

function formatDate(value: string | null) {
  if (value === null) return "Unknown";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC"
  }).format(new Date(value));
}

function roleLabel(value: string) {
  return value.toLowerCase().replaceAll("_", " ");
}

export function OrganizationProfile({
  organizationId
}: {
  organizationId: string;
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const response = await fetch(
        `${apiOrigin}/api/organizations/${encodeURIComponent(organizationId)}`,
        { headers: { Accept: "application/json" } }
      );
      if (response.status === 404) {
        setState({ status: "not-found" });
        return;
      }
      if (!response.ok) throw new Error();
      setState({
        profile: publicOrganizationProfileSchema.parse(await response.json()),
        status: "ready"
      });
    } catch {
      setState({ status: "error" });
    }
  }, [organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.status === "loading") {
    return (
      <main aria-busy="true" className="report-state">
        <h1>Loading sourced organization profile…</h1>
      </main>
    );
  }
  if (state.status === "not-found") {
    return (
      <main className="report-state">
        <h1>Organization not found</h1>
        <Link href="/organizations">Search organizations</Link>
      </main>
    );
  }
  if (state.status === "error") {
    return (
      <main className="report-state" role="alert">
        <h1>Profile unavailable</h1>
        <p>No organization conclusions are shown.</p>
        <button onClick={() => void load()} type="button">
          Try again
        </button>
      </main>
    );
  }

  const profile = state.profile;
  return (
    <main className="organization-shell">
      <div className="demo-banner">
        Fictional organization and relationship data for product testing.
      </div>
      <header className="organization-profile-header">
        <div>
          <p className="eyebrow">Sourced organization profile</p>
          <h1>{profile.displayName}</h1>
          <p>
            {roleLabel(profile.entityType)} ·{" "}
            {profile.jurisdiction ?? "Jurisdiction unknown"}
          </p>
          <p>Legal name: {profile.legalName}</p>
        </div>
        <div className="confidence-stamp">
          <EvidenceLabel tone="confidence">As of</EvidenceLabel>
          <strong>{formatDate(profile.asOf)}</strong>
          <span>
            Last relationship or alias review{" "}
            {formatDate(profile.lastReviewedAt)}
          </span>
        </div>
      </header>

      <section className="profile-metrics" aria-label="Portfolio context">
        <article>
          <span>Current reviewed properties</span>
          <strong>{profile.portfolio.currentReviewedPropertyCount}</strong>
        </article>
        <article>
          <span>Represented units</span>
          <strong>{profile.portfolio.representedUnitCount}</strong>
        </article>
        <article>
          <span>Historical reviewed properties</span>
          <strong>{profile.portfolio.historicalReviewedPropertyCount}</strong>
        </article>
        <article>
          <span>Possible properties</span>
          <strong>{profile.portfolio.possiblePropertyCount}</strong>
        </article>
      </section>
      <p className="source-warning source-warning--light">
        Counts cover only the fictional Berkeley demo catalog through{" "}
        {formatDate(profile.portfolio.timeWindow.asOf)}. Possible associations
        are excluded from reviewed totals. Tenant ratings below use a separate,
        stricter relationship-period eligibility rule.
      </p>

      <section className="report-section">
        <div className="section-heading">
          <p className="eyebrow">Known aliases</p>
          <h2>Reviewed names</h2>
        </div>
        {profile.aliases.length === 0 ? (
          <p className="record-empty">
            No reviewed aliases are available. This does not mean the entity has
            no other names.
          </p>
        ) : (
          <div className="alias-list">
            {profile.aliases.map((alias) => (
              <article key={alias.name}>
                <strong>{alias.name}</strong>
                <span>Reviewed {formatDate(alias.reviewedAt)}</span>
                <a href={alias.source.url}>{alias.source.name}</a>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="report-section">
        <div className="section-heading">
          <p className="eyebrow">Normalized official-record context</p>
          <h2>Records across current reviewed properties</h2>
        </div>
        <div className="profile-metrics">
          <article>
            <span>Total records</span>
            <strong>{profile.officialRecordContext.total}</strong>
          </article>
          <article>
            <span>Active / resolved / unknown</span>
            <strong>
              {profile.officialRecordContext.active} /{" "}
              {profile.officialRecordContext.resolved} /{" "}
              {profile.officialRecordContext.unknown}
            </strong>
          </article>
          <article>
            <span>Records per reviewed property</span>
            <strong>
              {profile.officialRecordContext.normalizedPerProperty ??
                "Insufficient data"}
            </strong>
          </article>
          <article>
            <span>Records per 10 represented units</span>
            <strong>
              {profile.officialRecordContext.normalizedPer10Units ??
                "Insufficient data"}
            </strong>
          </article>
        </div>
        <p>
          These are counts of fictional source records, not a severity score or
          a comparison of organization quality.
        </p>
      </section>

      <AssociationSection
        associations={profile.reviewedAssociations}
        title="Reviewed property associations"
      />
      <ManagementRatings organizationId={organizationId} />
      <CorrectionContext
        endpoint={`/api/organizations/${organizationId}/correction-context`}
      />
      <AssociationSection
        associations={profile.possibleAssociations}
        possible
        title="Possible associations—not confirmed"
      />

      <section className="report-section">
        <div className="section-heading">
          <p className="eyebrow">Source coverage</p>
          <h2>Coverage across current reviewed properties</h2>
        </div>
        <dl className="coverage-counts">
          {Object.entries(profile.portfolio.sourceCoverage).map(
            ([stateName, count]) => (
              <div key={stateName}>
                <dt>{roleLabel(stateName)}</dt>
                <dd>{count}</dd>
              </div>
            )
          )}
        </dl>
        <p>
          Low or missing coverage means insufficient information, never no
          issues.
        </p>
      </section>

      <Link className="correction-link" href={profile.correctionUrl}>
        Request a correction to this fictional profile
      </Link>
    </main>
  );
}

function AssociationSection({
  associations,
  possible = false,
  title
}: {
  associations: PublicOrganizationProfile["reviewedAssociations"];
  possible?: boolean;
  title: string;
}) {
  return (
    <section className="report-section">
      <div className="section-heading">
        <p className="eyebrow">
          {possible ? "Kept outside portfolio totals" : "Reviewed graph"}
        </p>
        <h2>{title}</h2>
      </div>
      {associations.length === 0 ? (
        <p className="record-empty">
          {possible
            ? "No possible associations are shown."
            : "No reviewed property associations are available. Portfolio metrics remain limited."}
        </p>
      ) : (
        <div className={`association-list ${possible ? "is-possible" : ""}`}>
          {associations.map((association) => (
            <article key={association.relationshipId}>
              <EvidenceLabel tone={possible ? "confidence" : "status"}>
                {association.reviewState.toLowerCase().replace("_", " ")}
              </EvidenceLabel>
              <h3>{association.property.address}</h3>
              <p>
                {roleLabel(association.role)} ·{" "}
                {association.isCurrent ? "Current" : "Historical"}
              </p>
              <p>{association.wording}</p>
              <dl>
                <div>
                  <dt>Confidence</dt>
                  <dd>
                    {association.confidence === null
                      ? "Unknown"
                      : `${Math.round(association.confidence * 100)}%`}
                  </dd>
                </div>
                <div>
                  <dt>Match method</dt>
                  <dd>{roleLabel(association.matchMethod)}</dd>
                </div>
                <div>
                  <dt>Validity</dt>
                  <dd>
                    {association.validity.from ?? "Unknown"} –{" "}
                    {association.validity.to ?? "open"}
                  </dd>
                </div>
                <div>
                  <dt>Source freshness</dt>
                  <dd>
                    {association.source.isStale === null
                      ? "Unknown"
                      : association.source.isStale
                        ? "Stale"
                        : "Within source window"}
                  </dd>
                </div>
              </dl>
              <p>
                Official records: {association.officialRecords.total} total (
                {association.officialRecords.active} active,{" "}
                {association.officialRecords.resolved} resolved,{" "}
                {association.officialRecords.unknown} unknown)
              </p>
              <div>
                <Link href={association.property.reportUrl}>Open property</Link>
                <Link href={association.officialRecords.href}>
                  View underlying records
                </Link>
                <a href={association.source.url}>{association.source.name}</a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
