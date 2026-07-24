-- PostgreSQL treats NULLs as distinct in ordinary unique indexes, so add
-- property-only and unknown-start-date counterparts to the composite indexes.
CREATE UNIQUE INDEX "report_snapshots_property_only_as_of_key"
ON "report_snapshots"("property_id", "as_of")
WHERE "unit_id" IS NULL;

CREATE UNIQUE INDEX "source_coverage_snapshot_source_property_key"
ON "source_coverage"("snapshot_id", "data_source_id")
WHERE "unit_id" IS NULL;

CREATE UNIQUE INDEX "organization_relationships_current_identity_key"
ON "organization_relationships"("parent_organization_id", "child_organization_id", "role")
WHERE "valid_from" IS NULL;
