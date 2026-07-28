import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";

import WatchlistMapPage from "./page";

afterEach(cleanup);

describe("fictional Watchlist map", () => {
  it("pairs selectable markers with a complete accessible list", async () => {
    const user = userEvent.setup();
    render(<WatchlistMapPage />);

    expect(
      screen.getByRole("heading", {
        name: /a map that never outruns the evidence/i
      })
    ).toBeTruthy();
    expect(
      screen.getByText(/marker positions, addresses, and results are invented/i)
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "20 fictional buildings" })
    ).toBeTruthy();

    await user.click(
      screen.getByRole("button", {
        name: /show invented building 2200 Sample Street/i
      })
    );
    expect(
      screen.getByRole("article", { name: /selected fictional building/i })
    ).toHaveTextContent("2200 Sample Street");

    await user.selectOptions(
      screen.getByRole("combobox", {
        name: /filter map by neighborhood/i
      }),
      "southside"
    );
    expect(
      screen.getByRole("heading", { name: "3 fictional buildings" })
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: /show invented building 2200 Sample Street/i
      })
    ).toBeNull();
    expect(
      screen.getByRole("button", {
        name: /show invented building 100 Demo Way/i
      })
    ).toBeTruthy();
  });
});
