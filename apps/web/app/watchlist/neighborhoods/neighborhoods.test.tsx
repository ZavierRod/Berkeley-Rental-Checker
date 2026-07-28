import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  fictionalWatchlistBuildings,
  fictionalWatchlistNeighborhoods
} from "../fictional-watchlist-data";
import FictionalNeighborhoodPage from "./[neighborhoodId]/page";
import WatchlistNeighborhoodsPage from "./page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("not found");
  })
}));

afterEach(cleanup);

describe("fictional neighborhood experience", () => {
  it("derives complete neighborhood summaries from the fictional buildings", () => {
    const summarizedBuildingIds = fictionalWatchlistNeighborhoods.flatMap(
      (neighborhood) => neighborhood.buildings.map((building) => building.id)
    );

    expect(summarizedBuildingIds).toHaveLength(
      fictionalWatchlistBuildings.length
    );
    expect(new Set(summarizedBuildingIds).size).toBe(
      fictionalWatchlistBuildings.length
    );
    expect(
      fictionalWatchlistBuildings.every(
        (building) =>
          building.mapPosition.x > 0 &&
          building.mapPosition.x < 100 &&
          building.mapPosition.y > 0 &&
          building.mapPosition.y < 100
      )
    ).toBe(true);
  });

  it("offers every fictional area and an explicit map path", () => {
    render(<WatchlistNeighborhoodsPage />);

    expect(
      screen.getByRole("heading", { name: /read the Watchlist by area/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /open the fictional map/i })
    ).toHaveAttribute("href", "/watchlist/map");
    expect(
      screen.getByRole("link", {
        name: /explore invented Southside results/i
      })
    ).toHaveAttribute("href", "/watchlist/neighborhoods/southside");
  });

  it("connects an area summary to its buildings and landlord profiles", async () => {
    const page = await FictionalNeighborhoodPage({
      params: Promise.resolve({ neighborhoodId: "southside" })
    });
    render(page);

    expect(
      screen.getByRole("heading", { name: "Southside", level: 1 })
    ).toBeTruthy();
    expect(screen.getByText("100 Demo Way")).toBeTruthy();
    expect(
      screen.getAllByRole("link", { name: "Telegraph Demo Holdings" })[0]
    ).toHaveAttribute("href", "/watchlist/landlord/telegraph-demo-holdings");
    expect(
      screen.getByText(/every marker, address, landlord, finding, and total/i)
    ).toBeTruthy();
  });
});
