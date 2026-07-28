import { ArrowLeft, ArrowUpRight, Building2 } from "lucide-react";
import Link from "next/link";
import React from "react";

import { fictionalWatchlistBuildings } from "../fictional-watchlist-data";
import { WatchlistHeader } from "../watchlist-header";

export default function WatchlistBuildingsPage() {
  return (
    <>
      <WatchlistHeader />
      <main className="watchlist-page-shell">
        <Link className="watchlist-back-link" href="/watchlist">
          <ArrowLeft aria-hidden="true" />
          Landlord ranking
        </Link>
        <header className="watchlist-page-heading">
          <div>
            <p className="watchlist-kicker">Fictional qualifying buildings</p>
            <h1>Buildings in the demonstration</h1>
          </div>
          <p>
            A building appears here only to exercise the future evidence flow:
            annual ranking → landlord → building → source-backed property
            report.
          </p>
        </header>

        <div className="watchlist-building-grid">
          {fictionalWatchlistBuildings.map((building) => (
            <article key={building.id}>
              <div className="watchlist-building-icon">
                <Building2 aria-hidden="true" />
              </div>
              <p>
                <Link
                  href={`/watchlist/neighborhoods/${building.neighborhood
                    .toLowerCase()
                    .replaceAll(" ", "-")}`}
                >
                  {building.neighborhood}
                </Link>
              </p>
              <h2>{building.address}</h2>
              <dl>
                <div>
                  <dt>Represented units</dt>
                  <dd>{building.units}</dd>
                </div>
                <div>
                  <dt>Average open findings</dt>
                  <dd>{building.averageOpenFindings.toFixed(1)}</dd>
                </div>
                <div>
                  <dt>Immediately serious</dt>
                  <dd>{building.immediatelySeriousFindings}</dd>
                </div>
              </dl>
              {building.landlord ? (
                <Link href={`/watchlist/landlord/${building.landlord.id}`}>
                  {building.landlord.name}
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              ) : null}
              <small>Invented address and records</small>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
