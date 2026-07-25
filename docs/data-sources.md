# Berkeley data-source and republication audit

**Research date:** July 23, 2026

**Narrow pilot approval update:** July 24, 2026

**Decision owner:** Data Steward, with privacy/security/legal review where
identified

**Purpose:** T09 research gate for prototype source integrations

**Not legal approval:** This document records what official pages currently
say. It does not grant a license, waive privacy review, or authorize scraping,
bulk collection, storage, or republication.

## Status vocabulary

- **Approved for prototype:** The exact access method, fields, retention, and
  public use have no unresolved access-term question and have been approved by
  the accountable human owner.
- **Pilot-scope approved:** The Product Owner approved an exact, smaller
  field/property slice for the invite-only pilot; this does not satisfy
  independent Data Steward, counsel, or production-release approval.
- **Needs permission/review:** The source is potentially useful, but terms,
  privacy, field scope, cadence, or republication still requires confirmation.
- **Unsuitable:** The source or access method is a poor fit for the stated use,
  even if a person may consult it manually.
- **Unknown:** Authoritative documentation was not found for a required
  question.

ADR 0012 records Product Owner approval for two narrow factual source slices
used by the ten-property, free, invite-only pilot manifest:

- the Housing Element's historical renter-housing classification and
  affordable-unit count; and
- the Taxable Square Footage dataset's address components and APN.

Only provenance accompanies those fields. Square footage, lot size,
restriction term, names as current branding, rent, tenancy, ownership,
management, condition, safety, and every later evidence domain remain
unapproved. This product approval is not counsel approval or permission for a
new automated adapter. Independent Data Steward and release review remain
outstanding.

## Executive decision

| Candidate                                              | Status                  | Automated access now? | Public republication now?                  |
| ------------------------------------------------------ | ----------------------- | --------------------- | ------------------------------------------ |
| Berkeley Housing Element, Table A-1 factual slice      | Pilot-scope approved    | No; manual facts only | Classification/count + provenance only     |
| Berkeley Rent Board unit lookup                        | Needs permission/review | No                    | No                                         |
| Berkeley Rent Board reports and aggregate publications | Needs permission/review | No                    | Link only                                  |
| City Open Data: Taxable Square Footage                 | Pilot-scope approved    | Bounded read queries  | Address/APN + provenance only              |
| City Open Data: Parcels                                | Needs permission/review | No                    | No                                         |
| City Open Data: Business Licenses                      | Needs permission/review | No                    | No                                         |
| BuildingEye / Permits Online                           | Needs permission/review | No                    | No                                         |
| Housing Code / RHSP records                            | Needs permission/review | No                    | No                                         |
| Fire Prevention inspection reports                     | Needs permission/review | No                    | No                                         |
| SeeBFD emergency incident data                         | Unsuitable              | No                    | No                                         |
| Alameda County parcel characteristics                  | Needs permission/review | No                    | No                                         |
| Alameda County online ownership lookup                 | Unsuitable              | No                    | No                                         |
| California Secretary of State bulk business records    | Needs permission/review | No                    | No                                         |
| Individual owner/manager organization websites         | Unsuitable as proof     | No                    | Link/quote only after site-specific review |

“Link only” means the product may maintain a normal link to the official page.
It does not mean the linked data may be copied into a report.

## Approved narrow pilot source use

The ten-property manifest uses bounded reads from the City of Berkeley Open
Data **Taxable Square Footage** dataset as an identity cross-check:

- It contains a small, bounded set of non-person fields: APN, address
  components, taxable building square footage, and lot square footage.
- It is property-scoped and useful for improving address/APN matching without
  making claims about violations, legal occupancy, rent ceilings, owners, or
  tenant behavior.
- The City says Open Data Portal data may be downloaded, reused, and
  redistributed without restriction, and Socrata exposes a documented API.
- The individual dataset metadata nevertheless says its license is
  “unspecified.” ADR 0012 records the Product Owner's decision to rely on the
  City's explicit portal-wide unrestricted-reuse statement for address/APN
  facts in this invite-only cohort. Counsel approval remains a separate launch
  gate.
- Its observed “data last updated” date was September 18, 2025, so it must not
  be represented as current building-condition or ownership information.

The approved field slice retains only APN, normalized address, source dataset
ID, retrieval date, source update date, and field-set version. Taxable building
square footage and lot square footage are explicitly excluded. Raw snapshots
remain disabled.

Before expanding or adding an automated production adapter, obtain written
answers to:

1. Does the portal-wide reuse statement control when the dataset page says
   “license unspecified”?
2. Is an application token expected for a low-frequency scheduled read, and
   what request rate does the City prefer?
3. What is the publication cadence and correction contact for this dataset?
4. May derived address/APN matches and the selected fields be publicly
   displayed with attribution?
5. May raw API responses be retained, and for how long?

If those answers are not obtained, do not expand the field set, cadence, raw
retention, or cohort. Do not silently fall back to browser scraping.

## Candidate audits

### 0. Berkeley 2023-2031 Housing Element, Table A-1

- **Owner / official URL:** City of Berkeley,
  [adopted Housing Element](https://berkeleyca.gov/sites/default/files/documents/Berkeley_2023-2031%20Housing%20Element_02-17-2023v2_1.pdf).
- **Status:** **Pilot-scope approved** for historical renter-housing
  classification, affordable-unit count, and provenance on the ten ADR 0012
  properties only.
- **Access:** Manual extraction from Appendix A, Table A-1. No automated PDF
  scraping or scheduled retrieval is approved.
- **Freshness:** Adopted 2023-01-18 and amended 2023-02-17. Every displayed
  classification/count must be labeled as a 2023 Housing Element fact.
- **Retention:** Store only normalized approved facts and provenance. Do not
  retain the raw PDF as production data.
- **Corrections:** City affordable-housing contact and a newly adopted/amended
  Housing Element. Never silently overwrite the source version.
- **Excluded meaning:** The table does not prove current vacancy, current
  affordability, current branding, rent, Rent Board coverage, management,
  ownership, condition, code history, or safety.
- **Decision:** Approved only through the exact field/property allowlist in
  ADR 0012 and `config/pilot-data-manifest.json`.

### 1. Berkeley Rent Board unit lookup

- **Owner / official URL:** Berkeley Rent Stabilization Board,
  [Unit Information Lookup](https://rentboard.berkeleyca.gov/services/unit-information-lookup).
- **Status:** **Needs permission/review**.
- **Access / authentication:** Interactive public Rent Registry address search;
  an account is not required for lookup. No supported bulk API or download is
  documented on the official lookup page.
- **Documented fields:** Unit regulation type; unit and occupant status codes;
  initial rent; current rent for partially covered units; apparent lawful rent
  ceiling for fully covered units; tenancy start/move-in date; occupant count
  and type; housing-service information described by Rent Board guidance.
- **Scope:** Unit and tenancy. These fields must never be promoted to an entire
  building or interpreted as a legal determination.
- **Freshness:** Mixed. New fully covered tenancies are supposed to be reported
  within 15 days, but missing reports may leave an earlier tenancy visible.
  Partially covered information is generally reported during the annual
  registration cycle (June 1–July 31). The Board explicitly warns that data
  can be outdated or wrong.
- **Corrections:** Landlords may update through the registry or specified
  forms. Tenants must submit the applicable registration form with a lease to
  the Registration Unit; the official page lists
  `RentRegistry@berkeleyca.gov`.
- **Terms / rate limits:** No automation, bulk-access, rate-limit, raw-retention,
  or republication terms were found on the official lookup guidance.
- **Retention / republication:** Unknown. Unit-level rent and tenancy data can
  be sensitive even when visible in a public lookup. Do not store or republish
  it without written permission and a field-level privacy review.
- **Open questions:** Supported machine access; permitted cache duration;
  attribution; whether historical values may be stored; whether occupant and
  tenancy fields may be republished; correction synchronization; preferred
  request rate.
- **Decision:** Manual user-directed official lookup link only. No automated
  access.

### 2. Berkeley Rent Board reports and aggregate publications

- **Owner / official URLs:** Berkeley Rent Stabilization Board,
  [forms and reports area](https://rentboard.berkeleyca.gov/forms-reports/forms)
  and Board-published reports/news.
- **Status:** **Needs permission/review**.
- **Access / authentication:** Public HTML and PDF publications; no
  authentication for reading. No general report API is documented.
- **Fields / scope:** Aggregated program statistics, policy explanations,
  annual fees, registration activity, and report-specific analyses. Exact
  fields and time windows vary by publication.
- **Freshness:** Publication-specific. The product must retain the report title,
  edition/publication date, covered period, page/table reference, and retrieval
  time.
- **Corrections:** Contact the Rent Board office or the author/contact named in
  the publication. Never overwrite a cited edition silently.
- **Terms / rate limits / retention:** No general license, automated-access
  policy, or rate limit was located. Copyright and third-party report
  contributions may vary.
- **Republication:** Link and short attributed summary are safer than copying
  tables or PDFs. Do not turn aggregate findings into property-level claims.
- **Open questions:** Copyright/license per report, permitted table reuse,
  archival retention, corrected-edition signaling.
- **Decision:** Maintain official links manually; no automated report import.

### 3. City of Berkeley Open Data Portal

- **Owner / official URLs:** City of Berkeley,
  [Open Data Portal policy page](https://berkeleyca.gov/your-government/public-records/open-data-portal)
  and [Socrata catalog](https://data.cityofberkeley.info/).
- **Status:** **Needs permission/review** at the dataset level.
- **Access / authentication:** Public downloads, OData, and SODA APIs. Socrata
  documents unauthenticated reads and optional `X-App-Token` use in its
  [application-token documentation](https://dev.socrata.com/docs/app-tokens.html).
  That current documentation says abusive traffic can receive `429`;
  application-token behavior may change, so a client must honor response
  headers and back off.
- **Portal terms:** The City says portal data may be downloaded, reused, and
  redistributed without restrictions. Individual dataset metadata may still
  identify another provider or say “license unspecified”; those conflicts must
  be resolved rather than assumed away.
- **Rate / paging:** Socrata's
  [paging documentation](https://dev.socrata.com/docs/paging.html) documents
  stable ordering and a maximum of 50,000 rows per page for version 2.0
  endpoints. Use stable ordering, bounded pages, conditional retrieval where
  supported, backoff on `429`, and a City-approved schedule.
- **Corrections:** Each dataset page offers “contact dataset owner”; the City
  portal page also links a general request form.
- **Retention / attribution:** Unknown at the dataset level unless its metadata
  states otherwise. Store dataset ID, provider, metadata update time, data
  update time, retrieval time, schema version, and source URL. Default raw
  retention to off.

#### 3a. Taxable Square Footage (`9a47-nj4i`)

- **Official dataset:** [Taxable Square Footage](https://data.cityofberkeley.info/City-Government/Taxable-Square-Footage/9a47-nj4i).
- **Status:** **Pilot-scope approved** for address components, APN, and
  provenance on the exact ten ADR 0012 properties only.
- **Fields:** APN; street number, direction, name, unit/fraction; taxable
  building square footage; lot square footage.
- **Scope / meaning:** Parcel/address tax-assessment inputs. Taxable square
  footage is not verified habitable area, legal bedroom count, or current
  building condition.
- **Freshness observed:** Data and metadata last updated September 18, 2025.
  Cadence is not stated.
- **Dataset license:** “Unspecified,” despite the portal-wide reuse statement.
- **Decision:** The bounded identity slice is approved for the invite-only
  manifest. Square-footage fields, expansion, bulk access, raw retention, and a
  scheduled production adapter still require the confirmations above.

#### 3b. Parcels (`bhxd-e6up`)

- **Official dataset:** [Parcels](https://data.cityofberkeley.info/City-Government/Parcels/bhxd-e6up).
- **Fields:** Parcel geometry, address, and County land-use code according to
  the description; inspect and freeze the exact API schema before coding.
- **Scope / lineage:** Berkeley-clipped parcel geometry sourced from Alameda
  County. The page identifies an older underlying `TaxParcel2017` lineage and
  showed an update date of December 2, 2024.
- **Freshness:** Not suitable for ownership or current-condition claims.
- **Terms:** Dataset-specific license and downstream Alameda County
  republication rights remain unresolved.
- **Decision:** Needs permission/review; potentially useful after the first
  address/APN integration, not before it.

#### 3c. Business Licenses (`rwnf-bu3w`)

- **Official dataset:** [Business Licenses](https://data.cityofberkeley.info/Business/Business-Licenses/rwnf-bu3w).
- **Fields:** Dataset metadata lists license number, APN, business name,
  business description, ownership-structure type, business/contact address,
  employee count, tax/business classifications, and other license fields.
- **Scope / meaning:** Active City business-license records. A license does not
  prove that an entity currently owns or manages a particular property.
- **Freshness observed:** Data last updated July 16, 2026; no guaranteed
  cadence is stated.
- **Privacy / republication:** Contact-address and person-name fields require a
  field-level privacy review. The dataset license is “unspecified.”
- **Corrections:** Dataset-owner contact; business-license corrections should
  remain attributed to the Finance Department.
- **Decision:** Needs permission/review. Do not use it for ownership matching
  without T14 entity-resolution rules and corroboration.

### 4. Building and planning permits

- **Owner / official URLs:** City of Berkeley Building and Safety Division,
  [Research Permit Records](https://berkeleyca.gov/construction-development/permits-design-parameters/permit-process/research-permit-records)
  and [Permits Online](https://berkeleyca.gov/construction-development/permits-design-parameters/permit-process/permits-online).
- **Status:** **Needs permission/review**.
- **Access / authentication:** BuildingEye supports manual searches for permits
  issued since 1993 by address, neighborhood, ZIP, permit number, date, and
  type. Older records are on microfiche or available by records request.
  Permits Online uses Accela; some public record/inspection functions are
  visible without an account, while uploads and applications require one.
- **Fields:** Permit number/type, address, received/issued dates, workflow
  status, inspections, and attachments may be available depending on record.
  Exact public fields and attachment rights must be inventoried before use.
- **Freshness:** Operational records may change throughout a permit lifecycle.
  No supported API cadence or completeness guarantee is documented.
- **Corrections:** Permit Service Center / Building and Safety Division;
  historical/missing records via records-retrieval or public-records request.
- **Terms / rate limits:** BuildingEye and Accela automated-access,
  rate-limit, caching, attachment, and republication terms were not established
  by City guidance.
- **Retention / republication:** Unknown. Do not bulk-download attachments,
  plans, signatures, or contact information. A permit history is not evidence
  that all work was completed or that a condition is currently unsafe.
- **Decision:** Official manual links only until the City provides a supported
  data feed or written access terms.

### 5. Housing Code Inspections / Rental Housing Safety Program

- **Owner / official URL:** City of Berkeley Housing Code Inspections,
  [Housing Code Inspections](https://berkeleyca.gov/doing-business/operating-berkeley/landlords/housing-code-inspections).
- **Status:** **Needs permission/review**.
- **Access / authentication:** The public guidance describes requests for
  inspection through CitizenServe, phone, email, or forms. CitizenServe
  requires an account for service requests. No public bulk dataset or supported
  read API is documented.
- **Potential fields:** Property/unit location, complaints, inspection dates,
  observed violations, correction deadlines, reinspection outcomes, compliance
  certificates, and case status. A City procurement document indicates the
  operational system also contains owner/tenant contacts, notifications, and
  photographs; those fields must be excluded from any public integration.
- **Scope:** Unit, common area, exterior, or property depending on the case.
  Complaint, observed violation, and corrected violation are distinct.
- **Freshness:** Event-driven; the public page states that violations receive a
  correction timeline and may be cleared on reinspection. No publication
  cadence is documented.
- **Corrections:** Housing Code Inspections (`hci@berkeleyca.gov`,
  510-981-5444). A public report must retain the official disposition and
  retrieved time.
- **Terms / rate limits / retention:** Unknown. Public-record status does not
  establish automated access or republication. Complaint narratives,
  photographs, tenant contacts, access details, and signatures create material
  privacy/safety risk.
- **Decision:** No automation. Ask the City for a privacy-filtered,
  machine-readable extract, permitted fields, cadence, correction feed,
  retention, attribution, and republication terms.

### 6. Fire-related records

#### 6a. Fire Prevention inspections

- **Owner / official URL:** Berkeley Fire Department Fire Prevention Division,
  [Fire Prevention](https://berkeleyca.gov/safety-health/fire/fire-prevention).
- **Status:** **Needs permission/review**.
- **Access:** A person may request an Annual Inspection Report by address via
  phone or email. No bulk/API access is documented.
- **Fields / scope:** Inspection address, common-area/building inspection,
  violations, reinspection, alarm/sprinkler and related prevention records may
  exist. Single-family homes and duplexes are excluded from the described
  routine building-inspection program.
- **Freshness / retention:** Inspection-driven. The City retention schedule
  [lists Fire Prevention occupancy and inspection reports as permanent](https://berkeleyca.gov/sites/default/files/2022-05/City%20of%20Berkeley%20Records%20Retention%20Schedule_0.pdf),
  but permanent agency retention does not grant republication rights.
- **Corrections:** Fire Prevention Division
  (`bfdfireprevention@berkeleyca.gov`, 510-981-5585).
- **Terms / privacy:** Bulk access, rate, redaction, raw retention, and public
  reuse are unknown. Reports may contain contacts or safety-sensitive details.
- **Decision:** Manual records request only; seek a redacted structured feed
  and written terms before any integration.

#### 6b. SeeBFD emergency incidents

- **Owner / official evidence:** Berkeley Fire Department; the City Manager's
  [May 1, 2026 memorandum](https://berkeleyca.gov/sites/default/files/2026-05/2026-05-01%20Berkeley%20Fire%20Open%20Data%20Portal%20%26%20Incident%20Information%20Tools.pdf)
  describes SeeBFD dashboards and downloadable data.
- **Status:** **Unsuitable** for the rental-check report.
- **Access / freshness:** Live incidents update about every minute and disappear
  when cleared; historical incident data is described as daily.
- **Reason:** Emergency response at or near an address does not establish a
  property defect, code violation, responsible party, or current condition.
  Address-level display can also create privacy and safety concerns.
- **Decision:** Do not ingest for property reports. Revisit only for a
  separately justified aggregate neighborhood feature with privacy review.

### 7. Alameda County parcel and ownership information

#### 7a. Parcel geometry and characteristics

- **Owner / official URLs:** Alameda County Assessor / County IT,
  [Assessor's Records](https://www.acassessor.org/homeowners/assessors-records/)
  and [Assessor forms](https://www.acassessor.org/assessor-forms/).
- **Status:** **Needs permission/review**.
- **Access:** Parcel Viewer supports manual APN/address lookup; County pages
  reference downloadable ESRI geospatial files. A current, authoritative data
  dictionary, license, bulk endpoint, and update schedule were not established
  in this audit.
- **Potential fields:** APN, situs address, parcel geometry, land-use code, and
  property characteristics such as units, buildings, bedrooms, baths, stories,
  rooms, and square footage.
- **Freshness / corrections:** Assessment data changes on assessment cycles and
  qualifying events. Owners can use the Assessor’s Property Characteristic
  Change Form; the Assessor may verify requested changes.
- **Terms / retention / republication:** Unknown for the intended automated
  use. Some County tools provide “as is” disclaimers, but a disclaimer is not a
  reuse license.
- **Decision:** No automated County access until exact dataset, owner,
  permitted fields, cadence, rate, attribution, retention, and derived-use
  rights are confirmed.

#### 7b. Ownership names and mailing addresses

- **Official source:** Alameda County Assessor,
  [Property Ownership Information](https://www.acassessor.org/homeowners/about-property-assessment/property-ownership-information/).
- **Status:** **Unsuitable** for automated online collection.
- **Access:** The Assessor intentionally does not display owner names online,
  citing the burden of protecting statutorily restricted addresses. Limited
  parcel ownership may be obtained in person, by phone, or by paid written
  request.
- **Privacy / republication:** This access pattern is a clear warning against
  constructing an online owner-name database from the Assessor without an
  explicit lawful process, redaction rules, and counsel review.
- **Decision:** Do not scrape, infer, or republish owner names. T14 must use
  confirmed entity relationships and correction/dispute safeguards.

### 8. California Secretary of State business records

- **Owner / official URLs:** California Secretary of State Business Programs,
  [Business Entity Records](https://www.sos.ca.gov/administration/public-records-act-requests/business-entity-records),
  [bizfile terms](https://www.sos.ca.gov/business-programs/bizfile/privacy-warning-terms-and-conditions-use),
  and [Business Search](https://bizfileonline.sos.ca.gov/search/business).
- **Status:** **Needs permission/review**.
- **Access / authentication:** Interactive public business search; documents
  and certified/plain copies may have order flows or fees. The Secretary of
  State provides a supported bulk-order path through bizfile. Browser scraping
  is expressly prohibited when content is not purposely made available by that
  method.
- **Fields:** Entity number, legal name, entity type, jurisdiction, status,
  filing dates/history, addresses, agent for service of process, and imaged
  filings where available. The office explicitly says it does **not** collect
  business-entity ownership information.
- **Scope / meaning:** Entity filing status and source-reported addresses.
  These records do not prove a current property ownership or management
  relationship.
- **Freshness:** Filing-driven; corporations and LLCs have statutory Statement
  of Information schedules, and changes can be filed between periods. Search
  results are “as is,” incomplete, and not certified.
- **Corrections:** The entity files an amended/current filing; errors or
  omissions may be reported to the Secretary of State. Preserve filing and
  retrieval dates rather than silently replacing history.
- **Terms / rate limits:** Filing data has no Secretary-of-State restriction on
  use, subject to third-party rights, but the interactive site prohibits
  robots/page scraping and unreasonable load. Bulk-order format, price,
  update cadence, redistribution, and operational limits must be reviewed
  before purchase/use.
- **Retention / privacy:** Filings can contain names, phone numbers, email
  addresses, and street/mailing addresses that remain public for long periods.
  “Public” does not eliminate product privacy risk. Minimize to entity number,
  name, type, status, jurisdiction, source dates, and only relationship fields
  needed for a confirmed match.
- **Decision:** Use only the supported bulk-order path if later approved. Do
  not automate interactive search and do not represent agent/address matches
  as ownership.

### 9. Individual owner or management organization websites

- **Owner / access:** Each organization controls its own website; access,
  copyright, robots, privacy, and correction terms vary by site.
- **Status:** **Unsuitable as authoritative proof**; otherwise **Unknown** until
  each site is reviewed.
- **Potential fields:** Self-published organization name, service area,
  contact details, claimed portfolio, team, and policies.
- **Freshness / corrections:** Unstated and controlled by the organization.
- **Republication:** A normal link and clearly attributed short quotation may
  be possible after site-specific review. Do not copy logos, photos,
  testimonials, property lists, or personal contacts without permission.
- **Reliability:** Self-published claims may provide context but cannot confirm
  legal ownership, current management of a property, or performance.
- **Decision:** Do not crawl. T14 may store a manually reviewed official URL as
  an owner/manager response source, clearly separate from official government
  records.

## Freshness recommendations after this audit

These are conservative scheduling **proposals**, not access authorization:

| Source                       | Proposed check | Stale threshold | Basis / limitation                                      |
| ---------------------------- | -------------: | --------------: | ------------------------------------------------------- |
| City Taxable Square Footage  |        90 days |        180 days | Observed update was not frequent; confirm cadence first |
| City Parcels                 |       180 days |        365 days | Underlying lineage appears old; never use for ownership |
| City Business Licenses       |        30 days |         60 days | Dataset was recently updated; cadence not guaranteed    |
| Rent Board unit data         |        30 days |         60 days | Reporting is partly event-driven and partly annual      |
| Permits                      |         7 days |         14 days | Lifecycle data changes, but no supported feed yet       |
| Housing inspections          |         7 days |         14 days | Disposition changes matter, but no supported feed yet   |
| Fire Prevention              |        30 days |         60 days | Request-based access; no automated feed                 |
| California business entities |        30 days |         60 days | Filing-driven; use bulk channel only if approved        |

An ingestion error must record the attempted check without replacing the last
successful retrieval. `Not checked`, `unavailable`, `no matching data`,
`partial`, and `error` remain distinct.

## Required approval record before any real adapter

For the exact dataset and fields, the future `DataSource` record must contain:

- authoritative owner, immutable dataset identifier, canonical URL, and data
  dictionary;
- approval status and the human approver/date;
- access method, authentication/token storage, paging, preferred request rate,
  backoff, and user agent/contact;
- approved field allowlist, scopes, transformations, attribution, and public
  language;
- publication cadence, proposed check schedule, and stale threshold;
- raw-response retention/deletion rules and whether hashes/metadata may remain;
- correction contact, correction synchronization, disputes, and takedown;
- privacy/security review for person-, unit-, complaint-, contact-, image-, or
  precise-location fields;
- license/terms snapshot or written permission reference;
- unresolved questions, with automation disabled while any material answer is
  open.

## Research limitations

- This was a documentation review, not a request to the agencies and not legal
  advice.
- No endpoint was queried for data, no portal was scraped, no bulk file was
  downloaded, and no source was ingested.
- Third-party portal terms can differ from agency terms and can change.
- Dataset metadata and official pages can be incomplete or stale. Record future
  term checks as dated evidence and disable adapters on material change.
