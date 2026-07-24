# Fictional property and research-request API

The property endpoints serve only the five fictional demo properties created
by `pnpm db:seed`. Every successful response includes `demoData: true` and the
same explicit fictional-data notice. Real property research is not part of
these endpoints. Coverage, change, and relationship examples are fictional and
snapshot-bound.

The machine-readable OpenAPI 3.1 contract is
[`docs/api/openapi.yaml`](api/openapi.yaml).

Organization profile and local-authentication behavior is documented in
[`organization-profiles-and-auth.md`](organization-profiles-and-auth.md).

## Endpoints

### `GET /api/properties/:propertyId`

Returns a curated public property object. It includes:

- public address and basic property facts;
- active fictional address aliases;
- property scope (`PROPERTY`);
- units with explicit `UNIT` scopes;
- fictional/demo labels and source-review timestamps.
- a stable `asOf` timestamp, per-source coverage/freshness, durable change
  events, and a reviewed fictional relationship graph.

It deliberately excludes normalized identities, the raw PostGIS value, raw
timestamps, alias status internals, and database relation fields.

An invalid UUID returns `400 VALIDATION_ERROR`. A valid unknown UUID returns
`404 PROPERTY_NOT_FOUND`.

### `GET /api/properties/:propertyId/source-coverage`

Returns the stable report `asOf` time, each property/unit source state, source
refresh and stale thresholds, last check/success times, and material change
events with before/after values and ingestion-run provenance. `NOT_CHECKED` and
`NO_MATCHING_DATA` are explicit non-findings and never mean "no issues."

### `GET /api/properties/:propertyId/relationships`

Returns current and historical fictional property/organization edges.
Confidence, match method, source, source date, validity range, and review state
remain attached to every public edge. Rejected edges are retained for the
internal audit workflow but excluded from this public response. Possible edges
use explicit "not confirmed" wording.

### Internal relationship review

`GET /api/internal/admin/relationships`, `POST .../properties`,
`POST .../organizations`, and the matching `PATCH .../:id` review endpoints
require `x-admin-token`. They operate only on fictional entities, validate
confidence and date ordering, and write an audit event for create, review, or
reject actions. The minimal local interface is `/admin/relationships`.

### `GET /api/properties/search?q=&limit=`

`q` is required, trimmed, 2–240 characters. `limit` defaults to 5 and must be
1–10.

Search:

- canonicalizes case, punctuation, common street suffixes, and `California`;
- recognizes a trailing `Apartment`, `Apt`, `Unit`, or `#` label;
- searches canonical addresses and active aliases using PostgreSQL `pg_trgm`;
- ranks exact matches before substring and close matches;
- returns at most one ranked entry per property;
- preserves a matched unit ID while routing to the canonical property;
- explains whether the match was exact, an alias, or close, plus any unit
  match.

No-result searches return `200` with an empty `data` array. They increment an
aggregate record keyed only by normalized query. The log table intentionally
has no user, session, IP-address, or user-agent columns. It does not create a
property. A user may separately and explicitly submit a research request.

### `POST /api/research-requests`

Accepts `{ "address": "…" }` without an account. The address must include a
street number and identify Berkeley, CA. The API:

- normalizes common street suffixes and punctuation;
- upserts one queue row per normalized address and increments its request
  count for duplicates;
- never creates or publishes a `Property`;
- stores no user, session, email, IP-address, or user-agent field;
- applies a volatile per-client rate limit of five accepted attempts per 15
  minutes.

The volatile limiter deliberately avoids persisting a client identifier. It is
an initial abuse control, not a substitute for T25 production hardening across
multiple API instances. The durable queue exposes only address, status,
aggregate count, and timestamps for future administrative tooling.

## Seed contract

Run:

```bash
pnpm db:migrate:deploy
pnpm db:seed
```

The command uses stable UUIDs and upserts all five properties, their five
active aliases, and eight known units. Re-running it converges on the same
records instead of duplicating them.

All names and addresses use conspicuous words such as Demo, Example,
Fictional, Prototype, and Sample. They are product fixtures, not statements
about real rentals.
