CREATE TYPE "ReviewScope" AS ENUM ('UNIT', 'BUILDING', 'MANAGEMENT');
CREATE TYPE "ReviewStatus" AS ENUM ('DRAFT', 'PENDING_VERIFICATION');
CREATE TYPE "TenantStatus" AS ENUM ('CURRENT', 'FORMER');
CREATE TYPE "ReviewCategory" AS ENUM (
  'MAINTENANCE',
  'UNIT_CONDITION',
  'FINANCIAL',
  'LEASE_AND_MANAGEMENT',
  'STUDENT_LIVING'
);
CREATE TYPE "ReviewFrequency" AS ENUM (
  'ONCE',
  'OCCASIONAL',
  'RECURRING',
  'CONTINUOUS',
  'UNKNOWN'
);
CREATE TYPE "ReviewReportState" AS ENUM (
  'NOT_APPLICABLE',
  'NOT_REPORTED',
  'REPORTED'
);
CREATE TYPE "ReviewResponseSpeed" AS ENUM (
  'SAME_DAY',
  'WITHIN_WEEK',
  'OVER_WEEK',
  'NO_RESPONSE',
  'UNKNOWN'
);
CREATE TYPE "ReviewResolution" AS ENUM (
  'RESOLVED',
  'PARTIALLY_RESOLVED',
  'NOT_RESOLVED',
  'UNKNOWN',
  'NOT_APPLICABLE'
);
CREATE TYPE "ReviewEventScope" AS ENUM (
  'UNIT',
  'BUILDING',
  'MANAGEMENT',
  'UNKNOWN'
);
CREATE TYPE "VerificationProofType" AS ENUM (
  'REDACTED_LEASE',
  'REDACTED_UTILITY_BILL',
  'REDACTED_RENT_RECEIPT',
  'REDACTED_OFFICIAL_MAIL',
  'MODERATOR_APPROVED_OTHER'
);
CREATE TYPE "TenancyVerificationStatus" AS ENUM (
  'AWAITING_UPLOAD',
  'PENDING_SCAN',
  'PENDING_REVIEW',
  'DELETED'
);
CREATE TYPE "MalwareScanStatus" AS ENUM ('PENDING', 'CLEAN', 'REJECTED');
CREATE TYPE "VerificationAccessAction" AS ENUM (
  'CREATED',
  'UPLOAD_COMPLETED',
  'METADATA_VIEWED',
  'CONTENT_ACCESSED',
  'SCAN_UPDATED',
  'DELETED'
);
CREATE TYPE "RetentionExtensionReason" AS ENUM ('ACTIVE_APPEAL', 'LEGAL_HOLD');

CREATE TABLE "reviews" (
  "id" UUID NOT NULL,
  "property_id" UUID NOT NULL,
  "unit_id" UUID,
  "organization_id" UUID,
  "organization_role" "PropertyRelationshipRole",
  "user_id" UUID NOT NULL,
  "scope" "ReviewScope" NOT NULL,
  "status" "ReviewStatus" NOT NULL DEFAULT 'DRAFT',
  "tenant_status" "TenantStatus" NOT NULL,
  "tenancy_start_month" DATE NOT NULL,
  "tenancy_end_month" DATE,
  "unit_type" VARCHAR(80),
  "monthly_rent_minimum_cents" INTEGER,
  "monthly_rent_maximum_cents" INTEGER,
  "roommate_count" INTEGER,
  "revision" INTEGER NOT NULL DEFAULT 1,
  "submitted_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "reviews_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "reviews_scope_target_check" CHECK (
    (
      "scope" = 'UNIT' AND "unit_id" IS NOT NULL
      AND "organization_id" IS NULL AND "organization_role" IS NULL
    )
    OR (
      "scope" = 'BUILDING' AND "unit_id" IS NULL
      AND "organization_id" IS NULL AND "organization_role" IS NULL
    )
    OR (
      "scope" = 'MANAGEMENT' AND "unit_id" IS NULL
      AND "organization_id" IS NOT NULL AND "organization_role" IS NOT NULL
    )
  ),
  CONSTRAINT "reviews_tenancy_check" CHECK (
    EXTRACT(DAY FROM "tenancy_start_month") = 1
    AND ("tenancy_end_month" IS NULL OR EXTRACT(DAY FROM "tenancy_end_month") = 1)
    AND (
      ("tenant_status" = 'CURRENT' AND "tenancy_end_month" IS NULL)
      OR (
        "tenant_status" = 'FORMER'
        AND "tenancy_end_month" IS NOT NULL
        AND "tenancy_end_month" >= "tenancy_start_month"
      )
    )
  ),
  CONSTRAINT "reviews_rent_range_check" CHECK (
    ("monthly_rent_minimum_cents" IS NULL) =
      ("monthly_rent_maximum_cents" IS NULL)
    AND ("monthly_rent_minimum_cents" IS NULL OR (
      "monthly_rent_minimum_cents" >= 0
      AND "monthly_rent_maximum_cents" >= "monthly_rent_minimum_cents"
      AND "monthly_rent_maximum_cents" <= 10000000
    ))
  ),
  CONSTRAINT "reviews_roommate_count_check" CHECK (
    "roommate_count" IS NULL OR "roommate_count" BETWEEN 0 AND 50
  ),
  CONSTRAINT "reviews_revision_check" CHECK ("revision" >= 1),
  CONSTRAINT "reviews_submission_state_check" CHECK (
    ("status" = 'DRAFT' AND "submitted_at" IS NULL)
    OR ("status" = 'PENDING_VERIFICATION' AND "submitted_at" IS NOT NULL)
  )
);

CREATE TABLE "review_details" (
  "id" UUID NOT NULL,
  "review_id" UUID NOT NULL,
  "category" "ReviewCategory" NOT NULL,
  "question" VARCHAR(80) NOT NULL,
  "event_occurred" BOOLEAN NOT NULL,
  "frequency" "ReviewFrequency",
  "reported_to_management" "ReviewReportState",
  "response_speed" "ReviewResponseSpeed",
  "resolution" "ReviewResolution",
  "recurred" BOOLEAN,
  "event_scope" "ReviewEventScope",
  "comment" VARCHAR(1500),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "review_details_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "review_details_event_context_check" CHECK (
    NOT "event_occurred" OR ("frequency" IS NOT NULL AND "event_scope" IS NOT NULL)
  ),
  CONSTRAINT "review_details_response_check" CHECK (
    "response_speed" IS NULL OR "reported_to_management" = 'REPORTED'
  ),
  CONSTRAINT "review_details_question_check" CHECK ("question" IN (
    'MAINTENANCE_RESPONSE', 'REPAIR_QUALITY', 'EMERGENCY_RESPONSE',
    'COMMUNICATION', 'PESTS', 'MOLD_OR_MOISTURE', 'PLUMBING', 'HEATING',
    'ELECTRICAL', 'APPLIANCES', 'WINDOWS_AND_INSULATION',
    'SECURITY_DEPOSIT_RETURN', 'SURPRISE_CHARGES', 'UTILITY_ACCURACY',
    'APPLICATION_FEES', 'LATE_FEES', 'MOVE_OUT_CHARGES',
    'LISTING_ACCURACY', 'ENTRY_NOTICE', 'SUBLETTING_POLICY',
    'ROOMMATE_REPLACEMENT', 'LEASE_CLARITY', 'RENEWAL_PROCESS', 'NOISE',
    'LAUNDRY_RELIABILITY', 'INTERNET_RELIABILITY', 'CELLULAR_RECEPTION',
    'SUMMER_SUBLETTING', 'PACKAGE_SECURITY', 'BICYCLE_STORAGE'
  ))
);

CREATE TABLE "tenancy_verifications" (
  "id" UUID NOT NULL,
  "review_id" UUID NOT NULL,
  "proof_type" "VerificationProofType" NOT NULL,
  "status" "TenancyVerificationStatus" NOT NULL DEFAULT 'AWAITING_UPLOAD',
  "malware_scan_status" "MalwareScanStatus" NOT NULL DEFAULT 'PENDING',
  "storage_key" VARCHAR(240),
  "content_type" VARCHAR(100),
  "byte_size" INTEGER,
  "content_sha256" CHAR(64),
  "uploaded_at" TIMESTAMPTZ(3),
  "reviewed_by_user_id" UUID,
  "reviewed_at" TIMESTAMPTZ(3),
  "delete_after" TIMESTAMPTZ(3) NOT NULL,
  "deleted_at" TIMESTAMPTZ(3),
  "retention_extended_until" TIMESTAMPTZ(3),
  "retention_extension_reason" "RetentionExtensionReason",
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "tenancy_verifications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "tenancy_verifications_file_state_check" CHECK (
    (
      "status" = 'AWAITING_UPLOAD'
      AND "storage_key" IS NULL
      AND "content_type" IS NULL
      AND "byte_size" IS NULL
      AND "content_sha256" IS NULL
      AND "uploaded_at" IS NULL
      AND "deleted_at" IS NULL
    )
    OR (
      "status" IN ('PENDING_SCAN', 'PENDING_REVIEW')
      AND "storage_key" IS NOT NULL
      AND "content_type" IS NOT NULL
      AND "byte_size" BETWEEN 1 AND 5242880
      AND "content_sha256" ~ '^[0-9a-f]{64}$'
      AND "uploaded_at" IS NOT NULL
      AND "deleted_at" IS NULL
    )
    OR (
      "status" = 'DELETED'
      AND "storage_key" IS NULL
      AND "content_sha256" IS NULL
      AND "deleted_at" IS NOT NULL
    )
  ),
  CONSTRAINT "tenancy_verifications_scan_state_check" CHECK (
    ("status" = 'PENDING_REVIEW' AND "malware_scan_status" = 'CLEAN')
    OR ("status" <> 'PENDING_REVIEW')
  ),
  CONSTRAINT "tenancy_verifications_retention_check" CHECK (
    "delete_after" > "created_at"
    AND (
      ("retention_extended_until" IS NULL AND "retention_extension_reason" IS NULL)
      OR (
        "retention_extended_until" IS NOT NULL
        AND "retention_extension_reason" IS NOT NULL
        AND "retention_extended_until" > "delete_after"
      )
    )
  )
);

CREATE TABLE "verification_upload_grants" (
  "id" UUID NOT NULL,
  "verification_id" UUID NOT NULL,
  "token_hash" CHAR(64) NOT NULL,
  "declared_type" VARCHAR(100) NOT NULL,
  "declared_size" INTEGER NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "consumed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "verification_upload_grants_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "verification_upload_grants_size_check" CHECK (
    "declared_size" BETWEEN 1 AND 5242880
  ),
  CONSTRAINT "verification_upload_grants_type_check" CHECK (
    "declared_type" IN ('application/pdf', 'image/jpeg', 'image/png')
  ),
  CONSTRAINT "verification_upload_grants_consumed_check" CHECK (
    "consumed_at" IS NULL OR "consumed_at" >= "created_at"
  )
);

CREATE TABLE "verification_access_events" (
  "id" UUID NOT NULL,
  "verification_id" UUID NOT NULL,
  "actor_user_id" UUID,
  "actor" VARCHAR(160) NOT NULL,
  "action" "VerificationAccessAction" NOT NULL,
  "reason" VARCHAR(160) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "verification_access_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "reviews_user_status_updated_idx"
  ON "reviews"("user_id", "status", "updated_at");
CREATE INDEX "reviews_property_status_idx"
  ON "reviews"("property_id", "status");
CREATE INDEX "reviews_organization_status_idx"
  ON "reviews"("organization_id", "status");
CREATE UNIQUE INDEX "review_details_review_question_key"
  ON "review_details"("review_id", "question");
CREATE INDEX "review_details_review_category_idx"
  ON "review_details"("review_id", "category");
CREATE UNIQUE INDEX "tenancy_verifications_storage_key_key"
  ON "tenancy_verifications"("storage_key");
CREATE INDEX "tenancy_verifications_review_status_idx"
  ON "tenancy_verifications"("review_id", "status");
CREATE INDEX "tenancy_verifications_retention_idx"
  ON "tenancy_verifications"("delete_after", "deleted_at");
CREATE UNIQUE INDEX "verification_upload_grants_token_hash_key"
  ON "verification_upload_grants"("token_hash");
CREATE INDEX "verification_upload_grants_verification_expiry_idx"
  ON "verification_upload_grants"("verification_id", "expires_at");
CREATE INDEX "verification_access_verification_created_idx"
  ON "verification_access_events"("verification_id", "created_at");
CREATE INDEX "verification_access_actor_created_idx"
  ON "verification_access_events"("actor_user_id", "created_at");

ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_property_id_fkey"
  FOREIGN KEY ("property_id") REFERENCES "properties"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "units"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "review_details"
  ADD CONSTRAINT "review_details_review_id_fkey"
  FOREIGN KEY ("review_id") REFERENCES "reviews"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tenancy_verifications"
  ADD CONSTRAINT "tenancy_verifications_review_id_fkey"
  FOREIGN KEY ("review_id") REFERENCES "reviews"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tenancy_verifications"
  ADD CONSTRAINT "tenancy_verifications_reviewed_by_user_id_fkey"
  FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "verification_upload_grants"
  ADD CONSTRAINT "verification_upload_grants_verification_id_fkey"
  FOREIGN KEY ("verification_id") REFERENCES "tenancy_verifications"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "verification_access_events"
  ADD CONSTRAINT "verification_access_events_verification_id_fkey"
  FOREIGN KEY ("verification_id") REFERENCES "tenancy_verifications"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "verification_access_events"
  ADD CONSTRAINT "verification_access_events_actor_user_id_fkey"
  FOREIGN KEY ("actor_user_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
