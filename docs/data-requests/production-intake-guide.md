# Watchlist production intake guide

**Prepared:** 2026-07-27
**Purpose:** Inspect structured records received from Berkeley Housing Code
and the Rent Board without loading real names into the application or treating
a mechanical check as permission to publish

## What this adds

`scripts/audit-watchlist-production.mjs` is a local, read-only intake audit for
CSV productions. It:

- computes a SHA-256 checksum for every input;
- inventories filenames, columns, and row counts;
- never prints source-row values or landlord names;
- flags column names associated with tenant, contact, narrative, document,
  payment, or credential information;
- checks required field mappings;
- tests stable finding identifiers, parseable dates, and positive unit counts;
- measures Housing Code-to-Rent Registry property joins;
- measures finding-to-status-history joins;
- checks whether the available dates cover at least twelve months; and
- returns a deliberately limited verdict.

It does not ingest data, change the database, decide which Berkeley codes are
serious, decide whether two LLCs share control, approve republication, or
declare Gate 0 passed. Those decisions require source documentation and human
review.

## Before running it

1. Keep original agency files outside the public repository.
2. Do not rename, edit, or overwrite the originals.
3. Make a private working copy if conversion to CSV is necessary.
4. Scan the original production for unexpected personal information before
   sharing it.
5. Copy `gate-0-manifest.example.json` to the same private intake directory.
6. Replace its fictional paths and column names with the delivered filenames
   and exact headers.
7. Set `asOfDate` to the production's stated effective date or most recent
   complete month, not the day the file happened to be downloaded.
8. Use `propertyKeyType: "apn"` when both sources contain parcel numbers.
   Use `"address"` only when APN is unavailable, and treat address-only joins
   as requiring additional manual review.

The manifest may contain local file paths and should remain outside the public
repository when it points to real productions.

## Run the audit

From the repository root:

```bash
node scripts/audit-watchlist-production.mjs \
  --manifest /private/intake/gate-0-manifest.json
```

To create a new aggregate report without overwriting an existing file:

```bash
node scripts/audit-watchlist-production.mjs \
  --manifest /private/intake/gate-0-manifest.json \
  --output /private/intake/gate-0-audit.json
```

The command exits with:

| Exit | Verdict                         | Meaning                                                                  |
| ---: | ------------------------------- | ------------------------------------------------------------------------ |
|    0 | `READY_FOR_GATE_0_HUMAN_REVIEW` | Mechanical checks passed; human interpretation and approvals still apply |
|    2 | `STRUCTURALLY_INCOMPLETE`       | A required mapping, value, identifier, date, unit count, or join failed  |
|    3 | `PRIVACY_REVIEW_REQUIRED`       | Structure passed, but sensitive-looking columns require review           |
|    1 | Audit execution error           | The manifest, file path, JSON, or CSV could not be read                  |

Sensitive-looking columns never become acceptable merely because the
structural verdict is incomplete. Review `privacyFlags` independently in
every report.

## Manifest roles

### `housingFindings`

Required logical fields:

- `propertyKey` — preferably APN;
- `caseId` — stable City case identifier;
- `findingId` — stable violation or finding identifier;
- `seriousness` — official severity, hazard, priority, or code field;
- `openedAt` — cited or opened date; and
- `clearedAt` — cleared or corrected date, blank only while still open.

### `statusHistory`

This dataset is optional for the mechanical run but strongly preferred for
Gate 0:

- `findingId`;
- `status`; and
- `effectiveAt`.

If it is absent, the report warns that a reviewer must verify whether the
findings table fully represents correction, reopening, and later status
changes.

### `rentRegistry`

Required logical fields:

- `propertyKey` — the same APN or normalized-address concept used above;
- `unitCount` — positive property-level registered rental-unit count;
- `ownerName` — registered owner or responsible organization; and
- `ownerEffectiveAt` — date the relationship became effective.

The audit never prints the owner-name values.

## Reading the result

`READY_FOR_GATE_0_HUMAN_REVIEW` is not a publication decision. It means only
that the files are mechanically capable of entering the next review.

The Data Steward must still:

1. confirm field meanings against the agency data dictionary;
2. confirm how blank cleared dates, corrected findings, reopened findings, and
   replacement records behave;
3. approve a Berkeley-specific seriousness mapping;
4. inspect unmatched and duplicate relationships;
5. reproduce twelve month-end observations for a sample building;
6. verify the owner relationship at the relevant historical dates;
7. confirm display, attribution, retention, refresh, and correction terms;
8. verify that sensitive fields are excluded from working copies; and
9. record the decision in the Gate 0 assessment.

Do not feed these files to the existing ingestion runner. That runner
intentionally accepts fictional sources only, and real adapters require their
own approved source record and field allowlist.
