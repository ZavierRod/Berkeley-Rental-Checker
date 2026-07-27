# Public Housing Code sample audit

**Audited:** 2026-07-27
**Purpose:** Determine what Berkeley Housing Code data is already publicly
recoverable and whether it is sufficient for an NYC-style landlord ranking
**Conclusion:** The public reports prove that useful case-level data exists,
but they do not pass Watchlist Gate 0.

## Sources reviewed

### NextRequest 25-254

- [Public request](https://cityofberkeleyca.nextrequest.com/requests/25-254)
- Request period: 2024-12-20 through the February 2025 request date
- Released file: `Report.pdf`
- Released: 2025-02-14
- SHA-256:
  `960c411ff2f779468c1e9300199d97f3e4720d0b5e44c2e8f381270e1ed722e4`
- Source file remains outside the public repository pending a
  sensitive-field review.

The five-page report contains 203 case rows representing 98 distinct parcel
numbers:

- 173 case IDs beginning `H2025-`;
- 30 case IDs beginning `H2024-`;
- 169 rows labeled Rental Housing Safety Program;
- 32 rows labeled Complaint Program;
- one Exterior Elevated Elements Program row; and
- one row labeled Others.

The extracted status values include 173 Active, 16 Closed, one Complied, one
Void, and 12 blank values.

The visible columns are:

- case ID;
- street number, street name, and street type;
- unit designator;
- assigned inspector;
- program/subtype;
- current status; and
- parcel number.

### NextRequest 24-1941

- [Public request](https://cityofberkeleyca.nextrequest.com/requests/24-1941)
- Request asked for records from March 2023 through November 2024
- Released file: `HCE Cases from 03-01-24 to 11-26-24.pdf`
- Released: 2024-12-03
- SHA-256:
  `74785fd405fcbfed705f856c82861772fc84d58ad6ddb5d7339c626ba13a6d34`
- Source file remains outside the public repository pending a
  sensitive-field review.

The 194-page report contains 5,992 extractable case-ID rows:

- 2,177 case IDs beginning `H2023-`; and
- 3,815 case IDs beginning `H2024-`.

Its visible columns are:

- case ID;
- combined address and unit designator;
- assigned inspector;
- program/subtype; and
- current status.

Unlike the newer report, it does not display a parcel number. PDF wrapping and
blank status cells make some field-level counts unreliable; the row total and
case-year counts come directly from the stable case-ID pattern.

## What these reports prove

The public releases are direct evidence that Housing Code Enforcement
maintains or can generate case-level records with:

- stable case identifiers;
- property addresses;
- unit or common-area designators;
- inspection/enforcement program type;
- current case status; and
- parcel numbers in at least one export template.

They also show that the report template changes over time. A request for the
underlying native records, source field names, and code tables is preferable
to relying on successive PDFs.

## What they do not provide

Neither report supplies enough information to calculate the NYC-style
Watchlist:

- no stable violation or finding identifier;
- no standardized violation code or description;
- no official severity, hazard, or priority field;
- no cited/opened date;
- no status-effective history;
- no corrected/cleared date;
- no correction deadline or reinspection history;
- no reliable twelve-month month-end reconstruction;
- no property-level registered unit count; and
- no registered owner or responsible organization.

The reports are snapshots of cases, not histories of individual violations.
The year embedded in a case ID is not a substitute for an official opened
date, and a current Active/Closed value cannot show when the status changed.

## Gate 0 assessment

| Requirement                      | Evidence from public reports                               | Result       |
| -------------------------------- | ---------------------------------------------------------- | ------------ |
| Stable property join             | Address in both reports; parcel number in the newer report | Partial pass |
| Stable case identity             | Case ID in both reports                                    | Pass         |
| Stable violation identity        | No violation/finding ID                                    | Fail         |
| Official seriousness field       | No code, severity, hazard, or priority field               | Fail         |
| Opened and cleared dates         | Not present                                                | Fail         |
| Twelve month-end states          | Cannot be reconstructed                                    | Fail         |
| Registered unit count            | Not present                                                | Fail         |
| Authoritative owner relationship | Not present                                                | Fail         |

The public samples therefore reduce uncertainty but do not permit publication
of a real ranking.

## Acquisition implications

The formal Housing Code request should identify these reports and ask for the
native source records used to generate them, with the additional
violation-level and status-history fields needed for Gate 0. This is more
concrete than asking the City to design an unfamiliar export.

If the City cannot provide a violation table, ask for:

1. the native case table behind both reports;
2. any child inspection, finding, correction, reinspection, and status-history
   tables related by case ID;
3. the code/status lookup tables used by those records; and
4. a sample data dictionary before narrowing the production.

Do not treat these public PDFs as a production dataset. They are useful for
source discovery, schema confirmation, and testing address/APN normalization
only.
