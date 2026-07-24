CREATE TYPE "DataSourceApprovalStatus" AS ENUM (
  'PROTOTYPE_APPROVED',
  'NEEDS_PERMISSION_REVIEW',
  'UNSUITABLE',
  'UNKNOWN'
);

CREATE TYPE "DataSourceType" AS ENUM (
  'OPEN_DATA',
  'OFFICIAL_PORTAL',
  'PUBLIC_RECORDS',
  'ORGANIZATION_WEBSITE',
  'FICTIONAL_FIXTURE'
);

CREATE TYPE "IngestionRunStatus" AS ENUM (
  'RUNNING',
  'SUCCEEDED',
  'PARTIAL',
  'FAILED'
);

CREATE TABLE "data_sources" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" VARCHAR(100) NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "base_url" VARCHAR(500) NOT NULL,
  "source_type" "DataSourceType" NOT NULL,
  "approval_status" "DataSourceApprovalStatus" NOT NULL DEFAULT 'UNKNOWN',
  "access_method" VARCHAR(160) NOT NULL,
  "terms_notes" TEXT NOT NULL,
  "terms_reviewed_at" TIMESTAMPTZ(3),
  "parser_version" VARCHAR(80) NOT NULL,
  "target_refresh_hours" INTEGER,
  "stale_after_hours" INTEGER,
  "raw_retention_allowed" BOOLEAN NOT NULL DEFAULT false,
  "is_fictional" BOOLEAN NOT NULL DEFAULT false,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "last_successful_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "data_sources_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "data_sources_slug_format_check"
    CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "data_sources_refresh_hours_check"
    CHECK ("target_refresh_hours" IS NULL OR "target_refresh_hours" > 0),
  CONSTRAINT "data_sources_stale_hours_check"
    CHECK ("stale_after_hours" IS NULL OR "stale_after_hours" > 0)
);

CREATE TABLE "ingestion_runs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "data_source_id" UUID NOT NULL,
  "job_key" VARCHAR(200) NOT NULL,
  "status" "IngestionRunStatus" NOT NULL DEFAULT 'RUNNING',
  "parser_version" VARCHAR(80) NOT NULL,
  "adapter_version" VARCHAR(80) NOT NULL,
  "contract_version" VARCHAR(20) NOT NULL,
  "retrieved_at" TIMESTAMPTZ(3) NOT NULL,
  "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finished_at" TIMESTAMPTZ(3),
  "records_read" INTEGER NOT NULL DEFAULT 0,
  "records_created" INTEGER NOT NULL DEFAULT 0,
  "records_updated" INTEGER NOT NULL DEFAULT 0,
  "records_unchanged" INTEGER NOT NULL DEFAULT 0,
  "records_failed" INTEGER NOT NULL DEFAULT 0,
  "retry_count" INTEGER NOT NULL DEFAULT 0,
  "error_summary" JSONB,
  "metrics" JSONB,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "ingestion_runs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ingestion_runs_counts_check"
    CHECK (
      "records_read" >= 0
      AND "records_created" >= 0
      AND "records_updated" >= 0
      AND "records_unchanged" >= 0
      AND "records_failed" >= 0
      AND "retry_count" >= 0
    ),
  CONSTRAINT "ingestion_runs_completion_check"
    CHECK (
      ("status" = 'RUNNING' AND "finished_at" IS NULL)
      OR ("status" <> 'RUNNING' AND "finished_at" IS NOT NULL)
    )
);

CREATE TABLE "source_records" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "data_source_id" UUID NOT NULL,
  "ingestion_run_id" UUID NOT NULL,
  "external_id" VARCHAR(200) NOT NULL,
  "normalized_payload" JSONB NOT NULL,
  "payload_hash" CHAR(64) NOT NULL,
  "raw_payload" JSONB,
  "raw_reference" VARCHAR(1000),
  "source_updated_at" TIMESTAMPTZ(3),
  "retrieved_at" TIMESTAMPTZ(3) NOT NULL,
  "parser_version" VARCHAR(80) NOT NULL,
  "is_fictional" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "source_records_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "source_records_payload_hash_check"
    CHECK ("payload_hash" ~ '^[0-9a-f]{64}$')
);

CREATE UNIQUE INDEX "data_sources_slug_key" ON "data_sources"("slug");
CREATE INDEX "data_sources_approval_enabled_idx"
  ON "data_sources"("approval_status", "enabled");

CREATE UNIQUE INDEX "ingestion_runs_source_job_key_key"
  ON "ingestion_runs"("data_source_id", "job_key");
CREATE INDEX "ingestion_runs_source_started_at_idx"
  ON "ingestion_runs"("data_source_id", "started_at");
CREATE INDEX "ingestion_runs_status_started_at_idx"
  ON "ingestion_runs"("status", "started_at");

CREATE UNIQUE INDEX "source_records_source_external_id_key"
  ON "source_records"("data_source_id", "external_id");
CREATE INDEX "source_records_ingestion_run_id_idx"
  ON "source_records"("ingestion_run_id");
CREATE INDEX "source_records_source_retrieved_at_idx"
  ON "source_records"("data_source_id", "retrieved_at");

ALTER TABLE "ingestion_runs"
  ADD CONSTRAINT "ingestion_runs_data_source_id_fkey"
  FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "source_records"
  ADD CONSTRAINT "source_records_data_source_id_fkey"
  FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "source_records"
  ADD CONSTRAINT "source_records_ingestion_run_id_fkey"
  FOREIGN KEY ("ingestion_run_id") REFERENCES "ingestion_runs"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
