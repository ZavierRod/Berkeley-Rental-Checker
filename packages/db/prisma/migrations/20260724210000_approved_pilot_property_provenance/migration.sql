ALTER TABLE "properties"
  ALTER COLUMN "postal_code" DROP NOT NULL;

ALTER TABLE "source_records"
  ADD COLUMN "property_id" UUID;

CREATE INDEX "source_records_property_source_idx"
  ON "source_records"("property_id", "data_source_id");

ALTER TABLE "source_records"
  ADD CONSTRAINT "source_records_property_id_fkey"
  FOREIGN KEY ("property_id") REFERENCES "properties"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

COMMENT ON COLUMN "source_records"."property_id" IS
  'Optional property lineage link. Real pilot records must remain within the approved field/property manifest.';
