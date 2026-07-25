import { describe, expect, it } from "vitest";

import {
  correctionCreateInputSchema,
  correctionResolveInputSchema
} from "./correction.js";
import {
  beforeYouSignQuestionsResponseSchema,
  tenantResourceInputSchema,
  tourChecklistItemUpdateSchema
} from "./guidance.js";

const propertyId = "10000000-0000-4000-8000-000000000001";
const reviewId = "a1000000-0000-4000-8000-000000000001";

describe("correction and guidance contracts", () => {
  it("requires exactly one matching target and enforces request/target combinations", () => {
    const valid = {
      disputedField: "yearBuilt",
      explanation:
        "The displayed year appears inconsistent with the cited fictional source document.",
      officialRecordId: null,
      organizationId: null,
      propertyId,
      propertyRelationshipId: null,
      proposedValue: "1912",
      rentRecordId: null,
      requestType: "FIELD_CORRECTION",
      reviewId: null,
      targetType: "PROPERTY"
    };
    expect(correctionCreateInputSchema.safeParse(valid).success).toBe(true);
    expect(
      correctionCreateInputSchema.safeParse({
        ...valid,
        reviewId,
        targetType: "REVIEW"
      }).success
    ).toBe(false);
    expect(
      correctionCreateInputSchema.safeParse({
        ...valid,
        requestType: "REVIEW_DISPUTE"
      }).success
    ).toBe(false);
  });

  it("supports every resolution outcome without accepting an undocumented fourth terminal result", () => {
    for (const outcome of ["ACCEPTED", "PARTIALLY_ACCEPTED", "REJECTED"]) {
      expect(
        correctionResolveInputSchema.safeParse({
          appliedValue: null,
          outcome,
          privateNotes:
            "Private evidence rationale for an independent administrator.",
          publicDecisionSummary:
            "Public, privacy-safe summary of the reviewed correction outcome.",
          relationshipReviewState: null
        }).success
      ).toBe(true);
    }
    expect(
      correctionResolveInputSchema.safeParse({
        appliedValue: null,
        outcome: "AUTO_DELETE",
        privateNotes: "This should not be accepted.",
        publicDecisionSummary: "This should not be accepted.",
        relationshipReviewState: null
      }).success
    ).toBe(false);
  });

  it("requires every deterministic question to cite at least one trigger and include the explanation pattern", () => {
    expect(
      beforeYouSignQuestionsResponseSchema.safeParse({
        questions: [
          {
            doesNotProve: "The record does not establish current condition.",
            id: "active-record-example",
            mayMean: "The source had not marked the record resolved.",
            priority: "HIGH",
            prompt: "Ask for current documentation.",
            ruleVersion: "2026-07-23.1",
            triggers: [],
            verifyAt: {
              label: "Official source",
              url: "https://example.invalid"
            },
            whatItSays: "The source reports an active record."
          }
        ],
        ruleVersion: "2026-07-23.1"
      }).success
    ).toBe(false);
  });

  it("distinguishes emergency resources and bounds private tour notes", () => {
    const resource = {
      active: true,
      availabilityNote: null,
      category: "EMERGENCY",
      description:
        "A maintained emergency resource with clear routing information.",
      isEmergency: false,
      isOfficial: true,
      name: "Emergency resource",
      phone: "911",
      reviewedAt: "2026-07-23T00:00:00.000Z",
      slug: "emergency-resource",
      sortOrder: 1,
      url: "https://example.invalid"
    };
    expect(tenantResourceInputSchema.safeParse(resource).success).toBe(false);
    expect(
      tenantResourceInputSchema.safeParse({
        ...resource,
        isEmergency: true
      }).success
    ).toBe(true);
    expect(
      tourChecklistItemUpdateSchema.safeParse({
        completed: true,
        privateNote: "x".repeat(2001)
      }).success
    ).toBe(false);
  });
});
