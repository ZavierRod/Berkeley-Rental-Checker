# Pilot data-quality sample: ten-property cohort

- **Sample ID:** `pilot-ten-property-cohort-2026-07-24`
- **Property manifest/version:** `config/pilot-data-manifest.json`, schema 1
- **In-scope Berkeley areas:** Southside, Telegraph corridor, Downtown
  Berkeley, and areas immediately west of campus
- **Research preparation:** Codex, using the official sources below
- **Product approval:** Product Owner instruction, 2026-07-24
- **Second-person Data Steward review:** Outstanding
- **Review date:** 2026-07-24
- **Governed review packet:** `config/pilot-data-review.json`
- **Manifest fingerprint:**
  `1a6b649370f369d2e4eaada9cdae7707e79ea7dbf4de2b8ce57a2a85362f2a86`

## Source approval

### City Housing Element factual slice

- **Source:** City of Berkeley 2023-2031 Housing Element, Appendix A, Table A-1
- **Access:** Manual read of the official adopted PDF
- **Approved fields:** Historical `Renters` classification, affordable-unit
  count, source date/version, and source table reference
- **Field set:** `ten-property-pilot-fields-v1`
- **Raw retention:** No production raw PDF copy
- **Attribution:** City of Berkeley, adopted 2023-01-18 and amended 2023-02-17
- **Freshness treatment:** Historical 2023 fact; never present it as current
  availability, rent, management, condition, or Rent Board coverage

### Taxable Square Footage identity slice

- **Source:** City of Berkeley Open Data dataset `9a47-nj4i`
- **Access:** Bounded Socrata read queries for the selected street numbers
- **Approved fields:** APN, address components, dataset ID/update date, and
  retrieval date
- **Explicitly excluded dataset fields:** Taxable building square footage and
  lot square footage
- **Field set:** `ten-property-pilot-fields-v1`
- **Raw retention:** No production raw API-response retention
- **Attribution:** City of Berkeley Finance Department; dataset last updated
  2025-09-18
- **Correction path:** Dataset-owner contact on the official portal

## Identity sample

All ten approved rows were checked against both official sources. Each
canonical address and APN below matched one Taxable Square Footage record.

| Canonical address               | APN             | Housing Element classification | Affordable units | Result |
| ------------------------------- | --------------- | ------------------------------ | ---------------: | ------ |
| 2020 Durant Avenue              | `055 189501801` | Renters (2023)                 |               43 | Pass   |
| 2161 Allston Way                | `057 203100300` | Renters (2023)                 |               12 | Pass   |
| 2055 Center Street              | `057 202302600` | Renters (2023)                 |               23 | Pass   |
| 2580 Bancroft Way               | `055 187701902` | Renters (2023)                 |               11 | Pass   |
| 2310 Fulton Street              | `055 189300503` | Renters (2023)                 |               15 | Pass   |
| 2124 Bancroft Way               | `055 189300701` | Renters (2023)                 |                5 | Pass   |
| 2539 Telegraph Avenue           | `055 183902000` | Renters (2023)                 |                6 | Pass   |
| 2116 Allston Way                | `057 203000200` | Renters (2023)                 |               18 | Pass   |
| 1950 Addison Street             | `057 202201901` | Renters (2023)                 |                4 | Pass   |
| 2500 Martin Luther King Jr. Way | `054 181400102` | Renters (2023)                 |                2 | Pass   |

Rows found during research with inconsistent cross-source addresses were
excluded rather than repaired by inference.

## Display and missing-data checks

- The historical classification must include the 2023 date.
- The affordable-unit count must say that it is the count reported in the
  2023 Housing Element.
- Missing later evidence must render as unavailable or not checked.
- No row may imply current vacancy, current affordability, clean history,
  safety, legal compliance, ownership, management, or Rent Board coverage.
- Source links and retrieval/update dates must remain visible.

## Decision

- **Critical identity failures in the prepared cohort:** 0
- **Product decision:** Approved for the exact invite-only field set in ADR
  0012
- **Production release decision:** HOLD
- **Outstanding:** A named second-person Data Steward must review this sample
  before the separate release approval may be marked complete.

## Independent-review procedure

The Data Steward must not treat this prepared table as independent evidence.
They must compare all ten manifest rows against the approved source slices and
the rendered report behavior, then complete `config/pilot-data-review.json`.
The packet deliberately covers the full cohort rather than a subset.

For each property record:

1. independently verify canonical address and APN against the approved identity
   source slice;
2. independently verify the historical classification, its date, and the
   affordable-unit count against the approved Housing Element slice;
3. verify both provenance references and their source/retrieval dates;
4. inspect the rendered report for historical labels, source links, and
   explicit empty states without favorable inference; and
5. set every check to `true` and `result` to `PASS`, or set `result` to `FAIL`
   and add one or more governed issue IDs such as `DQ-001`.

Acceptance requires a non-identifying internal reviewer code beginning `DS-`,
the exact `Data Steward` role, `independentFromPreparation: true`, an ISO
review time, zero critical and noncritical failures, and every record passing.
The reviewer must use `REJECTED`, counts, and issue IDs if any check fails.
Names, notes, addresses, screenshots, or source content must not be added to
the packet.

Run `pnpm verify:pilot-data-review`. It intentionally exits nonzero while the
review is pending or rejected. It also exits nonzero if any property, source,
field, unknown key, or manifest fingerprint is missing or changed. After a
genuine accepted review, the separate
`config/pilot-release.json` `humanApprovals.dataSteward` flag may be changed to
`true`; the release verifier rejects that flag if the governed review is not
accepted.
