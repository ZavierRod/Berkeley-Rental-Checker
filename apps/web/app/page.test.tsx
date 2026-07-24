import React from "react";

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import HomePage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn()
  })
}));

afterEach(cleanup);

describe("fictional report prototype", () => {
  it("labels the demo and separates critical evidence states", () => {
    render(<HomePage />);

    expect(
      screen.getByText(
        /every address, person, record, and review below is invented/i
      )
    ).toBeTruthy();
    expect(screen.getAllByText("Official record").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Tenant report").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Owner response").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Platform summary").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Possible match").length).toBeGreaterThan(0);
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText("Resolved")).toBeTruthy();
    expect(screen.getByText("Status unknown")).toBeTruthy();
    expect(screen.getByText("Correction under review")).toBeTruthy();
  });

  it("changes only unit-scoped facts when the unit switches", async () => {
    const user = userEvent.setup();
    render(<HomePage />);

    expect(screen.getByText("2 bedrooms")).toBeTruthy();
    expect(screen.getByText("Covered rent coverage")).toBeTruthy();
    const buildingRecord = screen.getByText(
      "Exterior stair inspection follow-up"
    );

    await user.click(screen.getByRole("button", { name: "Unit 3B" }));

    expect(screen.getByText("Studio")).toBeTruthy();
    expect(screen.getByText("Unclear rent coverage")).toBeTruthy();
    expect(screen.queryByText("2 bedrooms")).toBeNull();
    expect(screen.getByText("Exterior stair inspection follow-up")).toBe(
      buildingRecord
    );
  });
});
