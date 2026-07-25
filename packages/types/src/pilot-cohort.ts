import { z } from "zod";

const requiredText = (maximum: number) => z.string().trim().min(1).max(maximum);

export const pilotSourceApprovalSchema = z
  .object({
    approvedAt: z.iso.date(),
    approvedByRole: requiredText(100),
    fieldSetVersion: z.literal("ten-property-pilot-fields-v1"),
    republicationApprovalRef: requiredText(500),
    retentionPolicyVersion: z.literal("pilot-public-facts-v1"),
    sourceId: z.enum([
      "city-berkeley-housing-element-2023",
      "city-berkeley-taxable-square-footage-9a47-nj4i"
    ]),
    status: z.literal("APPROVED"),
    termsReference: z.url()
  })
  .strict();

export const pilotPropertyProvenanceSchema = z
  .object({
    retrievedAt: z.iso.date(),
    sourceId: pilotSourceApprovalSchema.shape.sourceId,
    sourceRecordRef: requiredText(500),
    sourceUpdatedAt: z.iso.date()
  })
  .strict();

export const pilotPropertyApprovalSchema = z
  .object({
    affordableUnitCount: z.number().int().positive(),
    apn: z.string().regex(/^0\d{2} \d{9}$/),
    approvedAt: z.iso.date(),
    approvedByRole: requiredText(100),
    area: z.enum([
      "Southside",
      "Telegraph corridor",
      "Downtown Berkeley",
      "Northside",
      "Areas immediately west of campus"
    ]),
    canonicalAddress: requiredText(240),
    historicalRenterHousingAsOf: z.iso.date(),
    historicalRenterHousingClassification: z.literal("RENTER_HOUSING"),
    propertyId: z.uuid(),
    provenance: z.array(pilotPropertyProvenanceSchema).length(2),
    qualitySampleRef: requiredText(500),
    sourceIds: z.array(pilotSourceApprovalSchema.shape.sourceId).length(2)
  })
  .strict()
  .superRefine((value, context) => {
    const sourceIds = new Set(value.sourceIds);
    const provenanceIds = new Set(
      value.provenance.map((entry) => entry.sourceId)
    );

    if (
      sourceIds.size !== 2 ||
      provenanceIds.size !== 2 ||
      [...sourceIds].some((sourceId) => !provenanceIds.has(sourceId))
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Each property must have exactly one provenance record for both approved sources.",
        path: ["provenance"]
      });
    }
  });

export const pilotDataManifestSchema = z
  .object({
    properties: z.array(pilotPropertyApprovalSchema).length(10),
    schemaVersion: z.literal(1),
    sources: z.array(pilotSourceApprovalSchema).length(2)
  })
  .strict()
  .superRefine((value, context) => {
    if (
      new Set(value.properties.map((property) => property.propertyId)).size !==
      10
    ) {
      context.addIssue({
        code: "custom",
        message: "Pilot property IDs must be unique.",
        path: ["properties"]
      });
    }
    if (
      new Set(value.properties.map((property) => property.canonicalAddress))
        .size !== 10
    ) {
      context.addIssue({
        code: "custom",
        message: "Pilot canonical addresses must be unique.",
        path: ["properties"]
      });
    }
    if (new Set(value.sources.map((source) => source.sourceId)).size !== 2) {
      context.addIssue({
        code: "custom",
        message: "Both approved sources must appear exactly once.",
        path: ["sources"]
      });
    }
  });

export const publicPropertyProvenanceSchema = z
  .object({
    name: z.string(),
    recordRef: z.string(),
    retrievedAt: z.iso.datetime(),
    sourceId: pilotSourceApprovalSchema.shape.sourceId,
    sourceUpdatedAt: z.iso.datetime(),
    url: z.url()
  })
  .strict();

export const publicHistoricalRenterHousingSchema = z
  .object({
    affordableUnitCount: z.number().int().positive(),
    asOf: z.iso.date(),
    classification: z.literal("RENTER_HOUSING"),
    fieldSetVersion: z.literal("ten-property-pilot-fields-v1"),
    provenance: z.array(publicPropertyProvenanceSchema).length(2)
  })
  .strict();

export type PilotDataManifest = z.infer<typeof pilotDataManifestSchema>;
export type PilotPropertyApproval = z.infer<typeof pilotPropertyApprovalSchema>;
export type PublicHistoricalRenterHousing = z.infer<
  typeof publicHistoricalRenterHousingSchema
>;
