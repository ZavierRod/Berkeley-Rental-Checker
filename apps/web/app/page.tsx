import {
  ArrowRight,
  Building2,
  Database,
  FileSearch,
  ListOrdered,
  MapPinned,
  Scale,
  ShieldAlert
} from "lucide-react";
import Link from "next/link";
import React from "react";

import {
  fictionalWatchlistLandlords,
  fictionalWatchlistOverview
} from "./watchlist/fictional-watchlist-data";
import { WatchlistHeader } from "./watchlist/watchlist-header";

export default function HomePage() {
  const leaders = fictionalWatchlistLandlords.slice(0, 3);

  return (
    <>
      <WatchlistHeader />
      <main>
        <section className="watchlist-home-hero">
          <div className="watchlist-home-copy">
            <p className="watchlist-kicker">
              Berkeley accountability prototype
            </p>
            <h1>
              A landlord Watchlist, built from <em>evidence.</em>
            </h1>
            <p>
              We are building a Berkeley adaptation of New York City&apos;s
              annual Landlord Watchlist: property-level findings, transparent
              calculations, and a direct path from a ranking to the records
              behind it.
            </p>
            <div className="watchlist-home-actions">
              <Link href="/watchlist">
                Explore the fictional ranking
                <ArrowRight aria-hidden="true" />
              </Link>
              <Link href="/methodology/watchlist">See how it would work</Link>
            </div>
            <aside>
              <ShieldAlert aria-hidden="true" />
              <span>
                <strong>This edition is entirely fictional.</strong> Real names
                stay private until official data, field definitions, and
                publication safeguards pass review.
              </span>
            </aside>
          </div>
          <div className="watchlist-edition-card">
            <p>{fictionalWatchlistOverview.edition}</p>
            <strong>{fictionalWatchlistOverview.landlords}</strong>
            <span>invented landlords</span>
            <div>
              <small>Measurement window</small>
              <b>{fictionalWatchlistOverview.measurementPeriod}</b>
            </div>
            <div>
              <small>Status</small>
              <b>Interface and methodology test</b>
            </div>
          </div>
        </section>

        <section className="watchlist-overview-band" aria-labelledby="overview">
          <div className="watchlist-section-heading">
            <p className="watchlist-kicker">Preview at a glance</p>
            <h2 id="overview">What this fictional edition contains</h2>
          </div>
          <dl>
            <div>
              <dt>Ranked landlords</dt>
              <dd>{fictionalWatchlistOverview.landlords}</dd>
            </div>
            <div>
              <dt>Qualifying buildings</dt>
              <dd>{fictionalWatchlistOverview.buildings}</dd>
            </div>
            <div>
              <dt>Represented units</dt>
              <dd>{fictionalWatchlistOverview.units}</dd>
            </div>
            <div>
              <dt>Average open findings</dt>
              <dd>{fictionalWatchlistOverview.averageOpenFindings}</dd>
            </div>
          </dl>
          <p>
            Every number above is invented to test the experience. Missing real
            data never counts as a favorable result.
          </p>
        </section>

        <section className="watchlist-leaders-section">
          <div className="watchlist-section-heading watchlist-section-heading--row">
            <div>
              <p className="watchlist-kicker">Ranking preview</p>
              <h2>How the annual list reads</h2>
            </div>
            <Link href="/watchlist">
              View all fictional landlords
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="watchlist-leader-list">
            {leaders.map((landlord) => (
              <article key={landlord.id}>
                <span className="watchlist-rank">
                  {String(landlord.rank).padStart(2, "0")}
                </span>
                <div>
                  <p>{landlord.sourceLabel}</p>
                  <h3>
                    <Link href={`/watchlist/landlord/${landlord.id}`}>
                      {landlord.name}
                    </Link>
                  </h3>
                  <span>
                    {landlord.neighborhoods.join(" · ")} · invented portfolio
                  </span>
                </div>
                <dl>
                  <div>
                    <dt>Buildings</dt>
                    <dd>{landlord.qualifyingBuildings}</dd>
                  </div>
                  <div>
                    <dt>Units</dt>
                    <dd>{landlord.representedUnits}</dd>
                  </div>
                  <div>
                    <dt>12-month average open findings</dt>
                    <dd>{landlord.averageOpenFindings.toFixed(1)}</dd>
                  </div>
                </dl>
                <Link
                  aria-label={`Open fictional profile for ${landlord.name}`}
                  href={`/watchlist/landlord/${landlord.id}`}
                >
                  <ArrowRight aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="watchlist-pipeline-section">
          <div className="watchlist-section-heading">
            <p className="watchlist-kicker">From source to public claim</p>
            <h2>Nothing reaches the ranking without a trail</h2>
            <p>
              The product is being built in layers so a reader can move from a
              headline number back to the property, official finding, status
              history, and source.
            </p>
          </div>
          <ol>
            <li>
              <Database aria-hidden="true" />
              <span>1</span>
              <h3>Build the property universe</h3>
              <p>
                Normalize Berkeley rental properties around APN without
                publishing private working records.
              </p>
            </li>
            <li>
              <FileSearch aria-hidden="true" />
              <span>2</span>
              <h3>Connect official findings</h3>
              <p>
                Join dated Housing Code findings and their correction history to
                the correct properties.
              </p>
            </li>
            <li>
              <Scale aria-hidden="true" />
              <span>3</span>
              <h3>Review responsibility</h3>
              <p>
                Attribute only source-reported, time-appropriate relationships
                and keep uncertain matches out.
              </p>
            </li>
            <li>
              <ListOrdered aria-hidden="true" />
              <span>4</span>
              <h3>Freeze an annual edition</h3>
              <p>
                Publish a reproducible snapshot with visible formulas,
                exclusions, sources, and corrections.
              </p>
            </li>
          </ol>
        </section>

        <section className="watchlist-place-section">
          <div>
            <MapPinned aria-hidden="true" />
            <p className="watchlist-kicker">Explore by place</p>
            <h2>See how citywide results break down by neighborhood.</h2>
            <p>
              Browse fictional area summaries or use the accessible schematic
              map to move from place to building to landlord evidence.
            </p>
          </div>
          <div className="watchlist-place-actions">
            <Link href="/watchlist/neighborhoods">
              Browse neighborhoods
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/watchlist/map">
              Open the fictional map
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="watchlist-building-cta">
          <Building2 aria-hidden="true" />
          <div>
            <p className="watchlist-kicker">Start with a building</p>
            <h2>See how a ranking connects to property evidence.</h2>
            <p>
              The existing rental-report experience remains the deeper research
              layer beneath the Watchlist.
            </p>
          </div>
          <Link href="/research-demo">
            Open the fictional property report
            <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      </main>
    </>
  );
}
