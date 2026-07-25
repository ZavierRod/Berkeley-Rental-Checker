# Ingestion and provenance framework

**Contract version:** `1.0`

**Implemented paths:** Fictional adapter fixture and approved manifest import

**Live real-source access:** Disabled

## Boundary and flow

1. A Python `SourceAdapter` retrieves and normalizes a source snapshot.
2. `IngestionRunner` validates the contract version, rejects non-fictional
   sources, retries classified temporary retrieval failures with bounded
   exponential backoff, and accounts for every failed attempt.
3. `HttpBatchSink` submits the batch to
   `POST /api/internal/ingestion/fictional` with an
   `x-ingestion-token` secret. The controller authenticates before validating
   the body.
4. The API validates batch metadata while leaving individual rows untrusted so
   malformed rows can be counted instead of rejecting an otherwise useful
   snapshot.
5. The API creates or updates `SourceRecord` values by the stable
   `(data_source_id, external_id)` identity. A SHA-256 hash of canonicalized
   normalized JSON distinguishes updates from unchanged values.
6. `(data_source_id, job_key)` uniquely identifies a run. Repeating a
   completed job returns its original summary and creates neither a run nor a
   record.

## Persistence

`DataSource` records the source identity, access method, approval state,
terms-review metadata, parser version, expected freshness, raw-retention
decision, and last successful retrieval. A source is disabled by default in
the general model.

`IngestionRun` records the source, job key, contract/adapter/parser versions,
retrieval/start/finish times, final status, retry count, row counters,
structured adapter and row errors, and duration metrics. Database checks
prevent negative counters and prevent completed states without a finish time.

`SourceRecord` holds the normalized JSON value, stable external ID, canonical
payload hash, source/run relationships, source update time, retrieval time,
parser version, and fictional marker. Optional raw JSON and a raw reference
exist, but raw retention is a source-level permission decision.

The fictional fixture is the only path that currently sets
`raw_retention_allowed=true`. For any future real source the default remains
false. T09's recommended first source further limits initial storage to an
approved field allowlist and says not to retain raw responses until that right
is confirmed.

## Approved ten-property manifest import

`pnpm db:import-pilot-cohort` is a separate, source-specific boundary for the
Product Owner-approved invite-only cohort. It does not fetch, scrape, or
connect to a live source. It accepts only the versioned
`config/pilot-data-manifest.json` contract:

- exactly ten approved properties and the two documented City source slices;
- only address, APN, historical renter-housing classification,
  affordable-unit count, and provenance;
- no unknown keys, duplicate identities, missing lineage, or fictional/real
  source collisions;
- no raw payload retention; and
- stable manifest-hash job keys and source/property record identities.

The import stores address/APN identity in `Property` and attaches one
`SourceRecord` per approved source to each property. Unapproved property facts
are explicitly null, and later evidence domains remain empty. A completed
rerun reuses both ingestion runs and creates no duplicate property, source, or
record.

## Failure and dry-run semantics

- `SUCCEEDED`: no adapter or row errors.
- `PARTIAL`: one or more rows were persisted or confirmed unchanged and at
  least one adapter or row error was recorded.
- `FAILED`: errors occurred and no row succeeded.
- `DRY_RUN`: a read-only preview. It validates rows and reports would-create,
  would-update, would-remain-unchanged, and failed counts. It creates or
  changes no data source, run, or record.

Rows persist independently. One malformed or persistence-failed row cannot
roll back or overwrite a valid sibling row. The completed run retains the
successful counters and structured failure details.

## Extension gate for a real adapter

A new live source must not reuse either the fictional endpoint or the approved
manifest importer. Before implementation:

1. promote an exact access method and field allowlist in
   `docs/data-sources.md` through accountable human review;
2. set retention, republication, correction, attribution, rate, and refresh
   rules;
3. add a source-specific adapter and controller allowlist;
4. keep credentials server-side and add source-specific contract tests;
5. test stale/corrected/deleted values and safe rollback.

This framework records approval state; it does not confer permission or legal
approval.
