import { ArrowLeft, MapPinned } from "lucide-react";
import Link from "next/link";
import React from "react";

import {
  fictionalWatchlistBuildings,
  fictionalWatchlistNeighborhoods
} from "../fictional-watchlist-data";
import { WatchlistHeader } from "../watchlist-header";
import { WatchlistMap } from "../watchlist-map";

export default function WatchlistMapPage() {
  return (
    <>
      <WatchlistHeader />
      <main className="watchlist-page-shell">
        <Link className="watchlist-back-link" href="/watchlist/neighborhoods">
          <ArrowLeft aria-hidden="true" />
          Neighborhood directory
        </Link>
        <header className="watchlist-page-heading">
          <div>
            <p className="watchlist-kicker">Fictional location explorer</p>
            <h1>A map that never outruns the evidence</h1>
          </div>
          <p>
            Explore invented buildings spatially, then use the complete list to
            reach the same information without relying on color, pointer
            precision, or map controls.
          </p>
        </header>
        <aside className="watchlist-notice">
          <MapPinned aria-hidden="true" />
          <p>
            <strong>No real locations appear here.</strong> This schematic tests
            map interaction and accessibility while the official property
            universe remains under review.
          </p>
        </aside>
        <WatchlistMap
          buildings={fictionalWatchlistBuildings}
          neighborhoods={fictionalWatchlistNeighborhoods}
        />
      </main>
    </>
  );
}
