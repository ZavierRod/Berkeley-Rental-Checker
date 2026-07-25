-- T28 link review: all seven maintained resources resolved and their current
-- provider pages still supported the directory label on 2026-07-24.
-- This updates review metadata only; it does not ingest or republish source
-- records and does not change a URL, phone number, or service claim.
UPDATE "tenant_resources"
SET
  "reviewed_at" = '2026-07-24T00:00:00Z',
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" IN (
  'b1000000-0000-4000-8000-000000000001',
  'b1000000-0000-4000-8000-000000000002',
  'b1000000-0000-4000-8000-000000000003',
  'b1000000-0000-4000-8000-000000000004',
  'b1000000-0000-4000-8000-000000000005',
  'b1000000-0000-4000-8000-000000000006',
  'b1000000-0000-4000-8000-000000000007'
);

DO $$
BEGIN
  IF (
    SELECT count(*)
    FROM "tenant_resources"
    WHERE "reviewed_at" = '2026-07-24T00:00:00Z'
      AND "id" IN (
        'b1000000-0000-4000-8000-000000000001',
        'b1000000-0000-4000-8000-000000000002',
        'b1000000-0000-4000-8000-000000000003',
        'b1000000-0000-4000-8000-000000000004',
        'b1000000-0000-4000-8000-000000000005',
        'b1000000-0000-4000-8000-000000000006',
        'b1000000-0000-4000-8000-000000000007'
      )
  ) <> 7 THEN
    RAISE EXCEPTION 'Expected exactly seven reviewed tenant resources';
  END IF;
END
$$;
