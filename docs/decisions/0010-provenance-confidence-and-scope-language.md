# ADR 0010: Shared provenance, confidence, and scope language

- **Status:** Accepted
- **Owner:** Product, Trust, and Engineering
- **Decision date:** 2026-07-23
- **Review trigger:** Usability testing shows repeated misunderstanding or a
  new evidence type cannot be represented without ambiguity.

## Context

Trust depends on users understanding who made a claim, what it applies to, how
well it is supported, and whether the underlying source was checked recently.
Using "confidence" for several different concepts without qualifiers would be
misleading.

## Decision

### Provenance

Every public claim uses one of these provenance labels:

- `Official source`
- `Verified tenant experience`
- `Owner or manager response`
- `Platform calculation`
- `Possible entity match`
- `Data unavailable`

The underlying source, retrieval/publication date, and transformation are
traceable where applicable. `Verified tenant experience` verifies tenancy and
moderation status, not every allegation.

### Confidence

Always qualify the confidence type:

- **Data confidence:** completeness, freshness, match quality, and sample size
  of the report's inputs.
- **Entity-match state:** confirmed, source-reported, possible, or rejected,
  as defined in ADR 0003.
- **Source coverage:** found, no matching data, partial, unavailable, not
  checked, or error.

Do not show a generic `confidence` label that mixes these meanings.

### Scope

Every fact has exactly one primary scope:

- Unit
- Property/building
- Person or organization
- Portfolio
- Neighborhood

Aggregates must state their included scopes and time window. A unit experience
cannot silently become a building or portfolio claim.

### Status and absence

Record status and severity are separate. `Active`, `resolved`, and `unknown`
remain distinct. Blank, unavailable, not applicable, not checked, and no
matching data are not interchangeable and never mean `no issues`.

## Consequences

Shared types, API contracts, UI badges, analytics, and moderation tools must
use this vocabulary. New labels require documentation and migration rather
than ad hoc synonyms.
