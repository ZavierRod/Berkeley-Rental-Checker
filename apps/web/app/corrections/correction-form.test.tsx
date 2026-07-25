import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CorrectionForm } from "./correction-form";

describe("correction request UI", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("submits a precise private request and explains audit/publication boundaries", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              createdAt: "2026-07-23T00:00:00.000Z",
              disputedField: "yearBuilt",
              evidence: [],
              explanation:
                "The source-linked year appears to require independent correction review.",
              id: "c1000000-0000-4000-8000-000000000001",
              requestType: "FIELD_CORRECTION",
              resolution: null,
              status: "SUBMITTED",
              targetId: "10000000-0000-4000-8000-000000000001",
              targetType: "PROPERTY",
              updatedAt: "2026-07-23T00:00:00.000Z"
            }),
            { headers: { "Content-Type": "application/json" }, status: 201 }
          )
      )
    );
    render(
      <CorrectionForm
        initial={{
          propertyId: "10000000-0000-4000-8000-000000000001"
        }}
      />
    );
    fireEvent.change(
      screen.getByLabelText("Disputed field or relationship attribute"),
      { target: { value: "yearBuilt" } }
    );
    fireEvent.change(screen.getByLabelText("Explanation"), {
      target: {
        value:
          "The source-linked year appears to require independent correction review."
      }
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Submit private request" })
    );
    expect(await screen.findByText("Request received")).toBeInTheDocument();
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/corrections"),
        expect.objectContaining({
          credentials: "include",
          method: "POST"
        })
      )
    );
    expect(
      screen.getByText(/Accepted material changes create visible history/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Reviewer identity, verification details/i)
    ).toBeInTheDocument();
  });
});
