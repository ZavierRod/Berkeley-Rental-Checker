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

import {
  demoDataNotice,
  pilotDataNotice,
  type PublicProperty
} from "@repo/types";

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
  asOf: "2026-07-23T12:00:00.000Z",
  changes: [
    {
      after: null,
      before: { status: "RESOLVED" },
      changeType: "REMOVED",
      currentIngestionRunId: "50000000-0000-4000-8000-000000000001",
      entityType: "FICTIONAL_RECORD",
      externalId: "REMOVED-1",
      id: "82000000-0000-4000-8000-000000000001",
      observedAt: "2026-07-22T20:00:00.000Z",
      parserVersion: "fixture-1",
      previousIngestionRunId: "50000000-0000-4000-8000-000000000003",
      scope: { propertyId, type: "PROPERTY" },
      source: {
        name: "Fictional change source",
        url: "https://changes.invalid/removed"
      },
      summary: "A prior fictional record was removed."
    },
    {
      after: { amount: 2485.5 },
      before: { amount: 2475 },
      changeType: "CORRECTED",
      currentIngestionRunId: null,
      entityType: "FICTIONAL_RECORD",
      externalId: "CORRECTED-1",
      id: "82000000-0000-4000-8000-000000000002",
      observedAt: "2026-07-22T19:00:00.000Z",
      parserVersion: "fixture-1",
      previousIngestionRunId: "50000000-0000-4000-8000-000000000003",
      scope: { propertyId, type: "UNIT", unitId: unit2AId },
      source: {
        name: "Fictional correction source",
        url: "https://changes.invalid/corrected"
      },
      summary: "A fictional amount was corrected."
    }
  ],
  demoData: true as const,
  demoNotice: demoDataNotice,
  historicalRenterHousing: null,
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
  relationshipGraph: {
    organizationRelationships: [
      {
        childOrganizationId: "90000000-0000-4000-8000-000000000001",
        confidence: 0.88,
        id: "93000000-0000-4000-8000-000000000001",
        isCurrent: true,
        matchMethod: "EXACT_IDENTIFIER",
        parent: {
          displayName: "Bay Academic Housing Group",
          entityType: "CORPORATION",
          id: "90000000-0000-4000-8000-000000000002",
          jurisdiction: "California"
        },
        reviewState: "SOURCE_REPORTED",
        role: "PARENT_COMPANY",
        source: {
          date: "2026-07-20",
          name: "Fictional relationship registry",
          url: "https://relationships.invalid/parent"
        },
        validity: { from: "2024-02-01", to: null },
        wording:
          "Source reports this relationship; the platform has not confirmed it."
      }
    ],
    propertyRelationships: [
      {
        confidence: 0.42,
        entity: {
          displayName: "Avery Example",
          id: "91000000-0000-4000-8000-000000000001",
          type: "PERSON"
        },
        id: "92000000-0000-4000-8000-000000000003",
        isCurrent: true,
        matchMethod: "NAME_AND_ADDRESS",
        reviewState: "POSSIBLE",
        role: "MAILING_OWNER",
        source: {
          date: "2026-07-20",
          name: "Fictional relationship registry",
          url: "https://relationships.invalid/possible"
        },
        validity: { from: null, to: null },
        wording: "Possible entity match—not confirmed."
      },
      {
        confidence: 1,
        entity: {
          displayName: "Former Demo Management",
          entityType: "PROPERTY_MANAGER",
          id: "90000000-0000-4000-8000-000000000004",
          jurisdiction: "California",
          type: "ORGANIZATION"
        },
        id: "92000000-0000-4000-8000-000000000004",
        isCurrent: false,
        matchMethod: "MANUAL_REVIEW",
        reviewState: "CONFIRMED",
        role: "MANAGER",
        source: {
          date: "2026-07-20",
          name: "Fictional relationship registry",
          url: "https://relationships.invalid/historical"
        },
        validity: { from: "2021-01-01", to: "2023-12-31" },
        wording: "Confirmed by platform review."
      }
    ]
  },
  scope: { propertyId, type: "PROPERTY" as const },
  sourceReviewedAt: "2026-07-23T12:00:00.000Z",
  sourceCoverage: [
    {
      checkedAt: "2026-07-22T18:00:00.000Z",
      errorCode: null,
      isStale: false,
      lastSuccessfulAt: "2026-07-22T18:00:00.000Z",
      recordsFound: 1,
      scope: { propertyId, type: "UNIT", unitId: unit2AId },
      source: {
        name: "Partial fictional source",
        staleAfterHours: 336,
        targetRefreshHours: 168,
        url: "fixture://partial"
      },
      sourceUpdatedAt: "2026-07-20T00:00:00.000Z",
      state: "PARTIAL",
      statusDetail: "Some source fields remain unavailable."
    },
    {
      checkedAt: "2026-07-23T08:00:00.000Z",
      errorCode: "FIXTURE_TIMEOUT",
      isStale: true,
      lastSuccessfulAt: "2026-06-01T08:00:00.000Z",
      recordsFound: null,
      scope: { propertyId, type: "PROPERTY" },
      source: {
        name: "Errored fictional source",
        staleAfterHours: 336,
        targetRefreshHours: 168,
        url: "fixture://error"
      },
      sourceUpdatedAt: null,
      state: "ERROR",
      statusDetail: "Check failed; prior data is not current."
    },
    {
      checkedAt: "2026-07-22T20:00:00.000Z",
      errorCode: null,
      isStale: false,
      lastSuccessfulAt: "2026-07-22T20:00:00.000Z",
      recordsFound: 0,
      scope: { propertyId, type: "PROPERTY" },
      source: {
        name: "No-match fictional source",
        staleAfterHours: 720,
        targetRefreshHours: 336,
        url: "fixture://no-match"
      },
      sourceUpdatedAt: null,
      state: "NO_MATCHING_DATA",
      statusDetail: "No matching data. This does not mean there are no issues."
    },
    {
      checkedAt: null,
      errorCode: null,
      isStale: null,
      lastSuccessfulAt: null,
      recordsFound: null,
      scope: { propertyId, type: "PROPERTY" },
      source: {
        name: "Unchecked fictional source",
        staleAfterHours: 720,
        targetRefreshHours: 336,
        url: "fixture://unchecked"
      },
      sourceUpdatedAt: null,
      state: "NOT_CHECKED",
      statusDetail: "Not checked, so no conclusion is available."
    }
  ],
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

const realPilotPropertyId = "20e2b4bf-4b46-4461-be0a-ed3f68a765ac";
const realPilotProperty: PublicProperty = {
  address: {
    city: "Berkeley",
    display: "2020 Durant Avenue, Berkeley, CA",
    postalCode: null,
    state: "CA"
  },
  aliases: [],
  asOf: "2026-07-24T00:00:00.000Z",
  changes: [],
  demoData: false,
  demoNotice: pilotDataNotice,
  historicalRenterHousing: {
    affordableUnitCount: 43,
    asOf: "2023-02-17",
    classification: "RENTER_HOUSING",
    fieldSetVersion: "ten-property-pilot-fields-v1",
    provenance: [
      {
        name: "City of Berkeley 2023-2031 Housing Element",
        recordRef: "Appendix A, Table A-1: 2020 Durant Avenue",
        retrievedAt: "2026-07-24T00:00:00.000Z",
        sourceId: "city-berkeley-housing-element-2023",
        sourceUpdatedAt: "2023-02-17T00:00:00.000Z",
        url: "https://berkeleyca.gov/housing-element"
      },
      {
        name: "City of Berkeley Taxable Square Footage",
        recordRef: "APN 055 189501801",
        retrievedAt: "2026-07-24T00:00:00.000Z",
        sourceId: "city-berkeley-taxable-square-footage-9a47-nj4i",
        sourceUpdatedAt: "2025-09-18T00:00:00.000Z",
        url: "https://data.cityofberkeley.info/"
      }
    ]
  },
  id: realPilotPropertyId,
  isFictional: false,
  neighborhood: null,
  officialRecords: [],
  parcelNumber: "055189501801",
  propertyType: null,
  relationshipGraph: {
    organizationRelationships: [],
    propertyRelationships: []
  },
  scope: { propertyId: realPilotPropertyId, type: "PROPERTY" },
  sourceCoverage: [],
  sourceReviewedAt: "2026-07-24T00:00:00.000Z",
  unitCount: null,
  units: [],
  yearBuilt: null
};

function okResponse(body = property) {
  return new Response(JSON.stringify(body), { status: 200 });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("API-backed property report", () => {
  it("renders the approved real facts with provenance and explicit unchecked domains", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(okResponse(realPilotProperty))
    );
    render(<PropertyReport propertyId={realPilotPropertyId} />);

    expect(
      await screen.findByRole("heading", {
        name: "2020 Durant Avenue, Berkeley, CA"
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Invite-only pilot report · building scope")
    ).toBeInTheDocument();
    expect(screen.getByText("Renter housing (2023)")).toBeInTheDocument();
    expect(screen.getByText("43")).toBeInTheDocument();
    expect(screen.getByText("055189501801")).toBeInTheDocument();
    expect(
      screen.getByText("City of Berkeley 2023-2031 Housing Element")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Official records not checked" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/this empty state is not a clean-history finding/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /official records, rent information, reviews, ownership/i
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/fictional property report/i)
    ).not.toBeInTheDocument();
  });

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
    expect(
      screen.getByRole("heading", { name: "Verified tenant experiences" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/moderated tenant accounts, not platform findings/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/gaps never mean there are no issues/i)
    ).toBeInTheDocument();
  });

  it("shows stale, partial, error, no-match and durable removed/corrected history without clean implications", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okResponse()));
    render(<PropertyReport propertyId={propertyId} />);

    expect((await screen.findAllByText("Partial")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Error").length).toBeGreaterThan(0);
    expect(screen.getAllByText("No matching data").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Not checked").length).toBeGreaterThan(0);
    expect(screen.getByText("Stale for this source")).toBeInTheDocument();
    expect(
      screen.getByText(/does not mean there are no issues/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/a prior fictional record was removed/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/a fictional amount was corrected/i)
    ).toBeInTheDocument();
  });

  it("keeps possible relationships unconfirmed and labels historical edges", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okResponse()));
    render(<PropertyReport propertyId={propertyId} />);

    expect(await screen.findByText("Avery Example")).toBeInTheDocument();
    expect(
      screen.getByText("Possible entity match—not confirmed.")
    ).toBeInTheDocument();
    expect(screen.getByText("manager · Historical")).toBeInTheDocument();
    expect(screen.getAllByText(/name and address/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/rating/i)).not.toBeInTheDocument();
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
    expect(screen.getAllByText("Unknown").length).toBeGreaterThanOrEqual(1);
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
    expect(screen.getAllByText("Unavailable").length).toBeGreaterThan(0);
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
