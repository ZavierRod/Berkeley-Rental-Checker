ALTER TABLE "correction_evidence"
  ADD COLUMN "delete_after" TIMESTAMPTZ(3);

UPDATE "correction_evidence"
SET "delete_after" = "uploaded_at" + INTERVAL '30 days';

ALTER TABLE "correction_evidence"
  ALTER COLUMN "delete_after" SET NOT NULL,
  ALTER COLUMN "storage_key" DROP NOT NULL,
  ALTER COLUMN "content_type" DROP NOT NULL,
  ALTER COLUMN "byte_size" DROP NOT NULL,
  ALTER COLUMN "content_sha256" DROP NOT NULL,
  ALTER COLUMN "uploaded_at" DROP NOT NULL;

ALTER TABLE "correction_evidence"
  ADD CONSTRAINT "correction_evidence_retention_ceiling_check"
    CHECK ("delete_after" <= "created_at" + INTERVAL '30 days'),
  ADD CONSTRAINT "correction_evidence_deleted_minimization_check"
    CHECK (
      (
        "deleted_at" IS NULL
        AND "storage_key" IS NOT NULL
        AND "content_type" IS NOT NULL
        AND "byte_size" IS NOT NULL
        AND "content_sha256" IS NOT NULL
        AND "uploaded_at" IS NOT NULL
      )
      OR
      (
        "deleted_at" IS NOT NULL
        AND "storage_key" IS NULL
        AND "content_type" IS NULL
        AND "byte_size" IS NULL
        AND "content_sha256" IS NULL
        AND "uploaded_at" IS NULL
      )
    );

CREATE INDEX "correction_evidence_retention_idx"
  ON "correction_evidence"("delete_after", "deleted_at");
