import {
  Building2,
  ListOrdered,
  Map,
  MapPinned,
  Microscope
} from "lucide-react";
import Link from "next/link";
import React from "react";

export function WatchlistHeader() {
  return (
    <>
      <div className="watchlist-demo-banner" role="status">
        Fictional Watchlist preview — every landlord, address, finding, and
        ranking is invented.
      </div>
      <header className="watchlist-header">
        <Link
          className="watchlist-wordmark"
          href="/"
          aria-label="Berkeley Landlord Watchlist preview home"
        >
          <span aria-hidden="true">B</span>
          <strong>
            Berkeley
            <small>Landlord Watchlist</small>
          </strong>
        </Link>
        <nav aria-label="Watchlist navigation">
          <Link href="/watchlist">
            <ListOrdered aria-hidden="true" />
            Landlords
          </Link>
          <Link href="/watchlist/buildings">
            <Building2 aria-hidden="true" />
            Buildings
          </Link>
          <Link href="/watchlist/neighborhoods">
            <MapPinned aria-hidden="true" />
            Neighborhoods
          </Link>
          <Link href="/watchlist/map">
            <Map aria-hidden="true" />
            Map
          </Link>
          <Link href="/methodology/watchlist">
            <Microscope aria-hidden="true" />
            Methodology
          </Link>
          <Link className="watchlist-nav-action" href="/research-demo">
            Research a property
          </Link>
        </nav>
      </header>
    </>
  );
}
