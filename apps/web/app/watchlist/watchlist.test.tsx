import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";

import WatchlistMethodologyPage from "../methodology/watchlist/page";
import {
  fictionalWatchlistBuildings,
  fictionalWatchlistLandlords
} from "./fictional-watchlist-data";
import WatchlistPage from "./page";

afterEach(cleanup);

describe("fictional Watchlist experience", () => {
  it("keeps every fixture conspicuously fictional by construction", () => {
    for (const landlord of fictionalWatchlistLandlords) {
      expect(landlord.name).toMatch(/demo|sample|fictional|test/i);
    }
    for (const building of fictionalWatchlistBuildings) {
      expect(building.address).toMatch(
        /demo|sample|fictional|test|example|placeholder|prototype|invented|mockup/i
      );
    }
  });

  it("labels the ranked table as invented and explains the real-data blocker", () => {
    render(<WatchlistPage />);

    expect(
      screen.getByText(
        /every landlord, address, finding, and ranking is invented/i
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Berkeley has not supplied or approved the Housing Code/i
      )
    ).toBeTruthy();
    expect(
      screen.getByRole("table", {
        name: /fictional Berkeley landlord Watchlist preview/i
      })
    ).toBeTruthy();
  });

  it("filters fictional landlords by name and neighborhood", async () => {
    const user = userEvent.setup();
    render(<WatchlistPage />);

    const search = screen.getByRole("searchbox", {
      name: /find a fictional landlord/i
    });
    await user.type(search, "Campanile");
    expect(screen.getByText("Campanile Sample Properties")).toBeTruthy();
    expect(screen.queryByText("Telegraph Demo Holdings")).toBeNull();

    await user.clear(search);
    await user.selectOptions(
      screen.getByRole("combobox", { name: /neighborhood/i }),
      "North Berkeley"
    );
    expect(screen.getByText("North Shattuck Fictional Homes")).toBeTruthy();
    expect(screen.queryByText("Campanile Sample Properties")).toBeNull();
  });

  it("documents an illustrative workflow without declaring final weights", () => {
    render(<WatchlistMethodologyPage />);

    expect(
      screen.getByRole("heading", {
        name: /how a Berkeley Watchlist could be calculated/i
      })
    ).toBeTruthy();
    expect(screen.getByText(/no real landlord is scored/i)).toBeTruthy();
    expect(
      screen.getByText(
        /actual seriousness weights and eligibility thresholds remain undecided/i
      )
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /visit the NYC reference site/i })
    ).toHaveAttribute("href", "https://www.landlordwatchlist.com/");
  });
});
