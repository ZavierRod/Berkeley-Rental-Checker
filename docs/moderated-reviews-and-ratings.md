# Moderated public reviews and management ratings

## Safety and legal status

This implementation follows the conservative product rules in ADR 0008, which
remains **provisional**. It is not legal approval to launch public reviews.
California privacy, defamation, and platform-liability counsel must review the
policy and Trust Operations must validate staffing before production release.

Tenancy verification establishes only that an accepted document supported the
claimed tenancy. It does not establish that every event or allegation in a
review is true.

## Publication gates

A public review is a privacy-minimized snapshot, separate from the private
submission. The database rejects a publication unless:

1. a clean private verification received an `ACCEPTED` tenancy decision;
2. a moderator moved the review through the moderation workflow; and
3. the review has `PUBLISHED` status and a publication timestamp.

The moderator queue supports verification acceptance/rejection, approval,
approval with redactions, change requests, rejection, escalation, and removal.
Every action records the actor, before/after status, note, safety flags,
redaction replacements, and timestamp. Audit records are append-only through
the API.

Serious-claim patterns from ADR 0008 block ordinary approval. They must first be
escalated; only an administrator can resolve an escalated review. This keyword
screen is a conservative workflow guard, not an automated legal or factual
judgment. Moderators remain responsible for the full checklist.

## Public privacy boundary

Public payloads include:

- a reviewer-chosen non-identifying display name;
- property and review scope;
- tenancy years rather than exact private months;
- the exact unit only when the reviewer did not hide it;
- moderated structured events and safe public comments;
- separately labeled management dimensions when applicable; and
- the label `Tenancy verified; claims moderated`.

They exclude the account identity, email, verification ID or method, document,
storage metadata, exact tenancy months, rent range, roommate count, moderation
notes, and a hidden unit. Public reports collect a concern category and
moderator-facing explanation without adding a public accusation or reporter
identity.

## Management-rating eligibility

There is no context-free organization rating and no opaque combined score.
Ratings can be entered only on a management-scoped experience attached to a
property, approximate tenancy period, organization, and role. All eight
product-spec dimensions are collected together:

- maintenance responsiveness;
- communication;
- professionalism;
- privacy and entry notice;
- lease clarity;
- deposit handling;
- rent and fee practices; and
- overall management experience.

An organization aggregate includes a review only while all of these conditions
remain true:

- the review is published and its publication has not been removed;
- tenancy verification has an accepted decision;
- it is management-scoped and targets that organization; and
- a `CONFIRMED` organization/property/role relationship overlaps the
  approximate tenancy period.

`SOURCE_REPORTED`, `POSSIBLE`, `REJECTED`, expired, and non-overlapping
relationships are excluded and counted as relationship exclusions. This is
intentionally stricter than the context allowed for drafting.

The response exposes eligible review count, represented-property count,
tenancy-year range, most recent publication, excluded relationship count,
underlying public reviews, and per-dimension distributions.

## Minimum sample uncertainty

T20 says to use the “minimum sample rule from T00,” but T00 and its ADRs did not
select a numeric threshold. The implementation therefore uses an explicitly
provisional, configurable default:

```text
MANAGEMENT_RATING_MINIMUM_SAMPLE=3
```

The accepted range is 3–20. Below the threshold, counts, coverage, date range,
recency, methodology, and underlying public reviews remain available, but
dimension averages and aggregate distributions are suppressed and the API/UI
return a `limitedData` state. The threshold needs privacy, statistical, legal,
and user-research review before production.

## Public endpoints

```http
GET  /api/properties/:propertyId/reviews
GET  /api/organizations/:organizationId/reviews
GET  /api/organizations/:organizationId/ratings
POST /api/reviews/:reviewId/reports
```

## Restricted endpoints

```http
GET  /api/admin/reviews/pending
POST /api/admin/reviews/:reviewId/actions
```

Both restricted endpoints require a moderator or administrator session.
Private verification content continues to use the separate least-privilege
access and retention controls documented in
`docs/private-reviews-and-verification.md`.
