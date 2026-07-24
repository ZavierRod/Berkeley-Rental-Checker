# ADR 0006: Source-specific freshness targets

- **Status:** Provisional — T09 documented candidate-specific scheduling
  proposals, but no real source is approved and no publisher guarantees the
  proposed cadence.
- **Owner:** Data Steward
- **Decision date:** 2026-07-23
- **Review trigger:** A real source receives written approval, a source changes
  cadence or terms, or ingestion repeatedly misses its target.

## Context

One global "last updated" date hides stale sections. Different official
sources publish at different cadences, and a failed refresh must not erase the
last successful retrieval.

## Decision

Each data source stores a target refresh interval and stale threshold. Initial
prototype defaults are:

| Source category                             |                    Refresh target |   Mark stale after |
| ------------------------------------------- | --------------------------------: | -----------------: |
| Housing violations, inspections, permits    |                            7 days |            14 days |
| Rent-regulation records                     |                           30 days |            45 days |
| Property/address/parcel facts               |                           90 days |           120 days |
| Ownership, management, and business records |                           90 days |           120 days |
| Tenant-resource links                       |                           90 days |           120 days |
| Published tenant reviews                    | On publish/edit/moderation change | Processing failure |

Every section shows source, last successful retrieval, and whether it is stale.
Refresh errors show the error/check time without replacing the last known
source data. `No matching data`, `not checked`, `unavailable`, `partial`, and
`error` remain separate coverage states.

## Consequences

Freshness becomes source-level data, not a decorative property timestamp.
Schedules may require rate-limit-aware queues. The UI must explain stale and
failed checks without claiming that older data is false.

## T09 outcome and required confirmation

The source audit in `docs/data-sources.md` now contains candidate-specific
proposals and the documented limitations behind them. Because no source is
approved and most publishers do not guarantee a cadence, the table above
remains a UI/architecture default rather than an ingestion schedule. A future
source approval must set its own supported target and stale threshold. No
target authorizes access that the source does not permit.
