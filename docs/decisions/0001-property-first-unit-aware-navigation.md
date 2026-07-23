# ADR 0001: Property-first, unit-aware navigation

- **Status:** Accepted
- **Owner:** Product
- **Decision date:** 2026-07-23
- **Review trigger:** User testing shows that renters cannot find unit-specific
  information, or the data model cannot reliably associate units to a property.

## Context

Official records and ownership usually apply to a building or parcel, while
rent regulation and tenant experience can differ by unit. Separate public pages
for every unit would duplicate building facts and risk applying one unit's
claims to another.

## Decision

The public property report is the canonical entry point. It includes a unit
selector when known units exist.

- Building, parcel, ownership, and portfolio facts default to property scope.
- Rent records and unit experiences use unit scope when a reliable unit match
  exists.
- Selecting a unit changes only unit-scoped content.
- Unknown or unmatched units remain explicit; their facts are not copied from
  another unit.
- Search may accept a unit address but routes to the canonical property report
  with that unit selected.

## Consequences

The data model needs stable Property and Unit identities plus explicit scope on
every fact. The UI must make the selected unit visible. Shared building content
is stored once, while unit-specific evidence can remain incomplete without
blocking the property report.
