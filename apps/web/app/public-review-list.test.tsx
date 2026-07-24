import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PublicReviewList } from "./public-review-list";

const review = {
  anonymousDisplayName: "Blue Door Tenant",
  details: [
    {
      category: "MAINTENANCE",
      comment: "Management responded after the repair was reported.",
      eventOccurred: true,
      eventScope: "MANAGEMENT",
      frequency: "ONCE",
      question: "MAINTENANCE_RESPONSE",
      recurred: false,
      reportedToManagement: "REPORTED",
      resolution: "RESOLVED",
      responseSpeed: "WITHIN_WEEK"
    }
  ],
  hideUnitPublicly: true,
  id: "10000000-0000-4000-8000-000000000099",
  organization: null,
  property: {
    address: "123 Fictional Way",
    id: "10000000-0000-4000-8000-000000000001"
  },
  publicTenancyPeriod: { endYear: 2026, startYear: 2025 },
  publishedAt: "2026-07-23T12:00:00.000Z",
  ratings: [],
  scope: "BUILDING",
  tenantStatus: "FORMER",
  unit: null,
  unitType: null,
  verificationLabel: "Tenancy verified; claims moderated"
};

afterEach(() => vi.restoreAllMocks());

describe("public verified review list", () => {
  it("shows anonymous, coarsened review context and reporting", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ reviews: [review] }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ received: true }), { status: 201 })
      );
    render(<PublicReviewList endpoint="/api/properties/example/reviews" />);
    expect(await screen.findByText("Blue Door Tenant")).toBeInTheDocument();
    expect(screen.getByText(/2025–2026/)).toBeInTheDocument();
    expect(screen.getByText(/Hidden by reviewer/)).toBeInTheDocument();
    expect(screen.queryByText(/2025-08/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Report this review" }));
    fireEvent.change(screen.getByLabelText("Details for moderators"), {
      target: { value: "This wording needs another moderation review." }
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Send private report" })
    );
    await waitFor(() =>
      expect(
        screen.getByText("Report received for moderator review.")
      ).toBeInTheDocument()
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("uses an explicit no-review state without inferring quality", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ reviews: [] }), { status: 200 })
    );
    render(<PublicReviewList endpoint="/api/properties/example/reviews" />);
    expect(
      await screen.findByText(/Absence of reviews is not evidence/)
    ).toBeInTheDocument();
  });
});
