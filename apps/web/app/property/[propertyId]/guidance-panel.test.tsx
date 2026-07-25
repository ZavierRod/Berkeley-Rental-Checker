import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GuidancePanel } from "./guidance-panel";

const propertyId = "10000000-0000-4000-8000-000000000001";
const unitId = "30000000-0000-4000-8000-000000000002";
const checklistId = "c1000000-0000-4000-8000-000000000001";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    status
  });
}

const questionPayload = {
  questions: [
    {
      doesNotProve:
        "The record does not establish the unit's present condition.",
      id: "active-record-demo",
      mayMean: "The source had not marked the record resolved.",
      priority: "HIGH",
      prompt: "Ask for current correction documentation.",
      ruleVersion: "2026-07-23.1",
      triggers: [
        {
          field: "officialRecord.status",
          recordId: "60000000-0000-4000-8000-000000000001",
          sourceName: "Fictional official source",
          sourceUrl: "https://example.invalid/record",
          value: "ACTIVE"
        }
      ],
      verifyAt: {
        label: "Verify at the official record",
        url: "https://example.invalid/record"
      },
      whatItSays: "The source labels this record active."
    }
  ],
  ruleVersion: "2026-07-23.1"
};

const resourcePayload = {
  resources: [
    {
      active: true,
      availabilityNote: "Always call 911 for an immediate emergency.",
      category: "EMERGENCY",
      description:
        "For an immediate threat to life or safety, call emergency services.",
      id: "b1000000-0000-4000-8000-000000000001",
      isEmergency: true,
      isOfficial: true,
      name: "Emergency services (911)",
      phone: "911",
      reviewedAt: "2026-07-23T00:00:00.000Z",
      slug: "emergency-911",
      sortOrder: 10,
      url: "https://example.invalid/emergency"
    },
    {
      active: true,
      availabilityNote: null,
      category: "OFFICIAL",
      description:
        "Official information about local rent protections and services.",
      id: "b1000000-0000-4000-8000-000000000002",
      isEmergency: false,
      isOfficial: true,
      name: "Rent Board",
      phone: null,
      reviewedAt: "2026-07-23T00:00:00.000Z",
      slug: "rent-board",
      sortOrder: 20,
      url: "https://example.invalid/rent"
    }
  ]
};

const checklist = {
  id: checklistId,
  items: [
    {
      completed: false,
      itemKey: "CONFIRM_SCOPE",
      label: "Confirm the exact unit and management company.",
      privateNote: null,
      sortOrder: 0
    }
  ],
  propertyId,
  unitId,
  updatedAt: "2026-07-23T00:00:00.000Z"
};

describe("evidence questions, resources, and private tour mode", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/questions")) return json(questionPayload);
        if (url.endsWith("/api/resources")) return json(resourcePayload);
        if (url.includes("/tour-checklist") && !init?.method)
          return json(checklist);
        if (url.includes("/tour-checklists/") && init?.method === "PATCH") {
          return json({
            ...checklist,
            items: [
              {
                ...checklist.items[0],
                completed: true,
                privateNote: "Check the bedroom window."
              }
            ]
          });
        }
        return json({}, 404);
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders every plain-language explanation field, cited trigger, and distinct resources", async () => {
    render(<GuidancePanel propertyId={propertyId} unitId={unitId} />);
    expect(
      await screen.findByText("Ask for current correction documentation.")
    ).toBeInTheDocument();
    expect(screen.getByText("What the record says")).toBeInTheDocument();
    expect(screen.getByText("What it may mean")).toBeInTheDocument();
    expect(screen.getByText("What it does not prove")).toBeInTheDocument();
    expect(screen.getByText("Where to verify")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Why this question appears"));
    expect(
      screen.getByText(
        "Fictional official source: officialRecord.status = ACTIVE"
      )
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Emergency services (911)")
    ).toBeInTheDocument();
    expect(screen.getAllByText("Emergency").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Official").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/not legal conclusions or lease analysis/i)
    ).toBeInTheDocument();
  });

  it("saves notes only through the credentialed private checklist endpoint", async () => {
    render(<GuidancePanel propertyId={propertyId} unitId={unitId} />);
    fireEvent.click(screen.getByRole("button", { name: "Open tour mode" }));
    expect(
      await screen.findByText("Confirm the exact unit and management company.")
    ).toBeInTheDocument();
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining(`/api/tour-checklists/${checklistId}/items/`),
        expect.objectContaining({
          credentials: "include",
          method: "PATCH"
        })
      )
    );
    const note = screen.getByLabelText("Private note");
    fireEvent.change(note, { target: { value: "Check the bedroom window." } });
    fireEvent.blur(note);
    await waitFor(() =>
      expect(JSON.stringify(vi.mocked(fetch).mock.calls)).toContain(
        "Check the bedroom window."
      )
    );
    expect(
      screen.getByText(/never added to public reviews, reports, resources/i)
    ).toBeInTheDocument();
  });
});
