# Pilot data-quality sample record

**Do not complete this with an unapproved source.**

- Sample ID:
- Property manifest/version:
- In-scope Berkeley area:
- Data Steward reviewer:
- Second reviewer:
- Review date:

## Source approval

- Source name and dataset ID:
- Exact approved fields:
- Approval owner/date/reference:
- Access method and rate:
- Attribution:
- Raw retention:
- Correction contact:
- Fresh/stale thresholds:

## Identity and scope

- Canonical address matched:
- Unit identity matched where applicable:
- Parcel/APN match reviewed:
- Entity relationship state and evidence:
- False-match checks:

## Displayed-field sampling

For every sampled field record:

- display label;
- source field and scope;
- raw state: present / missing / conflicting / stale / corrected;
- displayed value/state;
- source update and retrieval dates;
- live source link;
- expected result; and
- pass/fail plus issue reference.

Critical failures include an incorrect property/unit/entity match, an
unapproved field, a missing source/provenance link, a scope promotion, a stale
value shown as current, or missing data rendered as favorable.

## Decision

- Critical failures:
- Noncritical failures:
- Corrective action:
- Resample required:
- Data Steward acceptance:
- Legal/privacy confirmation where required:

For the ten-property invite-only pilot, record machine-verifiable results in
`config/pilot-data-review.json` and run `pnpm verify:pilot-data-review`. Do not
set the release manifest's Data Steward approval flag until that command
reports `accepted`.
