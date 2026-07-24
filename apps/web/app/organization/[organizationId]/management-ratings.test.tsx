import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ManagementRatings } from "./management-ratings";

const dimensions = [
  "MAINTENANCE_RESPONSIVENESS",
  "COMMUNICATION",
  "PROFESSIONALISM",
  "PRIVACY_AND_ENTRY_NOTICE",
  "LEASE_CLARITY",
  "DEPOSIT_HANDLING",
  "RENT_AND_FEE_PRACTICES",
  "OVERALL_MANAGEMENT_EXPERIENCE"
];

function aggregate(limitedData: boolean) {
  return {
    dateRange: { from: 2024, to: 2026 },
    dimensions: dimensions.map((dimension) => ({
      average: limitedData ? null : 4,
      dimension,
      distribution: limitedData
        ? null
        : { "1": 0, "2": 0, "3": 1, "4": 1, "5": 1 }
    })),
    eligibleReviewCount: limitedData ? 2 : 3,
    excludedRelationshipReviewCount: 1,
    limitedData,
    methodology: {
      minimumSample: 3,
      relationshipRule:
        "CONFIRMED relationship overlapping the approximate tenancy",
      verificationRule:
        "Accepted tenancy verification and published moderation decision"
    },
    mostRecentPublishedAt: "2026-07-23T12:00:00.000Z",
    organizationId: "90000000-0000-4000-8000-000000000003",
    propertyCoverageCount: 2,
    underlyingReviews: []
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("management rating transparency", () => {
  it("suppresses averages and distributions below the sample minimum", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      return new Response(
        JSON.stringify(
          url.endsWith("/ratings") ? aggregate(true) : { reviews: [] }
        ),
        { status: 200 }
      );
    });
    render(
      <ManagementRatings organizationId="90000000-0000-4000-8000-000000000003" />
    );
    expect(await screen.findByText("Limited data")).toBeInTheDocument();
    expect(screen.getByText(/suppressed until at least 3/)).toBeInTheDocument();
    expect(screen.queryByText("4 of 5")).not.toBeInTheDocument();
  });

  it("shows dimension distributions and context without a combined score", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      return new Response(
        JSON.stringify(
          url.endsWith("/ratings") ? aggregate(false) : { reviews: [] }
        ),
        { status: 200 }
      );
    });
    render(
      <ManagementRatings organizationId="90000000-0000-4000-8000-000000000003" />
    );
    expect(
      await screen.findByRole("heading", {
        name: "maintenance responsiveness"
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText("4 of 5")).toHaveLength(8);
    expect(screen.getAllByText(/Distribution 1→5/)).toHaveLength(8);
    expect(
      screen.getByText(/There is no combined landlord score/)
    ).toBeInTheDocument();
  });
});
