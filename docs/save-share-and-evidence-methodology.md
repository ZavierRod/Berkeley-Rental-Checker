# Save, compare, share, and evidence-summary methodology

## Private hunt boundary

`SavedProperty` belongs to one authenticated user and one exact building or
unit scope. Its shortlist state, asking rent, application deadline, listing
URL, tour time, and notes are private account data. Owner-scoped endpoints use
not-found responses for another user's IDs. Comparison accepts exactly two or
three distinct owned saves and returns:

- the private saved fields to that owner;
- the same public property scope and source provenance used by the report;
- per-source freshness and coverage; and
- the current, versioned evidence summary and data confidence.

Private fields are included in the owner's account export and deleted during
account deletion.

## Stable public snapshots

ADR 0011 defines a 30-day default, 90-day maximum, owner revocation, and
privacy-preserving unavailable response. A 256-bit bearer token is returned
once; the database stores only its SHA-256 hash.

The frozen snapshot contains only public contracts:

- exact property or unit scope;
- property facts, official records, rent data, source coverage, provenance,
  and freshness;
- privacy-minimized public verified reviews and moderated responses;
- public correction under-review/material-change context; and
- the evidence-summary snapshot and its methodology version.

Asking rent, deadlines, listing URLs, tour times, private notes, tour notes,
user identity, correction evidence, and verification details are not queried
or serialized. Database triggers reject edits to the snapshot, scope, as-of
date, token hash, expiry, and fingerprint. A fresh public-only fingerprint
drives the visible changed-since-snapshot notice while the original payload
remains byte-for-byte stable.

## Version 2026-07-24.1 outputs

The calculation has two independent outputs and no safety score, property
score, landlord score, best/worst ranking, or hidden combined rank.

### Evidence summary

The displayed evidence components are:

- active, unknown, and resolved official-record counts;
- distinct published verified-tenant reviews with current concerns;
- event count for context, without treating several events in one review as
  independent corroboration; and
- resolved-concern review count.

The official-record history window is 36 months. The tenant-experience
publication window is 24 months.

| Label                              | Deterministic rule                                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `MULTIPLE_CURRENT_SIGNALS`         | At least two current official records, two distinct current-concern reviews, or one of each          |
| `CURRENT_SIGNAL`                   | Exactly one current official-record or distinct current-concern review signal                        |
| `HISTORICAL_SIGNALS_ONLY`          | No current signal, but a resolved record or resolved-concern review occurs in its displayed window   |
| `NO_SIGNALS_IN_AVAILABLE_EVIDENCE` | No current or historical signal in the evidence currently available; explicitly not a safety finding |

Missing, unchecked, unavailable, errored, or stale sources never improve this
label.

### Data confidence

Confidence displays four components rather than a hidden weighted number:

1. source coverage: complete, partial, or missing;
2. freshness: current, mixed, or stale/unknown;
3. current entity match: confirmed, limited, or unavailable; and
4. published tenant sample: sufficient (3+), limited (1–2), or none.

`HIGH` requires complete current coverage, a confirmed current entity
relationship, and at least three published experiences. `MEDIUM` requires
usable current coverage plus either an entity match or at least one published
experience. Every other combination is `LOW`.

Because evidence and confidence use different inputs, they can move
independently. Missing coverage can lower confidence without changing the
evidence label.

## Worked fictional examples

1. **No signals, low confidence:** no displayed records or reviews, but three
   of four expected sources were not checked. The label says only no signals
   in available evidence, never safe or issue-free.
2. **One signal, high confidence:** one active fictional record, complete
   current coverage, confirmed management, and four published experiences.
   The evidence label remains `CURRENT_SIGNAL` while confidence is `HIGH`.
3. **Historical signals, medium confidence:** two resolved fictional records,
   one stale source, and one experience. Evidence is
   `HISTORICAL_SIGNALS_ONLY`; confidence is `MEDIUM`.
4. **Single review with many events:** eight events in one review count as one
   distinct tenant-review signal. It does not cross the multiple-signal
   boundary without a second review or current official record.

## Recalculation and historical interpretation

The canonical calculation input is hashed. A repeated request with identical
scope, evidence, and rule version reuses the same snapshot. Changed inputs or a
new rule version create a new immutable row. Every row stores its as-of date,
scope, rule version, exact components, methodology text, time windows, labels,
and input fingerprint, so older results remain interpretable.

## Endpoints

```http
GET    /api/properties/:propertyId/evidence-summary
GET    /api/properties/:propertyId/evidence-summary/history

GET    /api/saved-properties
POST   /api/saved-properties
PATCH  /api/saved-properties/:savedPropertyId
DELETE /api/saved-properties/:savedPropertyId
POST   /api/saved-properties/compare

POST   /api/report-shares
GET    /api/account/report-shares
DELETE /api/report-shares/:shareId
GET    /api/shared-reports/:token
```
