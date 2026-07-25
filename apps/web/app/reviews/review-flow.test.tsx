import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReviewFlow } from "./review-flow";

const propertyId = "10000000-0000-4000-8000-000000000001";
const reviewId = "70000000-0000-4000-8000-000000000001";

const property = {
  address: {
    city: "Berkeley",
    display: "2400 Demo Lane, Berkeley, CA 94704",
    postalCode: "94704",
    state: "CA"
  },
  aliases: [],
  asOf: "2026-07-23T12:00:00.000Z",
  changes: [],
  demoData: true,
  demoNotice:
    "Fictional demo data for product testing. It does not describe a real rental property.",
  historicalRenterHousing: null,
  id: propertyId,
  isFictional: true,
  neighborhood: "Fictional Southside",
  officialRecords: [],
  parcelNumber: "DEMO-2400-001",
  propertyType: "Fictional apartment building",
  relationshipGraph: {
    organizationRelationships: [],
    propertyRelationships: [
      {
        confidence: 1,
        entity: {
          displayName: "Campanile Property Services",
          entityType: "PROPERTY_MANAGER",
          id: "90000000-0000-4000-8000-000000000003",
          jurisdiction: "California",
          type: "ORGANIZATION"
        },
        id: "92000000-0000-4000-8000-000000000002",
        isCurrent: true,
        matchMethod: "MANUAL_REVIEW",
        reviewState: "CONFIRMED",
        role: "MANAGER",
        source: {
          date: "2026-07-23",
          name: "Fictional source",
          url: "https://relationships.invalid/demo"
        },
        validity: { from: "2025-01-01", to: null },
        wording: "Reviewed fictional manager relationship."
      }
    ]
  },
  scope: { propertyId, type: "PROPERTY" },
  sourceCoverage: [],
  sourceReviewedAt: "2026-07-23T12:00:00.000Z",
  unitCount: 1,
  units: [
    {
      bathroomCount: 1,
      bedroomCount: 2,
      id: "30000000-0000-4000-8000-000000000001",
      isFictional: true,
      label: "Unit 2A",
      rentRecord: null,
      scope: {
        propertyId,
        type: "UNIT",
        unitId: "30000000-0000-4000-8000-000000000001"
      },
      sourceReviewedAt: "2026-07-23T12:00:00.000Z"
    }
  ],
  yearBuilt: 1964
};

function review(
  status: "DRAFT" | "PENDING_VERIFICATION",
  revision: number,
  withDetail = true
) {
  return {
    anonymousDisplayName: "Verified tenant",
    createdAt: "2026-07-23T12:00:00.000Z",
    details: withDetail
      ? [
          {
            category: "UNIT_CONDITION",
            comment: "Fictional event context.",
            eventOccurred: true,
            eventScope: "BUILDING",
            frequency: "RECURRING",
            id: "71000000-0000-4000-8000-000000000001",
            question: "PLUMBING",
            recurred: true,
            reportedToManagement: "REPORTED",
            resolution: "PARTIALLY_RESOLVED",
            responseSpeed: "WITHIN_WEEK"
          }
        ]
      : [],
    id: reviewId,
    hideUnitPublicly: true,
    monthlyRentMaximumCents: null,
    monthlyRentMinimumCents: null,
    organization: null,
    property: {
      address: property.address.display,
      id: propertyId
    },
    revision,
    ratings: [],
    roommateCount: null,
    scope: "BUILDING",
    status,
    submittedAt:
      status === "PENDING_VERIFICATION" ? "2026-07-23T12:10:00.000Z" : null,
    tenantStatus: "FORMER",
    tenancyEndMonth: "2026-05",
    tenancyStartMonth: "2025-08",
    unit: null,
    unitType: null,
    updatedAt: "2026-07-23T12:10:00.000Z"
  };
}

function json(value: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(value), {
      headers: { "Content-Type": "application/json" },
      status
    })
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("private tenant-experience flow", () => {
  it("shows explicit scopes, contextual relationship choices, and all structured categories", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => json(property))
    );
    render(<ReviewFlow propertyId={propertyId} />);

    expect(
      await screen.findByRole("heading", {
        name: "2400 Demo Lane, Berkeley, CA 94704"
      })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("unit scope")).toBeInTheDocument();
    expect(screen.getByLabelText("building scope")).toBeChecked();
    expect(screen.getByLabelText("management scope")).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("management scope"));
    expect(
      screen.getByRole("option", {
        name: "Campanile Property Services · manager"
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/Drafts and evidence remain private/i)
    ).toBeVisible();
  });

  it("keeps context fields after an API validation failure", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => json(property))
      .mockImplementationOnce(() =>
        json(
          {
            error: {
              code: "VALIDATION_ERROR",
              issues: ["The tenancy dates need attention."],
              message: "Validation failed."
            }
          },
          400
        )
      );
    vi.stubGlobal("fetch", fetchMock);
    render(<ReviewFlow propertyId={propertyId} />);
    await screen.findByText(property.address.display);

    fireEvent.change(screen.getByLabelText("Approximate tenancy start"), {
      target: { value: "2025-08" }
    });
    fireEvent.change(screen.getByLabelText("Approximate tenancy end"), {
      target: { value: "2026-05" }
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Save context and continue" })
    );
    expect(
      await screen.findByText("The tenancy dates need attention.")
    ).toBeVisible();
    expect(screen.getByLabelText("Approximate tenancy start")).toHaveValue(
      "2025-08"
    );
    expect(screen.getByLabelText("Approximate tenancy end")).toHaveValue(
      "2026-05"
    );
  });

  it("saves each step, exposes a recovery link, and submits only to private verification", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => json(property))
      .mockImplementationOnce(() => json(review("DRAFT", 1, false), 201))
      .mockImplementationOnce(() => json(review("DRAFT", 2), 200))
      .mockImplementationOnce(() => json(review("DRAFT", 3), 200))
      .mockImplementationOnce(() =>
        json(review("PENDING_VERIFICATION", 4), 201)
      );
    vi.stubGlobal("fetch", fetchMock);
    render(<ReviewFlow propertyId={propertyId} />);
    await screen.findByText(property.address.display);

    fireEvent.change(screen.getByLabelText("Approximate tenancy start"), {
      target: { value: "2025-08" }
    });
    fireEvent.change(screen.getByLabelText("Approximate tenancy end"), {
      target: { value: "2026-05" }
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Save context and continue" })
    );
    expect(await screen.findByText(/Draft recovery link/i)).toBeVisible();
    expect(
      screen.getByRole("link", { name: new RegExp(reviewId) })
    ).toHaveAttribute("href", `/reviews/${reviewId}/edit`);

    expect(
      screen.getByLabelText("Choose a structured topic")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Unexpected charges" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Listing accuracy" })
    ).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Noise" })).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Save experience and continue" })
    );
    expect(
      await screen.findByRole("heading", { name: "Review your private draft" })
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Submit privately for verification"
      })
    );
    expect(
      await screen.findByText(
        /Submitted privately.*not published.*awaits tenancy verification/i
      )
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Optional tenancy proof" })
    ).toBeVisible();
    expect(screen.getByText(/Redact names, signatures/i)).toBeVisible();
    expect(screen.queryByText(/publish now/i)).not.toBeInTheDocument();
  });

  it("recovers an existing private draft by ID", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => json(review("DRAFT", 5)))
      .mockImplementationOnce(() => json(property));
    vi.stubGlobal("fetch", fetchMock);
    render(<ReviewFlow reviewId={reviewId} />);

    await waitFor(() =>
      expect(screen.getByLabelText("Approximate tenancy start")).toHaveValue(
        "2025-08"
      )
    );
    expect(screen.getByLabelText("Approximate tenancy end")).toHaveValue(
      "2026-05"
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      `${apiOriginForTest()}/api/reviews/${reviewId}`,
      { credentials: "include" }
    );
  });
});

function apiOriginForTest() {
  return (
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
    "http://localhost:3001"
  );
}
