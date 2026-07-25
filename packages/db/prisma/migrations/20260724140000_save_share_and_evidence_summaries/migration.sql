CREATE TYPE "SavedPropertyState" AS ENUM ('SAVED', 'SHORTLISTED', 'ARCHIVED');
CREATE TYPE "EvidenceSummaryLabel" AS ENUM (
  'MULTIPLE_CURRENT_SIGNALS',
  'CURRENT_SIGNAL',
  'HISTORICAL_SIGNALS_ONLY',
  'NO_SIGNALS_IN_AVAILABLE_EVIDENCE'
);
CREATE TYPE "DataConfidenceLabel" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

CREATE TABLE "saved_properties" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "property_id" UUID NOT NULL,
  "unit_id" UUID,
  "state" "SavedPropertyState" NOT NULL DEFAULT 'SAVED',
  "asking_rent_cents" INTEGER,
  "application_deadline" TIMESTAMPTZ(3),
  "listing_url" VARCHAR(1000),
  "tour_at" TIMESTAMPTZ(3),
  "private_notes" VARCHAR(4000),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "saved_properties_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "saved_properties_asking_rent_check"
    CHECK ("asking_rent_cents" IS NULL OR "asking_rent_cents" BETWEEN 0 AND 100000000),
  CONSTRAINT "saved_properties_listing_url_check"
    CHECK ("listing_url" IS NULL OR "listing_url" ~ '^https://')
);

CREATE TABLE "evidence_summary_snapshots" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "property_id" UUID NOT NULL,
  "unit_id" UUID,
  "rule_version" VARCHAR(40) NOT NULL,
  "as_of" TIMESTAMPTZ(3) NOT NULL,
  "evidence_label" "EvidenceSummaryLabel" NOT NULL,
  "data_confidence_label" "DataConfidenceLabel" NOT NULL,
  "components" JSONB NOT NULL,
  "methodology" JSONB NOT NULL,
  "input_fingerprint" CHAR(64) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "evidence_summary_snapshots_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "evidence_summaries_fingerprint_check"
    CHECK ("input_fingerprint" ~ '^[0-9a-f]{64}$'),
  CONSTRAINT "evidence_summaries_components_object_check"
    CHECK (jsonb_typeof("components") = 'object'),
  CONSTRAINT "evidence_summaries_methodology_object_check"
    CHECK (jsonb_typeof("methodology") = 'object')
);

CREATE TABLE "public_report_shares" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "property_id" UUID NOT NULL,
  "unit_id" UUID,
  "evidence_summary_snapshot_id" UUID NOT NULL,
  "token_hash" CHAR(64) NOT NULL,
  "snapshot" JSONB NOT NULL,
  "snapshot_fingerprint" CHAR(64) NOT NULL,
  "as_of" TIMESTAMPTZ(3) NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "revoked_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "public_report_shares_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "public_report_shares_token_hash_key" UNIQUE ("token_hash"),
  CONSTRAINT "public_report_shares_hash_check"
    CHECK (
      "token_hash" ~ '^[0-9a-f]{64}$'
      AND "snapshot_fingerprint" ~ '^[0-9a-f]{64}$'
    ),
  CONSTRAINT "public_report_shares_snapshot_object_check"
    CHECK (jsonb_typeof("snapshot") = 'object'),
  CONSTRAINT "public_report_shares_expiry_check"
    CHECK (
      "expires_at" > "created_at"
      AND "expires_at" <= "created_at" + INTERVAL '90 days'
    ),
  CONSTRAINT "public_report_shares_revocation_check"
    CHECK ("revoked_at" IS NULL OR "revoked_at" >= "created_at")
);

CREATE UNIQUE INDEX "saved_properties_user_property_building_key"
  ON "saved_properties" ("user_id", "property_id")
  WHERE "unit_id" IS NULL;
CREATE UNIQUE INDEX "saved_properties_user_property_unit_key"
  ON "saved_properties" ("user_id", "property_id", "unit_id")
  WHERE "unit_id" IS NOT NULL;
CREATE INDEX "saved_properties_user_state_updated_idx"
  ON "saved_properties" ("user_id", "state", "updated_at");
CREATE INDEX "saved_properties_property_idx"
  ON "saved_properties" ("property_id");

CREATE UNIQUE INDEX "evidence_summaries_building_input_key"
  ON "evidence_summary_snapshots" (
    "property_id",
    "rule_version",
    "input_fingerprint"
  )
  WHERE "unit_id" IS NULL;
CREATE UNIQUE INDEX "evidence_summaries_unit_input_key"
  ON "evidence_summary_snapshots" (
    "property_id",
    "unit_id",
    "rule_version",
    "input_fingerprint"
  )
  WHERE "unit_id" IS NOT NULL;
CREATE INDEX "evidence_summaries_scope_created_idx"
  ON "evidence_summary_snapshots" ("property_id", "unit_id", "created_at");
CREATE INDEX "evidence_summaries_rule_fingerprint_idx"
  ON "evidence_summary_snapshots" ("rule_version", "input_fingerprint");

CREATE INDEX "public_report_shares_user_created_idx"
  ON "public_report_shares" ("user_id", "created_at");
CREATE INDEX "public_report_shares_property_created_idx"
  ON "public_report_shares" ("property_id", "created_at");
CREATE INDEX "public_report_shares_expiry_revoked_idx"
  ON "public_report_shares" ("expires_at", "revoked_at");

ALTER TABLE "saved_properties"
  ADD CONSTRAINT "saved_properties_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "saved_properties_property_id_fkey"
  FOREIGN KEY ("property_id") REFERENCES "properties"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "saved_properties_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "units"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "evidence_summary_snapshots"
  ADD CONSTRAINT "evidence_summary_snapshots_property_id_fkey"
  FOREIGN KEY ("property_id") REFERENCES "properties"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "evidence_summary_snapshots_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "units"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public_report_shares"
  ADD CONSTRAINT "public_report_shares_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "public_report_shares_property_id_fkey"
  FOREIGN KEY ("property_id") REFERENCES "properties"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "public_report_shares_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "units"("id")
  ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "public_report_shares_evidence_summary_snapshot_id_fkey"
  FOREIGN KEY ("evidence_summary_snapshot_id")
  REFERENCES "evidence_summary_snapshots"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION "brc_assert_property_unit_scope"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW."unit_id" IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM "units"
    WHERE "units"."id" = NEW."unit_id"
      AND "units"."property_id" = NEW."property_id"
  ) THEN
    RAISE EXCEPTION 'unit must belong to the selected property';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "saved_properties_property_unit_scope"
BEFORE INSERT OR UPDATE ON "saved_properties"
FOR EACH ROW EXECUTE FUNCTION "brc_assert_property_unit_scope"();

CREATE TRIGGER "evidence_summaries_property_unit_scope"
BEFORE INSERT OR UPDATE ON "evidence_summary_snapshots"
FOR EACH ROW EXECUTE FUNCTION "brc_assert_property_unit_scope"();

CREATE TRIGGER "public_report_shares_property_unit_scope"
BEFORE INSERT OR UPDATE ON "public_report_shares"
FOR EACH ROW EXECUTE FUNCTION "brc_assert_property_unit_scope"();

CREATE FUNCTION "brc_evidence_summary_immutable"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'evidence summary snapshots are immutable';
END;
$$;

CREATE TRIGGER "evidence_summary_snapshots_immutable"
BEFORE UPDATE ON "evidence_summary_snapshots"
FOR EACH ROW EXECUTE FUNCTION "brc_evidence_summary_immutable"();

CREATE FUNCTION "brc_public_report_share_snapshot_immutable"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF (
    NEW."user_id",
    NEW."property_id",
    NEW."unit_id",
    NEW."evidence_summary_snapshot_id",
    NEW."token_hash",
    NEW."snapshot",
    NEW."snapshot_fingerprint",
    NEW."as_of",
    NEW."expires_at",
    NEW."created_at"
  ) IS DISTINCT FROM (
    OLD."user_id",
    OLD."property_id",
    OLD."unit_id",
    OLD."evidence_summary_snapshot_id",
    OLD."token_hash",
    OLD."snapshot",
    OLD."snapshot_fingerprint",
    OLD."as_of",
    OLD."expires_at",
    OLD."created_at"
  ) THEN
    RAISE EXCEPTION 'public report share snapshots are immutable';
  END IF;
  IF OLD."revoked_at" IS NOT NULL AND NEW."revoked_at" IS DISTINCT FROM OLD."revoked_at" THEN
    RAISE EXCEPTION 'public report share revocation is final';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "public_report_share_snapshot_immutable"
BEFORE UPDATE ON "public_report_shares"
FOR EACH ROW EXECUTE FUNCTION "brc_public_report_share_snapshot_immutable"();
