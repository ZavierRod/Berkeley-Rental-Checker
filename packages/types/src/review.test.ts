import { describe, expect, it } from "vitest";

import {
  reviewCreateInputSchema,
  verificationInitiateInputSchema
} from "./review.js";

const propertyId = "10000000-0000-4000-8000-000000000001";
const unitId = "30000000-0000-4000-8000-000000000001";
const organizationId = "90000000-0000-4000-8000-000000000003";

const detail = {
  category: "MAINTENANCE",
  comment: null,
  eventOccurred: true,
  eventScope: "BUILDING",
  frequency: "RECURRING",
  question: "MAINTENANCE_RESPONSE",
  recurred: true,
  reportedToManagement: "REPORTED",
  resolution: "PARTIALLY_RESOLVED",
  responseSpeed: "WITHIN_WEEK"
};

function input(scope: "UNIT" | "BUILDING" | "MANAGEMENT") {
  return {
    details: [detail],
    monthlyRentMaximumCents: null,
    monthlyRentMinimumCents: null,
    organizationId: scope === "MANAGEMENT" ? organizationId : null,
    organizationRole: scope === "MANAGEMENT" ? "MANAGER" : null,
    propertyId,
    roommateCount: null,
    scope,
    tenantStatus: "FORMER",
    tenancyEndMonth: "2026-05",
    tenancyStartMonth: "2025-08",
    unitId: scope === "UNIT" ? unitId : null,
    unitType: null
  };
}

describe("private review and verification contracts", () => {
  it.each(["UNIT", "BUILDING", "MANAGEMENT"] as const)(
    "accepts an explicitly targeted %s experience",
    (scope) => {
      expect(reviewCreateInputSchema.safeParse(input(scope)).success).toBe(
        true
      );
    }
  );

  it("rejects context-free management input and mismatched unit scope", () => {
    expect(
      reviewCreateInputSchema.safeParse({
        ...input("MANAGEMENT"),
        organizationId: null,
        organizationRole: null
      }).success
    ).toBe(false);
    expect(
      reviewCreateInputSchema.safeParse({
        ...input("BUILDING"),
        unitId
      }).success
    ).toBe(false);
  });

  it("requires an approximate period with internally consistent status", () => {
    expect(
      reviewCreateInputSchema.safeParse({
        ...input("BUILDING"),
        tenancyEndMonth: null
      }).success
    ).toBe(false);
    expect(
      reviewCreateInputSchema.safeParse({
        ...input("BUILDING"),
        tenancyEndMonth: "2025-01"
      }).success
    ).toBe(false);
  });

  it("requires event frequency/scope and rejects duplicate questions", () => {
    expect(
      reviewCreateInputSchema.safeParse({
        ...input("BUILDING"),
        details: [{ ...detail, frequency: null }]
      }).success
    ).toBe(false);
    expect(
      reviewCreateInputSchema.safeParse({
        ...input("BUILDING"),
        details: [detail, detail]
      }).success
    ).toBe(false);
    expect(
      reviewCreateInputSchema.safeParse({
        ...input("BUILDING"),
        details: [{ ...detail, category: "FINANCIAL" }]
      }).success
    ).toBe(false);
  });

  it("limits verification declarations to accepted type and five megabytes", () => {
    expect(
      verificationInitiateInputSchema.safeParse({
        contentType: "application/pdf",
        proofType: "REDACTED_LEASE",
        sizeBytes: 5 * 1024 * 1024
      }).success
    ).toBe(true);
    expect(
      verificationInitiateInputSchema.safeParse({
        contentType: "text/html",
        proofType: "REDACTED_LEASE",
        sizeBytes: 100
      }).success
    ).toBe(false);
    expect(
      verificationInitiateInputSchema.safeParse({
        contentType: "application/pdf",
        proofType: "REDACTED_LEASE",
        sizeBytes: 5 * 1024 * 1024 + 1
      }).success
    ).toBe(false);
    expect(
      verificationInitiateInputSchema.safeParse({
        contentType: "application/pdf",
        proofType: "MODERATOR_APPROVED_OTHER",
        sizeBytes: 100
      }).success
    ).toBe(false);
  });
});
