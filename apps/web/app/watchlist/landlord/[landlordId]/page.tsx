import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarRange,
  CircleHelp,
  FileWarning
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import React from "react";

import {
  fictionalWatchlistLandlords,
  getFictionalWatchlistLandlord
} from "../../fictional-watchlist-data";
import { WatchlistHeader } from "../../watchlist-header";

export function generateStaticParams() {
  return fictionalWatchlistLandlords.map((landlord) => ({
    landlordId: landlord.id
  }));
}

export default async function FictionalLandlordPage({
  params
}: {
  params: Promise<{ landlordId: string }>;
}) {
  const { landlordId } = await params;
  const landlord = getFictionalWatchlistLandlord(landlordId);
  if (!landlord) notFound();

  const seriousFindings = landlord.buildings.reduce(
    (total, building) => total + building.seriousFindings,
    0
  );
  const immediatelySeriousFindings = landlord.buildings.reduce(
    (total, building) => total + building.immediatelySeriousFindings,
    0
  );

  return (
    <>
      <WatchlistHeader />
      <main className="watchlist-page-shell">
        <Link className="watchlist-back-link" href="/watchlist">
          <ArrowLeft aria-hidden="true" />
          All fictional landlords
        </Link>

        <header className="watchlist-landlord-hero">
          <div className="watchlist-landlord-rank">
            <span>Fictional rank</span>
            <strong>#{landlord.rank}</strong>
          </div>
          <div>
            <p className="watchlist-kicker">{landlord.sourceLabel}</p>
            <h1>{landlord.name}</h1>
            <p>
              Appears in this invented annual snapshot with{" "}
              {landlord.qualifyingBuildings} fictional qualifying buildings
              across {landlord.neighborhoods.join(" and ")}.
            </p>
          </div>
        </header>

        <section
          className="watchlist-profile-metrics"
          aria-label="Fictional ranking summary"
        >
          <article>
            <Building2 aria-hidden="true" />
            <span>Qualifying buildings</span>
            <strong>{landlord.qualifyingBuildings}</strong>
          </article>
          <article>
            <CalendarRange aria-hidden="true" />
            <span>12-month average open findings</span>
            <strong>{landlord.averageOpenFindings.toFixed(1)}</strong>
          </article>
          <article>
            <FileWarning aria-hidden="true" />
            <span>Serious findings in final demo month</span>
            <strong>{seriousFindings}</strong>
          </article>
          <article>
            <FileWarning aria-hidden="true" />
            <span>Immediately serious in final demo month</span>
            <strong>{immediatelySeriousFindings}</strong>
          </article>
        </section>

        <section className="watchlist-profile-section">
          <div className="watchlist-section-heading">
            <p className="watchlist-kicker">Portfolio in this preview</p>
            <h2>Fictional qualifying buildings</h2>
            <p>
              Only buildings that pass the invented demonstration threshold
              appear. Possible relationships would remain outside these totals.
            </p>
          </div>
          <div className="watchlist-profile-building-list">
            {landlord.buildings.map((building) => (
              <article key={building.id}>
                <div>
                  <p>{building.neighborhood}</p>
                  <h3>{building.address}</h3>
                  <span>Invented address · {building.units} units</span>
                </div>
                <dl>
                  <div>
                    <dt>Average open</dt>
                    <dd>{building.averageOpenFindings.toFixed(1)}</dd>
                  </div>
                  <div>
                    <dt>Serious</dt>
                    <dd>{building.seriousFindings}</dd>
                  </div>
                  <div>
                    <dt>Immediately serious</dt>
                    <dd>{building.immediatelySeriousFindings}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section className="watchlist-explanation-grid">
          <article>
            <CircleHelp aria-hidden="true" />
            <h2>What this fictional rank means</h2>
            <p>
              The demonstration orders invented owner labels by an invented
              twelve-month average of weighted open findings across buildings
              that pass a minimum threshold.
            </p>
          </article>
          <article>
            <CircleHelp aria-hidden="true" />
            <h2>What it does not mean</h2>
            <p>
              It is not a safety finding, legal conclusion, current condition
              report, beneficial-ownership determination, or statement about any
              real Berkeley landlord.
            </p>
          </article>
        </section>

        <div className="watchlist-profile-actions">
          <Link href="/methodology/watchlist">
            Read the demonstration methodology
            <ArrowRight aria-hidden="true" />
          </Link>
          <Link href="/corrections">
            Preview the correction process
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </main>
    </>
  );
}
