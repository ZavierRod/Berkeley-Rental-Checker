# Berkeley Rental Check Decision Records

These records lock the decisions needed before application scaffolding begins.
They are product and engineering decisions, not legal approvals.

## Status meanings

- **Accepted:** the project will implement this decision unless a later ADR
  supersedes it.
- **Provisional:** safe enough to guide prototypes, but production use requires
  the named legal, domain, data-source, security, or user-research review.
- **Superseded:** replaced by a newer ADR.

## Index

| ADR                                                      | Decision                                                  | Status      | Covers                |
| -------------------------------------------------------- | --------------------------------------------------------- | ----------- | --------------------- |
| [0001](0001-property-first-unit-aware-navigation.md)     | Property-first, unit-aware navigation                     | Accepted    | Primary object        |
| [0002](0002-evidence-summary-and-data-confidence.md)     | Separate label-based evidence summary and data confidence | Accepted    | Scoring               |
| [0003](0003-entity-match-states.md)                      | Four explicit entity-match states                         | Provisional | Ownership confidence  |
| [0004](0004-tenancy-verification-and-retention.md)       | Private tenancy verification and short retention          | Provisional | Review verification   |
| [0005](0005-owner-responses-and-disputes.md)             | Moderated responses plus a separate dispute path          | Provisional | Owner responses       |
| [0006](0006-source-freshness.md)                         | Source-specific freshness targets                         | Provisional | Freshness             |
| [0007](0007-public-data-access-and-republication.md)     | Source approval before ingestion or republication         | Provisional | Public-data rights    |
| [0008](0008-review-safety-and-high-risk-claims.md)       | Event-based reviews and escalation of high-risk claims    | Provisional | Safety language       |
| [0009](0009-mvp-architecture.md)                         | Modular monorepo architecture                             | Accepted    | Architecture          |
| [0010](0010-provenance-confidence-and-scope-language.md) | Shared trust vocabulary                                   | Accepted    | Repository-wide terms |
| [0011](0011-public-report-share-lifecycle.md)            | Revocable public report share lifecycle                   | Accepted    | Save and share        |
| [0012](0012-ten-property-invite-only-pilot.md)           | Ten-property free invite-only pilot cohort                | Accepted    | Pilot data scope      |

## Coverage of the pre-build questions

Every item in `inspirations.md` under **Decisions to settle before
implementation** maps to an ADR above. ADR 0009 additionally locks the
engineering direction required by T00. ADR 0010 supplies the repository-wide
language required by T00's Definition of Done.

Before implementing a provisional decision in production, complete its stated
review trigger and either change it to Accepted or supersede it with a new ADR.
