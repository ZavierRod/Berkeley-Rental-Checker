# Fictional official and rent record vertical slices

Tasks T11 and T12 add end-to-end evidence views using synthetic fixtures only.
They do not connect to any source audited in `docs/data-sources.md`.

## Official records

`OfficialRecord` retains the exact source status (`ACTIVE`, `RESOLVED`, or
`UNKNOWN`) and severity (`INFORMATIONAL`, `LOW`, `MEDIUM`, `HIGH`, or
`UNKNOWN`). It stores property or unit scope, external ID, source link, raw
reference, opened/resolved/retrieved times, parser version, `DataSource`, and
`IngestionRun`.

The database requires unit scope to identify a unit and requires a resolution
date when status is resolved. Missing event dates remain null. The API never
derives status from dates.

Public access:

- `GET /api/properties/:propertyId` includes all fictional official records.
- `GET /api/properties/:propertyId/official-records` returns exact
  active/resolved/unknown groups plus a date-sorted timeline.

The report displays every record's status, severity, scope, event dates,
retrieval date, external ID, raw reference, source link, and freshness window.
Resolved history remains visible. Empty groups explicitly avoid clean-history
language.

## Rent records

`RentRecord` belongs to exactly one unit and retains source/run provenance,
coverage, reported rent fields, tenancy date, parser version, and retrieval
time. Coverage values are `FULLY_COVERED`, `PARTIALLY_COVERED`,
`EXEMPT_OR_OTHER`, and `UNKNOWN`.

Every nullable rent/date value has an explicit state:

- `REPORTED`
- `BLANK`
- `UNAVAILABLE`
- `NOT_APPLICABLE`
- `UNKNOWN`

Database and shared-contract checks require a value exactly when the state is
`REPORTED`. Money cannot be negative. Null therefore cannot be interpreted as
zero, no issue, exemption, or a negative finding.

Public access:

- `GET /api/properties/:propertyId` nests the latest fictional rent record
  under its unit.
- `GET /api/properties/:propertyId/units/:unitId/rent-record` returns that
  unit's record or an explicit null when no fictional record exists.

The report shows rent evidence only after selecting a known unit. It states
what the fictional source says, what it may mean, what it does not prove, and
links to the official Berkeley Rent Board lookup for independent verification.
The required disclaimer says the report cannot determine legal coverage,
compliance, lease validity, or lawful rent.

## Fictional importer

`seedFictionalEvidence` is a deterministic fixture importer. It upserts:

- two fictional `DataSource` records;
- two successful, versioned `IngestionRun` records;
- three generic provenance `SourceRecord` rows and matching official records;
- two generic provenance `SourceRecord` rows and matching unit rent records.

Stable source/external identities make repeated runs idempotent. The records
are conspicuously labeled fictional, use reserved `.invalid` source URLs, and
include no real address evidence or official claim.
