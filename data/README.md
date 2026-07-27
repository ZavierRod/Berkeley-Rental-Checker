# Local data workspace

`data/private-intake/` is an ignored, local-only workspace for privacy-filtered
public-records working copies.

The files in that directory:

- are research artifacts, not application or production data;
- may still contain person-linked owner, manager, unit, or address fields;
- must not be committed, force-added, uploaded, published, or served;
- must not be read by the application or ingestion runner;
- require a source-specific field, retention, and republication approval
  before any narrower approved derivative can enter a governed pipeline; and
- should be deleted when the City supplies a corrected production or when the
  applicable retention decision requires deletion.

Safe provenance manifests containing only filenames, checksums, field
allowlists, row counts, and review status may be committed directly under
`data/`.

The request 26-2160 private property registry is built locally with
`pnpm build:private-property-registry`. Its rules and safe aggregate QA output
are documented under `docs/data-requests/`; the real registry CSV remains in
the ignored private-intake directory.

Never store raw agency productions in this repository. The original files
remain outside the repository in the requester's restricted local storage.
