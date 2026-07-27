import {
  ArrowLeft,
  CalendarRange,
  CheckCircle2,
  CircleSlash2,
  Database,
  Equal,
  Scale,
  ShieldCheck
} from "lucide-react";
import Link from "next/link";
import React from "react";

import { WatchlistHeader } from "../../watchlist/watchlist-header";

const steps = [
  {
    body: "Start with official Housing Code findings that contain stable property, finding, seriousness, and status dates.",
    icon: Database,
    title: "Collect eligible findings"
  },
  {
    body: "Reconstruct whether every finding was open at each month-end instead of treating a present-day status as historical truth.",
    icon: CalendarRange,
    title: "Build twelve monthly snapshots"
  },
  {
    body: "Apply a Berkeley-specific seriousness mapping only after the City defines its codes and reviewers approve the interpretation.",
    icon: Scale,
    title: "Weight documented seriousness"
  },
  {
    body: "Divide property findings by an approved registered-unit count so a larger building is not penalized merely for being larger.",
    icon: Equal,
    title: "Normalize by property size"
  },
  {
    body: "Require a minimum pattern of serious, persistent findings. Thresholds will be tested against Berkeley distributions, not copied blindly.",
    icon: CheckCircle2,
    title: "Apply eligibility rules"
  },
  {
    body: "Group only authoritative, time-appropriate property relationships. Possible name matches never enter portfolio totals.",
    icon: ShieldCheck,
    title: "Attribute and review"
  }
] as const;

export default function WatchlistMethodologyPage() {
  return (
    <>
      <WatchlistHeader />
      <main className="watchlist-methodology-shell">
        <Link className="watchlist-back-link" href="/">
          <ArrowLeft aria-hidden="true" />
          Preview overview
        </Link>
        <header>
          <p className="watchlist-kicker">
            Demonstration methodology · version demo-0.1
          </p>
          <h1>How a Berkeley Watchlist could be calculated</h1>
          <p>
            This page translates the principles of New York City&apos;s
            Watchlist into a Berkeley-ready workflow without pretending the
            final local formula has already been approved.
          </p>
          <aside>
            <CircleSlash2 aria-hidden="true" />
            <span>
              No real landlord is scored. The preview uses invented findings,
              weights, thresholds, relationships, and results solely to test
              whether the method can be understood and audited.
            </span>
          </aside>
        </header>

        <section>
          <div className="watchlist-section-heading">
            <p className="watchlist-kicker">Calculation flow</p>
            <h2>Six reviewable stages</h2>
          </div>
          <ol className="watchlist-method-steps">
            {steps.map(({ body, icon: Icon, title }, index) => (
              <li key={title}>
                <div>
                  <Icon aria-hidden="true" />
                  <span>{index + 1}</span>
                </div>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="watchlist-formula-section">
          <div>
            <p className="watchlist-kicker">Illustrative structure</p>
            <h2>The formula shape—not final Berkeley weights</h2>
            <p>
              For each eligible building, the engine would reconstruct twelve
              monthly weighted-open totals, average them, and divide by the
              approved unit count. A landlord&apos;s result would then combine
              only their qualifying buildings during an authoritative
              relationship period.
            </p>
          </div>
          <div className="watchlist-formula" aria-label="Illustrative formula">
            <span>Building diagnostic</span>
            <strong>
              average monthly weighted open findings
              <i />
              approved registered units
            </strong>
            <small>
              Actual seriousness weights and eligibility thresholds remain
              undecided.
            </small>
          </div>
        </section>

        <section className="watchlist-method-comparison">
          <div className="watchlist-section-heading">
            <p className="watchlist-kicker">Mirror first, localize carefully</p>
            <h2>What carries over—and what Berkeley must decide</h2>
          </div>
          <div>
            <article>
              <h3>Principles retained from NYC</h3>
              <ul>
                <li>Official violations rather than nominations</li>
                <li>Twelve month-end observations</li>
                <li>Seriousness and persistence</li>
                <li>Normalization for building size</li>
                <li>Minimum building eligibility</li>
                <li>Annual, frozen, reproducible editions</li>
              </ul>
            </article>
            <article>
              <h3>Berkeley decisions still required</h3>
              <ul>
                <li>Which local finding codes indicate seriousness</li>
                <li>Which Rent Board count represents eligible units</li>
                <li>Which party field identifies the responsible landlord</li>
                <li>How ownership effective dates are represented</li>
                <li>Local thresholds and small-building behavior</li>
                <li>Correction, exclusion, and prepublication review rules</li>
              </ul>
            </article>
          </div>
        </section>

        <section className="watchlist-publication-gates">
          <div className="watchlist-section-heading">
            <p className="watchlist-kicker">Before real names</p>
            <h2>Publication gates</h2>
          </div>
          <ol>
            <li>
              <strong>Official data</strong>
              <span>
                Privacy-filtered, joinable Housing Code and Rent Board sources
              </span>
            </li>
            <li>
              <strong>Field interpretation</strong>
              <span>
                City definitions for dates, seriousness, units, and party roles
              </span>
            </li>
            <li>
              <strong>Independent review</strong>
              <span>
                Data Steward reproduction of joins and monthly calculations
              </span>
            </li>
            <li>
              <strong>Fairness and corrections</strong>
              <span>
                Approved naming, notice, correction, and dispute procedures
              </span>
            </li>
          </ol>
        </section>

        <section className="watchlist-source-note">
          <h2>Reference model</h2>
          <p>
            The product structure is inspired by the New York City Public
            Advocate&apos;s annual Worst Landlord Watchlist. Berkeley&apos;s
            eventual method must remain independently documented and bound to
            Berkeley records.
          </p>
          <a href="https://www.landlordwatchlist.com/">
            Visit the NYC reference site
          </a>
        </section>
      </main>
    </>
  );
}
