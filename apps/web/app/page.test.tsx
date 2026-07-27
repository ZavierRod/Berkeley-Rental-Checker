import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it } from "vitest";

import HomePage from "./page";

afterEach(cleanup);

describe("fictional Watchlist-first landing page", () => {
  it("makes the fictional status and publication boundary unmistakable", () => {
    render(<HomePage />);

    expect(
      screen.getByText(
        /every landlord, address, finding, and ranking is invented/i
      )
    ).toBeTruthy();
    expect(
      screen.getByText(/this edition is entirely fictional/i)
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: /a landlord watchlist, built from evidence/i
      })
    ).toBeTruthy();
    expect(
      screen.getByText(/real names stay private until official data/i)
    ).toBeTruthy();
  });

  it("connects the ranking preview to methodology and property research", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("link", { name: /explore the fictional ranking/i })
    ).toHaveAttribute("href", "/watchlist");
    expect(
      screen.getByRole("link", { name: /see how it would work/i })
    ).toHaveAttribute("href", "/methodology/watchlist");
    expect(
      screen.getByRole("link", {
        name: /open the fictional property report/i
      })
    ).toHaveAttribute("href", "/research-demo");
    expect(screen.getByText("Telegraph Demo Holdings")).toBeTruthy();
  });
});
