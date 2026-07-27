# Berkeley Watchlist data-request tracker

Do not record requester passwords, private phone numbers, home addresses,
unpublished personal email addresses, or sensitive attachments here.

## Requests

| ID    | Agency/custodian                         | Request                                                              | Submitted  | Request number                                                       | Status            | Response due/received                                 | Fees                                 | Public next action                               |
| ----- | ---------------------------------------- | -------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------- | ----------------- | ----------------------------------------------------- | ------------------------------------ | ------------------------------------------------ |
| DR-01 | City Housing Code Inspections / RHSP     | Housing cases, findings, status history, and code dictionary         | 2026-07-27 | [26-2159](https://cityofberkeleyca.nextrequest.com/requests/26-2159) | RECEIPT CONFIRMED | Determination expected by 2026-08-06 absent extension | No fees approved; estimate required  | Await agency determination                       |
| DR-02 | Berkeley Rent Board Legal / Registration | Property-level registry, units, and responsible organization         | 2026-07-27 | [26-2160](https://cityofberkeleyca.nextrequest.com/requests/26-2160) | PRIVACY HOLD      | Two Excel exports released 2026-07-27                 | No fees approved; estimate required  | Await privacy and replacement response           |
| DR-03 | Alameda County Assessor                  | Existing entire assessment-roll product, fields, terms, and ordering | 2026-07-27 | Email inquiry                                                        | INQUIRY SENT      | Awaiting Assessor reply                               | Listed at $20; purchase not approved | Review price, format, fields, and terms in reply |

## Correspondence log

| Date       | Request ID | Direction | Public summary                                                                                                                    | Attachment/checksum | Next action                                            |
| ---------- | ---------- | --------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------ |
| 2026-07-27 | DR-01      | Outgoing  | Submitted native Housing Code/RHSP case, finding, and status-history request                                                      | None                | Await acknowledgment and initial determination         |
| 2026-07-27 | DR-02      | Outgoing  | Submitted privacy-filtered property-level Rent Registry request                                                                   | None                | Await acknowledgment and initial determination         |
| 2026-07-27 | DR-01      | Incoming  | Automated NextRequest submission confirmation received                                                                            | Not stored          | Await agency determination                             |
| 2026-07-27 | DR-02      | Incoming  | Automated NextRequest submission confirmation received                                                                            | Not stored          | Await agency determination                             |
| 2026-07-27 | DR-03      | Outgoing  | Sent no-purchase inquiry about the existing entire assessment-roll product                                                        | None                | Await Assessor reply                                   |
| 2026-07-27 | DR-02      | Incoming  | Two native Excel exports released; structural fields useful but sensitive tenant, contact, rent, and tenancy fields were included | Checksums below     | Keep raw files restricted; review corrective follow-up |
| 2026-07-27 | DR-02      | Outgoing  | Requested confirmation of access restrictions, replacement of overinclusive files, field definitions, and missing effective dates | None                | Await Rent Board response                              |
| 2026-07-27 | DR-02      | Internal  | Created two local privacy-filtered CSV projections containing only approved research allowlist fields                             | Manifest in `data/` | Keep ignored and private; await agency replacement     |

## Prior-request precedents

| Portal request                                                       | Department                          | What it establishes                                                                                       | Public file access                            |
| -------------------------------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| [25-254](https://cityofberkeleyca.nextrequest.com/requests/25-254)   | Planning – Housing Code Enforcement | Citywide violation/property-list request was fulfilled                                                    | `Report.pdf` is publicly listed               |
| [24-1941](https://cityofberkeleyca.nextrequest.com/requests/24-1941) | Planning – Housing Code Enforcement | Historical report contains 5,992 extractable 2023-2024 case rows                                          | 194-page HCE PDF downloaded and audited       |
| [25-1696](https://cityofberkeleyca.nextrequest.com/requests/25-1696) | Rent Board                          | Historical Rent Registry request with parcel, address, unit, and registration-period fields was fulfilled | Responsive files were not visible anonymously |
| [25-686](https://cityofberkeleyca.nextrequest.com/requests/25-686)   | Rent Board                          | Rent Registry database fields were produced for a research request                                        | Responsive files were not visible anonymously |

## Production inventory

| Request ID | Production date | Covered period                                                 | Format | File location                  | SHA-256                                                            | Sensitive-field scan                                | Data Steward review |
| ---------- | --------------- | -------------------------------------------------------------- | ------ | ------------------------------ | ------------------------------------------------------------------ | --------------------------------------------------- | ------------------- |
| DR-02      | 2026-07-27      | Full-details filename dated 2026-07-13; other coverage unclear | XLSX   | Downloads; restricted original | `d9477697515cb33934f42ed53c8b3758ee4469eb4e0dc4747602df3a48e1b743` | FAIL — rent and tenancy history fields              | Not approved        |
| DR-02      | 2026-07-27      | Snapshot/effective date not defined                            | XLSX   | Downloads; restricted original | `a36887ed2bbd943b07faf3f1033e6fe075ca616ad98b2519529942c992f49ec6` | FAIL — populated tenant/contact/rent/tenancy fields | Not approved        |

Two privacy-filtered CSV working copies are stored locally under the ignored
`data/private-intake/dr-02-26-2160/` directory. Their filenames, checksums,
row counts, retained fields, removed fields, and restrictions are recorded in
`data/dr-02-26-2160-manifest.json`. They remain private research artifacts,
not approved application sources.

A deterministic private property-registry build now produces one research
record for each of 11,618 current APNs. Its real values remain in the ignored
directory. The committed aggregate report and methodology contain no APNs,
addresses, or party names. This improves readiness for a future Housing Code
join but does not change the privacy hold or Gate 0 status.

## Clarification and narrowing rules

- Preserve the exact submitted request text and request number.
- Prefer an existing native export over a PDF conversion.
- Ask for the closest existing fields if exact names differ.
- Approve no chargeable extraction without a written estimate.
- Exclude tenant/contact/narrative/photo/document fields.
- Record withheld fields and the stated basis without placing sensitive
  correspondence in this repository.
- Do not treat a partial production as Gate 0 success until the acceptance
  checklist in `docs/berkeley-landlord-watchlist-plan.md` passes.
