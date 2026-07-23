# ADR 0007: Source approval before ingestion or republication

- **Status:** Provisional — this is a conservative operating rule pending T09
  and legal review, not a finding that any source is licensed.
- **Owner:** Data Steward and Legal
- **Decision date:** 2026-07-23
- **Review trigger:** T09 completion, a source changes terms/access, a public
  records response arrives, or counsel issues new guidance.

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
