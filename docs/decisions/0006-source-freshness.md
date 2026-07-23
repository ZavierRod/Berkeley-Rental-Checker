# ADR 0006: Source-specific freshness targets

- **Status:** Provisional — every source target must be confirmed or replaced
  after T09 documents access method, publication cadence, and rate limits.
- **Owner:** Data Steward
- **Decision date:** 2026-07-23
- **Review trigger:** T09 completion, a source changes cadence or terms, or
  ingestion repeatedly misses its target.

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

## Required confirmation

T09 must replace these defaults with source-supported targets. Source terms and
operational capacity may require slower refreshes; no target authorizes access
that the source does not permit.
