import { z } from "zod";

import {
  propertyRelationshipRoleSchema,
  publicRelationshipReviewStateSchema,
  relationshipMatchMethodSchema
} from "./relationships.js";

export function normalizeOrganizationName(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const organizationSearchQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(10).default(8),
  q: z.string().trim().min(2).max(120)
});

export const organizationSearchMatchKindSchema = z.enum([
  "EXACT_NAME",
  "ALIAS",
  "CLOSE_MATCH"
]);

export const organizationSearchResultSchema = z.object({
  aliases: z.array(z.string()),
  displayName: z.string(),
  entityType: z.string(),
  id: z.uuid(),
  jurisdiction: z.string().nullable(),
  matchExplanation: z.string(),
  matchedName: z.string(),
  matchKind: organizationSearchMatchKindSchema,
  possibleAssociationCount: z.number().int().nonnegative(),
  reviewedAssociationCount: z.number().int().nonnegative(),
  roles: z.array(propertyRelationshipRoleSchema),
  similarity: z.number().min(0).max(1)
});

export const organizationSearchResponseSchema = z.object({
  data: z.array(organizationSearchResultSchema),
  meta: z.object({
    demoData: z.literal(true),
    normalizedQuery: z.string(),
    query: z.string(),
    resultCount: z.number().int().nonnegative()
  })
});

const sourceCoverageCountsSchema = z.object({
  error: z.number().int().nonnegative(),
  found: z.number().int().nonnegative(),
  noMatchingData: z.number().int().nonnegative(),
  notChecked: z.number().int().nonnegative(),
  partial: z.number().int().nonnegative(),
  propertiesWithoutSnapshot: z.number().int().nonnegative(),
  unavailable: z.number().int().nonnegative()
});

const officialRecordCountsSchema = z.object({
  active: z.number().int().nonnegative(),
  resolved: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  unknown: z.number().int().nonnegative()
});

export const publicOrganizationAssociationSchema = z.object({
  confidence: z.number().min(0).max(1).nullable(),
  isCurrent: z.boolean(),
  matchMethod: relationshipMatchMethodSchema,
  property: z.object({
    address: z.string(),
    id: z.uuid(),
    reportUrl: z.string()
  }),
  relationshipId: z.uuid(),
  representedUnits: z.number().int().nonnegative().nullable(),
  reviewState: publicRelationshipReviewStateSchema,
  role: propertyRelationshipRoleSchema,
  source: z.object({
    date: z.iso.date().nullable(),
    isStale: z.boolean().nullable(),
    name: z.string(),
    staleAfterHours: z.number().int().positive().nullable(),
    url: z.string()
  }),
  officialRecords: officialRecordCountsSchema.extend({
    href: z.string()
  }),
  validity: z.object({
    from: z.iso.date().nullable(),
    to: z.iso.date().nullable()
  }),
  wording: z.string()
});

export const publicOrganizationProfileSchema = z.object({
  aliases: z.array(
    z.object({
      name: z.string(),
      reviewedAt: z.iso.datetime().nullable(),
      source: z.object({ name: z.string(), url: z.string() })
    })
  ),
  asOf: z.iso.datetime(),
  correctionUrl: z.string(),
  demoData: z.literal(true),
  displayName: z.string(),
  entityType: z.string(),
  id: z.uuid(),
  jurisdiction: z.string().nullable(),
  lastReviewedAt: z.iso.datetime().nullable(),
  legalName: z.string(),
  officialRecordContext: officialRecordCountsSchema.extend({
    normalizedPer10Units: z.number().nonnegative().nullable(),
    normalizedPerProperty: z.number().nonnegative().nullable()
  }),
  portfolio: z.object({
    currentReviewedPropertyCount: z.number().int().nonnegative(),
    historicalReviewedPropertyCount: z.number().int().nonnegative(),
    possiblePropertyCount: z.number().int().nonnegative(),
    representedUnitCount: z.number().int().nonnegative(),
    scope: z.literal("FICTIONAL_BERKELEY_DEMO_CATALOG"),
    sourceCoverage: sourceCoverageCountsSchema,
    timeWindow: z.object({
      asOf: z.iso.datetime(),
      from: z.iso.date().nullable(),
      to: z.iso.date().nullable()
    })
  }),
  possibleAssociations: z.array(publicOrganizationAssociationSchema),
  reviewedAssociations: z.array(publicOrganizationAssociationSchema),
  roles: z.array(propertyRelationshipRoleSchema)
});

export type OrganizationSearchQuery = z.infer<
  typeof organizationSearchQuerySchema
>;
export type OrganizationSearchResponse = z.infer<
  typeof organizationSearchResponseSchema
>;
export type PublicOrganizationProfile = z.infer<
  typeof publicOrganizationProfileSchema
>;
