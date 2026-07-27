import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import ResearchDemoPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn()
  })
}));

afterEach(cleanup);

describe("preserved fictional property research demo", () => {
  it("labels the demo and separates critical evidence states", () => {
    render(<ResearchDemoPage />);

    expect(
      screen.getByText(
        /every address, person, record, and review below is invented/i
      )
    ).toBeTruthy();
    expect(screen.getAllByText("Official record").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Tenant report").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Owner response").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Platform summary").length).toBeGreaterThan(0);
  });

  it("changes only unit-scoped facts when the unit switches", async () => {
    const user = userEvent.setup();
    render(<ResearchDemoPage />);

    expect(screen.getByText("2 bedrooms")).toBeTruthy();
    const buildingRecord = screen.getByText(
      "Exterior stair inspection follow-up"
    );

    await user.click(screen.getByRole("button", { name: "Unit 3B" }));

    expect(screen.getByText("Studio")).toBeTruthy();
    expect(screen.queryByText("2 bedrooms")).toBeNull();
    expect(screen.getByText("Exterior stair inspection follow-up")).toBe(
      buildingRecord
    );
  });
});
