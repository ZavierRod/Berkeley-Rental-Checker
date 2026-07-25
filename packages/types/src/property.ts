import { z } from "zod";

import {
  publicOfficialRecordSchema,
  publicRentRecordSchema
} from "./evidence.js";
import {
  publicEvidenceChangeSchema,
  publicSourceCoverageSchema
} from "./coverage.js";
import { publicRelationshipGraphSchema } from "./relationships.js";
import { publicHistoricalRenterHousingSchema } from "./pilot-cohort.js";

const currentYear = new Date().getUTCFullYear();

const requiredText = (maximum: number) => z.string().trim().min(1).max(maximum);

export function normalizeAddressIdentity(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const streetSuffixes: Record<string, string> = {
  avenue: "ave",
  boulevard: "blvd",
  court: "ct",
  drive: "dr",
  lane: "ln",
  place: "pl",
  road: "rd",
  street: "st",
  terrace: "ter"
};

export function normalizeAddressSearch(value: string): string {
  return normalizeAddressIdentity(value)
    .replace(
      /\b(avenue|boulevard|court|drive|lane|place|road|street|terrace)\b/g,
      (suffix) => streetSuffixes[suffix] ?? suffix
    )
    .replace(/\bcalifornia\b/g, "ca");
}

export interface ParsedAddressSearch {
  normalizedAddress: string;
  normalizedAddressIdentity: string;
  normalizedUnitLabel: string | null;
}

export function parseAddressSearch(value: string): ParsedAddressSearch {
  const normalized = normalizeAddressSearch(value);
  const normalizedIdentity = normalizeAddressIdentity(value);
  const unitMatch = normalized.match(
    /(?:^|\s)(?:apartment|apt|unit|#)\s*([a-z0-9][a-z0-9._-]*)\s*$/
  );
  const identityUnitMatch = normalizedIdentity.match(
    /(?:^|\s)(?:apartment|apt|unit|#)\s*([a-z0-9][a-z0-9._-]*)\s*$/
  );

  if (!unitMatch?.[1]) {
    return {
      normalizedAddress: normalized,
      normalizedAddressIdentity: normalizedIdentity,
      normalizedUnitLabel: null
    };
  }

  return {
    normalizedAddress: normalized
      .slice(0, unitMatch.index)
      .replace(/\s+/g, " ")
      .trim(),
    normalizedAddressIdentity: normalizedIdentity
      .slice(0, identityUnitMatch?.index ?? normalizedIdentity.length)
      .replace(/\s+/g, " ")
      .trim(),
    normalizedUnitLabel: normalizeUnitLabel(unitMatch[1])
  };
}

export function normalizeParcelIdentifier(value: string): string {
  return value
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function normalizeUnitLabel(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/^(?:apartment|apt|unit)\s*/i, "")
    .replace(/^#\s*/, "")
    .replace(/[.\s_-]+/g, "");
}

const optionalReviewDateSchema = z.date().nullable().optional();

const coordinateFields = {
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional()
};

export const propertyCreateInputSchema = z
  .object({
    city: requiredText(100),
    displayAddress: requiredText(240),
    isFictional: z.boolean(),
    neighborhood: requiredText(120).nullable().optional(),
    parcelNumber: requiredText(40).nullable().optional(),
    postalCode: z
      .string()
      .trim()
      .regex(/^\d{5}(?:-\d{4})?$/)
      .nullable()
      .optional(),
    propertyType: requiredText(80).nullable().optional(),
    sourceReviewedAt: optionalReviewDateSchema,
    state: z
      .string()
      .trim()
      .length(2)
      .transform((value) => value.toUpperCase()),
    streetName: requiredText(160),
    streetNumber: requiredText(20),
    unitCount: z.number().int().min(0).max(10_000).nullable().optional(),
    yearBuilt: z
      .number()
      .int()
      .min(1600)
      .max(currentYear + 1)
      .nullable()
      .optional(),
    ...coordinateFields
  })
  .superRefine((value, context) => {
    const hasLatitude = value.latitude != null;
    const hasLongitude = value.longitude != null;

    if (hasLatitude !== hasLongitude) {
      context.addIssue({
        code: "custom",
        message: "Latitude and longitude must be provided together.",
        path: hasLatitude ? ["longitude"] : ["latitude"]
      });
    }
  })
  .transform((value) => ({
    ...value,
    normalizedAddress: normalizeAddressIdentity(value.displayAddress),
    parcelNumber:
      value.parcelNumber == null
        ? value.parcelNumber
        : normalizeParcelIdentifier(value.parcelNumber)
  }));

export const addressAliasStatusSchema = z.enum([
  "ACTIVE",
  "SUPERSEDED",
  "REJECTED"
]);

export const addressAliasCreateInputSchema = z
  .object({
    displayAddress: requiredText(240),
    isFictional: z.boolean(),
    propertyId: z.uuid(),
    source: requiredText(120),
    sourceReviewedAt: optionalReviewDateSchema,
    status: addressAliasStatusSchema.default("ACTIVE"),
    supersededById: z.uuid().nullable().optional()
  })
  .superRefine((value, context) => {
    const hasSuccessor = value.supersededById != null;

    if (value.status === "SUPERSEDED" && !hasSuccessor) {
      context.addIssue({
        code: "custom",
        message: "A superseded alias must identify its successor.",
        path: ["supersededById"]
      });
    }

    if (value.status !== "SUPERSEDED" && hasSuccessor) {
      context.addIssue({
        code: "custom",
        message: "Only a superseded alias may identify a successor.",
        path: ["supersededById"]
      });
    }
  })
  .transform((value) => ({
    ...value,
    normalizedAddress: normalizeAddressIdentity(value.displayAddress)
  }));

const fractionalCountSchema = z
  .number()
  .min(0)
  .max(100)
  .refine((value) => Number.isInteger(value * 4), {
    message: "Count must use quarter-unit increments."
  });

export const unitCreateInputSchema = z
  .object({
    bathroomCount: fractionalCountSchema.nullable().optional(),
    bedroomCount: fractionalCountSchema.nullable().optional(),
    isFictional: z.boolean(),
    propertyId: z.uuid(),
    sourceReviewedAt: optionalReviewDateSchema,
    unitLabel: requiredText(80)
  })
  .transform((value) => ({
    ...value,
    normalizedUnitLabel: normalizeUnitLabel(value.unitLabel)
  }))
  .refine((value) => value.normalizedUnitLabel.length > 0, {
    message: "Unit label must contain an identity after normalization.",
    path: ["unitLabel"]
  });

export const scopedEntityReferenceSchema = z.discriminatedUnion("scope", [
  z.object({
    propertyId: z.uuid(),
    scope: z.literal("PROPERTY"),
    unitId: z.never().optional()
  }),
  z.object({
    propertyId: z.uuid(),
    scope: z.literal("UNIT"),
    unitId: z.uuid()
  })
]);

export const demoDataNotice =
  "Fictional demo data for product testing. It does not describe a real rental property.";

export const pilotDataNotice =
  "Limited invite-only pilot facts from City of Berkeley sources. Rental classification and affordable-unit count are historical 2023 facts; missing evidence does not mean no issues.";

export const publicUnitSchema = z.object({
  bathroomCount: z.number().nullable(),
  bedroomCount: z.number().nullable(),
  id: z.uuid(),
  isFictional: z.boolean(),
  label: z.string(),
  rentRecord: publicRentRecordSchema.nullable(),
  scope: z.object({
    propertyId: z.uuid(),
    type: z.literal("UNIT"),
    unitId: z.uuid()
  }),
  sourceReviewedAt: z.iso.datetime().nullable()
});

export const publicAddressAliasSchema = z.object({
  address: z.string(),
  source: z.string()
});

export const publicPropertySchema = z.object({
  address: z.object({
    city: z.string(),
    display: z.string(),
    postalCode: z.string().nullable(),
    state: z.string()
  }),
  aliases: z.array(publicAddressAliasSchema),
  asOf: z.iso.datetime(),
  changes: z.array(publicEvidenceChangeSchema),
  demoData: z.boolean(),
  demoNotice: z.string(),
  historicalRenterHousing: publicHistoricalRenterHousingSchema.nullable(),
  id: z.uuid(),
  isFictional: z.boolean(),
  neighborhood: z.string().nullable(),
  officialRecords: z.array(publicOfficialRecordSchema),
  parcelNumber: z.string().nullable(),
  propertyType: z.string().nullable(),
  relationshipGraph: publicRelationshipGraphSchema,
  scope: z.object({
    propertyId: z.uuid(),
    type: z.literal("PROPERTY")
  }),
  sourceReviewedAt: z.iso.datetime().nullable(),
  sourceCoverage: z.array(publicSourceCoverageSchema),
  unitCount: z.number().int().nullable(),
  units: z.array(publicUnitSchema),
  yearBuilt: z.number().int().nullable()
});

export const propertySearchMatchKindSchema = z.enum([
  "EXACT",
  "ALIAS",
  "CLOSE_MATCH"
]);

export const propertySearchResultSchema = z.object({
  address: z.string(),
  demoData: z.boolean(),
  demoNotice: z.string(),
  matchedAddress: z.string(),
  matchedUnit: z
    .object({
      id: z.uuid(),
      label: z.string()
    })
    .nullable(),
  matchExplanation: z.string(),
  matchKind: propertySearchMatchKindSchema,
  neighborhood: z.string().nullable(),
  propertyId: z.uuid(),
  rank: z.number().min(0).max(1)
});

export const propertySearchResponseSchema = z.object({
  data: z.array(propertySearchResultSchema),
  meta: z.object({
    demoData: z.boolean(),
    demoNotice: z.string(),
    normalizedQuery: z.string(),
    query: z.string(),
    resultCount: z.number().int().nonnegative()
  })
});

export const propertySearchQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(10).default(5),
  q: z.string().trim().min(2).max(240)
});

export const researchRequestInputSchema = z
  .object({
    address: z.string().trim().min(8).max(240)
  })
  .superRefine((value, context) => {
    const normalized = normalizeAddressSearch(value.address);

    if (!/^\d+[a-z]?\s+\S+/i.test(normalized)) {
      context.addIssue({
        code: "custom",
        message: "Enter a street number and street name.",
        path: ["address"]
      });
    }

    if (!/\bberkeley\b/i.test(normalized) || !/\bca\b/i.test(normalized)) {
      context.addIssue({
        code: "custom",
        message: "Research requests currently support Berkeley, CA addresses.",
        path: ["address"]
      });
    }
  })
  .transform((value) => ({
    displayAddress: value.address.replace(/\s+/g, " ").trim(),
    normalizedAddress: normalizeAddressSearch(value.address)
  }));

export const researchRequestResponseSchema = z.object({
  data: z.object({
    created: z.boolean(),
    displayAddress: z.string(),
    id: z.uuid(),
    normalizedAddress: z.string(),
    requestCount: z.number().int().positive(),
    status: z.literal("QUEUED")
  }),
  message: z.string()
});

export type AddressAliasCreateInput = z.infer<
  typeof addressAliasCreateInputSchema
>;
export type AddressAliasStatus = z.infer<typeof addressAliasStatusSchema>;
export type PropertyCreateInput = z.infer<typeof propertyCreateInputSchema>;
export type PropertySearchQuery = z.infer<typeof propertySearchQuerySchema>;
export type PropertySearchResponse = z.infer<
  typeof propertySearchResponseSchema
>;
export type PropertySearchResult = z.infer<typeof propertySearchResultSchema>;
export type PublicProperty = z.infer<typeof publicPropertySchema>;
export type PublicUnit = z.infer<typeof publicUnitSchema>;
export type ResearchRequestInput = z.input<typeof researchRequestInputSchema>;
export type ResearchRequestResponse = z.infer<
  typeof researchRequestResponseSchema
>;
export type ScopedEntityReference = z.infer<typeof scopedEntityReferenceSchema>;
export type UnitCreateInput = z.infer<typeof unitCreateInputSchema>;
