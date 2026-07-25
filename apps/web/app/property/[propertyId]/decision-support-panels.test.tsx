import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EvidenceSummaryPanel } from "./evidence-summary-panel";
import { SaveSharePanel } from "./save-share-panel";

const propertyId = "10000000-0000-4000-8000-000000000001";
const unitId = "30000000-0000-4000-8000-000000000001";

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    headers: { "Content-Type": "application/json" },
    status
  });
}

const evidence = {
  asOf: "2026-07-24T12:00:00.000Z",
  components: {
    confidenceComponents: {
      freshness: "MIXED",
      relationshipMatch: "CONFIRMED",
      sampleSize: "LIMITED",
      sourceCoverage: "PARTIAL"
    },
    officialRecords: { active: 1, resolvedInWindow: 2, unknown: 0 },
    relationships: { confirmedCurrent: 1, limitedCurrent: 0 },
    sourceCoverage: {
      current: 2,
      expected: 4,
      missing: 1,
      sources: [
        {
          isStale: false,
          name: "Fictional source",
          scope: "PROPERTY",
          state: "FOUND"
        }
      ],
      stale: 1,
      usable: 3
    },
    tenantExperiences: {
      currentConcernEvents: 1,
      currentConcernReviews: 1,
      publishedReviews: 1,
      resolvedConcernReviews: 0
    }
  },
  dataConfidence: {
    label: "MEDIUM",
    meaning: "Some current evidence is available."
  },
  evidenceSummary: {
    label: "MULTIPLE_CURRENT_SIGNALS",
    meaning: "Multiple current signals are available for review."
  },
  id: "e1000000-0000-4000-8000-000000000001",
  inputFingerprint: "a".repeat(64),
  methodology: {
    confidenceRule: "Visible fictional confidence rule.",
    evidenceRule: "Visible fictional evidence rule.",
    officialRecordWindowMonths: 36,
    tenantExperienceWindowMonths: 24
  },
  propertyId,
  ruleVersion: "2026-07-24.1",
  unitId
};

describe("T23 and T24 report controls", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/evidence-summary")) return json(evidence);
        if (url.endsWith("/api/saved-properties") && !init?.method)
          return json({ savedProperties: [] });
        if (url.endsWith("/api/saved-properties") && init?.method === "POST")
          return json(
            {
              address: "2400 Demo Lane, Berkeley, CA 94704",
              applicationDeadline: "2026-08-01T19:00:00.000Z",
              askingRentCents: 285000,
              createdAt: "2026-07-24T12:00:00.000Z",
              id: "d1000000-0000-4000-8000-000000000001",
              listingUrl: "https://example.invalid/listing",
              privateNotes: "Private roommate note.",
              propertyId,
              state: "SHORTLISTED",
              tourAt: null,
              unit: { id: unitId, label: "Unit 2A" },
              updatedAt: "2026-07-24T12:00:00.000Z"
            },
            201
          );
        if (url.endsWith("/api/report-shares") && init?.method === "POST")
          return json(
            {
              asOf: "2026-07-24T12:00:00.000Z",
              createdAt: "2026-07-24T12:00:00.000Z",
              expiresAt: "2026-08-23T12:00:00.000Z",
              id: "f1000000-0000-4000-8000-000000000001",
              propertyId,
              revokedAt: null,
              token: "x".repeat(43),
              unitId
            },
            201
          );
        return json({}, 404);
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows independent labels, every visible component, windows, and version", async () => {
    render(<EvidenceSummaryPanel propertyId={propertyId} unitId={unitId} />);
    expect(
      await screen.findByText("multiple current signals")
    ).toBeInTheDocument();
    expect(screen.getByText("medium")).toBeInTheDocument();
    expect(
      screen.getByText(/Official records · 36 months/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Verified experiences · 24 months/)
    ).toBeInTheDocument();
    expect(screen.getByText(/3 of 4 usable · 1 stale/)).toBeInTheDocument();
    expect(screen.getByText(/rule 2026-07-24.1/i)).toBeInTheDocument();
    expect(screen.getByText(/Neither is a safety score/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /worked fictional examples/i })
    ).toHaveAttribute("href", "/methodology/evidence-summary");
  });

  it("keeps private details in the save request and excludes them from share creation", async () => {
    render(<SaveSharePanel propertyId={propertyId} unitId={unitId} />);
    fireEvent.change(screen.getByLabelText("Shortlist state"), {
      target: { value: "SHORTLISTED" }
    });
    fireEvent.change(screen.getByLabelText("Asking rent (USD)"), {
      target: { value: "2850" }
    });
    fireEvent.change(screen.getByLabelText("Private notes"), {
      target: { value: "Private roommate note." }
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save private details" })
    );
    expect(
      await screen.findByText("Private hunting details saved.")
    ).toBeInTheDocument();
    const saveCall = vi
      .mocked(fetch)
      .mock.calls.find(
        ([url, init]) =>
          String(url).endsWith("/api/saved-properties") &&
          init?.method === "POST"
      );
    expect(String(saveCall?.[1]?.body)).toContain("Private roommate note.");

    fireEvent.click(
      screen.getByRole("button", { name: "Create 30-day public snapshot" })
    );
    await waitFor(() =>
      expect(
        screen.getByText(/Stable 30-day snapshot created/i)
      ).toBeInTheDocument()
    );
    const shareCall = vi
      .mocked(fetch)
      .mock.calls.find(
        ([url, init]) =>
          String(url).endsWith("/api/report-shares") && init?.method === "POST"
      );
    expect(String(shareCall?.[1]?.body)).not.toContain(
      "Private roommate note."
    );
    expect(String(shareCall?.[1]?.body)).not.toContain("applicationDeadline");
    expect(shareCall?.[1]).toMatchObject({ credentials: "include" });
  });
});
