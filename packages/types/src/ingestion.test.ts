import { describe, expect, it } from "vitest";

import {
  fictionalIngestionBatchSchema,
  ingestionContractVersion,
  ingestionSourceRecordSchema
} from "./ingestion.js";

describe("ingestion contracts", () => {
  it("accepts a versioned fictional fixture batch", () => {
    expect(
      fictionalIngestionBatchSchema.parse({
        adapterVersion: "fixture-1",
        contractVersion: ingestionContractVersion,
        jobKey: "job-1",
        parserVersion: "parser-1",
        records: [],
        retrievedAt: "2026-07-23T00:00:00Z",
        source: {
          approvalStatus: "PROTOTYPE_APPROVED",
          baseUrl: "fixture://example/v1",
          isFictional: true,
          name: "Fictional source",
          slug: "fictional-source",
          sourceType: "FICTIONAL_FIXTURE",
          termsNotes: "Synthetic values only."
        }
      })
    ).toMatchObject({
      contractVersion: "1.0",
      dryRun: false,
      retryCount: 0
    });
  });

  it("keeps row validation separate so malformed rows can be accounted for", () => {
    expect(
      ingestionSourceRecordSchema.safeParse({
        externalId: "",
        values: []
      }).success
    ).toBe(false);
  });

  it("rejects non-fictional sources and incompatible contract versions", () => {
    const base = {
      adapterVersion: "real-1",
      contractVersion: "2.0",
      jobKey: "job-1",
      parserVersion: "parser-1",
      records: [],
      retrievedAt: "2026-07-23T00:00:00Z",
      source: {
        approvalStatus: "UNKNOWN",
        baseUrl: "https://example.gov",
        isFictional: false,
        name: "Real source",
        slug: "real-source",
        sourceType: "OPEN_DATA",
        termsNotes: "Not approved."
      }
    };

    expect(fictionalIngestionBatchSchema.safeParse(base).success).toBe(false);
  });
});
