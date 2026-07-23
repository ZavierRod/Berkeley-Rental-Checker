import React from "react";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EvidenceLabel } from "./evidence-label";

describe("EvidenceLabel", () => {
  it("exposes the evidence type in text and data", () => {
    render(<EvidenceLabel tone="official">Official record</EvidenceLabel>);

    const label = screen.getByText("Official record");
    expect(label.getAttribute("data-evidence-tone")).toBe("official");
  });
});
