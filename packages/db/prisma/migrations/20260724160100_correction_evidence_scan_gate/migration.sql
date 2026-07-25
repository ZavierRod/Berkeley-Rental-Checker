ALTER TYPE "CorrectionEvidenceAccessAction"
  ADD VALUE IF NOT EXISTS 'SCAN_UPDATED';

ALTER TABLE "correction_evidence"
  ADD COLUMN "malware_scan_status" "MalwareScanStatus" NOT NULL DEFAULT 'CLEAN';

ALTER TABLE "correction_evidence"
  ALTER COLUMN "malware_scan_status" SET DEFAULT 'PENDING';
