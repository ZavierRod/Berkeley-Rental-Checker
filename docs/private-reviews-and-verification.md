# Private tenant experiences and tenancy verification

Tasks T17 and T18 add the private collection and verification foundation. They
do **not** publish reviews, calculate ratings, make moderation decisions, or
prove that every submitted statement is true.

ADR 0004 remains provisional. Its evidence and retention defaults still
require California privacy/retention counsel, security review, storage-vendor
review, and user research before production release.

## Structured tenant experiences

Every experience belongs to an authenticated user and a specific property. It
must also declare exactly one scope:

- `UNIT` requires a unit that belongs to the property.
- `BUILDING` cannot carry a unit or organization target.
- `MANAGEMENT` requires an organization and role backed by a confirmed or
  source-reported property relationship that overlaps the approximate tenancy
  period. Possible and rejected relationships cannot be selected.

The start month is required. Former tenants must provide an approximate end
month; current tenants cannot provide one. Optional rent metadata is stored as
a minimum/maximum range rather than an exact public rent.

`ReviewDetail` stores event-oriented answers: what happened, frequency, unit /
building / management scope, whether it was reported, response speed,
resolution, recurrence, and optional factual context. Question keys cover
maintenance, unit condition, financial experience, lease/management, and
student living. There are no star, overall, organization, or aggregate rating
fields.

Reviews have only two T17 states:

- `DRAFT` — private, editable, and recoverable by its owner.
- `PENDING_VERIFICATION` — private, submitted, and immutable in this task.

Saving requires the current `revision`; stale writes return a conflict instead
of overwriting another edit. Submission requires at least one structured
answer. No public review endpoint exists.

### Private review routes

All routes require a valid session and return only the caller's records:

| Method  | Route                           | Purpose                         |
| ------- | ------------------------------- | ------------------------------- |
| `POST`  | `/api/reviews`                  | Create a private draft          |
| `GET`   | `/api/reviews`                  | List the caller's drafts        |
| `GET`   | `/api/reviews/:reviewId`        | Recover one private draft       |
| `PATCH` | `/api/reviews/:reviewId`        | Save an editable draft revision |
| `POST`  | `/api/reviews/:reviewId/submit` | Submit privately                |

The web flow starts at `/reviews/new?propertyId=...` and recovers at
`/reviews/[reviewId]/edit`.

## Private verification boundary

Accepted provisional proof types match ADR 0004:

- redacted lease;
- redacted utility bill;
- redacted rent receipt;
- redacted official mail showing the rental address; or
- another type explicitly approved under a future documented moderator rule.

The last enum value is reserved for schema compatibility but is currently
rejected by the API and omitted from the UI. It cannot be used until a
documented moderator-approval workflow exists.

The UI instructs the user to retain only the rental address and approximate
tenancy context, and to redact names, signatures, account/payment details,
phone numbers, emails, unrelated addresses, and unnecessary pages. Government
identification is explicitly discouraged.

`PrivateObjectStorage` has two explicit adapters. Process-local AES-256-GCM
encrypted memory remains the default for tests and development and is forbidden
with `NODE_ENV=production`. The encrypted filesystem adapter persists
AES-256-GCM envelopes through atomic, synced `0600` files in a `0700`
directory, hashes filenames, authenticates the logical object key, and requires
an explicit absolute directory plus canonical 32-byte base64 key. It also
requires a separate deletion-journal path and HMAC key. Before deleting an
object it syncs a signed event containing only the opaque storage-key digest
and deletion time; it never places the key, content, or identity in that
journal. Database rows store a random private storage key, content type, byte
size, and SHA-256 integrity hash—not document bytes.

The filesystem adapter is production-shaped engineering, not storage-vendor,
durable-volume, backup, or key-management approval. Its two-start local
rehearsal is recorded in
`docs/pilot/private-storage-rehearsal-2026-07-24.md`. Production Security and
Privacy must still approve and exercise the deployed topology before launch.
The local stale-backup/deletion rehearsal is separately recorded in
`docs/pilot/private-restore-deletion-rehearsal-2026-07-24.md`.

### Upload protocol and validation

1. The review owner requests a 15-minute, one-time upload grant for a submitted
   review. Only PDF, JPEG, and PNG declarations up to 5 MiB are accepted.
2. Only the SHA-256 hash of the random grant token is persisted.
3. The authenticated owner sends the document with that grant. The API
   validates strict base64, actual byte count, and PDF/JPEG/PNG magic bytes
   before encrypted storage.
4. The grant is consumed atomically. A stored document begins in
   `PENDING_SCAN`.
5. An authorized moderator or administrator can record only a malware result.
   `CLEAN` moves metadata to `PENDING_REVIEW`; `REJECTED` immediately deletes
   the private object. T18 does not accept or reject tenancy.

Private content has no public URL. It can be retrieved only through the
session-protected private-content action by the submitting user or a moderator
/ administrator, and only after a clean scan. Unauthorized access receives
the same not-found shape as an unknown identifier, preventing enumeration.

The moderation queue contains minimal review/property and verification
metadata. It excludes the storage key, integrity hash, upload token, document
content, user email, and signed URL.

### Audit and observability

Creation, upload completion, metadata views, content access, scan changes, and
deletion create `VerificationAccessEvent` rows. Audit reasons contain a fixed
operation description only. They never contain document bytes, extracted
text, filenames, storage keys, hashes, upload credentials, or signed URLs.
The auth and verification implementation has no request/content logging.

Account export includes the user's private structured experience and safe
verification metadata, but excludes document contents, credentials, session
hashes, storage keys, integrity hashes, and grant tokens.

## Retention

The database and retention service implement ADR 0004's provisional defaults:

- An unused upload grant expires and its empty verification record becomes
  eligible for deletion after 15 minutes.
- Uploaded evidence is due no later than 90 days after upload.
- A future final verification decision must atomically shorten `deleteAfter`
  to no later than 30 days after the decision; a database constraint enforces
  this when `reviewedAt` is populated.
- A specific future appeal or legal-hold extension must set both an extension
  deadline and a reason. There is no user-facing extension route in T18.
- Account deletion immediately removes every remaining object.
- Malware rejection immediately removes the object.

`VerificationRetentionScheduler` runs the idempotent deletion service every 60
minutes by default. `VERIFICATION_RETENTION_INTERVAL_MINUTES` is validated
between 5 and 1,440. Administrators can also invoke
`POST /api/internal/verifications/retention/run`; a rerun returns zero for
already-deleted rows.

Deletion removes the object, upload grants, storage key, content type, byte
size, content hash, and upload timestamp while retaining only non-content proof
type, outcome/scan state, decision and deletion dates, and content-free audit
metadata. No document parsing, extraction, analytics, public display, or
third-party reuse is implemented or authorized.
