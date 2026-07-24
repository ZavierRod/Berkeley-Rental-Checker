# Core property and unit model

Task T04 establishes only the durable identity layer. It does not add search,
official records, organizations, reviews, rent-regulation evidence, or other
report domains.

## Entities

### Property

`Property` is the canonical building-level identity. Its normalized address is
globally unique. It stores structured address and parcel fields, optional basic
building facts, paired latitude/longitude values, a PostGIS geography point,
fictional-data marking, and source-review/create/update timestamps.

A parcel number is indexed but is not globally unique because one parcel may
legitimately contain more than one address or building identity.

### AddressAlias

`AddressAlias` maps an alternate normalized address to one property.

- Active normalized aliases are globally unique.
- An active alias cannot equal any canonical property identity.
- A canonical property identity cannot equal any active alias.
- A superseded alias must link to its successor.
- Rejected and superseded aliases remain auditable without competing as active
  identities.

The database serializes cross-table identity checks with a transaction-scoped
advisory lock, preventing concurrent property and alias writes from silently
creating the same active address identity.

### Unit

`Unit` belongs to exactly one property. Its normalized label is unique within
that property, so `Unit 2-A`, `Apartment 2-A`, and `#2 A` resolve to the same
unit identity while another property may independently have its own Unit 2A.

Unit rows contain only unit identifiers and basic unit facts. Building and
parcel facts remain on `Property`.

## Scope contract

Shared validation represents scope as a discriminated union:

- `PROPERTY` requires a property ID and forbids a unit ID.
- `UNIT` requires both a property ID and a unit ID.

This prevents future evidence from silently applying a unit fact to an entire
building. Later evidence tables must reuse or extend this contract rather than
copying unit facts to property scope.

## Normalization boundary

Shared Zod schemas provide conservative normalization for address identity,
parcel identifiers, and unit labels. Database checks independently reject
non-normalized identity fields, incomplete coordinate pairs, invalid
coordinate ranges, and invalid fractional bedroom/bathroom counts.

Search ranking, abbreviation equivalence, fuzzy matching, and autocomplete
remain deferred to T06.

## Fictional fixtures

Factories under `packages/db/src/testing/` always force `isFictional` to
`true`, even when an override attempts to disable it. The complete property
fixture contains one alias and two units with conspicuous demo labels and can
be inserted through Prisma's nested-create path.
