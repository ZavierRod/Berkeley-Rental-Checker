# ADR 0004: Private tenancy verification and short retention

- **Status:** Provisional — requires California privacy/retention counsel,
  security review, and validation with prospective reviewers.
- **Owner:** Privacy Lead and Trust Operations
- **Decision date:** 2026-07-23
- **Review trigger:** Before storage vendor selection, before T18 production
  release, after a security incident, or when counsel changes retention rules.

## Context

Public ratings must come from actual tenants, but leases, bills, receipts, and
mail contain identity, financial, signature, and unit information. A Berkeley
email proves affiliation, not tenancy.

## Decision

Accepted initial evidence types are:

- A redacted lease
- A redacted utility bill
- A redacted rent receipt
- Redacted official mail showing the rental address
- Another type explicitly approved by a moderator under a documented rule

Documents use private encrypted object storage, restricted signed access,
malware scanning, file limits, access audit, and no third-party analytics.
Only the submitting user and authorized verification moderators may access
them. Public reviews reveal neither the document nor the verification method.

Initial retention rule:

- Delete an unsubmitted upload on abandonment or user deletion.
- Delete verification documents within 30 days after the final verification
  decision.
- Do not retain a document longer than 90 days from upload unless an active
  appeal or documented legal hold requires a specific extension.
- Retain only non-sensitive verification type, outcome, decision date,
  deletion date, and moderator audit metadata after deletion.

## Consequences

T18 needs deletion jobs, least-privilege access, redaction guidance, and tests
for non-public access. Verification may require manual work and some users may
not have acceptable proof. No document extraction or reuse is authorized.

## Required confirmation

Counsel must approve the final evidence and retention policy, a security owner
must approve the storage design, and user research must confirm that the
process is workable. The dates above are product defaults, not legal advice.
