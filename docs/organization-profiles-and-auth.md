# Fictional organization profiles and local authentication

## Public organization directory

The organization directory is public and requires no account:

- `GET /api/organizations/search?q=&limit=`
- `GET /api/organizations/:organizationId`
- web search at `/organizations`
- web profile at `/organization/:organizationId`

Search covers the fictional organization display name and reviewed aliases.
An exact alias may belong to more than one distinct entity; results are never
automatically merged. Close matches explain that the user must verify the
entity.

Profile totals include only current `CONFIRMED` and `SOURCE_REPORTED`
property relationships. `POSSIBLE` relationships appear separately and do not
increase reviewed property/unit totals or normalized official-record context.
Rejected relationships remain internal. Every association retains role,
validity, source, source date, source-specific freshness, match method, and
confidence.

Official-record totals are deduplicated by record ID and normalized by unique
current reviewed properties and represented units. They are source-record
context, not ratings, quality scores, or comparisons. Links return to the
underlying property and record section. `/corrections?organizationId=...`
provides an explicit correction entry point without implementing T21's later
submission workflow.

## Authentication provider boundary

`AuthenticationProvider` is the API-facing abstraction. T16 supplies a local
development provider only. It can be disabled with
`LOCAL_AUTH_ENABLED=false`; no production identity vendor is selected.

Local credentials use Node's built-in `scrypt` with a random per-credential
salt. The database stores only the formatted credential hash. Authentication
errors do not distinguish an unknown email from a wrong password.

## Sessions and cookies

Successful registration/login creates a 256-bit random opaque token. Only its
SHA-256 hash is stored in `user_sessions`. The token is sent only in an
HttpOnly, `SameSite=Strict`, path-scoped cookie; production cookies are also
`Secure`. Sessions have a bounded 1–30 day lifetime, reject expired/revoked
records, and are revoked on logout or account deletion.

Protected controllers use `SessionAuthGuard` and server-side `RequireRoles`
metadata. Roles are `USER`, `MODERATOR`, and `ADMINISTRATOR`. Only an
administrator-protected endpoint can change another user's role; profile
updates use a strict schema and reject role fields.

## Endpoints

Public, no account:

- property search/detail/report endpoints
- organization search/profile endpoints
- anonymous research requests

Local auth:

- `POST /api/auth/local/register`
- `POST /api/auth/local/login`
- `GET /api/auth/session`
- `POST /api/auth/logout`

Private account:

- `GET /api/account`
- `PATCH /api/account/profile`
- `GET /api/account/export`
- `DELETE /api/account`

Role foundations:

- `GET /api/internal/moderation/access-check` — moderator or administrator
- `PATCH /api/internal/users/:userId/role` — administrator only

## Account lifecycle and privacy

Export includes the user's account/profile fields, session timestamps, and
account-audit actions. It excludes passwords, credential hashes, session
tokens/hashes, and public reviewer identity.

Deletion removes authentication identities and the profile, revokes every
session, replaces the email with an ID-based tombstone, marks the user
`DELETED`, and records an audit event. No review forms, uploads, social
profiles, or public reviewer identity are implemented in T16.

Private tenant-experience and verification behavior added after T16 is
documented in
[`private-reviews-and-verification.md`](private-reviews-and-verification.md).
