CREATE TYPE "OfficialRecordStatus" AS ENUM ('ACTIVE', 'RESOLVED', 'UNKNOWN');
CREATE TYPE "OfficialRecordSeverity" AS ENUM (
  'INFORMATIONAL',
  'LOW',
  'MEDIUM',
  'HIGH',
  'UNKNOWN'
);
CREATE TYPE "OfficialRecordScope" AS ENUM ('PROPERTY', 'UNIT');
CREATE TYPE "RentCoverage" AS ENUM (
  'FULLY_COVERED',
  'PARTIALLY_COVERED',
  'EXEMPT_OR_OTHER',
  'UNKNOWN'
);
CREATE TYPE "RentFieldState" AS ENUM (
  'REPORTED',
  'BLANK',
  'UNAVAILABLE',
  'NOT_APPLICABLE',
  'UNKNOWN'
);

CREATE TABLE "official_records" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "property_id" UUID NOT NULL,
  "unit_id" UUID,
  "data_source_id" UUID NOT NULL,
  "ingestion_run_id" UUID NOT NULL,
  "external_id" VARCHAR(200) NOT NULL,
  "title" VARCHAR(240) NOT NULL,
  "description" TEXT NOT NULL,
  "status" "OfficialRecordStatus" NOT NULL,
  "severity" "OfficialRecordSeverity" NOT NULL,
  "scope" "OfficialRecordScope" NOT NULL,
  "source_name" VARCHAR(160) NOT NULL,
  "source_url" VARCHAR(1000) NOT NULL,
  "raw_reference" VARCHAR(1000),
  "opened_at" TIMESTAMPTZ(3),
  "resolved_at" TIMESTAMPTZ(3),
  "retrieved_at" TIMESTAMPTZ(3) NOT NULL,
  "parser_version" VARCHAR(80) NOT NULL,
  "is_fictional" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "official_records_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "official_records_scope_check" CHECK (
    ("scope" = 'PROPERTY' AND "unit_id" IS NULL)
    OR ("scope" = 'UNIT' AND "unit_id" IS NOT NULL)
  ),
  CONSTRAINT "official_records_resolution_check" CHECK (
    "status" <> 'RESOLVED' OR "resolved_at" IS NOT NULL
  )
);

CREATE TABLE "rent_records" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "unit_id" UUID NOT NULL,
  "data_source_id" UUID NOT NULL,
  "ingestion_run_id" UUID NOT NULL,
  "external_id" VARCHAR(200) NOT NULL,
  "coverage" "RentCoverage" NOT NULL,
  "coverage_detail" TEXT NOT NULL,
  "initial_rent" DECIMAL(12, 2),
  "initial_rent_state" "RentFieldState" NOT NULL,
  "current_rent" DECIMAL(12, 2),
  "current_rent_state" "RentFieldState" NOT NULL,
  "apparent_rent_ceiling" DECIMAL(12, 2),
  "apparent_rent_ceiling_state" "RentFieldState" NOT NULL,
  "tenancy_start_date" DATE,
  "tenancy_start_date_state" "RentFieldState" NOT NULL,
  "source_name" VARCHAR(160) NOT NULL,
  "source_url" VARCHAR(1000) NOT NULL,
  "raw_reference" VARCHAR(1000),
  "retrieved_at" TIMESTAMPTZ(3) NOT NULL,
  "parser_version" VARCHAR(80) NOT NULL,
  "is_fictional" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "rent_records_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "rent_records_nonnegative_money_check" CHECK (
    ("initial_rent" IS NULL OR "initial_rent" >= 0)
    AND ("current_rent" IS NULL OR "current_rent" >= 0)
    AND ("apparent_rent_ceiling" IS NULL OR "apparent_rent_ceiling" >= 0)
  ),
  CONSTRAINT "rent_records_initial_state_check" CHECK (
    ("initial_rent_state" = 'REPORTED') = ("initial_rent" IS NOT NULL)
  ),
  CONSTRAINT "rent_records_current_state_check" CHECK (
    ("current_rent_state" = 'REPORTED') = ("current_rent" IS NOT NULL)
  ),
  CONSTRAINT "rent_records_ceiling_state_check" CHECK (
    ("apparent_rent_ceiling_state" = 'REPORTED') =
      ("apparent_rent_ceiling" IS NOT NULL)
  ),
  CONSTRAINT "rent_records_tenancy_state_check" CHECK (
    ("tenancy_start_date_state" = 'REPORTED') =
      ("tenancy_start_date" IS NOT NULL)
  )
);

CREATE UNIQUE INDEX "official_records_source_external_id_key"
  ON "official_records"("data_source_id", "external_id");
CREATE INDEX "official_records_property_status_opened_idx"
  ON "official_records"("property_id", "status", "opened_at");
CREATE INDEX "official_records_unit_id_idx" ON "official_records"("unit_id");
CREATE INDEX "official_records_ingestion_run_id_idx"
  ON "official_records"("ingestion_run_id");

CREATE UNIQUE INDEX "rent_records_source_external_id_key"
  ON "rent_records"("data_source_id", "external_id");
CREATE INDEX "rent_records_unit_retrieved_idx"
  ON "rent_records"("unit_id", "retrieved_at");
CREATE INDEX "rent_records_ingestion_run_id_idx"
  ON "rent_records"("ingestion_run_id");

ALTER TABLE "official_records"
  ADD CONSTRAINT "official_records_property_id_fkey"
  FOREIGN KEY ("property_id") REFERENCES "properties"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "official_records"
  ADD CONSTRAINT "official_records_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "units"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "official_records"
  ADD CONSTRAINT "official_records_data_source_id_fkey"
  FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "official_records"
  ADD CONSTRAINT "official_records_ingestion_run_id_fkey"
  FOREIGN KEY ("ingestion_run_id") REFERENCES "ingestion_runs"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "rent_records"
  ADD CONSTRAINT "rent_records_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "units"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rent_records"
  ADD CONSTRAINT "rent_records_data_source_id_fkey"
  FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rent_records"
  ADD CONSTRAINT "rent_records_ingestion_run_id_fkey"
  FOREIGN KEY ("ingestion_run_id") REFERENCES "ingestion_runs"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
