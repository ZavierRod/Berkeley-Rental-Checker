# ADR 0011: Revocable public report share lifecycle

- **Status:** Accepted for the fictional MVP
- **Owner:** Product and Privacy
- **Decision date:** 2026-07-24
- **Review trigger:** Pilot users require a different lifetime, abuse review
  identifies enumeration risk, or production privacy/legal review changes
  deletion and retention requirements.

## Context

T23 requires stable public report snapshots with expiration and revocation, but
T00 intentionally did not select a lifetime. Shared links must be useful for a
roommate or guarantor without becoming permanent, mutable, or a path to private
hunting data.

## Decision

- A share expires after 30 days by default; the creator may choose 1–90 days.
- The creator can revoke it at any time. Revocation is final.
- Account deletion removes every share record, immediately making its link
  unavailable.
- Links contain a 256-bit random token. Only its SHA-256 hash is stored.
- Invalid, expired, revoked, and deleted links return the same unavailable
  response.
- The stored public snapshot, scope, as-of date, expiry, and fingerprint are
  immutable. Only `revokedAt` can change.
- Retrieval recalculates a fingerprint from current public evidence solely to
  display a changed-since-snapshot notice. It never mutates the frozen snapshot.
- Private asking rent, deadlines, listing URLs, tour times, notes, user
  identity, and authentication data are excluded from the share contract.

## Consequences

The link is bearer access and recipients can forward it until it expires or is
revoked. T25 must review rate limiting and abuse controls before production.
This ADR does not authorize sharing a real-source field whose republication is
not separately approved.
