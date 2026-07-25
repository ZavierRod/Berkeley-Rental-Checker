import { describe, expect, it } from "vitest";

import { pilotDataManifestSchema } from "./pilot-cohort.js";

const sourceIds = [
  "city-berkeley-housing-element-2023",
  "city-berkeley-taxable-square-footage-9a47-nj4i"
] as const;

function manifest() {
  return {
    properties: Array.from({ length: 10 }, (_, index) => ({
      affordableUnitCount: index + 1,
      apn: `055 ${String(index + 1).padStart(9, "0")}`,
      approvedAt: "2026-07-24",
      approvedByRole: "Product Owner",
      area: "Southside",
      canonicalAddress: `${2000 + index} Test Street`,
      historicalRenterHousingAsOf: "2023-02-17",
      historicalRenterHousingClassification: "RENTER_HOUSING",
      propertyId: `10000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      provenance: sourceIds.map((sourceId) => ({
        retrievedAt: "2026-07-24",
        sourceId,
        sourceRecordRef: `${sourceId}:${index + 1}`,
        sourceUpdatedAt: sourceId === sourceIds[0] ? "2023-02-17" : "2025-09-18"
      })),
      qualitySampleRef: "docs/pilot/test-sample.md",
      sourceIds: [...sourceIds]
    })),
    schemaVersion: 1,
    sources: sourceIds.map((sourceId) => ({
      approvedAt: "2026-07-24",
      approvedByRole: "Product Owner",
      fieldSetVersion: "ten-property-pilot-fields-v1",
      republicationApprovalRef: "docs/decisions/0012.md",
      retentionPolicyVersion: "pilot-public-facts-v1",
      sourceId,
      status: "APPROVED",
      termsReference: "https://example.gov/official-source"
    }))
  };
}

describe("approved pilot cohort contract", () => {
  it("accepts exactly ten properties with both approved provenance sources", () => {
    expect(pilotDataManifestSchema.parse(manifest()).properties).toHaveLength(
      10
    );
  });

  it("rejects fields outside the exact approved property allowlist", () => {
    const candidate = manifest();
    Object.assign(candidate.properties[0]!, {
      ownerName: "Not an approved field"
    });

    expect(pilotDataManifestSchema.safeParse(candidate).success).toBe(false);
  });

  it("rejects missing source lineage and duplicate property identity", () => {
    const missingLineage = manifest();
    missingLineage.properties[0]!.provenance =
      missingLineage.properties[0]!.provenance.slice(0, 1);
    expect(pilotDataManifestSchema.safeParse(missingLineage).success).toBe(
      false
    );

    const duplicate = manifest();
    duplicate.properties[1]!.canonicalAddress =
      duplicate.properties[0]!.canonicalAddress;
    expect(pilotDataManifestSchema.safeParse(duplicate).success).toBe(false);
  });
});
