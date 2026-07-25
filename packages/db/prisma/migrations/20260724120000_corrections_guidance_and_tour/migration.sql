-- CreateEnum
CREATE TYPE "CorrectionRequestType" AS ENUM ('FIELD_CORRECTION', 'RESOLUTION_EVIDENCE', 'ENTITY_LINK', 'REVIEW_DISPUTE', 'PROFILE_CLAIM');

-- CreateEnum
CREATE TYPE "CorrectionRequestStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'NEEDS_INFORMATION', 'ACCEPTED', 'PARTIALLY_ACCEPTED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "CorrectionTargetType" AS ENUM ('PROPERTY', 'OFFICIAL_RECORD', 'RENT_RECORD', 'PROPERTY_RELATIONSHIP', 'ORGANIZATION', 'REVIEW');

-- CreateEnum
CREATE TYPE "CorrectionResolutionOutcome" AS ENUM ('ACCEPTED', 'PARTIALLY_ACCEPTED', 'REJECTED', 'REQUEST_MORE_INFORMATION');

-- CreateEnum
CREATE TYPE "CorrectionEvidenceAccessAction" AS ENUM ('UPLOADED', 'METADATA_VIEWED', 'CONTENT_ACCESSED', 'DELETED');

-- CreateEnum
CREATE TYPE "OrganizationClaimStatus" AS ENUM ('VERIFIED', 'REVOKED');

-- CreateEnum
CREATE TYPE "OwnerResponseStatus" AS ENUM ('PENDING_MODERATION', 'CHANGES_REQUESTED', 'PUBLISHED', 'REJECTED', 'REMOVED');

-- CreateEnum
CREATE TYPE "OwnerResponseModerationAction" AS ENUM ('APPROVE', 'APPROVE_WITH_REDACTIONS', 'REQUEST_CHANGES', 'REJECT', 'REMOVE');

-- CreateEnum
CREATE TYPE "TenantResourceCategory" AS ENUM ('EMERGENCY', 'OFFICIAL', 'CAMPUS', 'FAIR_HOUSING', 'TENANT_ORGANIZATION', 'MEDIATION', 'UTILITY_SUPPORT');

-- CreateTable
CREATE TABLE "correction_requests" (
    "id" UUID NOT NULL,
    "submitter_user_id" UUID NOT NULL,
    "request_type" "CorrectionRequestType" NOT NULL,
    "status" "CorrectionRequestStatus" NOT NULL DEFAULT 'SUBMITTED',
    "target_type" "CorrectionTargetType" NOT NULL,
    "property_id" UUID,
    "official_record_id" UUID,
    "rent_record_id" UUID,
    "property_relationship_id" UUID,
    "organization_id" UUID,
    "review_id" UUID,
    "disputed_field" VARCHAR(120),
    "explanation" VARCHAR(3000) NOT NULL,
    "proposed_value" JSONB,
    "public_under_review" BOOLEAN NOT NULL DEFAULT false,
    "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "correction_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "correction_evidence" (
    "id" UUID NOT NULL,
    "correction_id" UUID NOT NULL,
    "storage_key" VARCHAR(240) NOT NULL,
    "content_type" VARCHAR(100) NOT NULL,
    "byte_size" INTEGER NOT NULL,
    "content_sha256" CHAR(64) NOT NULL,
    "uploaded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "correction_evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "correction_evidence_access_events" (
    "id" UUID NOT NULL,
    "evidence_id" UUID NOT NULL,
    "actor_user_id" UUID NOT NULL,
    "action" "CorrectionEvidenceAccessAction" NOT NULL,
    "reason" VARCHAR(240) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "correction_evidence_access_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "correction_resolutions" (
    "id" UUID NOT NULL,
    "correction_id" UUID NOT NULL,
    "resolver_user_id" UUID NOT NULL,
    "outcome" "CorrectionResolutionOutcome" NOT NULL,
    "public_decision_summary" VARCHAR(1000) NOT NULL,
    "private_notes" VARCHAR(2000) NOT NULL,
    "applied_value" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "correction_resolutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public_material_changes" (
    "id" UUID NOT NULL,
    "correction_id" UUID NOT NULL,
    "property_id" UUID,
    "organization_id" UUID,
    "review_id" UUID,
    "target_label" VARCHAR(160) NOT NULL,
    "summary" VARCHAR(1000) NOT NULL,
    "effective_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "public_material_changes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_claims" (
    "id" UUID NOT NULL,
    "correction_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "OrganizationClaimStatus" NOT NULL DEFAULT 'VERIFIED',
    "verified_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organization_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "owner_responses" (
    "id" UUID NOT NULL,
    "review_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "author_user_id" UUID NOT NULL,
    "claim_id" UUID NOT NULL,
    "status" "OwnerResponseStatus" NOT NULL DEFAULT 'PENDING_MODERATION',
    "body" VARCHAR(2000) NOT NULL,
    "public_body" VARCHAR(2000),
    "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMPTZ(3),
    "removed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "owner_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "owner_response_moderation_events" (
    "id" UUID NOT NULL,
    "response_id" UUID NOT NULL,
    "actor_user_id" UUID NOT NULL,
    "action" "OwnerResponseModerationAction" NOT NULL,
    "previous_status" "OwnerResponseStatus" NOT NULL,
    "new_status" "OwnerResponseStatus" NOT NULL,
    "note" VARCHAR(1000) NOT NULL,
    "redactions" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "owner_response_moderation_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_user_id" UUID,
    "entity_type" VARCHAR(80) NOT NULL,
    "entity_id" UUID NOT NULL,
    "action" VARCHAR(100) NOT NULL,
    "before_payload" JSONB,
    "after_payload" JSONB,
    "public_summary" VARCHAR(1000),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_resources" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "name" VARCHAR(180) NOT NULL,
    "category" "TenantResourceCategory" NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "url" VARCHAR(1000) NOT NULL,
    "phone" VARCHAR(80),
    "availability_note" VARCHAR(240),
    "is_emergency" BOOLEAN NOT NULL DEFAULT false,
    "is_official" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "reviewed_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tenant_resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tour_checklists" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tour_checklists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tour_checklist_items" (
    "id" UUID NOT NULL,
    "checklist_id" UUID NOT NULL,
    "item_key" VARCHAR(80) NOT NULL,
    "label" VARCHAR(240) NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "private_note" VARCHAR(2000),
    "sort_order" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tour_checklist_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "correction_requests_status_submitted_idx" ON "correction_requests"("status", "submitted_at");

-- CreateIndex
CREATE INDEX "correction_requests_property_status_idx" ON "correction_requests"("property_id", "status");

-- CreateIndex
CREATE INDEX "correction_requests_org_status_idx" ON "correction_requests"("organization_id", "status");

-- CreateIndex
CREATE INDEX "correction_requests_review_status_idx" ON "correction_requests"("review_id", "status");

-- CreateIndex
CREATE INDEX "correction_requests_submitter_created_idx" ON "correction_requests"("submitter_user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "correction_evidence_storage_key_key" ON "correction_evidence"("storage_key");

-- CreateIndex
CREATE INDEX "correction_evidence_correction_uploaded_idx" ON "correction_evidence"("correction_id", "uploaded_at");

-- CreateIndex
CREATE INDEX "correction_evidence_access_evidence_created_idx" ON "correction_evidence_access_events"("evidence_id", "created_at");

-- CreateIndex
CREATE INDEX "correction_evidence_access_actor_created_idx" ON "correction_evidence_access_events"("actor_user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "correction_resolutions_correction_key" ON "correction_resolutions"("correction_id");

-- CreateIndex
CREATE INDEX "correction_resolutions_resolver_created_idx" ON "correction_resolutions"("resolver_user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "public_material_changes_correction_key" ON "public_material_changes"("correction_id");

-- CreateIndex
CREATE INDEX "public_material_changes_property_effective_idx" ON "public_material_changes"("property_id", "effective_at");

-- CreateIndex
CREATE INDEX "public_material_changes_org_effective_idx" ON "public_material_changes"("organization_id", "effective_at");

-- CreateIndex
CREATE INDEX "public_material_changes_review_effective_idx" ON "public_material_changes"("review_id", "effective_at");

-- CreateIndex
CREATE UNIQUE INDEX "organization_claims_correction_key" ON "organization_claims"("correction_id");

-- CreateIndex
CREATE INDEX "organization_claims_user_status_idx" ON "organization_claims"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "organization_claims_org_user_key" ON "organization_claims"("organization_id", "user_id");

-- CreateIndex
CREATE INDEX "owner_responses_status_submitted_idx" ON "owner_responses"("status", "submitted_at");

-- CreateIndex
CREATE UNIQUE INDEX "owner_responses_review_org_key" ON "owner_responses"("review_id", "organization_id");

-- CreateIndex
CREATE INDEX "owner_response_moderation_response_created_idx" ON "owner_response_moderation_events"("response_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_created_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_created_idx" ON "audit_logs"("actor_user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_resources_slug_key" ON "tenant_resources"("slug");

-- CreateIndex
CREATE INDEX "tenant_resources_active_sort_idx" ON "tenant_resources"("active", "sort_order");

-- CreateIndex
CREATE INDEX "tour_checklists_user_property_idx" ON "tour_checklists"("user_id", "property_id");

-- CreateIndex
CREATE INDEX "tour_checklist_items_checklist_sort_idx" ON "tour_checklist_items"("checklist_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "tour_checklist_items_checklist_key" ON "tour_checklist_items"("checklist_id", "item_key");

-- RenameForeignKey
ALTER TABLE "management_ratings" RENAME CONSTRAINT "management_ratings_review_fkey" TO "management_ratings_review_id_fkey";

-- RenameForeignKey
ALTER TABLE "public_review_reports" RENAME CONSTRAINT "public_review_reports_review_fkey" TO "public_review_reports_review_id_fkey";

-- RenameForeignKey
ALTER TABLE "review_moderation_actions" RENAME CONSTRAINT "review_moderation_actor_fkey" TO "review_moderation_actions_actor_user_id_fkey";

-- RenameForeignKey
ALTER TABLE "review_moderation_actions" RENAME CONSTRAINT "review_moderation_review_fkey" TO "review_moderation_actions_review_id_fkey";

-- RenameForeignKey
ALTER TABLE "review_publications" RENAME CONSTRAINT "review_publications_review_fkey" TO "review_publications_review_id_fkey";

-- AddForeignKey
ALTER TABLE "correction_requests" ADD CONSTRAINT "correction_requests_submitter_user_id_fkey" FOREIGN KEY ("submitter_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_requests" ADD CONSTRAINT "correction_requests_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_requests" ADD CONSTRAINT "correction_requests_official_record_id_fkey" FOREIGN KEY ("official_record_id") REFERENCES "official_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_requests" ADD CONSTRAINT "correction_requests_rent_record_id_fkey" FOREIGN KEY ("rent_record_id") REFERENCES "rent_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_requests" ADD CONSTRAINT "correction_requests_property_relationship_id_fkey" FOREIGN KEY ("property_relationship_id") REFERENCES "property_relationships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_requests" ADD CONSTRAINT "correction_requests_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_requests" ADD CONSTRAINT "correction_requests_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey

-- AddForeignKey
ALTER TABLE "correction_evidence" ADD CONSTRAINT "correction_evidence_correction_id_fkey" FOREIGN KEY ("correction_id") REFERENCES "correction_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_evidence_access_events" ADD CONSTRAINT "correction_evidence_access_events_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "correction_evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_evidence_access_events" ADD CONSTRAINT "correction_evidence_access_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_resolutions" ADD CONSTRAINT "correction_resolutions_correction_id_fkey" FOREIGN KEY ("correction_id") REFERENCES "correction_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_resolutions" ADD CONSTRAINT "correction_resolutions_resolver_user_id_fkey" FOREIGN KEY ("resolver_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public_material_changes" ADD CONSTRAINT "public_material_changes_correction_id_fkey" FOREIGN KEY ("correction_id") REFERENCES "correction_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public_material_changes" ADD CONSTRAINT "public_material_changes_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public_material_changes" ADD CONSTRAINT "public_material_changes_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public_material_changes" ADD CONSTRAINT "public_material_changes_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_claims" ADD CONSTRAINT "organization_claims_correction_id_fkey" FOREIGN KEY ("correction_id") REFERENCES "correction_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_claims" ADD CONSTRAINT "organization_claims_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_claims" ADD CONSTRAINT "organization_claims_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "owner_responses" ADD CONSTRAINT "owner_responses_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "owner_responses" ADD CONSTRAINT "owner_responses_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "owner_responses" ADD CONSTRAINT "owner_responses_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "owner_responses" ADD CONSTRAINT "owner_responses_claim_id_fkey" FOREIGN KEY ("claim_id") REFERENCES "organization_claims"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "owner_response_moderation_events" ADD CONSTRAINT "owner_response_moderation_events_response_id_fkey" FOREIGN KEY ("response_id") REFERENCES "owner_responses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "owner_response_moderation_events" ADD CONSTRAINT "owner_response_moderation_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_checklists" ADD CONSTRAINT "tour_checklists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_checklists" ADD CONSTRAINT "tour_checklists_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_checklists" ADD CONSTRAINT "tour_checklists_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tour_checklist_items" ADD CONSTRAINT "tour_checklist_items_checklist_id_fkey" FOREIGN KEY ("checklist_id") REFERENCES "tour_checklists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Workflow and privacy invariants.
ALTER TABLE "correction_requests"
  ADD CONSTRAINT "correction_requests_exact_target_check"
  CHECK (num_nonnulls(
    "property_id",
    "official_record_id",
    "rent_record_id",
    "property_relationship_id",
    "organization_id",
    "review_id"
  ) = 1),
  ADD CONSTRAINT "correction_requests_target_type_check"
  CHECK (
    ("target_type" = 'PROPERTY' AND "property_id" IS NOT NULL) OR
    ("target_type" = 'OFFICIAL_RECORD' AND "official_record_id" IS NOT NULL) OR
    ("target_type" = 'RENT_RECORD' AND "rent_record_id" IS NOT NULL) OR
    ("target_type" = 'PROPERTY_RELATIONSHIP' AND "property_relationship_id" IS NOT NULL) OR
    ("target_type" = 'ORGANIZATION' AND "organization_id" IS NOT NULL) OR
    ("target_type" = 'REVIEW' AND "review_id" IS NOT NULL)
  ),
  ADD CONSTRAINT "correction_requests_type_target_check"
  CHECK (
    ("request_type" = 'FIELD_CORRECTION' AND "target_type" IN ('PROPERTY', 'OFFICIAL_RECORD', 'RENT_RECORD')) OR
    ("request_type" = 'RESOLUTION_EVIDENCE' AND "target_type" = 'OFFICIAL_RECORD') OR
    ("request_type" = 'ENTITY_LINK' AND "target_type" = 'PROPERTY_RELATIONSHIP') OR
    ("request_type" = 'REVIEW_DISPUTE' AND "target_type" = 'REVIEW') OR
    ("request_type" = 'PROFILE_CLAIM' AND "target_type" = 'ORGANIZATION')
  ),
  ADD CONSTRAINT "correction_requests_resolution_time_check"
  CHECK (
    ("status" IN ('ACCEPTED', 'PARTIALLY_ACCEPTED', 'REJECTED') AND "resolved_at" IS NOT NULL)
    OR
    ("status" NOT IN ('ACCEPTED', 'PARTIALLY_ACCEPTED', 'REJECTED') AND "resolved_at" IS NULL)
  );

ALTER TABLE "correction_evidence"
  ADD CONSTRAINT "correction_evidence_size_check"
  CHECK ("byte_size" BETWEEN 1 AND 5242880),
  ADD CONSTRAINT "correction_evidence_hash_check"
  CHECK ("content_sha256" ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT "correction_evidence_type_check"
  CHECK ("content_type" IN ('application/pdf', 'image/jpeg', 'image/png'));

ALTER TABLE "public_material_changes"
  ADD CONSTRAINT "public_material_changes_scope_check"
  CHECK (num_nonnulls("property_id", "organization_id", "review_id") >= 1);

ALTER TABLE "organization_claims"
  ADD CONSTRAINT "organization_claims_revocation_check"
  CHECK (
    ("status" = 'VERIFIED' AND "revoked_at" IS NULL)
    OR
    ("status" = 'REVOKED' AND "revoked_at" IS NOT NULL)
  );

ALTER TABLE "owner_responses"
  ADD CONSTRAINT "owner_responses_publication_check"
  CHECK (
    ("status" = 'PUBLISHED' AND "public_body" IS NOT NULL AND "published_at" IS NOT NULL AND "removed_at" IS NULL)
    OR
    ("status" = 'REMOVED' AND "removed_at" IS NOT NULL)
    OR
    ("status" NOT IN ('PUBLISHED', 'REMOVED') AND "published_at" IS NULL AND "removed_at" IS NULL)
  );

ALTER TABLE "tenant_resources"
  ADD CONSTRAINT "tenant_resources_emergency_check"
  CHECK ("category" <> 'EMERGENCY' OR "is_emergency"),
  ADD CONSTRAINT "tenant_resources_sort_check"
  CHECK ("sort_order" BETWEEN 0 AND 10000);

CREATE UNIQUE INDEX "tour_checklists_user_property_building_key"
  ON "tour_checklists" ("user_id", "property_id")
  WHERE "unit_id" IS NULL;
CREATE UNIQUE INDEX "tour_checklists_user_property_unit_key"
  ON "tour_checklists" ("user_id", "property_id", "unit_id")
  WHERE "unit_id" IS NOT NULL;

CREATE OR REPLACE FUNCTION reject_append_only_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END;
$$;

CREATE TRIGGER "audit_logs_append_only"
BEFORE UPDATE OR DELETE ON "audit_logs"
FOR EACH ROW EXECUTE FUNCTION reject_append_only_change();

CREATE TRIGGER "correction_resolutions_append_only"
BEFORE UPDATE OR DELETE ON "correction_resolutions"
FOR EACH ROW EXECUTE FUNCTION reject_append_only_change();

CREATE TRIGGER "correction_evidence_access_append_only"
BEFORE UPDATE OR DELETE ON "correction_evidence_access_events"
FOR EACH ROW EXECUTE FUNCTION reject_append_only_change();

CREATE TRIGGER "owner_response_moderation_append_only"
BEFORE UPDATE OR DELETE ON "owner_response_moderation_events"
FOR EACH ROW EXECUTE FUNCTION reject_append_only_change();

CREATE OR REPLACE FUNCTION enforce_verified_profile_claim()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  request_row "correction_requests"%ROWTYPE;
BEGIN
  SELECT * INTO request_row
  FROM "correction_requests"
  WHERE "id" = NEW."correction_id";

  IF request_row."request_type" <> 'PROFILE_CLAIM'
     OR request_row."status" NOT IN ('ACCEPTED', 'PARTIALLY_ACCEPTED')
     OR request_row."organization_id" <> NEW."organization_id"
     OR request_row."submitter_user_id" <> NEW."user_id" THEN
    RAISE EXCEPTION 'verified profile claim requires an accepted matching profile-claim request';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "organization_claims_verified_request"
BEFORE INSERT ON "organization_claims"
FOR EACH ROW EXECUTE FUNCTION enforce_verified_profile_claim();

CREATE OR REPLACE FUNCTION enforce_owner_response_claim()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  claim_row "organization_claims"%ROWTYPE;
  review_org UUID;
BEGIN
  SELECT * INTO claim_row FROM "organization_claims" WHERE "id" = NEW."claim_id";
  SELECT "organization_id" INTO review_org FROM "reviews" WHERE "id" = NEW."review_id";

  IF claim_row."status" <> 'VERIFIED'
     OR claim_row."organization_id" <> NEW."organization_id"
     OR claim_row."user_id" <> NEW."author_user_id"
     OR review_org IS DISTINCT FROM NEW."organization_id" THEN
    RAISE EXCEPTION 'owner response requires a verified matching profile claim';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "owner_responses_verified_claim"
BEFORE INSERT OR UPDATE OF "claim_id", "organization_id", "author_user_id", "review_id"
ON "owner_responses"
FOR EACH ROW EXECUTE FUNCTION enforce_owner_response_claim();

-- Centrally managed, reviewed resource seed. These rows remain editable through
-- the administrator resource API and are never embedded in report components.
INSERT INTO "tenant_resources" (
  "id", "slug", "name", "category", "description", "url", "phone",
  "availability_note", "is_emergency", "is_official", "active", "sort_order",
  "reviewed_at", "updated_at"
) VALUES
  (
    'b1000000-0000-4000-8000-000000000001', 'emergency-911',
    'Emergency services (911)', 'EMERGENCY',
    'For an immediate threat to life or safety, call 911. This directory is not an emergency service.',
    'https://berkeleyca.gov/safety-health/police/report-crime', '911',
    'Emergency response is available at all times.', true, true, true, 10,
    '2026-07-23T00:00:00Z', CURRENT_TIMESTAMP
  ),
  (
    'b1000000-0000-4000-8000-000000000002', 'berkeley-rent-board',
    'Berkeley Rent Board Housing Counseling', 'OFFICIAL',
    'Official information about Berkeley rent protections, registration, petitions, and mediation.',
    'https://rentboard.berkeleyca.gov/services/housing-counseling', '(510) 981-7368',
    'Check the official page for current hours.', false, true, true, 20,
    '2026-07-23T00:00:00Z', CURRENT_TIMESTAMP
  ),
  (
    'b1000000-0000-4000-8000-000000000003', 'berkeley-housing-inspections',
    'City of Berkeley Housing Code Inspections', 'OFFICIAL',
    'Official inspection-request and housing-code information for Berkeley rental properties.',
    'https://berkeleyca.gov/doing-business/operating-berkeley/landlords/housing-code-inspections',
    '(510) 981-5444', 'Check the official page for current hours.', false, true, true, 30,
    '2026-07-23T00:00:00Z', CURRENT_TIMESTAMP
  ),
  (
    'b1000000-0000-4000-8000-000000000004', 'ucb-student-legal-services',
    'UC Berkeley Student Legal Services', 'CAMPUS',
    'Legal information and appointments for currently registered UC Berkeley students, including landlord-tenant matters.',
    'https://sls.berkeley.edu/mission_services/services/', NULL,
    'Eligibility is limited; check the official page before relying on availability.', false, true, true, 40,
    '2026-07-23T00:00:00Z', CURRENT_TIMESTAMP
  ),
  (
    'b1000000-0000-4000-8000-000000000005', 'california-civil-rights-housing',
    'California Civil Rights Department — Housing', 'FAIR_HOUSING',
    'Official statewide information and complaint pathways concerning housing discrimination.',
    'https://calcivilrights.ca.gov/housing/', NULL,
    'Review the official page for current filing information.', false, true, true, 50,
    '2026-07-23T00:00:00Z', CURRENT_TIMESTAMP
  ),
  (
    'b1000000-0000-4000-8000-000000000006', 'east-bay-community-law-center',
    'East Bay Community Law Center Housing Services', 'TENANT_ORGANIZATION',
    'Housing legal services and referrals subject to location, income, capacity, and intake eligibility.',
    'https://ebclc.org/get-help/housing-services/', '(510) 548-4040',
    'Services and eligibility can change; confirm through the linked page.', false, false, true, 60,
    '2026-07-23T00:00:00Z', CURRENT_TIMESTAMP
  ),
  (
    'b1000000-0000-4000-8000-000000000007', 'california-liheap',
    'California LIHEAP Utility Assistance', 'UTILITY_SUPPORT',
    'Official information about energy-bill and weatherization assistance for eligible California households.',
    'https://www.csd.ca.gov/Pages/LIHEAPProgram.aspx', '(866) 675-6623',
    'Funding and eligibility vary; contact the listed local provider.', false, true, true, 70,
    '2026-07-23T00:00:00Z', CURRENT_TIMESTAMP
  );
