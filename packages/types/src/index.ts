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
  accountExportSchema,
  authenticatedUserSchema,
  localLoginInputSchema,
  localRegisterInputSchema,
  roleUpdateInputSchema,
  sessionResponseSchema,
  userProfileUpdateInputSchema,
  userRoleSchema,
  userStatusSchema,
  type AuthenticatedUser,
  type LocalLoginInput,
  type LocalRegisterInput,
  type RoleUpdateInput,
  type UserProfileUpdateInput
} from "./auth.js";

export {
  organizationSearchMatchKindSchema,
  normalizeOrganizationName,
  organizationSearchQuerySchema,
  organizationSearchResponseSchema,
  organizationSearchResultSchema,
  publicOrganizationAssociationSchema,
  publicOrganizationProfileSchema,
  type OrganizationSearchQuery,
  type OrganizationSearchResponse,
  type PublicOrganizationProfile
} from "./organization.js";

export {
  evidenceChangeTypeSchema,
  publicEvidenceChangeSchema,
  publicSourceCoverageSchema,
  sourceCoverageStateSchema,
  type PublicEvidenceChange,
  type PublicSourceCoverage
} from "./coverage.js";

export {
  organizationRelationshipCreateSchema,
  organizationRelationshipRoleSchema,
  propertyRelationshipCreateSchema,
  propertyRelationshipRoleSchema,
  publicOrganizationRelationshipSchema,
  publicPropertyRelationshipSchema,
  publicRelationshipGraphSchema,
  publicRelationshipReviewStateSchema,
  relationshipMatchMethodSchema,
  relationshipReviewInputSchema,
  relationshipReviewStateSchema,
  type OrganizationRelationshipCreateInput,
  type PropertyRelationshipCreateInput,
  type PublicRelationshipGraph,
  type RelationshipReviewInput
} from "./relationships.js";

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

export {
  malwareScanStatusSchema,
  managementRatingAggregateSchema,
  managementRatingDimensionSchema,
  moderationActionSchema,
  moderationInputSchema,
  privateReviewDetailSchema,
  privateReviewSchema,
  privateVerificationSchema,
  publicReviewListSchema,
  publicVerifiedReviewSchema,
  proofTypeSchema,
  reviewCategorySchema,
  reviewCreateInputSchema,
  reviewEventScopeSchema,
  reviewFrequencySchema,
  reviewQuestionSchema,
  reviewReportStateSchema,
  reviewReportInputSchema,
  reviewResolutionSchema,
  reviewResponseSpeedSchema,
  reviewSaveInputSchema,
  reviewScopeSchema,
  reviewStatusSchema,
  reviewSubmitInputSchema,
  tenantStatusSchema,
  tenancyVerificationStatusSchema,
  tenancyVerificationDecisionSchema,
  verificationAccessInputSchema,
  verificationInitiateInputSchema,
  verificationInitiateResponseSchema,
  verificationScanInputSchema,
  verificationUploadInputSchema,
  type PrivateReview,
  type ManagementRatingAggregate,
  type ModerationInput,
  type PublicVerifiedReview,
  type ReviewCreateInput,
  type ReviewSaveInput,
  type ReviewSubmitInput,
  type VerificationInitiateInput,
  type VerificationUploadInput
} from "./review.js";
