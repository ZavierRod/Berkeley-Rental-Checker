# Rent Board production audit — request 26-2160

**Audited:** 2026-07-27
**Production:** Two native Excel exports released through Berkeley
NextRequest
**Verdict:** Substantively useful partial production; **privacy hold**;
Rent Registry portion of Watchlist Gate 0 does not yet pass
**Raw-file handling:** Originals remain outside the public repository in the
requester's Downloads directory

This audit records only filenames, checksums, field names, and aggregate
statistics. It does not reproduce tenant, owner, manager, contact, address,
rent, tenancy, or free-text values.

## Files received

| File                                     | Sheet                   | Data rows | Columns | SHA-256                                                            |
| ---------------------------------------- | ----------------------- | --------: | ------: | ------------------------------------------------------------------ |
| `UnitHistory_ 2026 Database Export.xlsx` | `Tenants`               |   112,353 |       9 | `d9477697515cb33934f42ed53c8b3758ee4469eb4e0dc4747602df3a48e1b743` |
| `2026-07-13 Unit Full Details.xlsx`      | `UNITFULLDETAILSREPORT` |    41,279 |      77 | `a36887ed2bbd943b07faf3f1033e6fe075ca616ad98b2519529942c992f49ec6` |

Neither workbook contains formula cells. The apparent snapshot date in the
second filename is 2026-07-13, but the City did not supply a data dictionary
or a written definition of the covered/effective date.

## Immediate privacy finding

The production includes information the request expressly excluded.

The full-details workbook contains columns for:

- tenant names, emails, contact details, and preferred languages for up to 12
  tenants per unit;
- occupant type;
- tenancy start date;
- starting rent, current rent, and rent ceiling;
- housing services and subsidy type; and
- bill contact.

Aggregate population counts confirm that these are not merely empty template
columns:

| Sensitive field group             | Populated values or rows |
| --------------------------------- | -----------------------: |
| Tenant-name values                |                   37,733 |
| Rows containing any tenant name   |                   26,707 |
| Tenant-email values               |                    6,305 |
| Rows containing any tenant email  |                    4,379 |
| Tenant-contact values             |                   10,703 |
| Rows containing any contact value |                    7,619 |
| Preferred-language values         |                   37,736 |
| Tenancy start dates               |                   37,386 |
| Starting rents                    |                   27,766 |
| Current rents                     |                    6,390 |
| Rent ceilings                     |                   21,387 |
| Bill-contact values               |                   41,279 |

The unit-history workbook additionally contains 90,868 populated initial-rent
values, 76,564 rent-ceiling values, and 105,152 tenancy start dates. Its
`Reason` field has 15,696 distinct nonblank values and must be treated as
potentially sensitive free text until the City defines it.

Do not commit, upload, publish, screenshot, email, or otherwise redistribute
either raw workbook. Do not use either as an application source. Ask the City
to confirm that the attachments are not publicly accessible and to provide a
replacement privacy-filtered production.

## Local privacy-filtered working copies

On 2026-07-27, two exact retained-column CSV projections were created for
restricted local research. The derivatives remove the tenant, occupant,
contact, rent, tenancy-date, subsidy, housing-service, bill-contact, and
potentially sensitive free-text fields identified above.

The unit-history derivative retains only:

- APN number;
- unit name;
- address; and
- unit regulation type.

The full-details derivative retains only:

- APN and property-address components;
- unit designation and current registration, status, fee, and coverage
  fields;
- total- and exempt-unit counts; and
- owner, primary owner business, and manager names.

These derivatives are **not public-safe**. Owner, business, manager, APN,
unit, and address fields remain person- or property-linked. The CSV files are
stored under the gitignored `data/private-intake/dr-02-26-2160/` directory
with owner-only file permissions. The committed
`data/dr-02-26-2160-manifest.json` records only safe provenance metadata,
checksums, field allowlists, row counts, and restrictions.

### Private property-registry build

The deterministic `private-property-registry-v1` pipeline creates one private
research record for each of the 11,618 APNs in Unit Full Details. It uses Unit
History only for APN-level coverage diagnostics and does not count historical
rows as current units.

Aggregate QA found:

- one consistent master property address for all 11,618 APNs;
- one consistent reported total-unit value for all 11,618 APNs;
- conflicting reported exempt-unit values for 655 APNs;
- 5,933 detail rows without a unit designation;
- 2,803 repeated normalized APN/unit-designation rows;
- Unit History coverage for 11,538 current APNs, plus 15 history-only APNs;
- missing owner labels for 117 APNs and missing manager labels for 44 APNs;
  and
- 2,291 APNs where exact owner and primary-owner-business labels differ and
  therefore require the City's field definitions rather than an inferred
  relationship.

The private registry, build rules, and aggregate QA report do not resolve
owner effective dates or responsible-party meaning. They prepare the APN-keyed
research foundation for a future Housing Code join without authorizing public
use.

## Useful structural coverage

Despite the privacy problem, the full-details workbook is strong evidence
that the Rent Board can produce most of the structural fields needed for the
Watchlist:

- 11,618 unique, fully populated APNs;
- one consistent master property address for every APN;
- a consistent positive `Number of total units on the property` value for
  every APN;
- 41,243 total units when one consistent property-level total is counted per
  APN;
- registration status, unit status, fee status, coverage type, exemption
  count, and subsidy indicator;
- an owner name and/or primary owner business name for 11,613 of 11,618 APNs;
  and
- a manager name for 11,574 of 11,618 APNs.

The row-level registration statuses are:

| Registration status    |   Rows |
| ---------------------- | -----: |
| Registration Completed | 31,063 |
| Registration Open      |  9,962 |
| Property Exempt        |    254 |

The full-details workbook contains 5,933 rows without a unit designation and
2,803 repeated normalized APN/unit-designation keys. It also contains 655
APNs with more than one reported exempt-unit count across their rows. These
patterns require field definitions before a property-level count is treated
as authoritative.

The two files join well:

| Join test                             | Matched | Left only | Right only | Left match |
| ------------------------------------- | ------: | --------: | ---------: | ---------: |
| Unit-history APN → full-details APN   |  11,538 |        15 |         80 |     99.87% |
| Unit-history APN/unit → full APN/unit |  32,026 |       187 |        517 |     99.42% |

This supports using normalized APN as the primary property join. Unit
designation is promising but is not complete enough to serve as an
unreviewed stable identifier.

## Requested fields: result

| Requested capability                                   | Evidence in production                                                 | Assessment          |
| ------------------------------------------------------ | ---------------------------------------------------------------------- | ------------------- |
| Berkeley rental-property universe                      | 11,618 APNs and 41,279 unit/detail rows                                | Strong partial pass |
| Stable property/registration identifier                | APN is present; no separate property or registration ID                | Partial pass        |
| Normalized property address                            | One master address per APN                                             | Pass                |
| Registered rental-unit count                           | Total-unit field is consistent, but meaning is not defined             | Conditional pass    |
| Counts by coverage/exempt/inactive category            | Unit-level status/coverage plus exempt-unit count                      | Partial pass        |
| Legal owner or responsible organization                | Owner, primary owner business, and manager columns are present         | Conditional pass    |
| Owner/entity type                                      | No entity-type field                                                   | Missing             |
| Ownership/responsibility effective dates               | No owner/manager effective-date or change-history field                | Missing             |
| Registration status and status-effective date          | Current status present; effective date absent                          | Partial pass        |
| Most recent property-level update date                 | Not present                                                            | Missing             |
| Data dictionary, lookup tables, and report definitions | Not supplied                                                           | Missing             |
| Privacy-filtered property-level production             | Tenant/contact/rent/tenancy fields supplied despite explicit exclusion | Fail / privacy hold |

The 2,015 APNs with more than one distinct populated name across `Owner Name`
and `Primary Owner Business Name` must not be described as conflicts or
grouped as common ownership until the City defines the relationship between
those two fields. No actual names were recorded in this audit.

## Gate 0 consequence

This production materially reduces the Rent Registry uncertainty but does not
complete Gate 0.

It appears capable of supplying:

- the current rental-property universe;
- an APN/address join;
- a property total for size normalization; and
- current owner/business/manager labels.

It does not yet supply:

- an authoritative effective date for the owner or responsible-party
  relationship;
- a definition of which owner/manager field parallels NYC HPD's registered
  head officer or individual owner;
- a defined registered-rental-unit count;
- registration-status effective dates or property update dates;
- code/field definitions; or
- a privacy-safe working production.

Until those gaps are resolved, current owner labels cannot responsibly be
attached to historical Housing Code findings.

## Corrective follow-up

The project owner sent the following corrective follow-up on 2026-07-27. No
fee, custom work, or publication was authorized.

> Hello,
>
> Thank you for releasing the two structured workbooks for request 26-2160.
> They confirm that the Rent Board maintains the APN, property address, unit
> total, registration, coverage, owner/business, and manager fields relevant
> to my request.
>
> I need to flag an apparent overproduction of personal and sensitive
> information. The request expressly excluded tenant and occupant names,
> emails, phone/contact information, preferred languages, exact rents,
> tenancy dates, roommate/occupant information, and related personal fields.
> The released `Unit Full Details` workbook contains populated tenant name,
> email, contact, preferred-language, rent, tenancy-date, and bill-contact
> fields. The `UnitHistory` workbook also contains exact rent and tenancy-date
> fields.
>
> I will not redistribute or use those fields. Could you please confirm that
> the released attachments are not publicly accessible, withdraw or replace
> the overinclusive attachments as appropriate, and provide a
> privacy-filtered replacement containing only the requested structural
> fields?
>
> For the replacement or a supplemental production, please include or clarify
> the following where maintained:
>
> 1. the stable property or registration identifier, if APN is not the only
>    one;
> 2. whether `Number of total units on the property` means total physical
>    units, registered rental units, or another measure;
> 3. the definitions and intended relationships of `Owner Name`, `Primary
Owner Business Name`, and `Manager Name`;
> 4. owner/responsible-party effective dates or an existing change-history
>    table;
> 5. registration-status effective date and most recent property update date;
> 6. owner/entity type, if maintained;
> 7. definitions for unit status, fee status, coverage, exemption, and
>    duplicate or blank unit-designation rows; and
> 8. the existing data dictionary, lookup tables, report definitions, or
>    source-system field descriptions.
>
> A property-level export with one row per APN would be ideal if it already
> exists. I am not asking the Rent Board to create a new analysis or to perform
> chargeable custom work without a written estimate.
>
> Thank you.
