# Draft — City of Berkeley Housing Code/RHSP data request

**Submission channel:** [City of Berkeley NextRequest](https://cityofberkeleyca.nextrequest.com/)
**Portal department:** `Planning – Housing Code Enforcement`
**Custodian named in request:** Housing Code Inspections / Rental Housing
Safety Program
**Date range:** 2023-01-01 through the most recent complete month
**Preferred delivery:** Native structured electronic format such as CSV,
spreadsheet, or database export, plus existing lookup tables/data dictionary

## Portal request text

> Under the California Public Records Act, I request existing electronic
> records maintained by the City of Berkeley's Housing Code Inspections and
> Rental Housing Safety Program for residential rental-property inspections,
> cited violations or deficiencies, correction deadlines, reinspections,
> cleared findings, case closure, and Certificates of Compliance from January
> 1, 2023 through the most recent complete month.
>
> I am seeking the existing native database export, report, or closest
> existing structured records—not a new analysis. Please provide the following
> fields where they are maintained, even if the City's field names differ:
>
> - stable property/site identifier;
> - APN;
> - normalized property address;
> - stable case identifier;
> - stable violation/finding identifier;
> - inspection program or case type, such as complaint, proactive,
>   owner-requested, or other;
> - inspection date;
> - standardized violation/finding code and short standardized description;
> - official severity, priority, hazard, emergency, or life-safety indicator;
> - scope category such as unit, common area, exterior, or building, without
>   tenant identity;
> - cited/opened date;
> - initial correction deadline;
> - reinspection date or dates;
> - corrected, cleared, or closed date;
> - current status and status-effective date;
> - Certificate of Compliance date;
> - enforcement stage or reinspection count; and
> - existing data dictionary, status/code lookup tables, report definitions,
>   and source-system field descriptions needed to interpret the export.
>
> Please exclude tenant, occupant, and complainant names; email addresses;
> phone numbers; mailing addresses; free-text complaint or case narratives;
> photographs; signatures; access instructions; uploaded documents; account
> credentials; and other personal or safety-sensitive content. I am not
> requesting those fields, and their exclusion should not require withholding
> otherwise disclosable structural records.
>
> If a status-history table exists separately from the current case or
> violation table, please provide the existing status-history records needed
> to determine when a finding was open and when it was cleared. If only
> opened/cited and cleared/closed dates are maintained, those existing dates
> are sufficient.
>
> Please provide records in their native structured electronic format rather
> than converting them to PDF. If an exact export with these fields does not
> exist, please provide the closest existing database tables, recurring
> reports, exports, or extracts containing the requested non-sensitive fields.
> Please also identify any requested field that is not maintained.
>
> I welcome partial or rolling production. If the request would require
> chargeable data compilation, extraction, or programming, please provide an
> estimate and an explanation before incurring costs. I am willing to discuss
> narrowing the date range or fields to obtain an existing export without
> custom programming.
>
> Please route this request to the correct custodian if another City office
> maintains any portion of these records. For any withheld field or record,
> please provide the segregable nonexempt portion and identify the basis for
> withholding.
>
> I also ask whether the City currently publishes, or would consider
> publishing, a recurring privacy-filtered property-level inspection and
> violation export through the Berkeley Open Data Portal. A recurring City
> publication with stable identifiers, standardized codes, opened/cleared
> dates, and no tenant personal information would reduce future records
> requests and support public understanding of housing-code enforcement.

## Known City reports that identify the source records

The following optional paragraph should remain in the submitted request unless
staff provides a more precise source-system or report name:

> For source identification, Planning – Housing Code Enforcement previously
> produced `HCE Cases from 03-01-24 to 11-26-24.pdf` in NextRequest 24-1941
> and `Report.pdf` in NextRequest 25-254. Those reports contain case ID,
> property address, program/subtype, current status, and—in the newer
> report—parcel number. I am requesting the native case records used to
> generate those reports plus any related existing inspection, violation or
> finding, correction, reinspection, and status-history tables joined by case
> ID. I am not requesting that the City create a new analysis.

## Optional clarification message

Use this only if staff asks what the project is trying to calculate:

> The intended feasibility analysis would count officially cited findings that
> remained open at each month-end, normalize qualifying building totals by
> registered unit count, and publish the source fields and methodology. It
> would not publish tenant identities, complaint narratives, photographs, or
> unsupported allegations. No real person or organization will be ranked
> before the data fields, source interpretation, ownership relationships, and
> public-display policy receive independent review.

## Prior Berkeley request to cite if routing or format is unclear

[NextRequest 25-254](https://cityofberkeleyca.nextrequest.com/requests/25-254)
was routed to Planning – Housing Code Enforcement and closed as fulfilled
after a citywide property-list request involving code-enforcement/property
maintenance violations. The portal publicly lists a released `Report.pdf`.
This precedent is narrower and less structured than the present request, but
it confirms the department and an existing property-list production.

[NextRequest 24-1941](https://cityofberkeleyca.nextrequest.com/requests/24-1941)
released a 194-page report named
`HCE Cases from 03-01-24 to 11-26-24.pdf`. It contains 5,992 extractable case
rows and confirms that Housing Code can generate historical case records. See
`public-housing-code-sample-audit.md` for the field and Gate 0 audit.

## Response acceptance minimum

The response must include enough existing fields to determine:

1. which property a finding belongs to;
2. when the finding became open;
3. when it was corrected/cleared or whether it remains open;
4. an official code or seriousness indicator; and
5. whether status history can be reconstructed for twelve month-end
   observations.
