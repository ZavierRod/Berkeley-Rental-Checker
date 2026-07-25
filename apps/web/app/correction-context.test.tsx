import React from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CorrectionContext } from "./correction-context";

describe("public correction context", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows under-review state and privacy-safe material history", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              materialChanges: [
                {
                  effectiveAt: "2026-07-23T00:00:00.000Z",
                  id: "c1000000-0000-4000-8000-000000000001",
                  summary:
                    "The source context was clarified after evidence review.",
                  targetLabel: "record status"
                }
              ],
              underReview: true,
              underReviewCount: 1
            }),
            { headers: { "Content-Type": "application/json" } }
          )
      )
    );
    render(<CorrectionContext endpoint="/api/demo/correction-context" />);
    expect(await screen.findByText("Under review")).toBeInTheDocument();
    expect(screen.getByText("Material change history")).toBeInTheDocument();
    expect(
      screen.getByText(
        "The source context was clarified after evidence review."
      )
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(
      /storage key|verification method|reviewer identity/i
    );
  });
});
