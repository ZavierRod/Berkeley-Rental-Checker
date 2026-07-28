# Berkeley Landlord Watchlist — Product and Data Acquisition Plan

**Status:** Proposed product-priority reset
**Prepared:** 2026-07-27
**Primary objective:** Build a Berkeley-first adaptation of the New York City
Public Advocate's Landlord Watchlist, using official records and a public,
reproducible methodology. Preserve the existing property-report, review,
correction, and decision-support work as the evidence and action layer beneath
the Watchlist.

## 1. Product decision

The Watchlist becomes the primary public product and navigation entry point.
The existing rental due-diligence report becomes the detailed building page
behind each Watchlist result.

The intended product order is:

1. official-record Berkeley Landlord Watchlist;
2. building and landlord evidence pages;
3. verified tenant experiences as a separate, non-ranking evidence layer;
4. save, compare, share, tour, and decision-support tools; and
5. monetization only after separate evidence supports it.

Reddit discussions and community nominations may demonstrate demand and help
identify gaps to investigate. They must never create a record, establish an
owner/property relationship, change a score, or place an entity on the
Watchlist.

The current no-ranking decision in
`docs/decisions/0002-evidence-summary-and-data-confidence.md` must be
superseded by a new accepted decision record before a real ranking is
published. Until counsel approves public naming and ranking language, working
copy should use **Berkeley Landlord Watchlist** rather than "worst landlord."

## 2. What the NYC Watchlist does

The reference product is:

- [2025 NYC Landlord Watchlist](https://www.landlordwatchlist.com/)
- [Top 100 landlord table](https://www.landlordwatchlist.com/everylandlord)
- [Building table](https://www.landlordwatchlist.com/buildings)
- [Map](https://www.landlordwatchlist.com/visuals)
- [Borough lists](https://www.landlordwatchlist.com/boroughs)
- [Methodology and FAQs](https://www.landlordwatchlist.com/about)

Its headline rank is based on official enforcement records, not tenant reviews.
In simplified form:

1. Start with eligible multifamily rental buildings.
2. For each building, take twelve monthly observations of open serious housing
   violations.
3. Weight Class B violations at `1` and Class C violations at `1.5`.
4. Average the twelve monthly weighted totals and divide by the number of
   units.
5. Require the building to exceed a size-dependent score threshold and retain
   at least one open violation per unit in the final month.
6. Group qualifying buildings under the head officer or individual owner
   registered with NYC HPD.
7. Rank owners by the combined twelve-month average open violations across
   their qualifying buildings.
8. Publish an annual, frozen edition with landlord, building, geographic, map,
   methodology, exclusion, correction, and tenant-resource views.

Supplemental NYC building, tax-lien, eviction, and public-housing facts provide
context but do not all control the principal private-landlord rank.

## 3. Berkeley data feasibility is Gate 0

Do not finalize a ranking formula or publish real names until Gate 0 passes.
The required evidence is a joinable, legally reviewable set of official
Berkeley records that can reproduce a twelve-month building history.

Gate 0 passes only when all of the following are true:

- a City housing-code/RHSP extract contains stable property and case or
  violation identifiers;
- each finding has enough dates and status history to determine whether it was
  open at a given month-end;
- the source provides an official severity, priority, hazard, or code field
  that can support a documented weighting rule;
- a reviewed source supplies the number of rental units for normalization;
- a reviewed source supplies the officially reported owner or responsible
  organization for each property and the effective date of that relationship;
- APN and normalized address allow the sources to be joined without relying on
  names alone;
- the agencies clarify permitted public display, attribution, refresh,
  retention, and correction handling;
- tenant names, contact details, narratives, photographs, signatures, access
  instructions, and sensitive unit-level material are excluded; and
- an independent Data Steward can reproduce a sample of the join and monthly
  calculation from the source records.

If the City does not hold an existing severity field, Gate 0 may still pass
after Housing Code staff confirms the meaning of the available code or
priority fields and an accountable reviewer approves a Berkeley-specific
mapping. We must not import NYC Class B/Class C weights onto unrelated Berkeley
codes merely because the numbers are convenient.

## 4. Exact source acquisition order

### 4.1 Priority A — City Housing Code Inspections and RHSP

**Custodian:** City of Berkeley Housing Code Inspections / Rental Housing
Safety Program
**Official program pages:**

- [Housing Code Inspections](https://berkeleyca.gov/doing-business/operating-berkeley/landlords/housing-code-inspections)
- [Rental Housing Safety Program](https://berkeleyca.gov/doing-business/operating-berkeley/landlords/rental-housing-safety-program-rhsp)
- [City public-records page](https://berkeleyca.gov/your-government/public-records)
- [City NextRequest portal](https://cityofberkeleyca.nextrequest.com/)

The City publicly describes complaint-based and proactive inspections,
violation notices, correction deadlines, reinspections, escalating fees, and
Certificates of Compliance. An earlier City procurement record says the
operational system contains housing cases, inspections, violations, cleared
violations, property locations, contacts, notifications, and photographs. We
need only the privacy-filtered structural fields.

Request the existing native electronic export for 2023-01-01 through the most
recent complete month, including, where maintained:

- property or site identifier;
- APN;
- normalized property address;
- case identifier;
- violation or finding identifier;
- inspection program/type: complaint, proactive, owner-requested, or other;
- inspection date;
- finding/code identifier and short standardized description;
- official severity, priority, hazard, emergency, or life-safety indicator;
- scope category: unit, common area, exterior, or building, without tenant
  identity;
- cited/opened date;
- initial correction deadline;
- reinspection dates;
- corrected, cleared, or closed date;
- current status and status-effective date;
- Certificate of Compliance date;
- enforcement stage or reinspection count; and
- source-system field names/data dictionary.

Explicitly exclude tenant and complainant identity, contact information,
free-text narratives, photographs, signatures, access instructions, uploaded
documents, and protected unit-level content.

The ready-to-send request is
`docs/data-requests/city-housing-code-and-rhsp-request.md`.

### 4.2 Priority B — Berkeley Rent Board registration

**Custodian:** Berkeley Rent Stabilization Board Registration Unit and Legal
**Official sources:**

- [Registration](https://rentboard.berkeleyca.gov/rights-responsibilities/registration)
- [About the Rent Board](https://rentboard.berkeleyca.gov/services/aboutcontact-us)
- [Data and reports](https://rentboard.berkeleyca.gov/forms-reports/data-reports)

The Rent Board reports that approximately 40,000 rental units must be
registered. Its registry is the strongest candidate for the Berkeley rental
universe, property-level unit counts, and the owner or responsible-party fields
needed to parallel HPD registration.

Request an existing property-level native export, not tenancy rows, including:

- stable property/registration identifier;
- APN and normalized property address;
- total registered rental-unit count;
- counts by fully covered, partially covered, exempt, inactive, or other
  property-level status where existing;
- legal owner or registered responsible organization name;
- owner/entity type where maintained;
- registered property manager or agent organization, if maintained and
  disclosable;
- effective dates for ownership/responsibility changes where maintained;
- property registration status and relevant effective date;
- most recent property-level update date; and
- source-system field names/data dictionary.

Explicitly exclude tenant/occupant names, contact details, exact rents,
tenancy dates, roommate/occupant information, owner home addresses, payment
details, credentials, uploaded documents, and protected personal contact
fields.

The ready-to-send request is
`docs/data-requests/rent-board-property-registration-request.md`.

### 4.3 Priority C — Alameda County assessment roll

**Custodian:** Alameda County Assessor
**Official sources:**

- [Assessor's records](https://www.acassessor.org/homeowners/assessors-records/)
- [Property ownership information](https://www.acassessor.org/property-ownership-2/)
- [Data for Sale](https://www.acassessor.org/homeowners/data-for-sale-fee-schedule/)
- [Linked fee schedule](https://www.acgov.org/forms/assessor/feeschedule.pdf)

The Assessor says the public assessment roll includes APN, owner name, property
address, assessed values, exemption values, tax-rate area, property-use code,
and parcel maps. Owner names are not published on the website, but they are
available at the public kiosk, for a limited number of parcels by phone, or in
writing for a fee.

The current Data for Sale page links to a fee schedule listing the entire
secured and unsecured assessment roll for `$20` and monthly roll updates for
`$20`. Although the linked schedule is marked effective 2016, the Assessor
still presents it as the current schedule in 2026. Confirm the current price,
format, fields, delivery method, and ordering procedure before paying.

Prefer the existing entire-roll product over a custom Berkeley-filtered
report. Filter it locally to Berkeley after sensitive-field review. Request
confirmation that it contains:

- APN;
- situs/property address;
- assessment-roll owner name;
- property-use code;
- assessment-roll year; and
- record-effective or roll date.

Do not request homeowner exemptions, owner mailing addresses, confidential
change-of-ownership statements, or other nonessential personal fields.

This is an ownership cross-check. It is not sufficient by itself to identify a
manager, beneficial owner, or person controlling multiple LLCs.

Do not authorize a custom report. The linked schedule lists custom reports
starting at `$350`, while the existing entire-roll product is listed at `$20`.

The ready-to-send inquiry is
`docs/data-requests/alameda-assessment-roll-inquiry.md`.

### 4.4 What the 2026-07-27 access check established

The initial access check produced encouraging evidence:

- Berkeley's Open Data catalog does not currently expose a housing-inspection,
  housing-violation, RHSP, or Rent Registry dataset. The available parcel
  datasets do not replace the records needed for a Watchlist.
- Berkeley NextRequest has an exact department option for
  **Planning – Housing Code Enforcement** and a separate **Rent Board**
  department.
- [Request 25-254](https://cityofberkeleyca.nextrequest.com/requests/25-254)
  asked for citywide property lists involving code-enforcement or property
  maintenance violations. Housing Code Enforcement closed it as fulfilled and
  publicly released `Report.pdf`. The recovered five-page report contains 203
  case rows, 98 distinct parcel numbers, addresses, program type, and current
  status.
- [Request 24-1941](https://cityofberkeleyca.nextrequest.com/requests/24-1941)
  publicly released a 194-page historical Housing Code report. It contains
  5,992 extractable case rows from 2023 and 2024 with case ID, address,
  program type, and current status.
- [Request 25-1696](https://cityofberkeleyca.nextrequest.com/requests/25-1696)
  asked for historical Rent Registry data containing parcel number, property
  address, unit number, registration period, rent and occupancy fields. The
  Rent Board closed it as fulfilled.
- [Request 25-686](https://cityofberkeleyca.nextrequest.com/requests/25-686)
  asked for selected unit-level Rent Registry database fields for a research
  project. The Rent Board closed it as fulfilled.

These precedents do not prove that every Gate 0 field will be disclosed, and
the prior responsive Rent Registry files were not visible to an anonymous
portal visitor. They do prove that both custodians process electronic
property/registry data requests and that broad registry productions have been
made before. If staff says the requested export is unclear, cite the relevant
prior request number and ask for the closest existing production with the
privacy exclusions in our draft.

The public Housing Code samples are audited in
`docs/data-requests/public-housing-code-sample-audit.md`. Their 6,195 combined
case rows prove that useful records exist, but the PDFs lack violation-level
codes/severity, opened and cleared dates, status history, registered unit
count, and owner relationships. They cannot support a real Watchlist by
themselves.

The NextRequest submission page also confirms:

- requests and their descriptions are public;
- requester information is not displayed on the portal, although it remains a
  public record that could be released in response to another request;
- anonymous requests are allowed, but anonymous requesters receive no updates
  and may be unable to retrieve records that are not publicly posted; and
- the portal accepts direct routing to the two exact departments above.

For this project, use a monitored project email and requester name rather than
submitting anonymously. Put no private contact details in the request
description.

### 4.5 Rent Board production result

Rent Board request
[26-2160](https://cityofberkeleyca.nextrequest.com/requests/26-2160)
produced two native Excel exports on 2026-07-27. The files materially improve
feasibility:

- the full-details export contains 41,279 rows and 11,618 unique APNs;
- every APN has a master property address and a consistent positive total-unit
  value;
- owner and/or primary owner business fields are populated for 11,613 APNs;
- manager fields are populated for 11,574 APNs; and
- the two workbooks join on normalized APN at greater than 99% coverage.

The production is on a privacy hold because it also contains populated tenant
names, emails, contacts, preferred languages, rents, tenancy dates, bill
contacts, and potentially sensitive free text that the request expressly
excluded. The raw files must remain outside the repository and must not be
used as application sources.

The production also lacks owner/responsible-party effective dates,
registration-status effective dates, update dates, entity type, and a data
dictionary defining the total-unit and owner/manager fields. The Rent
Registry portion of Gate 0 therefore remains a partial pass pending a
privacy-filtered replacement and field clarification.

The privacy-safe field and coverage audit is
`docs/data-requests/rent-board-production-audit-26-2160.md`.

A deterministic private research pipeline now reduces the full-details export
to one record for each of 11,618 current APNs and attaches only aggregate Unit
History diagnostics. The real registry remains gitignored and disconnected
from the application. Its build rules and no-names QA results are documented
in `docs/data-requests/private-property-registry.md` and
`docs/data-requests/rent-board-property-registry-audit-26-2160.json`.

This completes the engineering portion of the current-property registry
foundation. It does not complete Gate 0: the City still needs to clarify the
owner/business/manager fields, responsible-party effective dates, unit-count
meaning, and permitted use, and the Housing Code production is still pending.

### 4.6 Supplemental sources after Gate 0

These are useful after the core ranking can be reproduced:

- Berkeley permits and building-code activity;
- Fire Prevention inspection results;
- Berkeley Rent Board eviction aggregate reports and disclosable
  property-level proceedings;
- tax-default or lien records;
- California Secretary of State business-entity records;
- Berkeley business licenses; and
- verified tenant experiences.

Each supplemental source requires its own field, access, privacy,
republication, refresh, retention, and correction approval. None should delay
the initial housing-code feasibility decision.

## 5. Records-request strategy

### 5.1 Ask for existing records, not a new analysis

Each request should:

- ask for the existing native electronic export or closest existing report;
- ask for the data dictionary and code/status lookup tables;
- state that CSV, spreadsheet, database export, or other native structured
  format is preferred over PDF;
- permit the agency to provide the closest existing fields if names differ;
- ask the agency to identify the correct custodian if the request is
  misdirected;
- offer to narrow the date range or fields before the agency performs custom
  programming;
- ask for estimated fees before chargeable extraction;
- separate disclosable structural data from exempt or sensitive fields;
- request partial production on a rolling basis; and
- request written identification of withheld fields and the basis for
  withholding, without arguing the merits in the initial request.

### 5.2 Ask for a sustainable feed

Alongside the one-time records request, ask whether the agency would consider:

- adding a privacy-filtered dataset to Berkeley Open Data;
- publishing a monthly or quarterly CSV;
- documenting an existing API or scheduled report;
- providing a stable correction contact;
- providing code/status lookup tables; and
- allowing attributed public display of normalized, property-level
  calculations.

A recurring City-published export is preferable to repeated public-records
requests.

### 5.3 Do not submit before recording authority

Submission requires the requester's real contact information and creates an
external public-records workflow. Before submission:

1. select the requester of record;
2. choose the email address that may receive public correspondence;
3. review the final date range and requested fields;
4. confirm willingness to pay or require advance approval for any fee;
5. save the submitted text and request number outside sensitive notes; and
6. record every response, clarification, fee estimate, production, and appeal
   in `docs/data-requests/request-tracker.md`.

Use `docs/data-requests/response-playbook.md` after submission. It contains the
response calendar and narrow follow-up language for extension notices, fee
estimates, PDF-only productions, missing fields, and written withholding.

## 6. Data-response acceptance checklist

For every received production:

- preserve the original file read-only outside the public application;
- record request number, custodian, production date, covered period, format,
  and checksum;
- inventory columns and code tables;
- scan for unexpected personal or sensitive fields before wider access;
- create a redacted working copy if necessary;
- count rows, unique properties, cases, violations, and status values;
- measure missing APN, address, dates, severity, unit count, and owner fields;
- run the privacy-safe structured-file audit documented in
  `docs/data-requests/production-intake-guide.md` when CSV files are supplied;
- test whether `cited_at` and `cleared_at` reconstruct month-end open status;
- document whether updated/corrected records replace or append history;
- compare a small sample against official source documents;
- do not publish any person or organization name during feasibility analysis;
  and
- have an independent Data Steward approve the field interpretation.

Gate 0 fails if the production cannot support property joins, unit
normalization, persistent-open status, and authoritative owner attribution.

## 7. Berkeley methodology development

After Gate 0, create `docs/watchlist-methodology-v0.1.md` from actual Berkeley
field distributions.

The first analysis must answer:

- How many rental properties and units are represented?
- What proportion has any City inspection?
- Are inspections complaint-driven, random/proactive, or owner-requested?
- Which official fields distinguish seriousness?
- How are corrected and reopened findings represented?
- Can all twelve month-end states be reconstructed?
- How many buildings would qualify under the NYC thresholds?
- How do small Berkeley buildings behave under per-unit normalization?
- Are thresholds stable when excluding one unusually large case?
- How often does one assessment-roll owner map to multiple registered
  entities?
- How many relationships require manual review?

Do not copy NYC's final thresholds until these distributions are measured.
Preserve its principles: serious findings, persistence, unit normalization,
minimum eligibility, authoritative ownership, transparent calculation, annual
edition, exclusions, and corrections.

## 8. Target information architecture

```text
/
  Watchlist-first landing page

/watchlist
  Ranked qualifying owners/landlords

/buildings
  All qualifying buildings

/map
  Clustered qualifying-building map

/neighborhoods
  Geographic summaries and top qualifying buildings

/landlord/:organizationId
  Rank, formula, portfolio, buildings, trends, responses, corrections

/property/:propertyId
  Existing detailed property evidence report

/methodology/watchlist
  Edition, formula, sources, thresholds, exclusions, limits, corrections

/resources
  Existing tenant resources and official reporting paths
```

The initial table should parallel NYC:

| Rank | Registered owner | Qualifying buildings | 12-month average open findings |
| ---: | ---------------- | -------------------: | -----------------------------: |

The Berkeley detail layer should additionally show units, per-unit building
scores, severity mix, status history, source coverage, confirmed management,
corrections, owner responses, and separately labeled verified tenant
experiences.

## 9. Implementation phases

### Phase W0 — Prove official-data feasibility

- Submit the three priority requests.
- Hold custodian clarification calls if offered.
- Receive and inventory sample or full exports.
- Complete the response acceptance checklist.
- Produce a no-names feasibility analysis.
- Decide whether Gate 0 passes.

**Exit:** A Data Steward-approved field crosswalk can reproduce at least one
building's twelve-month status and authoritative owner relationship.

### Phase W1 — Adopt the Berkeley methodology

- Write a new decision record superseding the no-ranking rule for this
  separately labeled official-data Watchlist.
- Analyze thresholds against Berkeley distributions.
- Define eligibility, severity, persistence, unit normalization, owner
  grouping, exclusions, correction rules, edition dates, and versioning.
- Obtain Product, Data Steward, Trust, Privacy, and counsel review.

**Exit:** Methodology v1 is public, reproducible, approved, and bound to exact
source versions.

### Phase W2 — Build a fictional Watchlist mirror

- Create Watchlist-first navigation and homepage.
- Build fictional landlord table, building table, neighborhood view, map, and
  methodology page.
- Link fictional landlord rows to organization profiles and building rows to
  existing property reports.
- Test mobile tables, keyboard access, map alternatives, empty states, and
  methodology comprehension.

**Exit:** The complete experience works with conspicuously fictional data and
cannot be mistaken for a real ranking.

**Current progress (2026-07-27):** The fictional Watchlist-first landing page,
searchable landlord table, landlord details, building catalog, neighborhood
directory and profiles, schematic building map with an equivalent accessible
list, methodology, and link to the existing property research report are
implemented. All landlord names, addresses, marker positions, findings, and
results are invented and kept separate from the private Rent Board registry.
See `docs/fictional-watchlist-preview.md`.

### Phase W3 — Build the governed pipeline

- Add versioned adapters for approved exports.
- Store immutable source records and status changes.
- Implement monthly observation reconstruction.
- Implement unit normalization and eligibility.
- Add owner/property effective-date relationships and a review queue.
- Generate immutable annual ranking snapshots.
- Add provenance and calculation APIs.

**Exit:** A clean database can reproduce the complete candidate edition from
source artifacts, and a second run is identical.

### Phase W4 — Independent review and prepublication fairness

- Review every qualifying property and owner join.
- Verify a statistically useful nonqualifying sample.
- Notify affected organizations through a counsel-approved process if
  required by policy.
- Accept documented source corrections and qualifying rehabilitation or data
  exclusions.
- Resolve all critical entity and calculation issues.
- Complete security, privacy, moderation, accessibility, and production
  exercises.

**Exit:** No unresolved critical match, source, calculation, or policy issue.

### Phase W5 — Publish the first edition

- Freeze the covered period and source versions.
- Generate the immutable edition.
- Publish Watchlist, buildings, map, neighborhoods, methodology, correction
  path, and tenant resources.
- Monitor corrections and source changes without silently rewriting the
  frozen edition.
- Publish a correction notice or new edition when policy requires it.

**Exit:** The public edition is reproducible from its source manifest and every
published row links to its calculation and evidence.

## 10. Immediate action list

1. User selects the requester name and public-records email.
2. Review and submit
   `docs/data-requests/city-housing-code-and-rhsp-request.md` through Berkeley
   NextRequest.
3. Review and submit
   `docs/data-requests/rent-board-property-registration-request.md` through
   Berkeley NextRequest, asking routing to Rent Board Legal/Registration.
4. Send
   `docs/data-requests/alameda-assessment-roll-inquiry.md` to the Alameda
   County Assessor general inquiry address or use it during a call.
5. Enter request numbers and dates in
   `docs/data-requests/request-tracker.md`.
6. While requests are pending, prepare a new decision record and fictional
   Watchlist UX task, but do not finalize the real formula or publish names.

## 11. Success definition

This plan succeeds when Berkeley Rental Check can publish an annual list whose
every rank is:

- based on official records rather than nominations;
- normalized for building size;
- sensitive to seriousness and persistence;
- attributed to an authoritative, time-bounded owner relationship;
- reproducible from versioned source data;
- accompanied by scope, limitations, and correction procedures;
- independently reviewed; and
- connected to deeper building evidence and tenant action resources.
