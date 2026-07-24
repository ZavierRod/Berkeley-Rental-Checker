CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TYPE "AddressAliasStatus" AS ENUM ('ACTIVE', 'SUPERSEDED', 'REJECTED');

CREATE TABLE "properties" (
    "id" UUID NOT NULL,
    "display_address" VARCHAR(240) NOT NULL,
    "normalized_address" VARCHAR(240) NOT NULL,
    "street_number" VARCHAR(20) NOT NULL,
    "street_name" VARCHAR(160) NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "state" CHAR(2) NOT NULL,
    "postal_code" VARCHAR(10) NOT NULL,
    "parcel_number" VARCHAR(40),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "location" geography(Point, 4326),
    "property_type" VARCHAR(80),
    "unit_count" INTEGER,
    "year_built" INTEGER,
    "neighborhood" VARCHAR(120),
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "source_reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "properties_normalized_address_nonempty_check"
        CHECK (length(btrim("normalized_address")) > 0),
    CONSTRAINT "properties_coordinates_pair_check"
        CHECK (("latitude" IS NULL) = ("longitude" IS NULL)),
    CONSTRAINT "properties_latitude_range_check"
        CHECK ("latitude" IS NULL OR "latitude" BETWEEN -90 AND 90),
    CONSTRAINT "properties_longitude_range_check"
        CHECK ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180),
    CONSTRAINT "properties_unit_count_check"
        CHECK ("unit_count" IS NULL OR "unit_count" >= 0),
    CONSTRAINT "properties_year_built_check"
        CHECK ("year_built" IS NULL OR "year_built" BETWEEN 1600 AND 3000)
);

CREATE TABLE "address_aliases" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "display_address" VARCHAR(240) NOT NULL,
    "normalized_address" VARCHAR(240) NOT NULL,
    "source" VARCHAR(120) NOT NULL,
    "status" "AddressAliasStatus" NOT NULL DEFAULT 'ACTIVE',
    "superseded_by_id" UUID,
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "source_reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "address_aliases_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "address_aliases_normalized_address_nonempty_check"
        CHECK (length(btrim("normalized_address")) > 0),
    CONSTRAINT "address_aliases_resolution_check"
        CHECK (
            ("status" = 'SUPERSEDED' AND "superseded_by_id" IS NOT NULL)
            OR
            ("status" <> 'SUPERSEDED' AND "superseded_by_id" IS NULL)
        ),
    CONSTRAINT "address_aliases_no_self_supersession_check"
        CHECK ("superseded_by_id" IS NULL OR "superseded_by_id" <> "id")
);

CREATE TABLE "units" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_label" VARCHAR(80) NOT NULL,
    "normalized_unit_label" VARCHAR(80) NOT NULL,
    "bedroom_count" DECIMAL(4,2),
    "bathroom_count" DECIMAL(4,2),
    "is_fictional" BOOLEAN NOT NULL DEFAULT false,
    "source_reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "units_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "units_normalized_unit_label_nonempty_check"
        CHECK (length(btrim("normalized_unit_label")) > 0),
    CONSTRAINT "units_bedroom_count_check"
        CHECK (
            "bedroom_count" IS NULL
            OR ("bedroom_count" >= 0 AND MOD("bedroom_count" * 4, 1) = 0)
        ),
    CONSTRAINT "units_bathroom_count_check"
        CHECK (
            "bathroom_count" IS NULL
            OR ("bathroom_count" >= 0 AND MOD("bathroom_count" * 4, 1) = 0)
        )
);

CREATE UNIQUE INDEX "properties_normalized_address_key"
    ON "properties"("normalized_address");
CREATE INDEX "properties_parcel_number_idx"
    ON "properties"("parcel_number");

CREATE UNIQUE INDEX "address_aliases_active_normalized_address_key"
    ON "address_aliases"("normalized_address")
    WHERE "status" = 'ACTIVE';
CREATE INDEX "address_aliases_property_id_idx"
    ON "address_aliases"("property_id");
CREATE INDEX "address_aliases_normalized_address_idx"
    ON "address_aliases"("normalized_address");
CREATE INDEX "address_aliases_superseded_by_id_idx"
    ON "address_aliases"("superseded_by_id");

CREATE UNIQUE INDEX "units_property_id_normalized_unit_label_key"
    ON "units"("property_id", "normalized_unit_label");
CREATE INDEX "units_property_id_idx"
    ON "units"("property_id");

ALTER TABLE "address_aliases"
    ADD CONSTRAINT "address_aliases_property_id_fkey"
    FOREIGN KEY ("property_id") REFERENCES "properties"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "address_aliases"
    ADD CONSTRAINT "address_aliases_superseded_by_id_fkey"
    FOREIGN KEY ("superseded_by_id") REFERENCES "address_aliases"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "units"
    ADD CONSTRAINT "units_property_id_fkey"
    FOREIGN KEY ("property_id") REFERENCES "properties"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

CREATE FUNCTION "sync_property_location"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW."latitude" IS NULL OR NEW."longitude" IS NULL THEN
        NEW."location" := NULL;
    ELSE
        NEW."location" := ST_SetSRID(
            ST_MakePoint(
                NEW."longitude"::double precision,
                NEW."latitude"::double precision
            ),
            4326
        )::geography;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER "properties_sync_location_trigger"
BEFORE INSERT OR UPDATE OF "latitude", "longitude"
ON "properties"
FOR EACH ROW
EXECUTE FUNCTION "sync_property_location"();

CREATE FUNCTION "enforce_address_identity_uniqueness"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW."normalized_address", 0));

    IF TG_TABLE_NAME = 'properties' THEN
        IF EXISTS (
            SELECT 1
            FROM "address_aliases"
            WHERE "normalized_address" = NEW."normalized_address"
              AND "status" = 'ACTIVE'
        ) THEN
            RAISE EXCEPTION
                'Normalized address "%" is already an active address alias.',
                NEW."normalized_address"
                USING ERRCODE = 'unique_violation';
        END IF;
    ELSIF NEW."status" = 'ACTIVE' THEN
        IF EXISTS (
            SELECT 1
            FROM "properties"
            WHERE "normalized_address" = NEW."normalized_address"
        ) THEN
            RAISE EXCEPTION
                'Normalized address "%" is already a canonical property identity.',
                NEW."normalized_address"
                USING ERRCODE = 'unique_violation';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER "properties_address_identity_trigger"
BEFORE INSERT OR UPDATE OF "normalized_address"
ON "properties"
FOR EACH ROW
EXECUTE FUNCTION "enforce_address_identity_uniqueness"();

CREATE TRIGGER "address_aliases_identity_trigger"
BEFORE INSERT OR UPDATE OF "normalized_address", "status"
ON "address_aliases"
FOR EACH ROW
EXECUTE FUNCTION "enforce_address_identity_uniqueness"();
