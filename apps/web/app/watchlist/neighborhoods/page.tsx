import {
  ArrowLeft,
  ArrowRight,
  Building2,
  MapPinned,
  UsersRound
} from "lucide-react";
import Link from "next/link";
import React from "react";

import { fictionalWatchlistNeighborhoods } from "../fictional-watchlist-data";
import { WatchlistHeader } from "../watchlist-header";

export default function WatchlistNeighborhoodsPage() {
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
            <p className="watchlist-kicker">Fictional neighborhood directory</p>
            <h1>Read the Watchlist by area</h1>
          </div>
          <p>
            Neighborhood pages provide geographic context without turning a
            citywide rank into a claim about every home, block, or resident in
            an area.
          </p>
        </header>

        <div className="watchlist-neighborhood-actions">
          <p>
            These are familiar Berkeley area labels applied only to invented
            buildings. They are not official boundary definitions.
          </p>
          <Link href="/watchlist/map">
            <MapPinned aria-hidden="true" />
            Open the fictional map
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        <section
          className="watchlist-neighborhood-grid"
          aria-label="Fictional neighborhood summaries"
        >
          {fictionalWatchlistNeighborhoods.map((neighborhood) => (
            <article key={neighborhood.id}>
              <p className="watchlist-kicker">Area summary</p>
              <h2>
                <Link href={`/watchlist/neighborhoods/${neighborhood.id}`}>
                  {neighborhood.name}
                </Link>
              </h2>
              <p>{neighborhood.description}</p>
              <dl>
                <div>
                  <Building2 aria-hidden="true" />
                  <dt>Buildings</dt>
                  <dd>{neighborhood.buildings.length}</dd>
                </div>
                <div>
                  <UsersRound aria-hidden="true" />
                  <dt>Landlords</dt>
                  <dd>{neighborhood.landlords.length}</dd>
                </div>
                <div>
                  <dt>Represented units</dt>
                  <dd>{neighborhood.representedUnits}</dd>
                </div>
                <div>
                  <dt>Average open findings</dt>
                  <dd>{neighborhood.averageOpenFindings.toFixed(1)}</dd>
                </div>
              </dl>
              <Link href={`/watchlist/neighborhoods/${neighborhood.id}`}>
                Explore invented {neighborhood.name} results
                <ArrowRight aria-hidden="true" />
              </Link>
            </article>
          ))}
        </section>
      </main>
    </>
  );
}
