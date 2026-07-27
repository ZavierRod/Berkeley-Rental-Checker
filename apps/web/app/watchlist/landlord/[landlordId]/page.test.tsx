import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import FictionalLandlordPage from "./page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("not found");
  })
}));

describe("fictional landlord detail", () => {
  it("shows traceable building metrics with explicit non-claims", async () => {
    const page = await FictionalLandlordPage({
      params: Promise.resolve({ landlordId: "telegraph-demo-holdings" })
    });
    render(page);

    expect(
      screen.getByRole("heading", { name: "Telegraph Demo Holdings" })
    ).toBeTruthy();
    expect(screen.getByText("100 Demo Way")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /what it does not mean/i })
    ).toBeTruthy();
    expect(
      screen.getByText(/not a safety finding, legal conclusion/i)
    ).toBeTruthy();
  });
});
