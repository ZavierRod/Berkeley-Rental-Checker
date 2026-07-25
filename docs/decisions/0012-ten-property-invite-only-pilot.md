# ADR 0012: Ten-property free invite-only pilot cohort

- **Status:** Accepted for the invite-only pilot
- **Owner:** Product Owner
- **Decision date:** 2026-07-24
- **Approval evidence:** The Product Owner's explicit instruction in the Codex
  task on 2026-07-24
- **Review trigger:** Expansion beyond ten properties, public launch, a source
  or field change, a freshness failure, or a change to the free-only model

## Context

The product specification retains a later public-MVP target of 100-300
properties. Requiring that breadth before a small validation cohort would
delay testing without improving the quality of the first ten records.

The Product Owner approved the ten properties documented in
`docs/pilot/ten-property-candidate-cohort.md` as a free, invite-only cohort and
explicitly limited their data fields.

## Decision

The invite-only pilot minimum is ten approved Berkeley properties. This does
not change the later 100-300-property public-MVP target.

For these ten properties, the only approved real-source data fields are:

1. canonical address;
2. APN;
3. historical renter-housing classification;
4. affordable-unit count; and
5. provenance, including source, source date/version, retrieval date, and
   field-set version.

Property or building names may remain in research notes to identify source
rows, but are not approved public data fields. Restriction terms, square
footage, lot size, current availability, rents, Rent Board coverage,
ownership, management, official-record history, reviews, condition, and safety
claims are excluded.

The field set is versioned as `ten-property-pilot-fields-v1`. Retain only the
approved normalized facts and provenance. Do not retain raw API responses or a
local copy of the source PDF as production data.

The pilot remains:

- `FREE_ONLY`, with no checkout or paid entitlement;
- invite-only;
- geographically limited to the already documented Berkeley areas; and
- on release `HOLD` until the separate human, security, storage, accessibility,
  support, smoke, rollback, alert, and other production gates are completed.

## Source-use basis

- The City of Berkeley Open Data Portal states that its portal data may be
  downloaded, reused, and redistributed without restriction.
- The Taxable Square Footage dataset is used only for address components and
  APN, not its square-footage fields.
- The adopted Housing Element is used for the limited factual classification
  and affordable-unit count, not copied prose or visual presentation.
- Product approval does not claim legal advice, counsel approval, City
  endorsement, current rental availability, or current property condition.

## Consequences

`config/pilot-release.json` enforces a ten-property invite-only minimum.
`config/pilot-data-manifest.json` records the two approved narrow source slices
and the exact ten properties. The release verifier rejects unknown property
fields and any cohort row without the approved classification, count, APN,
address, and provenance.

Expansion, new fields, new evidence domains, or public launch requires a new
recorded decision and the relevant outstanding human approvals.
