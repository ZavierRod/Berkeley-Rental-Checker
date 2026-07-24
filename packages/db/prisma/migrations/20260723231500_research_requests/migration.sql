CREATE TYPE "ResearchRequestStatus" AS ENUM (
  'QUEUED',
  'RESEARCHING',
  'COMPLETED',
  'DISMISSED'
);

CREATE TABLE "research_requests" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "display_address" VARCHAR(240) NOT NULL,
  "normalized_address" VARCHAR(240) NOT NULL,
  "status" "ResearchRequestStatus" NOT NULL DEFAULT 'QUEUED',
  "request_count" INTEGER NOT NULL DEFAULT 1,
  "first_requested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_requested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "research_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "research_requests_request_count_check" CHECK ("request_count" > 0),
  CONSTRAINT "research_requests_normalized_address_format_check"
    CHECK (
      "normalized_address" = lower("normalized_address")
      AND "normalized_address" = btrim("normalized_address")
      AND "normalized_address" !~ '[.,]'
      AND "normalized_address" !~ '\s{2,}'
    )
);

CREATE UNIQUE INDEX "research_requests_normalized_address_key"
  ON "research_requests"("normalized_address");

CREATE INDEX "research_requests_queue_idx"
  ON "research_requests"("status", "last_requested_at");
