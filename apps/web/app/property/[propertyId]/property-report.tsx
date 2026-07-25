"use client";

import React from "react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CircleHelp,
  ClipboardCheck,
  ExternalLink,
  RefreshCw,
  SearchCheck
} from "lucide-react";

import {
  publicPropertySchema,
  type PublicOfficialRecord,
  type PublicProperty,
  type PublicRentRecord,
  type PublicUnit
} from "@repo/types";
import { EvidenceLabel } from "@repo/ui";
import { PublicReviewList } from "../../public-review-list";
import { CorrectionContext } from "../../correction-context";
import { EvidenceSummaryPanel } from "./evidence-summary-panel";
import { GuidancePanel } from "./guidance-panel";
import { SaveSharePanel } from "./save-share-panel";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

type LoadState =
  | { status: "loading" }
  | { status: "not-found" }
  | { message: string; status: "error" }
  | { property: PublicProperty; status: "ready" };

const officialGroups = [
  { key: "ACTIVE", label: "Active", explanation: "Source reports active" },
  {
    key: "RESOLVED",
    label: "Resolved history",
    explanation: "Source reports resolved"
  },
  {
    key: "UNKNOWN",
    label: "Status unknown",
    explanation: "Source status is incomplete"
  }
] as const;

function displayValue(value: null | number | string, suffix = ""): string {
  return value == null || value === ""
    ? "Unavailable"
    : `${String(value)}${suffix}`;
}

function formatDate(value: string | null): string {
  if (value === null) {
    return "Not yet reviewed";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeZone: "UTC"
  }).format(new Date(value));
}

function recordScope(record: PublicOfficialRecord, property: PublicProperty) {
  if (record.scope.type === "PROPERTY") return "Entire property";
  return (
    property.units.find((unit) => unit.id === record.scope.unitId)?.label ??
    "Unknown unit"
  );
}

function rentCoverageLabel(coverage: PublicRentRecord["coverage"]): string {
  return {
    EXEMPT_OR_OTHER: "Exempt or other",
    FULLY_COVERED: "Fully covered",
    PARTIALLY_COVERED: "Partially covered",
    UNKNOWN: "Unknown"
  }[coverage];
}

function rentFieldLabel(
  field: { state: string; value: number | string | null },
  kind: "date" | "money"
): string {
  if (field.state === "REPORTED" && field.value !== null) {
    if (kind === "date") return formatDate(String(field.value));
    return new Intl.NumberFormat("en-US", {
      currency: "USD",
      style: "currency"
    }).format(Number(field.value));
  }
  return (
    {
      BLANK: "Blank in source",
      NOT_APPLICABLE: "Not applicable",
      UNKNOWN: "Unknown",
      UNAVAILABLE: "Unavailable"
    }[field.state] ?? "Unknown"
  );
}

function freshnessLabel(
  retrievedAt: string,
  staleAfterHours: number | null,
  asOf: string
): string {
  if (staleAfterHours === null) return "Freshness window not established";
  const staleAt =
    new Date(retrievedAt).getTime() + staleAfterHours * 60 * 60 * 1000;
  return new Date(asOf).getTime() > staleAt
    ? "Older than the source freshness window"
    : "Within the source freshness window";
}

function coverageLabel(
  state: PublicProperty["sourceCoverage"][number]["state"]
) {
  return {
    ERROR: "Error",
    FOUND: "Found",
    NOT_CHECKED: "Not checked",
    NO_MATCHING_DATA: "No matching data",
    PARTIAL: "Partial",
    UNAVAILABLE: "Unavailable"
  }[state];
}

function coverageScopeLabel(
  scope: PublicProperty["sourceCoverage"][number]["scope"],
  property: PublicProperty
) {
  if (scope.type === "PROPERTY") return "Entire property";
  const unitId = scope.unitId;
  return (
    property.units.find((unit) => unit.id === unitId)?.label ?? "Unknown unit"
  );
}

function relationshipRole(role: string) {
  return role.toLowerCase().replaceAll("_", " ");
}

function matchMethod(method: string) {
  return method.toLowerCase().replaceAll("_", " ");
}

function bedroomLabel(unit: PublicUnit | null): string {
  if (unit?.bedroomCount == null) {
    return "Unavailable";
  }

  return unit.bedroomCount === 0
    ? "Studio"
    : `${unit.bedroomCount} ${unit.bedroomCount === 1 ? "bedroom" : "bedrooms"}`;
}

function bathroomLabel(unit: PublicUnit | null): string {
  if (unit?.bathroomCount == null) {
    return "Unavailable";
  }

  return `${unit.bathroomCount} ${unit.bathroomCount === 1 ? "bathroom" : "bathrooms"}`;
}

export function PropertyReport({
  initialUnitId,
  propertyId
}: {
  initialUnitId?: string;
  propertyId: string;
}) {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [selectedUnitId, setSelectedUnitId] = useState(initialUnitId);

  const load = useCallback(async () => {
    setLoadState({ status: "loading" });

    try {
      const response = await fetch(
        `${apiOrigin}/api/properties/${encodeURIComponent(propertyId)}`,
        {
          headers: { Accept: "application/json" }
        }
      );

      if (response.status === 404) {
        setLoadState({ status: "not-found" });
        return;
      }

      if (!response.ok) {
        throw new Error(`Property request failed with ${response.status}.`);
      }

      setLoadState({
        property: publicPropertySchema.parse(await response.json()),
        status: "ready"
      });
    } catch {
      setLoadState({
        message: "The report API is temporarily unavailable.",
        status: "error"
      });
    }
  }, [propertyId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loadState.status === "loading") {
    return (
      <main className="report-state" aria-busy="true" aria-live="polite">
        <p className="eyebrow">Loading property report</p>
        <h1>Gathering the known property facts…</h1>
        <p>Evidence sections will remain explicit when data is unavailable.</p>
      </main>
    );
  }

  if (loadState.status === "not-found") {
    return (
      <main className="report-state">
        <p className="eyebrow">Property not found</p>
        <h1>This report is not available.</h1>
        <p>
          The link may be outdated, or this property is not in the approved
          pilot catalog.
        </p>
        <Link href="/">Search another address</Link>
      </main>
    );
  }

  if (loadState.status === "error") {
    return (
      <main className="report-state" role="alert">
        <p className="eyebrow">Report unavailable</p>
        <h1>We could not load this report.</h1>
        <p>{loadState.message} No property conclusions are shown.</p>
        <button onClick={() => void load()} type="button">
          <RefreshCw aria-hidden="true" /> Try again
        </button>
      </main>
    );
  }

  const property = loadState.property;
  const selectedUnit =
    property.units.find((unit) => unit.id === selectedUnitId) ?? null;
  const missingRequestedUnit =
    selectedUnitId !== undefined && selectedUnit === null;

  function selectUnit(unitId: string | undefined) {
    setSelectedUnitId(unitId);
    const url = new URL(window.location.href);

    if (unitId) {
      url.searchParams.set("unitId", unitId);
    } else {
      url.searchParams.delete("unitId");
    }

    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
  }

  return (
    <>
      <div className="demo-banner" role="status">
        {property.demoNotice}
      </div>
      <header className="site-header">
        <Link
          className="wordmark"
          href="/"
          aria-label="Berkeley Rental Check home"
        >
          <span aria-hidden="true">BRC</span>
          <strong>Berkeley Rental Check</strong>
        </Link>
        <nav aria-label="Report navigation">
          <a href="#decision-brief">Decision brief</a>
          <a href="#report-coverage">Coverage</a>
        </nav>
      </header>

      <main className="report-shell">
        <section className="report-masthead" aria-labelledby="report-title">
          <div>
            <p className="eyebrow">
              {property.isFictional
                ? "Fictional property report · building scope"
                : "Invite-only pilot report · building scope"}
            </p>
            <h1 id="report-title">{property.address.display}</h1>
            <p>
              {displayValue(property.neighborhood)} · {property.address.city},{" "}
              {property.address.state}
              {property.address.postalCode
                ? ` ${property.address.postalCode}`
                : ""}
            </p>
          </div>
          <div className="confidence-stamp">
            <EvidenceLabel tone="confidence">Data confidence</EvidenceLabel>
            <strong>Basic facts only</strong>
            <span>
              Stable snapshot as of {formatDate(property.asOf)}; each evidence
              source reports its own coverage and freshness below.
            </span>
          </div>
          <Link
            className="tenant-experience-link"
            href={`/reviews/new?propertyId=${property.id}`}
          >
            Share a private tenant experience <ArrowRight aria-hidden="true" />
          </Link>
        </section>
        <PublicReviewList endpoint={`/api/properties/${property.id}/reviews`} />
        <CorrectionContext
          endpoint={`/api/properties/${property.id}/correction-context`}
        />

        <section
          className="unit-switcher"
          aria-labelledby="unit-selector-title"
        >
          <div>
            <p className="eyebrow" id="unit-selector-title">
              Choose report scope
            </p>
            <p>
              Building facts stay fixed. Bedroom and bathroom facts appear only
              for the selected unit.
            </p>
          </div>
          <div className="unit-buttons" aria-label="Choose report unit">
            <button
              aria-pressed={selectedUnitId === undefined}
              onClick={() => selectUnit(undefined)}
              type="button"
            >
              Building
            </button>
            {property.units.map((unit) => (
              <button
                aria-pressed={selectedUnit?.id === unit.id}
                key={unit.id}
                onClick={() => selectUnit(unit.id)}
                type="button"
              >
                {unit.label}
              </button>
            ))}
          </div>
        </section>
        <GuidancePanel
          propertyId={property.id}
          unitId={selectedUnit?.id ?? null}
        />
        <EvidenceSummaryPanel
          propertyId={property.id}
          unitId={selectedUnit?.id ?? null}
        />
        <SaveSharePanel
          propertyId={property.id}
          unitId={selectedUnit?.id ?? null}
        />

        {missingRequestedUnit ? (
          <p className="scope-warning" role="alert">
            The requested unit is not part of this property. Showing
            building-level facts only; no other unit&apos;s facts were copied.
          </p>
        ) : null}

        <section
          className="decision-grid decision-grid--four"
          id="decision-brief"
          aria-label="Decision brief"
        >
          <article className="decision-card decision-card--known">
            <span className="decision-icon">
              <Check aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">What is known</p>
              <h2>
                {selectedUnit
                  ? `${selectedUnit.label} has basic unit facts`
                  : "The canonical building identity is known"}
              </h2>
              <p>
                {selectedUnit
                  ? `${bedroomLabel(selectedUnit)} · ${bathroomLabel(selectedUnit)}. These facts are unit-scoped.`
                  : `${displayValue(property.propertyType)} · ${displayValue(property.unitCount, " known units")}.`}
              </p>
            </div>
          </article>
          <article className="decision-card decision-card--unclear">
            <span className="decision-icon">
              <CircleHelp aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">What is unclear</p>
              <h2>Evidence coverage is not available yet</h2>
              <p>
                {property.isFictional
                  ? "Some fictional official and rent records are available. Reviews, ownership, and management remain unchecked, and gaps never mean there are no issues."
                  : "Official records, rent information, reviews, ownership, and management have not been checked for this pilot property. Missing evidence never means there are no issues."}
              </p>
            </div>
          </article>
          <article className="decision-card decision-card--ask">
            <span className="decision-icon">
              <ClipboardCheck aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">What to ask next</p>
              <h2>Confirm the exact unit and responsible manager</h2>
              <p>
                Ask which recurring fees are excluded and get repairs or
                promises in writing before paying a deposit.
              </p>
            </div>
          </article>
          <article className="decision-card">
            <span className="decision-icon">
              <SearchCheck aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">Where to verify</p>
              <h2>Use the official Berkeley lookup</h2>
              <p>
                Confirm unit-level rent information directly with the Rent
                Board.{" "}
                {property.isFictional
                  ? "The values below are fictional product fixtures."
                  : "This pilot report does not contain Rent Board data."}
              </p>
              <a
                href="https://rentboard.berkeleyca.gov/services/unit-information-lookup"
                rel="noreferrer"
                target="_blank"
              >
                Open official unit lookup <ExternalLink aria-hidden="true" />
              </a>
            </div>
          </article>
        </section>

        <div className="report-layout">
          <div className="report-main">
            <section className="report-section" aria-labelledby="facts-heading">
              <div className="section-heading">
                <p className="eyebrow">
                  {selectedUnit
                    ? `${selectedUnit.label} · unit scope`
                    : "Building scope"}
                </p>
                <h2 id="facts-heading">Available basic facts</h2>
                <p>
                  Missing values remain unavailable. Selecting a unit never
                  changes or inherits building facts.
                </p>
              </div>
              <div className="fact-strip">
                <div>
                  <span>Property type</span>
                  <strong>{displayValue(property.propertyType)}</strong>
                </div>
                <div>
                  <span>Year built</span>
                  <strong>{displayValue(property.yearBuilt)}</strong>
                </div>
                <div>
                  <span>Known unit count</span>
                  <strong>{displayValue(property.unitCount)}</strong>
                </div>
                <div>
                  <span>Parcel identifier</span>
                  <strong>{displayValue(property.parcelNumber)}</strong>
                </div>
                <div>
                  <span>Historical renter classification</span>
                  <strong>
                    {property.historicalRenterHousing
                      ? `Renter housing (${property.historicalRenterHousing.asOf.slice(0, 4)})`
                      : "Unavailable"}
                  </strong>
                </div>
                <div>
                  <span>Affordable units reported in 2023</span>
                  <strong>
                    {displayValue(
                      property.historicalRenterHousing?.affordableUnitCount ??
                        null
                    )}
                  </strong>
                </div>
                <div>
                  <span>Selected unit layout</span>
                  <strong>{bedroomLabel(selectedUnit)}</strong>
                </div>
                <div>
                  <span>Selected unit bathrooms</span>
                  <strong>{bathroomLabel(selectedUnit)}</strong>
                </div>
              </div>
              <div className="source-note">
                <EvidenceLabel tone="scope">
                  {selectedUnit ? "Unit + building scope" : "Building scope"}
                </EvidenceLabel>
                <EvidenceLabel tone="confidence">
                  {property.isFictional
                    ? "Demo seed source"
                    : "Approved City source slice"}
                </EvidenceLabel>
                <p>
                  Last reviewed:{" "}
                  {formatDate(
                    selectedUnit?.sourceReviewedAt ?? property.sourceReviewedAt
                  )}
                  .{" "}
                  {property.isFictional
                    ? "This is provenance for fictional basic facts only."
                    : "The renter classification and affordable-unit count are historical 2023 facts, not current availability."}
                </p>
                {property.historicalRenterHousing ? (
                  <ul>
                    {property.historicalRenterHousing.provenance.map(
                      (source) => (
                        <li key={source.sourceId}>
                          <a href={source.url} rel="noreferrer" target="_blank">
                            {source.name}
                          </a>{" "}
                          · source updated {formatDate(source.sourceUpdatedAt)}{" "}
                          · retrieved {formatDate(source.retrievedAt)}
                        </li>
                      )
                    )}
                  </ul>
                ) : null}
              </div>
            </section>

            <section
              className="report-section"
              id="official-records"
              aria-labelledby="official-records-heading"
            >
              <div className="section-heading">
                <p className="eyebrow">
                  {property.isFictional
                    ? "Fictional sourced history"
                    : "Official-record coverage"}
                </p>
                <h2 id="official-records-heading">
                  {property.isFictional
                    ? "Official-record demo"
                    : "Official records not checked"}
                </h2>
                <p>
                  {property.isFictional
                    ? "Status is reproduced exactly from the fictional source. Unknown is never treated as active, and resolved history remains visible."
                    : "No official-record source is approved for this cohort. This empty state is not a clean-history finding."}
                </p>
              </div>
              <div className="record-groups">
                {officialGroups.map((group) => {
                  const records = property.officialRecords.filter(
                    (record) => record.status === group.key
                  );
                  return (
                    <section
                      aria-labelledby={`record-group-${group.key}`}
                      key={group.key}
                    >
                      <div className="record-group-heading">
                        <h3 id={`record-group-${group.key}`}>{group.label}</h3>
                        <span>
                          {group.explanation} · {records.length}
                        </span>
                      </div>
                      {records.length === 0 ? (
                        <p className="record-empty">
                          No records in this group. This is not a clean-history
                          finding.
                        </p>
                      ) : (
                        <div className="record-card-list">
                          {records.map((record) => (
                            <article
                              className="official-record-card"
                              key={record.id}
                            >
                              <div className="record-card-header">
                                <EvidenceLabel tone="status">
                                  {group.label}
                                </EvidenceLabel>
                                <span>
                                  Severity:{" "}
                                  {record.severity
                                    .toLowerCase()
                                    .replace("_", " ")}
                                </span>
                              </div>
                              <h4>{record.title}</h4>
                              <p>{record.description}</p>
                              <dl>
                                <div>
                                  <dt>Scope</dt>
                                  <dd>{recordScope(record, property)}</dd>
                                </div>
                                <div>
                                  <dt>Opened</dt>
                                  <dd>
                                    {record.openedAt
                                      ? formatDate(record.openedAt)
                                      : "Unknown"}
                                  </dd>
                                </div>
                                <div>
                                  <dt>Resolved</dt>
                                  <dd>
                                    {record.resolvedAt
                                      ? formatDate(record.resolvedAt)
                                      : record.status === "RESOLVED"
                                        ? "Unknown"
                                        : "Not reported as resolved"}
                                  </dd>
                                </div>
                                <div>
                                  <dt>Retrieved</dt>
                                  <dd>{formatDate(record.retrievedAt)}</dd>
                                </div>
                                <div>
                                  <dt>Source record ID</dt>
                                  <dd>{record.externalId}</dd>
                                </div>
                                <div>
                                  <dt>Raw reference</dt>
                                  <dd>
                                    {record.rawReference ?? "Not provided"}
                                  </dd>
                                </div>
                              </dl>
                              <p className="freshness-copy">
                                {freshnessLabel(
                                  record.retrievedAt,
                                  record.source.staleAfterHours,
                                  property.asOf
                                )}
                                . Source freshness target:{" "}
                                {record.source.staleAfterHours
                                  ? `${record.source.staleAfterHours / 24} days`
                                  : "Not established"}
                                . Retrieval time is not the event date.
                              </p>
                              <a
                                href={record.source.url}
                                rel="noreferrer"
                                target="_blank"
                              >
                                {record.source.name}{" "}
                                <ExternalLink aria-hidden="true" />
                              </a>
                            </article>
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
              <div className="record-timeline">
                <h3>Chronological timeline</h3>
                <ol>
                  {[...property.officialRecords]
                    .sort((left, right) =>
                      (
                        right.openedAt ??
                        right.resolvedAt ??
                        right.retrievedAt
                      ).localeCompare(
                        left.openedAt ?? left.resolvedAt ?? left.retrievedAt
                      )
                    )
                    .map((record) => (
                      <li key={record.id}>
                        <time>
                          {formatDate(
                            record.openedAt ??
                              record.resolvedAt ??
                              record.retrievedAt
                          )}
                        </time>
                        <div>
                          <strong>{record.title}</strong>
                          <span>
                            {record.status.toLowerCase()} ·{" "}
                            {recordScope(record, property)}
                          </span>
                        </div>
                      </li>
                    ))}
                </ol>
              </div>
            </section>

            <section
              className="report-section"
              id="rent-regulation"
              aria-labelledby="rent-heading"
            >
              <div className="section-heading">
                <p className="eyebrow">
                  {property.isFictional
                    ? "Unit-scoped fictional registry data"
                    : "Unit-scoped Rent Board data"}
                </p>
                <h2 id="rent-heading">Rent-regulation information</h2>
                <p>
                  Choose a unit to view its own source record. Building scope
                  never borrows rent data from a unit.
                </p>
              </div>
              {selectedUnit === null ? (
                <div className="rent-empty">
                  <strong>
                    {missingRequestedUnit
                      ? "Requested unit unavailable"
                      : "Choose a unit"}
                  </strong>
                  <p>
                    No unit-level rent conclusion is shown at building scope.
                  </p>
                </div>
              ) : selectedUnit.rentRecord === null ? (
                <div className="rent-empty">
                  <strong>No rent record for this unit</strong>
                  <p>
                    Not checked is not the same as exempt, lawful, or
                    issue-free.
                  </p>
                </div>
              ) : (
                <div className="rent-record">
                  <div className="rent-record-title">
                    <div>
                      <EvidenceLabel tone="scope">
                        {selectedUnit.label}
                      </EvidenceLabel>
                      <h3>
                        {rentCoverageLabel(selectedUnit.rentRecord.coverage)}
                      </h3>
                    </div>
                    <span>
                      {property.isFictional
                        ? "Source-reported fictional coverage"
                        : "Source-reported coverage"}
                    </span>
                  </div>
                  <p>{selectedUnit.rentRecord.coverageDetail}</p>
                  <dl className="rent-fields">
                    <div>
                      <dt>Reported initial rent</dt>
                      <dd>
                        {rentFieldLabel(
                          selectedUnit.rentRecord.initialRent,
                          "money"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Reported current rent</dt>
                      <dd>
                        {rentFieldLabel(
                          selectedUnit.rentRecord.currentRent,
                          "money"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Apparent rent ceiling</dt>
                      <dd>
                        {rentFieldLabel(
                          selectedUnit.rentRecord.apparentRentCeiling,
                          "money"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt>Tenancy start date</dt>
                      <dd>
                        {rentFieldLabel(
                          selectedUnit.rentRecord.tenancyStartDate,
                          "date"
                        )}
                      </dd>
                    </div>
                  </dl>
                  <div className="rent-meaning">
                    <h4>How to read this</h4>
                    <ul>
                      <li>
                        <strong>Source says:</strong> the coverage and field
                        states shown above.
                      </li>
                      <li>
                        <strong>May mean:</strong> different rent rules could
                        apply to this unit.
                      </li>
                      <li>
                        <strong>Does not prove:</strong> legal rent, compliance,
                        lease validity, or what you personally owe.
                      </li>
                      <li>
                        <strong>Verify:</strong> use the official Rent Board
                        lookup and contact the Board for your situation.
                      </li>
                    </ul>
                  </div>
                  <div className="source-note">
                    <EvidenceLabel tone="confidence">
                      Fictional source
                    </EvidenceLabel>
                    <p>
                      Retrieved{" "}
                      {formatDate(selectedUnit.rentRecord.retrievedAt)} · stale
                      threshold{" "}
                      {selectedUnit.rentRecord.source.staleAfterHours
                        ? `${selectedUnit.rentRecord.source.staleAfterHours / 24} days`
                        : "not established"}
                      .{" "}
                      {freshnessLabel(
                        selectedUnit.rentRecord.retrievedAt,
                        selectedUnit.rentRecord.source.staleAfterHours,
                        property.asOf
                      )}
                      .
                    </p>
                    <a
                      href="https://rentboard.berkeleyca.gov/services/unit-information-lookup"
                      rel="noreferrer"
                      target="_blank"
                    >
                      Verify with Berkeley Rent Board{" "}
                      <ExternalLink aria-hidden="true" />
                    </a>
                  </div>
                  <p className="rent-disclaimer">
                    Required disclaimer: This report is educational and does not
                    determine whether a unit is legally covered, exempt,
                    compliant, or charging a lawful rent. Blank, unavailable,
                    not applicable, and unknown are distinct source states—not
                    negative findings.
                  </p>
                </div>
              )}
            </section>

            <section
              className="report-section"
              id="relationships"
              aria-labelledby="relationships-heading"
            >
              <div className="section-heading">
                <p className="eyebrow">Sourced, time-bound relationships</p>
                <h2 id="relationships-heading">Owner and management graph</h2>
                <p>
                  {property.isFictional
                    ? "These fictional relationships preserve source wording, validity, match method, and confidence. Possible matches are never presented as confirmed."
                    : "No ownership or management source is approved for this cohort. An empty graph does not mean ownership or management is unknown to official agencies."}
                </p>
              </div>
              <div className="relationship-grid">
                {property.relationshipGraph.propertyRelationships.map(
                  (relationship) => (
                    <article key={relationship.id}>
                      <EvidenceLabel tone="status">
                        {relationship.reviewState
                          .toLowerCase()
                          .replace("_", " ")}
                      </EvidenceLabel>
                      <h3>
                        {relationship.entity.type === "ORGANIZATION" ? (
                          <Link
                            href={`/organization/${relationship.entity.id}`}
                          >
                            {relationship.entity.displayName}
                          </Link>
                        ) : (
                          relationship.entity.displayName
                        )}
                      </h3>
                      <p>
                        {relationshipRole(relationship.role)} ·{" "}
                        {relationship.isCurrent ? "Current" : "Historical"}
                      </p>
                      <p>{relationship.wording}</p>
                      <dl>
                        <div>
                          <dt>Match method</dt>
                          <dd>{matchMethod(relationship.matchMethod)}</dd>
                        </div>
                        <div>
                          <dt>Entity confidence</dt>
                          <dd>
                            {relationship.confidence === null
                              ? "Not assigned"
                              : `${Math.round(relationship.confidence * 100)}%`}
                          </dd>
                        </div>
                        <div>
                          <dt>Valid from</dt>
                          <dd>{relationship.validity.from ?? "Unknown"}</dd>
                        </div>
                        <div>
                          <dt>Valid to</dt>
                          <dd>{relationship.validity.to ?? "Open-ended"}</dd>
                        </div>
                      </dl>
                      <a
                        href={relationship.source.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {relationship.source.name}{" "}
                        <ExternalLink aria-hidden="true" />
                      </a>
                    </article>
                  )
                )}
              </div>
              {property.relationshipGraph.organizationRelationships.map(
                (relationship) => (
                  <div className="source-note" key={relationship.id}>
                    <EvidenceLabel tone="confidence">
                      {relationship.reviewState.toLowerCase().replace("_", " ")}
                    </EvidenceLabel>
                    <p>
                      Parent link: {relationship.parent.displayName} ·{" "}
                      {matchMethod(relationship.matchMethod)} · confidence{" "}
                      {relationship.confidence === null
                        ? "not assigned"
                        : `${Math.round(relationship.confidence * 100)}%`}
                      . {relationship.wording}
                    </p>
                  </div>
                )
              )}
              {property.relationshipGraph.propertyRelationships.length === 0 ? (
                <p className="record-empty">
                  No relationship research is available. This is not evidence
                  that no owner or manager exists.
                </p>
              ) : null}
            </section>

            <section
              className="report-section"
              id="report-coverage"
              aria-labelledby="coverage-heading"
            >
              <div className="section-heading">
                <p className="eyebrow">Snapshot provenance</p>
                <h2 id="coverage-heading">Source coverage and freshness</h2>
                <p>
                  Stable report snapshot as of {formatDate(property.asOf)}. Each
                  source has its own freshness target; no match, not checked,
                  unavailable, and error never imply a clean history.
                </p>
              </div>
              <div className="coverage-grid">
                {property.sourceCoverage.map((coverage) => (
                  <article
                    key={`${coverage.source.name}-${coverage.scope.type}`}
                  >
                    <EvidenceLabel tone="confidence">
                      {coverageLabel(coverage.state)}
                    </EvidenceLabel>
                    <h3>{coverage.source.name}</h3>
                    <p>{coverage.statusDetail}</p>
                    <p>Scope: {coverageScopeLabel(coverage.scope, property)}</p>
                    <strong>
                      {coverage.isStale === true
                        ? "Stale for this source"
                        : coverage.isStale === false
                          ? "Within this source’s freshness window"
                          : "Freshness cannot be determined"}
                    </strong>
                    <small>
                      Last checked: {formatDate(coverage.checkedAt)} · target:{" "}
                      {coverage.source.targetRefreshHours === null
                        ? "not established"
                        : `${coverage.source.targetRefreshHours} hours`}
                    </small>
                  </article>
                ))}
              </div>
              <div className="change-history">
                <h3>Since last update</h3>
                {property.changes.length === 0 ? (
                  <p>No durable change events are available.</p>
                ) : (
                  <ol>
                    {property.changes.map((change) => (
                      <li key={change.id}>
                        <strong>
                          {change.changeType.toLowerCase()} · {change.summary}
                        </strong>
                        <span>
                          {formatDate(change.observedAt)} · {change.source.name}
                        </span>
                        <details>
                          <summary>
                            View preserved before and after values
                          </summary>
                          <pre>
                            {JSON.stringify(
                              { after: change.after, before: change.before },
                              null,
                              2
                            )}
                          </pre>
                        </details>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </section>
          </div>

          <aside className="source-panel" aria-labelledby="source-title">
            <SearchCheck aria-hidden="true" />
            <p className="eyebrow">Source coverage</p>
            <h2 id="source-title">What this report checked</h2>
            <ul>
              {property.sourceCoverage.map((coverage) => (
                <li
                  key={`aside-${coverage.source.name}-${coverage.scope.type}`}
                >
                  <span>{coverage.source.name}</span>
                  <strong>
                    {coverageLabel(coverage.state)}
                    {coverage.isStale === true ? " · stale" : ""}
                  </strong>
                </li>
              ))}
            </ul>
            <p className="source-warning">
              Low source coverage means insufficient information. It must never
              be read as “no issues.”
            </p>
            <Link href="/">
              Check another address <ArrowRight aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </main>
    </>
  );
}
