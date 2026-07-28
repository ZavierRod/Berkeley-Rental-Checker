"use client";

import Link from "next/link";
import React, { useMemo, useState } from "react";

import type {
  FictionalWatchlistBuildingWithLandlord,
  FictionalWatchlistNeighborhood
} from "./fictional-watchlist-data";

export function WatchlistMap({
  buildings,
  neighborhoods
}: {
  buildings: FictionalWatchlistBuildingWithLandlord[];
  neighborhoods: FictionalWatchlistNeighborhood[];
}) {
  const [neighborhoodId, setNeighborhoodId] = useState("all");
  const [selectedBuildingId, setSelectedBuildingId] = useState(
    buildings[0]?.id ?? ""
  );
  const neighborhoodById = useMemo(
    () =>
      new Map(
        neighborhoods.map((neighborhood) => [
          neighborhood.id,
          neighborhood.name
        ])
      ),
    [neighborhoods]
  );
  const filteredBuildings = useMemo(() => {
    const selectedNeighborhood = neighborhoodById.get(neighborhoodId);
    if (!selectedNeighborhood) return buildings;
    return buildings.filter(
      (building) => building.neighborhood === selectedNeighborhood
    );
  }, [buildings, neighborhoodById, neighborhoodId]);
  const selectedBuilding =
    filteredBuildings.find((building) => building.id === selectedBuildingId) ??
    filteredBuildings[0];

  return (
    <section className="watchlist-map-experience" aria-labelledby="map-title">
      <div className="watchlist-map-toolbar">
        <div>
          <p className="watchlist-kicker">Explore the fictional geography</p>
          <h2 id="map-title">Building map and equivalent list</h2>
        </div>
        <label>
          <span>Filter map by neighborhood</span>
          <select
            onChange={(event) => setNeighborhoodId(event.target.value)}
            value={neighborhoodId}
          >
            <option value="all">All neighborhoods</option>
            {neighborhoods.map((neighborhood) => (
              <option key={neighborhood.id} value={neighborhood.id}>
                {neighborhood.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="watchlist-map-safety-note">
        <p>
          <strong>Schematic demonstration—not a street map.</strong> Marker
          positions, addresses, and results are invented and do not identify
          real Berkeley parcels.
        </p>
      </div>

      <div className="watchlist-map-layout">
        <div>
          <div
            className="watchlist-map-canvas"
            aria-label="Schematic map containing selectable fictional building markers"
          >
            <span className="watchlist-map-direction watchlist-map-direction--north">
              North
            </span>
            <span className="watchlist-map-direction watchlist-map-direction--west">
              West / Bay
            </span>
            <span className="watchlist-map-direction watchlist-map-direction--east">
              East / Hills
            </span>
            <div className="watchlist-map-water" aria-hidden="true" />
            <div className="watchlist-map-campus" aria-hidden="true">
              Campus reference
            </div>
            {filteredBuildings.map((building, index) => (
              <button
                aria-label={`Show invented building ${building.address} in ${building.neighborhood}`}
                aria-pressed={selectedBuilding?.id === building.id}
                className="watchlist-map-marker"
                key={building.id}
                onClick={() => setSelectedBuildingId(building.id)}
                style={{
                  left: `${building.mapPosition.x}%`,
                  top: `${building.mapPosition.y}%`
                }}
                type="button"
              >
                <span aria-hidden="true">{index + 1}</span>
              </button>
            ))}
          </div>

          {selectedBuilding ? (
            <article
              className="watchlist-map-selection"
              aria-live="polite"
              aria-label="Selected fictional building"
            >
              <div>
                <p>{selectedBuilding.neighborhood} · invented location</p>
                <h3>{selectedBuilding.address}</h3>
                <span>
                  {selectedBuilding.units} represented units ·{" "}
                  {selectedBuilding.averageOpenFindings.toFixed(1)} average open
                  findings
                </span>
              </div>
              {selectedBuilding.landlord ? (
                <Link
                  href={`/watchlist/landlord/${selectedBuilding.landlord.id}`}
                >
                  {selectedBuilding.landlord.name}
                </Link>
              ) : null}
            </article>
          ) : null}
        </div>

        <section
          className="watchlist-map-list"
          aria-labelledby="map-list-title"
        >
          <div>
            <div>
              <p className="watchlist-kicker">Accessible map alternative</p>
              <h3 id="map-list-title">
                {filteredBuildings.length} fictional building
                {filteredBuildings.length === 1 ? "" : "s"}
              </h3>
            </div>
          </div>
          <ol>
            {filteredBuildings.map((building, index) => (
              <li key={building.id}>
                <button
                  aria-pressed={selectedBuilding?.id === building.id}
                  onClick={() => setSelectedBuildingId(building.id)}
                  type="button"
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{building.address}</strong>
                  <small>
                    {building.neighborhood} ·{" "}
                    {building.averageOpenFindings.toFixed(1)} average open
                  </small>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  );
}
