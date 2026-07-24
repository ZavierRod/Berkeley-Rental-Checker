ALTER TABLE "properties"
    ADD CONSTRAINT "properties_normalized_address_format_check"
    CHECK (
        "normalized_address" = lower("normalized_address")
        AND "normalized_address" = btrim("normalized_address")
        AND "normalized_address" !~ '[.,]'
        AND "normalized_address" !~ '[[:space:]]{2,}'
    ),
    ADD CONSTRAINT "properties_parcel_number_format_check"
    CHECK (
        "parcel_number" IS NULL
        OR "parcel_number" ~ '^[A-Z0-9]+$'
    ),
    ADD CONSTRAINT "properties_state_format_check"
    CHECK ("state" ~ '^[A-Z]{2}$'),
    ADD CONSTRAINT "properties_postal_code_format_check"
    CHECK ("postal_code" ~ '^[0-9]{5}(-[0-9]{4})?$');

ALTER TABLE "address_aliases"
    ADD CONSTRAINT "address_aliases_normalized_address_format_check"
    CHECK (
        "normalized_address" = lower("normalized_address")
        AND "normalized_address" = btrim("normalized_address")
        AND "normalized_address" !~ '[.,]'
        AND "normalized_address" !~ '[[:space:]]{2,}'
    );

ALTER TABLE "units"
    ADD CONSTRAINT "units_normalized_unit_label_format_check"
    CHECK ("normalized_unit_label" ~ '^[a-z0-9]+$');
