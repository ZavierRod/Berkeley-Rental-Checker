# ADR 0007: Source approval before ingestion or republication

- **Status:** Accepted as the conservative operating rule after T09; every
  real source still requires exact human/legal approval, so this is not a
  finding that any source is licensed.
- **Owner:** Data Steward and Legal
- **Decision date:** 2026-07-23
- **Review trigger:** A source receives or loses exact approval, changes
  terms/access, a public-records response arrives, or counsel issues new
  guidance.

## Context

Public visibility does not automatically grant permission for automated
access, bulk storage, raw snapshot retention, or republication. Unit-level and
person-linked fields may carry additional privacy or policy risk.

## Decision

No real source may be automated, stored, or publicly republished until its
DataSource record documents:

- Authoritative owner and URL
- Access method and authentication
- Terms, license, or written permission status
- Permitted fields and geographic/unit scope
- Rate limits and expected publication cadence
- Whether raw snapshots may be retained
- Required attribution
- Retention and deletion constraints
- Correction/contact path
- Legal/privacy questions and approval status

Allowed statuses are `prototype approved`, `needs permission/review`,
`unsuitable`, and `unknown`. Only `prototype approved` authorizes the exact
documented use. Unknown or unresolved sources may be researched manually but
not scraped, ingested, or published.

## Consequences

T09 is a gate for T10 and source adapters. The system needs field-level
provenance so approval can be narrow. A source losing approval must be
disabled without destroying its audit history, subject to retention rules.

## Required confirmation

The Data Steward and appropriate counsel must approve each real source and use.
This ADR grants no data right and makes no legal conclusion.

T09's July 23, 2026 audit approved no real source. Its conditional first
recommendation remains disabled until the written questions in
`docs/data-sources.md` are resolved.
