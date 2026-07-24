import React from "react";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { demoDataNotice, type PublicProperty } from "@repo/types";

import { PropertyReport } from "./property-report";

const propertyId = "10000000-0000-4000-8000-000000000001";
const unit2AId = "30000000-0000-4000-8000-000000000001";
const unit3BId = "30000000-0000-4000-8000-000000000002";
const fictionalSource = {
  name: "Fictional Berkeley Records Lab — not an agency",
  staleAfterHours: 336,
  url: "https://official-records.invalid/demo"
};

const property: PublicProperty = {
  address: {
    city: "Berkeley",
    display: "2400 Demo Lane, Berkeley, CA 94704",
    postalCode: "94704",
    state: "CA"
  },
  aliases: [],
  demoData: true as const,
  demoNotice: demoDataNotice,
  id: propertyId,
  isFictional: true as const,
  neighborhood: "Fictional Southside",
  officialRecords: [
    {
      description: "Synthetic active record.",
      externalId: "ACTIVE-1",
      id: "60000000-0000-4000-8000-000000000001",
      isFictional: true,
      openedAt: "2026-06-10T00:00:00.000Z",
      parserVersion: "fixture-1",
      rawReference: "fixture://active",
      resolvedAt: null,
      retrievedAt: "2026-07-22T18:00:00.000Z",
      scope: { propertyId, type: "PROPERTY", unitId: null },
      severity: "MEDIUM",
      source: fictionalSource,
      status: "ACTIVE",
      title: "Synthetic active follow-up"
    },
    {
      description: "Synthetic resolved record.",
      externalId: "RESOLVED-1",
      id: "60000000-0000-4000-8000-000000000002",
      isFictional: true,
      openedAt: "2025-11-02T00:00:00.000Z",
      parserVersion: "fixture-1",
      rawReference: "fixture://resolved",
      resolvedAt: "2025-12-14T00:00:00.000Z",
      retrievedAt: "2026-07-22T18:00:00.000Z",
      scope: { propertyId, type: "UNIT", unitId: unit2AId },
      severity: "LOW",
      source: fictionalSource,
      status: "RESOLVED",
      title: "Synthetic resolved follow-up"
    },
    {
      description: "Synthetic record with unknown status and dates.",
      externalId: "UNKNOWN-1",
      id: "60000000-0000-4000-8000-000000000003",
      isFictional: true,
      openedAt: null,
      parserVersion: "fixture-1",
      rawReference: null,
      resolvedAt: null,
      retrievedAt: "2026-07-22T18:00:00.000Z",
      scope: { propertyId, type: "UNIT", unitId: unit3BId },
      severity: "UNKNOWN",
      source: fictionalSource,
      status: "UNKNOWN",
      title: "Synthetic unknown follow-up"
    }
  ],
  parcelNumber: "DEMO2400001",
  propertyType: "Fictional apartment building",
  scope: { propertyId, type: "PROPERTY" as const },
  sourceReviewedAt: "2026-07-23T12:00:00.000Z",
  unitCount: 2,
  units: [
    {
      bathroomCount: 1,
      bedroomCount: 2,
      id: unit2AId,
      isFictional: true as const,
      label: "Unit 2A",
      rentRecord: {
        apparentRentCeiling: { state: "REPORTED", value: 2485.5 },
        coverage: "FULLY_COVERED",
        coverageDetail: "Fictional fully covered fixture.",
        currentRent: { state: "BLANK", value: null },
        externalId: "RENT-2A",
        id: "70000000-0000-4000-8000-000000000001",
        initialRent: { state: "REPORTED", value: 2350 },
        isFictional: true,
        parserVersion: "fixture-1",
        rawReference: "fixture://rent-2a",
        retrievedAt: "2026-07-22T18:00:00.000Z",
        source: {
          ...fictionalSource,
          name: "Fictional Rent Registry Lab — not the Rent Board",
          staleAfterHours: 1440
        },
        tenancyStartDate: {
          state: "REPORTED",
          value: "2024-08-01T00:00:00.000Z"
        },
        unitId: unit2AId
      },
      scope: { propertyId, type: "UNIT" as const, unitId: unit2AId },
      sourceReviewedAt: "2026-07-23T12:00:00.000Z"
    },
    {
      bathroomCount: 1,
      bedroomCount: 0,
      id: unit3BId,
      isFictional: true as const,
      label: "Unit 3B",
      rentRecord: {
        apparentRentCeiling: { state: "NOT_APPLICABLE", value: null },
        coverage: "PARTIALLY_COVERED",
        coverageDetail: "Fictional partially covered fixture.",
        currentRent: { state: "REPORTED", value: 1895 },
        externalId: "RENT-3B",
        id: "70000000-0000-4000-8000-000000000002",
        initialRent: { state: "UNAVAILABLE", value: null },
        isFictional: true,
        parserVersion: "fixture-1",
        rawReference: "fixture://rent-3b",
        retrievedAt: "2026-07-22T18:00:00.000Z",
        source: {
          ...fictionalSource,
          name: "Fictional Rent Registry Lab — not the Rent Board",
          staleAfterHours: 1440
        },
        tenancyStartDate: { state: "UNKNOWN", value: null },
        unitId: unit3BId
      },
      scope: { propertyId, type: "UNIT" as const, unitId: unit3BId },
      sourceReviewedAt: "2026-07-23T12:00:00.000Z"
    }
  ],
  yearBuilt: 1964
};

function okResponse(body = property) {
  return new Response(JSON.stringify(body), { status: 200 });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("API-backed property report", () => {
  it("shows loading, then property facts and explicit empty evidence domains", async () => {
    let resolveFetch: ((response: Response) => void) | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          })
      )
    );
    render(<PropertyReport propertyId={propertyId} />);

    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
    expect(
      screen.getByText(/gathering the known property facts/i)
    ).toBeInTheDocument();

    await act(async () => {
      resolveFetch?.(okResponse());
    });

    expect(
      await screen.findByRole("heading", {
        name: "2400 Demo Lane, Berkeley, CA 94704"
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Fictional apartment building")
    ).toBeInTheDocument();
    expect(screen.getAllByText("Not yet checked")).toHaveLength(2);
    expect(
      screen.getByText(/gaps never mean there are no issues/i)
    ).toBeInTheDocument();
  });

  it("keeps unit facts isolated when switching units", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okResponse()));
    window.history.replaceState({}, "", `/property/${propertyId}`);
    render(<PropertyReport initialUnitId={unit2AId} propertyId={propertyId} />);

    await screen.findByRole("heading", {
      name: "2400 Demo Lane, Berkeley, CA 94704"
    });
    expect(screen.getByText("2 bedrooms")).toBeInTheDocument();
    expect(screen.queryByText("Studio")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Unit 3B" }));

    expect(screen.getByText("Studio")).toBeInTheDocument();
    expect(screen.queryByText("2 bedrooms")).not.toBeInTheDocument();
    expect(window.location.search).toBe(`?unitId=${unit3BId}`);
    expect(screen.getByText("1964")).toBeInTheDocument();
  });

  it("groups all official statuses and keeps resolved and unknown history visible", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okResponse()));
    render(<PropertyReport propertyId={propertyId} />);

    expect(
      await screen.findByRole("heading", { name: "Official-record demo" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Active" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Resolved history" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Status unknown" })
    ).toBeInTheDocument();
    expect(screen.getAllByText("Synthetic resolved follow-up")).toHaveLength(2);
    expect(screen.getAllByText("Synthetic unknown follow-up")).toHaveLength(2);
    expect(screen.getAllByText("Unknown")).toHaveLength(1);
    expect(
      screen.getAllByText("Fictional Berkeley Records Lab — not an agency")
    ).toHaveLength(3);
    expect(screen.getAllByText("Jul 22, 2026").length).toBeGreaterThanOrEqual(
      3
    );
    expect(screen.getByText("Entire property")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Chronological timeline" })
    ).toBeInTheDocument();
  });

  it("keeps rent records unit-scoped and preserves blank field states", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okResponse()));
    render(<PropertyReport initialUnitId={unit2AId} propertyId={propertyId} />);

    expect(
      await screen.findByRole("heading", { name: "Fully covered" })
    ).toBeInTheDocument();
    expect(screen.getByText("$2,350.00")).toBeInTheDocument();
    expect(screen.getByText("$2,485.50")).toBeInTheDocument();
    expect(screen.getByText("Blank in source")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Unit 3B" }));

    expect(
      screen.getByRole("heading", { name: "Partially covered" })
    ).toBeInTheDocument();
    expect(screen.getByText("$1,895.00")).toBeInTheDocument();
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.getByText("Not applicable")).toBeInTheDocument();
    expect(screen.queryByText("$2,350.00")).not.toBeInTheDocument();
    expect(
      screen.getByText(/does not determine whether a unit is legally covered/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /verify with berkeley rent board/i })
    ).toHaveAttribute(
      "href",
      "https://rentboard.berkeleyca.gov/services/unit-information-lookup"
    );
  });

  it("does not borrow another unit's facts for an unknown unit", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okResponse()));
    render(
      <PropertyReport
        initialUnitId="90000000-0000-4000-8000-000000000099"
        propertyId={propertyId}
      />
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /no other unit's facts were copied/i
    );
    expect(screen.getAllByText("Unavailable").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText("2 bedrooms")).not.toBeInTheDocument();
    expect(screen.queryByText("Studio")).not.toBeInTheDocument();
  });

  it("renders API nulls as unavailable rather than conclusions", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        okResponse({
          ...property,
          neighborhood: null,
          parcelNumber: null,
          propertyType: null,
          sourceReviewedAt: null,
          unitCount: null,
          units: [],
          yearBuilt: null
        })
      )
    );
    render(<PropertyReport propertyId={propertyId} />);

    await screen.findByRole("heading", {
      name: "2400 Demo Lane, Berkeley, CA 94704"
    });
    expect(screen.getAllByText("Unavailable").length).toBeGreaterThan(4);
    expect(screen.getAllByText(/not yet reviewed/i)).toHaveLength(2);
    expect(screen.queryByText(/no issues found/i)).not.toBeInTheDocument();
  });

  it("distinguishes a not-found report from an API failure", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("missing", { status: 404 }))
      .mockResolvedValueOnce(new Response("down", { status: 503 }))
      .mockResolvedValueOnce(okResponse());
    vi.stubGlobal("fetch", fetchMock);

    const first = render(<PropertyReport propertyId={propertyId} />);
    expect(
      await screen.findByRole("heading", {
        name: "This report is not available."
      })
    ).toBeInTheDocument();
    first.unmount();

    render(<PropertyReport propertyId={propertyId} />);
    expect(
      await screen.findByRole("heading", {
        name: "We could not load this report."
      })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));

    await waitFor(() =>
      expect(
        screen.getByRole("heading", {
          name: "2400 Demo Lane, Berkeley, CA 94704"
        })
      ).toBeInTheDocument()
    );
  });
});
