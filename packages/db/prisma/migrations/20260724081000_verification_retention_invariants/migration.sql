ALTER TABLE "tenancy_verifications"
  ADD CONSTRAINT "tenancy_verifications_review_decision_pair_check" CHECK (
    ("reviewed_at" IS NULL) = ("reviewed_by_user_id" IS NULL)
  ),
  ADD CONSTRAINT "tenancy_verifications_maximum_retention_check" CHECK (
    "retention_extended_until" IS NOT NULL
    OR (
      ("uploaded_at" IS NULL OR "delete_after" <= "uploaded_at" + INTERVAL '90 days')
      AND (
        "reviewed_at" IS NULL
        OR "delete_after" <= "reviewed_at" + INTERVAL '30 days'
      )
    )
  ),
  ADD CONSTRAINT "tenancy_verifications_deleted_minimization_check" CHECK (
    "status" <> 'DELETED'
    OR (
      "storage_key" IS NULL
      AND "content_type" IS NULL
      AND "byte_size" IS NULL
      AND "content_sha256" IS NULL
      AND "uploaded_at" IS NULL
    )
  );
