export type HealthStatus = "ok";

export interface ApiHealth {
  service: "api";
  status: HealthStatus;
}

export interface DatabaseHealth {
  connected: true;
  service: "database";
  status: HealthStatus;
}

export {
  officialRecordFixtureInputSchema,
  officialRecordScopeSchema,
  officialRecordSeveritySchema,
  officialRecordsResponseSchema,
  officialRecordStatusSchema,
  publicOfficialRecordSchema,
  publicRentRecordSchema,
  rentCoverageSchema,
  rentFieldStateSchema,
  rentRecordResponseSchema,
  rentRecordFixtureInputSchema,
  type OfficialRecordFixtureInput,
  type PublicOfficialRecord,
  type PublicRentRecord,
  type RentRecordFixtureInput
} from "./evidence.js";

export {
  fictionalIngestionBatchSchema,
  ingestionAdapterErrorSchema,
  ingestionContractVersion,
  ingestionRowErrorSchema,
  ingestionSourceRecordSchema,
  ingestionSummarySchema,
  type FictionalIngestionBatch,
  type IngestionAdapterError,
  type IngestionSourceRecord,
  type IngestionSummary
} from "./ingestion.js";

export {
  addressAliasCreateInputSchema,
  addressAliasStatusSchema,
  demoDataNotice,
  normalizeAddressIdentity,
  normalizeAddressSearch,
  normalizeParcelIdentifier,
  normalizeUnitLabel,
  parseAddressSearch,
  propertyCreateInputSchema,
  propertySearchMatchKindSchema,
  propertySearchQuerySchema,
  propertySearchResponseSchema,
  propertySearchResultSchema,
  publicAddressAliasSchema,
  publicPropertySchema,
  publicUnitSchema,
  researchRequestInputSchema,
  researchRequestResponseSchema,
  scopedEntityReferenceSchema,
  unitCreateInputSchema,
  type AddressAliasCreateInput,
  type AddressAliasStatus,
  type ParsedAddressSearch,
  type PropertyCreateInput,
  type PropertySearchQuery,
  type PropertySearchResponse,
  type PropertySearchResult,
  type PublicProperty,
  type PublicUnit,
  type ResearchRequestInput,
  type ResearchRequestResponse,
  type ScopedEntityReference,
  type UnitCreateInput
} from "./property.js";
