import { describe, expect, it } from "vitest";

import {
  calculateEvidenceOutputs,
  type EvidenceCalculationInput
} from "./decision-support.js";

const base: EvidenceCalculationInput = {
  asOf: "2026-07-24T12:00:00.000Z",
  officialRecords: { active: 0, resolvedInWindow: 0, unknown: 0 },
  propertyId: "10000000-0000-4000-8000-000000000001",
  relationships: { confirmedCurrent: 1, limitedCurrent: 0 },
  sourceCoverage: {
    current: 3,
    expected: 3,
    missing: 0,
    sources: [
      {
        isStale: false,
        name: "Fictional inspections",
        scope: "PROPERTY",
        state: "NO_MATCHING_DATA"
      },
      {
        isStale: false,
        name: "Fictional rent records",
        scope: "UNIT",
        state: "FOUND"
      },
      {
        isStale: false,
        name: "Fictional relationships",
        scope: "PROPERTY",
        state: "FOUND"
      }
    ],
    stale: 0,
    usable: 3
  },
  tenantExperiences: {
    currentConcernEvents: 0,
    currentConcernReviews: 0,
    publishedReviews: 3,
    resolvedConcernReviews: 0
  },
  unitId: null
};

describe("deterministic evidence summary and data confidence", () => {
  it("keeps evidence and confidence independent", () => {
    const complete = calculateEvidenceOutputs(base);
    const missing = calculateEvidenceOutputs({
      ...base,
      sourceCoverage: {
        current: 0,
        expected: 3,
        missing: 3,
        sources: base.sourceCoverage.sources.map((source) => ({
          ...source,
          isStale: null,
          state: "NOT_CHECKED" as const
        })),
        stale: 0,
        usable: 0
      }
    });
    expect(complete.evidenceSummary.label).toBe(
      "NO_SIGNALS_IN_AVAILABLE_EVIDENCE"
    );
    expect(missing.evidenceSummary.label).toBe(complete.evidenceSummary.label);
    expect(complete.dataConfidence.label).toBe("HIGH");
    expect(missing.dataConfidence.label).toBe("LOW");
  });

  it("uses distinct reviews rather than event count at the multiple-signal boundary", () => {
    const oneReview = calculateEvidenceOutputs({
      ...base,
      tenantExperiences: {
        currentConcernEvents: 8,
        currentConcernReviews: 1,
        publishedReviews: 1,
        resolvedConcernReviews: 0
      }
    });
    const twoReviews = calculateEvidenceOutputs({
      ...base,
      tenantExperiences: {
        currentConcernEvents: 2,
        currentConcernReviews: 2,
        publishedReviews: 2,
        resolvedConcernReviews: 0
      }
    });
    expect(oneReview.evidenceSummary.label).toBe("CURRENT_SIGNAL");
    expect(twoReviews.evidenceSummary.label).toBe("MULTIPLE_CURRENT_SIGNALS");
    expect(oneReview.dataConfidence.label).toBe("MEDIUM");
  });

  it("treats stale sources as a confidence limitation without changing history", () => {
    const result = calculateEvidenceOutputs({
      ...base,
      officialRecords: { active: 0, resolvedInWindow: 1, unknown: 0 },
      sourceCoverage: {
        ...base.sourceCoverage,
        current: 2,
        stale: 1
      }
    });
    expect(result.evidenceSummary.label).toBe("HISTORICAL_SIGNALS_ONLY");
    expect(result.components.confidenceComponents.freshness).toBe("MIXED");
    expect(result.dataConfidence.label).toBe("MEDIUM");
  });

  it("crosses the current-signal boundary reproducibly", () => {
    const input: EvidenceCalculationInput = {
      ...base,
      officialRecords: { active: 1, resolvedInWindow: 0, unknown: 0 },
      tenantExperiences: {
        currentConcernEvents: 1,
        currentConcernReviews: 1,
        publishedReviews: 1,
        resolvedConcernReviews: 0
      }
    };
    expect(calculateEvidenceOutputs(input)).toEqual(
      calculateEvidenceOutputs(structuredClone(input))
    );
    expect(calculateEvidenceOutputs(input).evidenceSummary.label).toBe(
      "MULTIPLE_CURRENT_SIGNALS"
    );
  });
});
