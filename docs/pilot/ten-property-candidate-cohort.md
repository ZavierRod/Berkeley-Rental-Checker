# Ten-property Berkeley pilot cohort

**Prepared:** 2026-07-24  
**Status:** Product-approved field set - imported locally; not launched  
**Geography:** Downtown, Southside, Telegraph corridor, and the area
immediately west of campus

## What this cohort establishes

The City of Berkeley's adopted 2023-2031 Housing Element, Table A-1, identifies
each row below as renter housing with deed-restricted affordable units. The
City's Taxable Square Footage dataset independently contains the normalized
address and APN shown below. The address cross-check was performed through the
documented Socrata read API on 2026-07-24.

The approved cohort establishes only:

- a real Berkeley property/address;
- an official 2023 City classification of the property as renter housing;
- the affordable-unit count reported in that table; and
- an address/APN match in the City's dataset last updated 2025-09-18.

It does not establish current vacancy, rent, Rent Board coverage, ownership,
management, habitability, code history, safety, or the absence of problems.

## Approved pilot properties

|   # | City-listed property         | Canonical address               | Pilot area               | APN             | Affordable units in 2023 table |
| --: | ---------------------------- | ------------------------------- | ------------------------ | --------------- | -----------------------------: |
|   1 | Stuart Pratt Manor           | 2020 Durant Avenue              | Southside                | `055 189501801` |                             43 |
|   2 | Allston Place                | 2161 Allston Way                | Downtown                 | `057 203100300` |                             12 |
|   3 | Berkeley Central             | 2055 Center Street              | Downtown                 | `057 202302600` |                             23 |
|   4 | Standard Berkeley            | 2580 Bancroft Way               | Southside                | `055 187701902` |                             11 |
|   5 | Stadium Place                | 2310 Fulton Street              | Southside                | `055 189300503` |                             15 |
|   6 | The URSA                     | 2124 Bancroft Way               | Southside/Downtown edge  | `055 189300701` |                              5 |
|   7 | The Panoramic                | 2539 Telegraph Avenue           | Telegraph corridor       | `055 183902000` |                              6 |
|   8 | Sterling Allston (Gaia)      | 2116 Allston Way                | Downtown                 | `057 203000200` |                             18 |
|   9 | The Addison                  | 1950 Addison Street             | Downtown/west of campus  | `057 202201901` |                              4 |
|  10 | Martin Luther King Way, 2500 | 2500 Martin Luther King Jr. Way | Southside/west of campus | `054 181400102` |                              2 |

Names are retained as source labels rather than treated as current branding.
The canonical addresses normalize suffixes and word order; the original source
values remain available in the cited table.

## Primary sources and permitted use

1. **Rental classification and affordable-unit facts:** City of Berkeley,
   [2023-2031 Housing Element](https://berkeleyca.gov/sites/default/files/documents/Berkeley_2023-2031%20Housing%20Element_02-17-2023v2_1.pdf),
   Appendix A, Table A-1, pages A-1 through A-2. Adopted 2023-01-18 and amended
   2023-02-17.
2. **Address/APN cross-check:** City of Berkeley,
   [Taxable Square Footage dataset](https://data.cityofberkeley.info/City-Government/Taxable-Square-Footage/9a47-nj4i),
   dataset ID `9a47-nj4i`, data last updated 2025-09-18.
3. **Portal reuse statement:** The City's
   [Open Data Portal page](https://berkeleyca.gov/your-government/public-records/open-data-portal)
   says portal data may be downloaded, reused, and redistributed without
   restriction.

Only factual fields needed for identity were transcribed. No PDF prose, visual
design, personal contact data, owner data, rent data, or tenant data was copied.
The Open Data dataset's own metadata says its license is unspecified, so the
City's broader reuse statement and the exact source links must remain with the
record. That metadata mismatch should be logged, but it does not justify
calling ordinary use of these public address facts illegal.

## Approval and manifest promotion

On 2026-07-24, the Product Owner approved these ten properties for a free,
invite-only pilot and limited use to canonical address, APN, historical
renter-housing classification, affordable-unit count, and provenance.
ADR 0012 records the decision. `config/pilot-data-manifest.json` now contains
the exact approved rows and rejects unknown fields.

Before production launch, the Data Steward should still:

1. perform the independent second-person identity review recorded as
   outstanding in the cohort sample;
2. decide whether the 2023 rental classification is sufficiently fresh or
   obtain a newer official confirmation;
3. require the UI to label the affordable-unit data "City Housing Element
   (2023)" and never imply current availability;
4. confirm the live source links and correction contact; and
5. complete the separate release approval.

The application remains on fictional fixtures until a later, reviewed
real-source ingestion implementation. Manifest approval is not ingestion or
launch.
