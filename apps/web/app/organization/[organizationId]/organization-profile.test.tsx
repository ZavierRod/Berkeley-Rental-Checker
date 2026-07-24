import React from "react";

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PublicOrganizationProfile } from "@repo/types";

import { OrganizationProfile } from "./organization-profile";

const organizationId = "90000000-0000-4000-8000-000000000001";
const source = {
  date: "2026-07-20",
  isStale: false,
  name: "Fictional relationship registry",
  staleAfterHours: 720,
  url: "https://relationships.invalid/source"
};
const possibleAssociation = {
  confidence: 0.41,
  isCurrent: true,
  matchMethod: "NAME_AND_ADDRESS" as const,
  officialRecords: {
    active: 0,
    href: "/property/10000000-0000-4000-8000-000000000002#official-records",
    resolved: 0,
    total: 0,
    unknown: 0
  },
  property: {
    address: "2501 Example Avenue, Berkeley, CA 94704",
    id: "10000000-0000-4000-8000-000000000002",
    reportUrl: "/property/10000000-0000-4000-8000-000000000002"
  },
  relationshipId: "92000000-0000-4000-8000-000000000008",
  representedUnits: 2,
  reviewState: "POSSIBLE" as const,
  role: "LLC" as const,
  source,
  validity: { from: null, to: null },
  wording: "Possible association—not included in reviewed portfolio totals."
};
const profile: PublicOrganizationProfile = {
  aliases: [
    {
      name: "Golden Bear Residential",
      reviewedAt: "2026-07-23T12:00:00.000Z",
      source: {
        name: source.name,
        url: source.url
      }
    }
  ],
  asOf: "2026-07-23T12:00:00.000Z",
  correctionUrl: `/corrections?organizationId=${organizationId}`,
  demoData: true,
  displayName: "Golden Bear Homes LLC",
  entityType: "LIMITED_LIABILITY_COMPANY",
  id: organizationId,
  jurisdiction: "California",
  lastReviewedAt: "2026-07-23T12:00:00.000Z",
  legalName: "Golden Bear Homes LLC",
  officialRecordContext: {
    active: 1,
    normalizedPer10Units: 15,
    normalizedPerProperty: 3,
    resolved: 1,
    total: 3,
    unknown: 1
  },
  portfolio: {
    currentReviewedPropertyCount: 1,
    historicalReviewedPropertyCount: 0,
    possiblePropertyCount: 1,
    representedUnitCount: 2,
    scope: "FICTIONAL_BERKELEY_DEMO_CATALOG",
    sourceCoverage: {
      error: 1,
      found: 1,
      noMatchingData: 1,
      notChecked: 1,
      partial: 1,
      propertiesWithoutSnapshot: 0,
      unavailable: 1
    },
    timeWindow: {
      asOf: "2026-07-23T12:00:00.000Z",
      from: "2024-02-01",
      to: "2026-07-23"
    }
  },
  possibleAssociations: [possibleAssociation],
  reviewedAssociations: [
    {
      ...possibleAssociation,
      confidence: 0.97,
      matchMethod: "DIRECT_OFFICIAL_RECORD",
      officialRecords: {
        active: 1,
        href: "/property/10000000-0000-4000-8000-000000000001#official-records",
        resolved: 1,
        total: 3,
        unknown: 1
      },
      property: {
        address: "2400 Demo Lane, Berkeley, CA 94704",
        id: "10000000-0000-4000-8000-000000000001",
        reportUrl: "/property/10000000-0000-4000-8000-000000000001"
      },
      relationshipId: "92000000-0000-4000-8000-000000000001",
      reviewState: "SOURCE_REPORTED",
      role: "LEGAL_OWNER",
      validity: { from: "2024-02-01", to: null },
      wording:
        "Source reports this association; the platform has not independently confirmed it."
    }
  ],
  roles: ["LEGAL_OWNER", "LLC"]
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("organization profile", () => {
  it("separates possible associations and links metrics to source evidence", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify(profile), { status: 200 })
        )
    );
    render(<OrganizationProfile organizationId={organizationId} />);

    expect(
      await screen.findByRole("heading", { name: "Golden Bear Homes LLC" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "Possible associations—not confirmed"
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Possible association—not included in reviewed portfolio totals."
      )
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "View underlying records" })
    ).toHaveLength(2);
    expect(
      screen.getByRole("link", {
        name: /request a correction to this fictional profile/i
      })
    ).toHaveAttribute("href", profile.correctionUrl);
    expect(
      screen.getByText(/stricter relationship-period eligibility rule/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/stars?/i)).not.toBeInTheDocument();
  });

  it("shows explicit limited states when no reviewed associations exist", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            ...profile,
            officialRecordContext: {
              active: 0,
              normalizedPer10Units: null,
              normalizedPerProperty: null,
              resolved: 0,
              total: 0,
              unknown: 0
            },
            portfolio: {
              ...profile.portfolio,
              currentReviewedPropertyCount: 0,
              possiblePropertyCount: 0,
              representedUnitCount: 0
            },
            possibleAssociations: [],
            reviewedAssociations: []
          }),
          { status: 200 }
        )
      )
    );
    render(<OrganizationProfile organizationId={organizationId} />);

    expect(
      await screen.findByText(/portfolio metrics remain limited/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText("Insufficient data")).toHaveLength(2);
  });
});
