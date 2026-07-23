# ADR 0003: Four explicit entity-match states

- **Status:** Provisional — thresholds require testing against Berkeley source
  data and review by the Data Steward before public use.
- **Owner:** Data Steward and Trust
- **Decision date:** 2026-07-23
- **Review trigger:** T09 completes the source audit, T14 tests entity
  resolution, or a material false-positive/false-negative pattern appears.

## Context

Owners and managers may appear under people, LLCs, aliases, and shared mailing
addresses. A similarity signal is not proof of common ownership.

## Decision

Every entity relationship has exactly one review state:

- **Confirmed:** a human reviewer found direct authoritative evidence or
  sufficiently strong corroborating primary evidence for the relationship.
- **Source-reported:** an identified authoritative source directly reports the
  relationship, but the platform has not independently confirmed it.
- **Possible:** one or more matching signals suggest a relationship, but the
  evidence is not strong enough for either state above.
- **Rejected:** a human reviewer determined that the proposed relationship is
  unsupported, contradicted, or the wrong entity.

The stored relationship also includes source, source date, validity period,
match method, reviewer, review date, and an optional internal confidence value.
The state, not an unexplained number, controls public wording. Possible matches
never contribute to confirmed portfolio totals or management ratings.

## Consequences

Entity resolution requires a review queue and audit trail. Public pages must
separate possible from confirmed/source-reported relationships. Exact numeric
thresholds remain provisional until representative Berkeley records are
available.

## Required confirmation

The Data Steward must approve source-specific evidence rules after T09. Counsel
should review public ownership wording before launch. This ADR is not a legal
determination of beneficial ownership.
