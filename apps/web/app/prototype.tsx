"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  CircleHelp,
  ClipboardCheck,
  ExternalLink,
  FileClock,
  MapPin,
  Search,
  ShieldCheck,
  TriangleAlert
} from "lucide-react";

import { Button, EvidenceLabel } from "@repo/ui";

const unitData = {
  "2A": {
    bedrooms: "2 bedrooms",
    coverage: "Covered",
    coverageDetail: "Fictional registry lists this unit as covered.",
    rent: "$3,150 asking rent",
    tenancy: "Tenant report from spring 2025",
    question: "Ask for the Unit 2A rent-history disclosure before applying."
  },
  "3B": {
    bedrooms: "Studio",
    coverage: "Unclear",
    coverageDetail: "The fictional registry entry does not identify this unit.",
    rent: "$2,075 asking rent",
    tenancy: "Tenant report from fall 2023",
    question:
      "Ask which exemption, if any, the owner believes applies to Unit 3B."
  }
} as const;

type UnitId = keyof typeof unitData;

function SectionHeading({
  eyebrow,
  title,
  description
}: {
  description?: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="section-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

function RecordStatus({
  children,
  state
}: {
  children: React.ReactNode;
  state: "active" | "resolved" | "unknown";
}) {
  const icon =
    state === "active" ? (
      <TriangleAlert aria-hidden="true" />
    ) : state === "resolved" ? (
      <CheckCircle2 aria-hidden="true" />
    ) : (
      <CircleHelp aria-hidden="true" />
    );

  return (
    <span className={`record-status record-status--${state}`}>
      {icon}
      {children}
    </span>
  );
}

export function Prototype() {
  const [selectedUnit, setSelectedUnit] = useState<UnitId>("2A");
  const unit = unitData[selectedUnit];

  function showReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document.querySelector<HTMLElement>("#demo-report")?.focus();
  }

  return (
    <>
      <div className="demo-banner" role="status">
        Fictional demo — every address, person, record, and review below is
        invented.
      </div>

      <header className="site-header">
        <a
          className="wordmark"
          href="#top"
          aria-label="Berkeley Rental Check home"
        >
          <span aria-hidden="true">BRC</span>
          <strong>Berkeley Rental Check</strong>
        </a>
        <nav aria-label="Primary navigation">
          <a href="#demo-report">Demo report</a>
          <a href="#how-to-read">How to read it</a>
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">A renter&apos;s due-diligence brief</p>
            <h1>Know the address before you sign.</h1>
            <p className="hero-deck">
              Bring scattered records, renter experiences, and open questions
              into one careful report—without pretending uncertainty is proof.
            </p>

            <form className="address-search" onSubmit={showReport}>
              <label htmlFor="address">Try the fictional demo address</label>
              <div>
                <Search aria-hidden="true" />
                <input
                  id="address"
                  name="address"
                  defaultValue="2400 Demo Lane, Berkeley, CA"
                />
                <Button type="submit">
                  View report <ArrowRight aria-hidden="true" />
                </Button>
              </div>
              <p>No account needed for this static prototype.</p>
            </form>
          </div>

          <div className="hero-brief" aria-label="Example decision brief">
            <p className="folio-number">Demo folio 001</p>
            <div className="mini-map" aria-hidden="true">
              <span />
              <MapPin />
            </div>
            <div>
              <span>Known</span>
              <strong>6 source-backed facts</strong>
            </div>
            <div>
              <span>Still unclear</span>
              <strong>3 questions to verify</strong>
            </div>
            <a href="#demo-report">
              Open the fictional brief <ArrowDown aria-hidden="true" />
            </a>
          </div>
        </section>

        <section
          className="report-shell"
          id="demo-report"
          tabIndex={-1}
          aria-labelledby="report-title"
        >
          <div className="report-masthead">
            <div>
              <p className="eyebrow">
                Fictional property report · updated today
              </p>
              <h2 id="report-title">2400 Demo Lane</h2>
              <p>Berkeley, California · invented address for product testing</p>
            </div>
            <div className="confidence-stamp">
              <EvidenceLabel tone="confidence">Data confidence</EvidenceLabel>
              <strong>Mixed coverage</strong>
              <span>Some unit-level facts remain unclear</span>
            </div>
          </div>

          <div className="unit-switcher">
            <div>
              <p className="eyebrow">Choose a unit</p>
              <p>Building-wide evidence stays fixed when units change.</p>
            </div>
            <div className="unit-buttons" aria-label="Choose report unit">
              {(Object.keys(unitData) as UnitId[]).map((unitId) => (
                <button
                  aria-pressed={selectedUnit === unitId}
                  key={unitId}
                  onClick={() => setSelectedUnit(unitId)}
                  type="button"
                >
                  Unit {unitId}
                </button>
              ))}
            </div>
          </div>

          <div className="decision-grid">
            <article className="decision-card decision-card--known">
              <span className="decision-icon">
                <Check aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">Known for Unit {selectedUnit}</p>
                <h3>{unit.coverage} rent coverage</h3>
                <p>{unit.coverageDetail}</p>
                <a href="#source-coverage">
                  See source coverage <ArrowRight aria-hidden="true" />
                </a>
              </div>
            </article>
            <article className="decision-card decision-card--unclear">
              <span className="decision-icon">
                <CircleHelp aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">Still unclear</p>
                <h3>Ownership is only a possible match</h3>
                <p>
                  A shared mailing address suggests a relationship, but no
                  confirming source is included in this demo.
                </p>
                <a href="#relationships">
                  Review relationship <ArrowRight aria-hidden="true" />
                </a>
              </div>
            </article>
            <article className="decision-card decision-card--ask">
              <span className="decision-icon">
                <ClipboardCheck aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">Question to ask</p>
                <h3>Get the unit-specific answer in writing</h3>
                <p>{unit.question}</p>
                <a href="#tour-checklist">
                  Add to tour list <ArrowRight aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>

          <div className="report-layout">
            <div className="report-main">
              <section
                className="report-section"
                aria-labelledby="unit-heading"
              >
                <SectionHeading
                  eyebrow={`Unit ${selectedUnit} snapshot`}
                  title="The unit facts"
                  description="Only this section and unit-specific prompts change when you switch units."
                />
                <div className="fact-strip">
                  <div>
                    <span>Layout</span>
                    <strong>{unit.bedrooms}</strong>
                  </div>
                  <div>
                    <span>Listing</span>
                    <strong>{unit.rent}</strong>
                  </div>
                  <div>
                    <span>Rent coverage</span>
                    <strong>{unit.coverage}</strong>
                  </div>
                  <div>
                    <span>Experience period</span>
                    <strong>{unit.tenancy}</strong>
                  </div>
                </div>
                <div className="source-note">
                  <EvidenceLabel tone="scope">Unit scope</EvidenceLabel>
                  <EvidenceLabel tone="calculation">
                    Platform summary
                  </EvidenceLabel>
                  <p>
                    The coverage label summarizes fictional source fields; it is
                    not a legal determination.
                  </p>
                </div>
              </section>

              <section
                className="report-section"
                aria-labelledby="records-heading"
              >
                <SectionHeading
                  eyebrow="Building scope"
                  title="Official record history"
                  description="Three invented examples demonstrate distinct status states."
                />
                <div className="record-list">
                  <article>
                    <div>
                      <EvidenceLabel tone="official">
                        Official record
                      </EvidenceLabel>
                      <RecordStatus state="active">Active</RecordStatus>
                    </div>
                    <h3>Exterior stair inspection follow-up</h3>
                    <p>
                      Fictional case DEMO-24-018 remains open in the invented
                      city portal.
                    </p>
                    <span>Opened 14 months ago · building scope</span>
                  </article>
                  <article>
                    <div>
                      <EvidenceLabel tone="official">
                        Official record
                      </EvidenceLabel>
                      <RecordStatus state="resolved">Resolved</RecordStatus>
                    </div>
                    <h3>Water-heater permit finaled</h3>
                    <p>
                      Fictional permit DEMO-P-882 shows a completed final
                      inspection.
                    </p>
                    <span>Resolved 8 months ago · building scope</span>
                  </article>
                  <article>
                    <div>
                      <EvidenceLabel tone="official">
                        Official record
                      </EvidenceLabel>
                      <RecordStatus state="unknown">
                        Status unknown
                      </RecordStatus>
                    </div>
                    <h3>Window repair complaint</h3>
                    <p>
                      The invented complaint index provides no disposition
                      field. Missing status does not mean resolved.
                    </p>
                    <span>Filed 3 years ago · building scope</span>
                  </article>
                </div>
              </section>

              <section
                className="report-section"
                aria-labelledby="experience-heading"
              >
                <SectionHeading
                  eyebrow="Verified tenancy · identity private"
                  title="Tenant experiences"
                  description="These invented reports are separated from official records and summarized without exposing reviewer identity."
                />
                <div className="experience-grid">
                  <article>
                    <div>
                      <EvidenceLabel tone="tenant">Tenant report</EvidenceLabel>
                      <EvidenceLabel tone="scope">Unit 2A</EvidenceLabel>
                    </div>
                    <blockquote>
                      “Maintenance acknowledged our heater request the same day;
                      the repair took four days.”
                    </blockquote>
                    <p>Verified fictional tenancy · spring 2025</p>
                  </article>
                  <article>
                    <div>
                      <EvidenceLabel tone="tenant">Tenant report</EvidenceLabel>
                      <EvidenceLabel tone="scope">Unit 3B</EvidenceLabel>
                    </div>
                    <blockquote>
                      “Move-out instructions were clear, though two follow-up
                      messages were needed for the deposit statement.”
                    </blockquote>
                    <p>Verified fictional tenancy · fall 2023</p>
                  </article>
                </div>
                <aside className="owner-note">
                  <EvidenceLabel tone="owner">Owner response</EvidenceLabel>
                  <p>
                    Demo Lane Management says the stair follow-up is scheduled.
                    This is an invented response and is not independently
                    confirmed.
                  </p>
                </aside>
              </section>

              <section
                className="report-section"
                id="relationships"
                aria-labelledby="relationships-heading"
              >
                <SectionHeading
                  eyebrow="Building and portfolio scope"
                  title="Who appears connected"
                  description="Management and ownership are different relationships and may have different evidence."
                />
                <div className="relationship-grid">
                  <article className="manager-card">
                    <Building2 aria-hidden="true" />
                    <div>
                      <EvidenceLabel tone="official">
                        Source-reported manager
                      </EvidenceLabel>
                      <h3>Demo Lane Management</h3>
                      <p>
                        Linked in fictional filings to three demo properties:
                      </p>
                      <ul>
                        <li>2400 Demo Lane</li>
                        <li>11 Sample Street</li>
                        <li>88 Placeholder Place</li>
                      </ul>
                    </div>
                  </article>
                  <article className="possible-card">
                    <EvidenceLabel tone="possible">
                      Possible match
                    </EvidenceLabel>
                    <h3>North Elm Housing LLC</h3>
                    <p>
                      Possible owner relationship based only on a shared
                      fictional mailing address.
                    </p>
                    <dl>
                      <div>
                        <dt>Confidence</dt>
                        <dd>Limited</dd>
                      </div>
                      <div>
                        <dt>Needs</dt>
                        <dd>Parcel-owner confirmation</dd>
                      </div>
                    </dl>
                  </article>
                </div>
              </section>

              <section
                className="report-section"
                aria-labelledby="correction-heading"
              >
                <div className="correction-state">
                  <FileClock aria-hidden="true" />
                  <div>
                    <EvidenceLabel tone="status">
                      Correction under review
                    </EvidenceLabel>
                    <h3 id="correction-heading">
                      Manager start date challenged
                    </h3>
                    <p>
                      A fictional correction submitted two days ago disputes the
                      displayed management start date. The original claim
                      remains visible with this notice while review is pending.
                    </p>
                  </div>
                </div>
              </section>

              <section
                className="report-section tour-section"
                id="tour-checklist"
                aria-labelledby="tour-heading"
              >
                <SectionHeading
                  eyebrow="Private to this device · demo only"
                  title="Take this on the tour"
                  description="A compact checklist for the questions the report cannot answer."
                />
                <div className="tour-list">
                  {[
                    unit.question,
                    "Test every window and exterior lock.",
                    "Photograph the utility meters.",
                    "Ask who handles after-hours repairs."
                  ].map((item) => (
                    <label key={item}>
                      <input type="checkbox" />
                      <span>{item}</span>
                    </label>
                  ))}
                </div>
              </section>
            </div>

            <aside className="source-panel" id="source-coverage">
              <div>
                <ShieldCheck aria-hidden="true" />
                <p className="eyebrow">Source coverage</p>
                <h2>What this demo checked</h2>
              </div>
              <ul>
                <li>
                  <span>Demo Rent Registry</span>
                  <strong>Partial unit coverage</strong>
                </li>
                <li>
                  <span>Demo Permit Index</span>
                  <strong>Checked today</strong>
                </li>
                <li>
                  <span>Demo Complaint Portal</span>
                  <strong>One missing status</strong>
                </li>
                <li>
                  <span>Verified tenant reports</span>
                  <strong>2 periods represented</strong>
                </li>
              </ul>
              <p className="source-warning">
                A source being checked does not mean it is complete. All source
                names and results here are fictional.
              </p>
              <a href="#how-to-read">
                How to read source coverage <ExternalLink aria-hidden="true" />
              </a>
            </aside>
          </div>
        </section>

        <section className="reading-guide" id="how-to-read">
          <SectionHeading
            eyebrow="Keep unlike claims unlike"
            title="A label is part of the evidence"
            description="Color, border, and plain-language text work together so meaning never depends on color alone."
          />
          <div className="legend-grid">
            <div>
              <EvidenceLabel tone="official">Official record</EvidenceLabel>
              <p>Reported by an invented government-style source.</p>
            </div>
            <div>
              <EvidenceLabel tone="tenant">Tenant report</EvidenceLabel>
              <p>A private tenancy check preceded publication.</p>
            </div>
            <div>
              <EvidenceLabel tone="owner">Owner response</EvidenceLabel>
              <p>A response from the named side, not independent proof.</p>
            </div>
            <div>
              <EvidenceLabel tone="calculation">Platform summary</EvidenceLabel>
              <p>A deterministic interpretation of displayed inputs.</p>
            </div>
            <div>
              <EvidenceLabel tone="possible">Possible match</EvidenceLabel>
              <p>An inferred relationship that still needs review.</p>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <p>Berkeley Rental Check · fictional product prototype</p>
        <p>Due diligence, not a blacklist or legal determination.</p>
      </footer>
    </>
  );
}
