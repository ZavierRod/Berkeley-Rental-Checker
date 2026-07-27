# Private Rent Board property registry

**Status:** Local research artifact only
**Source request:** Berkeley public-records request 26-2160
**Build version:** `private-property-registry-v1`
**Public/application use:** Prohibited pending source-specific approval

## Purpose

This pipeline turns the privacy-filtered Rent Board working copies into one
private record per current APN. It establishes the property-keyed research
foundation needed to evaluate joins with a future Housing Code production.

It does **not**:

- publish or ingest real Rent Board records;
- establish beneficial ownership;
- group portfolios across APNs;
- decide whether an owner, business, or manager is a landlord;
- calculate a Watchlist score; or
- satisfy Watchlist Gate 0.

## Property universe

The full-details derivative is the current registry universe because it is the
only received file that supplies the current property address, reported unit
counts, registration fields, and source-reported party labels.

Unit History is not treated as a current-property universe or a unit count. It
may contain repeated historical tenancy rows. It contributes only:

- the number of history rows matching a current APN;
- distinct normalized unit-name count; and
- counts of source-reported unit-regulation labels.

History-only APNs remain aggregate QA findings and are not added as current
properties.

## Aggregation rules

1. Normalize APNs with Unicode NFKC, uppercase them, and remove punctuation.
2. Fail the entire build if any input row lacks a usable APN.
3. Produce exactly one row for each APN in Unit Full Details.
4. Publish no real values in logs or the committed QA report.
5. Accept a property address only when one distinct nonblank master address is
   reported for the APN; otherwise leave it blank and require review.
6. Accept total- and exempt-unit counts only when every nonblank reported value
   resolves to one nonnegative integer; otherwise leave the result blank and
   record the conflict or invalid state.
7. Count distinct unit designations after conservative case and whitespace
   normalization. Do not equate that diagnostic count with the reported unit
   total.
8. Preserve `Owner Name`, `Primary Owner Business Name`, and `Manager Name` as
   separate JSON arrays of exact source-reported labels.
9. Require manual review when any one of those role fields contains multiple
   labels for the same APN. Separately mark owner/business pairs with distinct
   labels as requiring the City's definition; do not call them conflicts or
   assume they identify the same party.
10. Do not infer that labels across different APNs identify the same person,
    organization, portfolio, or beneficial owner.

These rules follow ADR 0003's source-reported/possible distinction and ADR
0007's requirement that exact source use be approved before ingestion or
republication.

## Output fields

The private CSV contains:

- build and request identifiers;
- normalized APN and master property address;
- address, unit-count, and party-label review states;
- source row, distinct-unit, blank-unit, and duplicate-unit diagnostics;
- source-reported total and exempt units when internally consistent;
- JSON count objects for registration, unit status, fee status, and coverage;
- separate JSON arrays for owner, business, and manager labels; and
- a separate owner/business relationship-interpretation state; and
- matched Unit History diagnostics.

The output remains under `data/private-intake/`, which is gitignored and
restricted to the local file owner. The application and ordinary ingestion
runner must not read it.

## Reproduce locally

After placing the two verified privacy-filtered derivatives in the private
intake directory, run:

```sh
pnpm build:private-property-registry
```

The command verifies source hashes, exact header allowlists, row counts, APN
coverage, and output location before writing. It refuses to overwrite an
existing result unless the package script supplies the deliberate
`--overwrite` flag.

The committed aggregate QA report contains no APNs, names, or addresses. Its
output hash allows a reviewer with authorized local access to verify the exact
private registry without committing it.

## Review gates

Before any registry field reaches the application:

1. the City must clarify the fields and replace or address the overinclusive
   production;
2. a Data Steward must approve the property aggregation and field meanings;
3. counsel/privacy review must approve the exact retained fields, attribution,
   retention, correction, and public-display rules;
4. owner/responsible-party effective dates must be supplied or the missing
   historical attribution limitation must be explicitly resolved; and
5. the governed ingestion manifest must grant exact source and field approval.
