ALTER TABLE "reviews" DROP CONSTRAINT "reviews_submission_state_check";
ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_submission_state_check" CHECK (
    ("status" = 'DRAFT' AND "submitted_at" IS NULL)
    OR (
      "status" IN (
        'PENDING_VERIFICATION',
        'PENDING_MODERATION',
        'CHANGES_REQUESTED',
        'ESCALATED',
        'PUBLISHED',
        'REJECTED',
        'REMOVED'
      )
      AND "submitted_at" IS NOT NULL
    )
  );
