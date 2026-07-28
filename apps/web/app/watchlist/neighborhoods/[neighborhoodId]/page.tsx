import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarRange,
  MapPinned,
  UsersRound
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import React from "react";

import {
  fictionalWatchlistNeighborhoods,
  getFictionalWatchlistNeighborhood
} from "../../fictional-watchlist-data";
import { WatchlistHeader } from "../../watchlist-header";

export function generateStaticParams() {
  return fictionalWatchlistNeighborhoods.map((neighborhood) => ({
    neighborhoodId: neighborhood.id
  }));
}

export default async function FictionalNeighborhoodPage({
  params
}: {
  params: Promise<{ neighborhoodId: string }>;
}) {
  const { neighborhoodId } = await params;
  const neighborhood = getFictionalWatchlistNeighborhood(neighborhoodId);
  if (!neighborhood) notFound();

  return (
    <>
      <WatchlistHeader />
      <main className="watchlist-page-shell">
        <Link className="watchlist-back-link" href="/watchlist/neighborhoods">
          <ArrowLeft aria-hidden="true" />
          All fictional neighborhoods
        </Link>

        <header className="watchlist-neighborhood-hero">
          <div>
            <p className="watchlist-kicker">Fictional area profile</p>
            <h1>{neighborhood.name}</h1>
            <p>{neighborhood.description}</p>
          </div>
          <aside>
            <MapPinned aria-hidden="true" />
            <p>
              The area label is familiar, but every marker, address, landlord,
              finding, and total on this page is invented.
            </p>
          </aside>
        </header>

        <section
          className="watchlist-profile-metrics"
          aria-label={`Fictional ${neighborhood.name} summary`}
        >
          <article>
            <Building2 aria-hidden="true" />
            <span>Qualifying buildings</span>
            <strong>{neighborhood.buildings.length}</strong>
          </article>
          <article>
            <UsersRound aria-hidden="true" />
            <span>Represented landlords</span>
            <strong>{neighborhood.landlords.length}</strong>
          </article>
          <article>
            <CalendarRange aria-hidden="true" />
            <span>Average open findings</span>
            <strong>{neighborhood.averageOpenFindings.toFixed(1)}</strong>
          </article>
          <article>
            <Building2 aria-hidden="true" />
            <span>Represented units</span>
            <strong>{neighborhood.representedUnits}</strong>
          </article>
        </section>

        <section className="watchlist-profile-section">
          <div className="watchlist-section-heading">
            <p className="watchlist-kicker">Area result</p>
            <h2>Invented qualifying buildings</h2>
            <p>
              Each row preserves the path from area summary to fictional owner
              profile and building-level metrics.
            </p>
          </div>
          <div className="watchlist-profile-building-list">
            {neighborhood.buildings.map((building) => (
              <article key={building.id}>
                <div>
                  <p>Invented address</p>
                  <h3>{building.address}</h3>
                  {building.landlord ? (
                    <Link href={`/watchlist/landlord/${building.landlord.id}`}>
                      {building.landlord.name}
                    </Link>
                  ) : null}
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

        <div className="watchlist-profile-actions">
          <Link href="/watchlist/map">
            View all invented buildings on the map
            <ArrowRight aria-hidden="true" />
          </Link>
          <Link href="/watchlist">
            Return to the landlord ranking
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </main>
    </>
  );
}
