import { describe, expect, it } from "vitest";

import {
  officialRecordFixtureInputSchema,
  rentRecordFixtureInputSchema
} from "./evidence.js";

const baseRent = {
  apparentRentCeiling: { state: "UNKNOWN", value: null },
  coverage: "UNKNOWN",
  coverageDetail: "Synthetic fixture with unknown coverage.",
  currentRent: { state: "BLANK", value: null },
  externalId: "RENT-1",
  initialRent: { state: "REPORTED", value: 1200 },
  rawReference: null,
  retrievedAt: "2026-07-22T18:00:00.000Z",
  sourceName: "Fictional source",
  sourceUrl: "https://rent.invalid/demo",
  tenancyStartDate: { state: "UNAVAILABLE", value: null },
  unitId: "30000000-0000-4000-8000-000000000001"
};

describe("official and rent evidence contracts", () => {
  it("preserves unknown official status with missing dates", () => {
    const result = officialRecordFixtureInputSchema.parse({
      description: "Synthetic unknown record.",
      externalId: "UNKNOWN-1",
      openedAt: null,
      propertyId: "10000000-0000-4000-8000-000000000001",
      rawReference: null,
      resolvedAt: null,
      retrievedAt: "2026-07-22T18:00:00.000Z",
      severity: "UNKNOWN",
      sourceName: "Fictional source",
      sourceUrl: "https://records.invalid/demo",
      status: "UNKNOWN",
      title: "Unknown synthetic record",
      unitId: null
    });

    expect(result.status).toBe("UNKNOWN");
    expect(result.openedAt).toBeNull();
  });

  it("requires a resolution date only for resolved records", () => {
    expect(
      officialRecordFixtureInputSchema.safeParse({
        description: "Synthetic resolved record.",
        externalId: "RESOLVED-1",
        openedAt: null,
        propertyId: "10000000-0000-4000-8000-000000000001",
        rawReference: null,
        resolvedAt: null,
        retrievedAt: "2026-07-22T18:00:00.000Z",
        severity: "LOW",
        sourceName: "Fictional source",
        sourceUrl: "https://records.invalid/demo",
        status: "RESOLVED",
        title: "Resolved synthetic record",
        unitId: null
      }).success
    ).toBe(false);
  });

  it("rejects negative money and values attached to non-reported states", () => {
    expect(
      rentRecordFixtureInputSchema.safeParse({
        ...baseRent,
        initialRent: { state: "REPORTED", value: -1 }
      }).success
    ).toBe(false);
    expect(
      rentRecordFixtureInputSchema.safeParse({
        ...baseRent,
        currentRent: { state: "BLANK", value: 1800 }
      }).success
    ).toBe(false);
  });

  it("rejects a date value unless its state is reported", () => {
    expect(
      rentRecordFixtureInputSchema.safeParse({
        ...baseRent,
        tenancyStartDate: {
          state: "UNKNOWN",
          value: "2024-01-01T00:00:00.000Z"
        }
      }).success
    ).toBe(false);
  });
});
