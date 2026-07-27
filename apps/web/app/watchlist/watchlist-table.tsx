"use client";

import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";

import type { FictionalWatchlistLandlord } from "./fictional-watchlist-data";

export function WatchlistTable({
  landlords
}: {
  landlords: FictionalWatchlistLandlord[];
}) {
  const [query, setQuery] = useState("");
  const [neighborhood, setNeighborhood] = useState("all");
  const neighborhoods = useMemo(
    () =>
      [
        ...new Set(landlords.flatMap((landlord) => landlord.neighborhoods))
      ].sort(),
    [landlords]
  );
  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return landlords.filter(
      (landlord) =>
        (normalizedQuery.length === 0 ||
          landlord.name.toLowerCase().includes(normalizedQuery)) &&
        (neighborhood === "all" ||
          landlord.neighborhoods.includes(neighborhood))
    );
  }, [landlords, neighborhood, query]);

  return (
    <div className="watchlist-table-shell">
      <div className="watchlist-filters">
        <label>
          <span>Find a fictional landlord</span>
          <div>
            <Search aria-hidden="true" />
            <input
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search invented names"
              type="search"
              value={query}
            />
          </div>
        </label>
        <label>
          <span>Neighborhood</span>
          <select
            onChange={(event) => setNeighborhood(event.target.value)}
            value={neighborhood}
          >
            <option value="all">All neighborhoods</option>
            {neighborhoods.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <p aria-live="polite">
          Showing {filtered.length} of {landlords.length} fictional entries
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="watchlist-empty">
          <h2>No fictional entries match</h2>
          <p>Try another invented name or neighborhood.</p>
        </div>
      ) : (
        <div className="watchlist-table-scroll">
          <table>
            <caption className="sr-only">
              Fictional Berkeley landlord Watchlist preview
            </caption>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Fictional landlord</th>
                <th scope="col">Qualifying buildings</th>
                <th scope="col">Represented units</th>
                <th scope="col">12-month average open findings</th>
                <th scope="col">
                  <span className="sr-only">Open profile</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((landlord) => (
                <tr key={landlord.id}>
                  <td>
                    <strong className="watchlist-rank">
                      {String(landlord.rank).padStart(2, "0")}
                    </strong>
                  </td>
                  <th scope="row">
                    <Link href={`/watchlist/landlord/${landlord.id}`}>
                      {landlord.name}
                    </Link>
                    <small>{landlord.sourceLabel}</small>
                  </th>
                  <td>{landlord.qualifyingBuildings}</td>
                  <td>{landlord.representedUnits}</td>
                  <td>
                    <strong>{landlord.averageOpenFindings.toFixed(1)}</strong>
                  </td>
                  <td>
                    <Link
                      aria-label={`Open fictional profile for ${landlord.name}`}
                      className="watchlist-row-link"
                      href={`/watchlist/landlord/${landlord.id}`}
                    >
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
