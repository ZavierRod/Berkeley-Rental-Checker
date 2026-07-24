CREATE TYPE "TenancyVerificationDecision" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');
CREATE TYPE "ModerationAction" AS ENUM ('ACCEPT_VERIFICATION', 'REJECT_VERIFICATION', 'APPROVE', 'APPROVE_WITH_REDACTIONS', 'REQUEST_CHANGES', 'REJECT', 'ESCALATE', 'REMOVE');
CREATE TYPE "ManagementRatingDimension" AS ENUM ('MAINTENANCE_RESPONSIVENESS', 'COMMUNICATION', 'PROFESSIONALISM', 'PRIVACY_AND_ENTRY_NOTICE', 'LEASE_CLARITY', 'DEPOSIT_HANDLING', 'RENT_AND_FEE_PRACTICES', 'OVERALL_MANAGEMENT_EXPERIENCE');
CREATE TYPE "PublicReviewReportCategory" AS ENUM ('PERSONAL_INFORMATION', 'THREAT_OR_HARASSMENT', 'UNSUPPORTED_ACCUSATION', 'NOT_RELEVANT', 'OTHER');

ALTER TABLE "reviews"
  ADD COLUMN "anonymous_display_name" VARCHAR(40) NOT NULL DEFAULT 'Verified tenant',
  ADD COLUMN "hide_unit_publicly" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "published_at" TIMESTAMPTZ(3);
ALTER TABLE "tenancy_verifications"
  ADD COLUMN "decision" "TenancyVerificationDecision" NOT NULL DEFAULT 'PENDING';

CREATE TABLE "management_ratings" (
  "id" UUID NOT NULL, "review_id" UUID NOT NULL,
  "dimension" "ManagementRatingDimension" NOT NULL, "value" INTEGER NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "management_ratings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "management_ratings_value_check" CHECK ("value" BETWEEN 1 AND 5),
  CONSTRAINT "management_ratings_review_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "management_ratings_review_dimension_key" ON "management_ratings"("review_id", "dimension");
CREATE INDEX "management_ratings_dimension_value_idx" ON "management_ratings"("dimension", "value");

CREATE TABLE "review_publications" (
  "id" UUID NOT NULL, "review_id" UUID NOT NULL,
  "anonymous_display_name" VARCHAR(40) NOT NULL, "hide_unit_publicly" BOOLEAN NOT NULL,
  "public_payload" JSONB NOT NULL, "version" INTEGER NOT NULL DEFAULT 1,
  "published_at" TIMESTAMPTZ(3) NOT NULL, "removed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "review_publications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "review_publications_version_check" CHECK ("version" >= 1),
  CONSTRAINT "review_publications_review_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "review_publications_review_id_key" ON "review_publications"("review_id");
CREATE INDEX "review_publications_public_idx" ON "review_publications"("published_at", "removed_at");

CREATE TABLE "review_moderation_actions" (
  "id" UUID NOT NULL, "review_id" UUID NOT NULL, "actor_user_id" UUID NOT NULL,
  "action" "ModerationAction" NOT NULL, "previous_status" "ReviewStatus" NOT NULL,
  "new_status" "ReviewStatus" NOT NULL, "note" VARCHAR(1000) NOT NULL,
  "redactions" JSONB, "serious_flags" JSONB NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "review_moderation_actions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "review_moderation_review_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "review_moderation_actor_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "review_moderation_review_created_idx" ON "review_moderation_actions"("review_id", "created_at");
CREATE INDEX "review_moderation_actor_created_idx" ON "review_moderation_actions"("actor_user_id", "created_at");

CREATE TABLE "public_review_reports" (
  "id" UUID NOT NULL, "review_id" UUID NOT NULL,
  "category" "PublicReviewReportCategory" NOT NULL,
  "details" VARCHAR(1000) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "public_review_reports_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "public_review_reports_details_check" CHECK (char_length("details") BETWEEN 10 AND 1000),
  CONSTRAINT "public_review_reports_review_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "public_review_reports_review_created_idx" ON "public_review_reports"("review_id", "created_at");

CREATE OR REPLACE FUNCTION enforce_management_rating_context() RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "reviews" WHERE "id" = NEW."review_id" AND "scope" = 'MANAGEMENT'
      AND "organization_id" IS NOT NULL AND "organization_role" IS NOT NULL
  ) THEN RAISE EXCEPTION 'management rating requires property, tenancy, organization, and role context';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "management_rating_context_trigger" BEFORE INSERT OR UPDATE ON "management_ratings"
FOR EACH ROW EXECUTE FUNCTION enforce_management_rating_context();

CREATE OR REPLACE FUNCTION enforce_verified_review_publication() RETURNS TRIGGER AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM "reviews" r WHERE r."id" = NEW."review_id"
      AND r."status" = 'PUBLISHED' AND r."published_at" IS NOT NULL
  ) OR NOT EXISTS (
    SELECT 1 FROM "tenancy_verifications" v WHERE v."review_id" = NEW."review_id"
      AND v."decision" = 'ACCEPTED'
  ) THEN RAISE EXCEPTION 'publication requires accepted tenancy verification and published moderation status';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER "verified_review_publication_trigger" BEFORE INSERT OR UPDATE ON "review_publications"
FOR EACH ROW EXECUTE FUNCTION enforce_verified_review_publication();

ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_publication_state_check" CHECK (
    ("status" = 'PUBLISHED' AND "published_at" IS NOT NULL) OR ("status" <> 'PUBLISHED')
  ),
  ADD CONSTRAINT "reviews_anonymous_display_name_check" CHECK (
    char_length(btrim("anonymous_display_name")) BETWEEN 3 AND 40 AND "anonymous_display_name" !~ '@'
  );
