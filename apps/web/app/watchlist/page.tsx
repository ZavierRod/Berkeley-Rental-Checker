import { ArrowLeft, Info } from "lucide-react";
import Link from "next/link";
import React from "react";

import { fictionalWatchlistLandlords } from "./fictional-watchlist-data";
import { WatchlistHeader } from "./watchlist-header";
import { WatchlistTable } from "./watchlist-table";

export default function WatchlistPage() {
  return (
    <>
      <WatchlistHeader />
      <main className="watchlist-page-shell">
        <Link className="watchlist-back-link" href="/">
          <ArrowLeft aria-hidden="true" />
          Preview overview
        </Link>
        <header className="watchlist-page-heading">
          <div>
            <p className="watchlist-kicker">Fictional 2026 preview</p>
            <h1>Landlord ranking demonstration</h1>
          </div>
          <p>
            This table mirrors the shape of New York City&apos;s annual
            Watchlist while testing Berkeley-specific labels, filters, and
            evidence links. No real person or property appears here.
          </p>
        </header>
        <aside className="watchlist-notice">
          <Info aria-hidden="true" />
          <p>
            <strong>Demonstration only.</strong> The figures below are invented
            interface fixtures. Berkeley has not supplied or approved the
            Housing Code dataset needed to calculate a real ranking.
          </p>
        </aside>
        <WatchlistTable landlords={fictionalWatchlistLandlords} />
      </main>
    </>
  );
}
