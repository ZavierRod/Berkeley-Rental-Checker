-- CreateEnum
CREATE TYPE "SourceCoverageState" AS ENUM ('FOUND', 'NO_MATCHING_DATA', 'PARTIAL', 'UNAVAILABLE', 'NOT_CHECKED', 'ERROR');

-- CreateEnum
CREATE TYPE "EvidenceChangeType" AS ENUM ('ADDED', 'CHANGED', 'REMOVED', 'CORRECTED');

-- CreateEnum
CREATE TYPE "RelationshipReviewState" AS ENUM ('CONFIRMED', 'SOURCE_REPORTED', 'POSSIBLE', 'REJECTED');

-- CreateEnum
CREATE TYPE "RelationshipMatchMethod" AS ENUM ('DIRECT_OFFICIAL_RECORD', 'EXACT_IDENTIFIER', 'NAME_AND_ADDRESS', 'SELF_REPORTED', 'MANUAL_REVIEW', 'OTHER');

-- CreateEnum
CREATE TYPE "PropertyRelationshipRole" AS ENUM ('LEGAL_OWNER', 'MAILING_OWNER', 'LLC', 'MANAGER', 'LEASING_AGENT');

-- CreateEnum
CREATE TYPE "OrganizationRelationshipRole" AS ENUM ('PARENT_COMPANY', 'LLC', 'AFFILIATE');

-- CreateEnum
CREATE TYPE "RelationshipAuditAction" AS ENUM ('CREATED', 'REVIEWED', 'REJECTED', 'UPDATED');

-- CreateTable
CREATE TABLE "report_snapshots" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID,
    "as_of" TIMESTAMPTZ(3) NOT NULL,
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "source_coverage" (
    "id" UUID NOT NULL,
    "snapshot_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID,
    "data_source_id" UUID NOT NULL,
    "state" "SourceCoverageState" NOT NULL,
    "status_detail" TEXT NOT NULL,
    "checked_at" TIMESTAMPTZ(3),
    "last_successful_at" TIMESTAMPTZ(3),
    "source_updated_at" TIMESTAMPTZ(3),
    "records_found" INTEGER,
    "error_code" VARCHAR(100),
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "source_coverage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidence_change_events" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID,
    "data_source_id" UUID NOT NULL,
    "previous_ingestion_run_id" UUID,
    "current_ingestion_run_id" UUID,
    "change_type" "EvidenceChangeType" NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "external_id" VARCHAR(200) NOT NULL,
    "summary" TEXT NOT NULL,
    "before_payload" JSONB,
    "after_payload" JSONB,
    "observed_at" TIMESTAMPTZ(3) NOT NULL,
    "parser_version" VARCHAR(80) NOT NULL,
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidence_change_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" UUID NOT NULL,
    "legal_name" VARCHAR(240) NOT NULL,
    "display_name" VARCHAR(240) NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "jurisdiction" VARCHAR(100),
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "people" (
    "id" UUID NOT NULL,
    "display_name" VARCHAR(240) NOT NULL,
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "people_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_relationships" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "organization_id" UUID,
    "person_id" UUID,
    "data_source_id" UUID NOT NULL,
    "role" "PropertyRelationshipRole" NOT NULL,
    "review_state" "RelationshipReviewState" NOT NULL,
    "match_method" "RelationshipMatchMethod" NOT NULL,
    "confidence" DECIMAL(5,4),
    "source_name" VARCHAR(160) NOT NULL,
    "source_url" VARCHAR(1000) NOT NULL,
    "source_date" DATE,
    "valid_from" DATE,
    "valid_to" DATE,
    "reviewer" VARCHAR(160),
    "reviewed_at" TIMESTAMPTZ(3),
    "review_notes" TEXT,
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "property_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_relationships" (
    "id" UUID NOT NULL,
    "parent_organization_id" UUID NOT NULL,
    "child_organization_id" UUID NOT NULL,
    "role" "OrganizationRelationshipRole" NOT NULL,
    "review_state" "RelationshipReviewState" NOT NULL,
    "match_method" "RelationshipMatchMethod" NOT NULL,
    "confidence" DECIMAL(5,4),
    "source_name" VARCHAR(160) NOT NULL,
    "source_url" VARCHAR(1000) NOT NULL,
    "source_date" DATE,
    "valid_from" DATE,
    "valid_to" DATE,
    "reviewer" VARCHAR(160),
    "reviewed_at" TIMESTAMPTZ(3),
    "review_notes" TEXT,
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "organization_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "relationship_audit_events" (
    "id" UUID NOT NULL,
    "property_relationship_id" UUID,
    "organization_relationship_id" UUID,
    "action" "RelationshipAuditAction" NOT NULL,
    "actor" VARCHAR(160) NOT NULL,
    "previous_state" "RelationshipReviewState",
    "new_state" "RelationshipReviewState" NOT NULL,
    "notes" TEXT,
    "snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "relationship_audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_snapshots_property_as_of_idx" ON "report_snapshots"("property_id", "as_of");

-- CreateIndex
CREATE UNIQUE INDEX "report_snapshots_scope_as_of_key" ON "report_snapshots"("property_id", "unit_id", "as_of");

-- CreateIndex
CREATE INDEX "source_coverage_property_state_idx" ON "source_coverage"("property_id", "state");

-- CreateIndex
CREATE UNIQUE INDEX "source_coverage_snapshot_source_scope_key" ON "source_coverage"("snapshot_id", "data_source_id", "unit_id");

-- CreateIndex
CREATE INDEX "evidence_changes_property_observed_idx" ON "evidence_change_events"("property_id", "observed_at");

-- CreateIndex
CREATE UNIQUE INDEX "evidence_changes_source_external_observed_type_key" ON "evidence_change_events"("data_source_id", "external_id", "observed_at", "change_type");

-- CreateIndex
CREATE INDEX "organizations_display_name_idx" ON "organizations"("display_name");

-- CreateIndex
CREATE INDEX "people_display_name_idx" ON "people"("display_name");

-- CreateIndex
CREATE INDEX "property_relationships_property_state_valid_idx" ON "property_relationships"("property_id", "review_state", "valid_to");

-- CreateIndex
CREATE INDEX "property_relationships_organization_idx" ON "property_relationships"("organization_id");

-- CreateIndex
CREATE INDEX "property_relationships_person_idx" ON "property_relationships"("person_id");

-- CreateIndex
CREATE INDEX "organization_relationships_review_state_idx" ON "organization_relationships"("review_state");

-- CreateIndex
CREATE UNIQUE INDEX "organization_relationships_identity_key" ON "organization_relationships"("parent_organization_id", "child_organization_id", "role", "valid_from");

-- CreateIndex
CREATE INDEX "relationship_audit_relationship_created_idx" ON "relationship_audit_events"("property_relationship_id", "created_at");

-- CreateIndex
CREATE INDEX "relationship_audit_organization_created_idx" ON "relationship_audit_events"("organization_relationship_id", "created_at");

-- AddForeignKey
ALTER TABLE "report_snapshots" ADD CONSTRAINT "report_snapshots_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_snapshots" ADD CONSTRAINT "report_snapshots_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_coverage" ADD CONSTRAINT "source_coverage_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "report_snapshots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_coverage" ADD CONSTRAINT "source_coverage_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_coverage" ADD CONSTRAINT "source_coverage_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_coverage" ADD CONSTRAINT "source_coverage_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_change_events" ADD CONSTRAINT "evidence_change_events_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_change_events" ADD CONSTRAINT "evidence_change_events_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_change_events" ADD CONSTRAINT "evidence_change_events_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_change_events" ADD CONSTRAINT "evidence_change_events_previous_ingestion_run_id_fkey" FOREIGN KEY ("previous_ingestion_run_id") REFERENCES "ingestion_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_change_events" ADD CONSTRAINT "evidence_change_events_current_ingestion_run_id_fkey" FOREIGN KEY ("current_ingestion_run_id") REFERENCES "ingestion_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_relationships" ADD CONSTRAINT "property_relationships_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_relationships" ADD CONSTRAINT "property_relationships_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_relationships" ADD CONSTRAINT "property_relationships_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_relationships" ADD CONSTRAINT "property_relationships_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_relationships" ADD CONSTRAINT "organization_relationships_parent_organization_id_fkey" FOREIGN KEY ("parent_organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_relationships" ADD CONSTRAINT "organization_relationships_child_organization_id_fkey" FOREIGN KEY ("child_organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationship_audit_events" ADD CONSTRAINT "relationship_audit_events_property_relationship_id_fkey" FOREIGN KEY ("property_relationship_id") REFERENCES "property_relationships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationship_audit_events" ADD CONSTRAINT "relationship_audit_events_organization_relationship_id_fkey" FOREIGN KEY ("organization_relationship_id") REFERENCES "organization_relationships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Domain invariants that Prisma cannot express.
ALTER TABLE "source_coverage"
  ADD CONSTRAINT "source_coverage_checked_state_check"
  CHECK (
    ("state" = 'NOT_CHECKED' AND "checked_at" IS NULL)
    OR ("state" <> 'NOT_CHECKED' AND "checked_at" IS NOT NULL)
  ),
  ADD CONSTRAINT "source_coverage_records_found_check"
  CHECK ("records_found" IS NULL OR "records_found" >= 0),
  ADD CONSTRAINT "source_coverage_error_code_check"
  CHECK ("state" <> 'ERROR' OR "error_code" IS NOT NULL);

ALTER TABLE "evidence_change_events"
  ADD CONSTRAINT "evidence_change_payload_check"
  CHECK (
    ("change_type" = 'ADDED' AND "before_payload" IS NULL AND "after_payload" IS NOT NULL)
    OR ("change_type" = 'REMOVED' AND "before_payload" IS NOT NULL AND "after_payload" IS NULL)
    OR ("change_type" IN ('CHANGED', 'CORRECTED') AND "before_payload" IS NOT NULL AND "after_payload" IS NOT NULL)
  ),
  ADD CONSTRAINT "evidence_change_run_check"
  CHECK ("previous_ingestion_run_id" IS NOT NULL OR "current_ingestion_run_id" IS NOT NULL);

ALTER TABLE "property_relationships"
  ADD CONSTRAINT "property_relationship_subject_check"
  CHECK (("organization_id" IS NOT NULL)::integer + ("person_id" IS NOT NULL)::integer = 1),
  ADD CONSTRAINT "property_relationship_confidence_check"
  CHECK ("confidence" IS NULL OR ("confidence" >= 0 AND "confidence" <= 1)),
  ADD CONSTRAINT "property_relationship_validity_check"
  CHECK ("valid_to" IS NULL OR "valid_from" IS NULL OR "valid_to" >= "valid_from");

ALTER TABLE "organization_relationships"
  ADD CONSTRAINT "organization_relationship_distinct_check"
  CHECK ("parent_organization_id" <> "child_organization_id"),
  ADD CONSTRAINT "organization_relationship_confidence_check"
  CHECK ("confidence" IS NULL OR ("confidence" >= 0 AND "confidence" <= 1)),
  ADD CONSTRAINT "organization_relationship_validity_check"
  CHECK ("valid_to" IS NULL OR "valid_from" IS NULL OR "valid_to" >= "valid_from");

ALTER TABLE "relationship_audit_events"
  ADD CONSTRAINT "relationship_audit_target_check"
  CHECK (
    ("property_relationship_id" IS NOT NULL)::integer
    + ("organization_relationship_id" IS NOT NULL)::integer = 1
  );
