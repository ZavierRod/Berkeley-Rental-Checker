# Security, privacy, and abuse audit

**Audit date:** 2026-07-24  
**Scope:** T25 fictional-data pilot implementation  
**Status:** Engineering audit complete; this is not a penetration test,
certification, legal approval, or claim of compliance.

## Release position

The repository is suitable for its seeded fictional pilot boundary after the
controls and tests described here. It is **not approved for real verification
documents or real tenant claims**. Production startup rejects process-local
encrypted memory. A production-shaped encrypted filesystem adapter now exists,
but its local rehearsal is not proof of an approved durable volume, managed
key, encrypted backup, restore, or multi-instance topology. Those controls,
legal/privacy approvals named in the provisional ADRs, and production secret
provisioning remain release blocks rather than accepted production risk.

## Assets, actors, and trust boundaries

| Area                      | Sensitive assets                                                                                   | Allowed actors                                | Boundary and control                                                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Public research           | Fictional property, source, relationship, review-publication, correction-overlay, and summary data | Anonymous                                     | Explicit public serializers; no account/session required                                                               |
| Account                   | Email, profile, private saves, tour notes, drafts, corrections, sessions                           | Account owner                                 | Opaque hashed session cookie; owner predicates on every query                                                          |
| Verification              | Document bytes and minimized metadata                                                              | Submitter; authorized moderator/administrator | One-time hashed upload grant, magic-byte/size/type checks, clean-scan gate, access audit, short retention              |
| Correction evidence       | Document bytes and minimized metadata                                                              | Submitter; moderator/administrator            | Owner predicate, magic-byte/size/type checks, clean-scan gate, access reason/audit, 30-day database-enforced retention |
| Moderation/administration | Queues, private notes, decisions, role changes                                                     | Required role only                            | `SessionAuthGuard` plus handler/class role metadata                                                                    |
| Fictional ingestion       | Fixture rows and provenance                                                                        | Internal job                                  | Constant-time static job token and fictional source allowlist                                                          |
| Relationship review       | Entity match queue                                                                                 | Transitional internal administrator           | Constant-time static admin token; replacement with role/session or workload identity is required before production     |
| Public report share       | Frozen public-only snapshot                                                                        | Bearer-link holder                            | 256-bit token, hash-only persistence, expiry, owner revocation, uniform unavailable response                           |
| Operations                | Aggregate request/latency/status/abuse/product counters                                            | Administrator                                 | Role-gated endpoint; fixed route categories and allowlisted events only                                                |

Browser, API process, PostgreSQL, private-object storage, internal jobs, and
future backup storage are separate trust boundaries. Neither URL parameters
nor request bodies cross into logs or analytics. The API never fetches a
user-supplied URL, which closes the current SSRF surface.

## Threat and control review

| Threat                            | Review result and control                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authorization bypass / IDOR       | Controllers and service predicates were reviewed route by route. Account, save, checklist, draft, correction, evidence, share-management, and verification reads use owner IDs. Moderator and administrator routes apply both session and role guards. Anti-enumeration responses are retained for private evidence and shares. Regression tests cover owner/other-user and role boundaries.                               |
| CSRF                              | Session cookies are `HttpOnly`, `SameSite=Strict`, and `Secure` in production. All unsafe requests with an `Origin` must match `WEB_ORIGIN`; an originless request carrying `Sec-Fetch-Site: cross-site` is rejected. Non-browser job clients may omit both headers.                                                                                                                                                       |
| XSS                               | React escapes user text; no `dangerouslySetInnerHTML`, `innerHTML`, or runtime evaluation exists. Web and API CSPs deny objects and framing. The current Next.js CSP retains `'unsafe-inline'` for framework compatibility; see accepted risks.                                                                                                                                                                            |
| SQL/command injection             | Inputs are parsed by strict Zod contracts. Dynamic database values use Prisma parameters/tagged SQL; no unsafe raw query or command execution exists. Injection regression input is handled as search data and unexpected role fields are rejected.                                                                                                                                                                        |
| SSRF/open redirect                | No server-side fetch accepts user-controlled destinations. Stored listing/resource URLs are never fetched by the API. Resource and listing contracts require HTTPS. No user-controlled redirect exists.                                                                                                                                                                                                                    |
| Upload abuse                      | Verification and correction evidence accept only PDF/JPEG/PNG, validate declared and actual size, canonical base64, and magic bytes, cap decoded bytes at 5 MiB, remain inaccessible until a clean malware result, delete immediately on rejection, and clean up storage on database failure. Verification additionally requires a one-use hashed 15-minute grant. A bounded 7 MiB API JSON parser supports encoded files. |
| Signed URL/token leakage          | No signed private-object URL is issued. Session, upload, and share tokens are hash-only at rest and excluded from response bodies after issuance, export, logs, metrics, and audit payloads.                                                                                                                                                                                                                               |
| Credential/secret exposure        | Production configuration requires HTTPS and non-placeholder internal tokens of at least 32 characters. `.env` is ignored; `.env.example` contains fictional local-only values. Process-local storage is rejected in production; filesystem storage requires an explicit absolute non-root directory and canonical 32-byte base64 key.                                                                                      |
| Brute force/abuse                 | A process-local limiter applies category-specific 15-minute limits, including authentication, uploads, writes, and bearer-share reads. Client keys are ephemeral HMACs; raw addresses are not retained. Aggregate block counters support detection. Existing anonymous research deduplication remains.                                                                                                                     |
| Sensitive logs/analytics          | Structured request logs contain request ID, fixed category, method, status, and latency bucket only. Logs are off by default and on for 5xx. Analytics are server-derived, aggregate allowlisted counters; no client event payload endpoint exists.                                                                                                                                                                        |
| Data residue                      | Verification and correction objects are deleted from storage and their key/type/size/hash/upload metadata is nulled. Correction evidence has a database-enforced 30-day ceiling and indexed scheduled purge. Account deletion deletes both evidence classes, credentials, profile, private saves, and public share links, and revokes sessions.                                                                            |
| Availability/resource exhaustion  | Request rates and body size are bounded. Search/result limits are bounded in contracts. Hot query, retention, expiry, and queue indexes were reviewed and are regression checked. Readiness probes database and private storage.                                                                                                                                                                                           |
| Clickjacking/MIME/privacy headers | Web and API send frame denial, MIME sniffing prevention, referrer policy, permissions policy, COOP, and CSP. Production API responses add HSTS; sensitive/bearer routes send `Cache-Control: no-store`.                                                                                                                                                                                                                    |

## Authorization inventory

| Route family                                                                                                        | Access                                                                         |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Property, organization, source, public review/rating, resource, correction context, evidence summary                | Anonymous public contract                                                      |
| Shared report retrieval                                                                                             | Anonymous bearer token; public frozen contract only                            |
| Register/login, anonymous research request, public review report                                                    | Anonymous but validated and rate-limited                                       |
| Account/export/delete, reviews, saves/compare, checklists, corrections/evidence, owner responses, shares/revocation | Authenticated owner; service-level ownership predicates                        |
| Moderation queues/actions, verification queue/content, response moderation                                          | Moderator or administrator; specific decision routes may require administrator |
| Resources, correction resolution, role administration, operations metrics, manual retention                         | Administrator                                                                  |
| Fictional ingestion and transitional relationship administration                                                    | Separate constant-time internal tokens                                         |

## Retention, export, deletion, backup

| Data                                | Current behavior                                                                                                                                |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Verification object                 | Shorter of 30 days after decision or 90 days after upload; immediate deletion on malware rejection, verification rejection, or account deletion |
| Correction evidence object          | At most 30 days from creation; scheduled and idempotent deletion; immediate account-deletion cleanup                                            |
| Upload grants                       | One use, 15-minute expiry; removed with evidence                                                                                                |
| Session                             | 1–30 day configured expiry; explicit logout/account deletion revokes                                                                            |
| Public share                        | 1–90 days, 30-day default; owner revocation and account deletion invalidate                                                                     |
| Anonymous research request          | Address queue record only; no requester identity                                                                                                |
| Public publication/audit/provenance | Retained for integrity and dispute history; production legal/privacy policy is still required                                                   |

Account export includes profile, session metadata, audit actions, private review
records, corrections and proposed values, verification metadata, saves, tour
checklists/private notes, notices, organization claims, owner responses, and
share metadata. It excludes credentials, token hashes, document bytes, storage
keys, content hashes, and reviewer-only data. Account deletion removes both
evidence stores, credentials, profile, saves, tour notes, notices, and shares;
revokes claims and sessions; removes owner responses; and minimizes private
correction explanations/proposed values while retaining the public/audit
history. Automated tests exercise these boundaries.

Production backups must be encrypted with separately managed keys, access
audited, and restored only into an access-controlled environment. Proposed
pilot objectives are RPO 24 hours and RTO 4 hours. A restore drill must prove
that deleted private objects are not reintroduced beyond the documented backup
expiry. The local combined rehearsal reproduces a stale-backup resurrection
and then prevents it with a signed content-free deletion journal; see
`docs/pilot/private-restore-deletion-rehearsal-2026-07-24.md`. No production
backup, independently durable journal, or managed key exists in this
repository, so a deployed restore drill remains a real-data release block.

## Dependency and configuration review

The dated dependency/container evidence is in
`docs/pilot/dependency-advisory-scan-2026-07-24.md`. Application lockfile
findings were remediated and current registry audits are clean, but the
maintained CI database image still has unresolved Docker Scout high/critical
findings. The production artifact advisory gate remains open; no VEX,
reachability exception, or Production Security approval is implied.

The offline audit resolved the full production tree (319 package instances
across seven workspaces), found no Git/URL dependency specifiers, confirmed
that workspaces are private, and confirmed the explicit install-script
allowlist is limited to Prisma, esbuild, and Sharp. CI uses a frozen lockfile.
The managed environment blocked `pnpm audit --prod` because it would send the
private dependency inventory to the public npm registry without explicit
authorization. No advisory result is claimed: a current registry advisory scan
in an approved CI/security environment is a release gate. Dependency updates
must pass the full tests, builds, and pilot-budget gate. Container image and
deployed platform scanning belong to release operations and are not
represented as complete here.

The API validates port, database URL, body limit, cookie settings, session
duration, rate-limit proxy hops, storage provider, retention interval, origin,
and internal tokens at startup. Production rejects HTTP origin, placeholder or
short internal tokens, and process-local private storage. Encrypted filesystem
storage additionally rejects a missing/relative/root directory or malformed
encryption key.

## Remaining risks and release decisions

- **Release block:** the encrypted filesystem adapter has passed a disposable
  two-start rehearsal, but an approved durable production volume/object store,
  managed key/rotation, encrypted backup, multi-instance behavior, and deployed
  restore drill do not exist.
- **Release block:** the current external dependency-advisory scan could not be
  run in this environment; run it in an approved CI/security context.
- **Release block:** provisional legal, privacy, moderation, data-rights, and
  retention ADR approvals remain outstanding.
- **Accepted for a single-instance fictional pilot:** abuse counters and rate
  limits are process-local. A multi-instance deployment needs a shared limiter
  and alert store.
- **Accepted for the current framework:** the web CSP uses `'unsafe-inline'`
  for scripts/styles. Move to nonce/hash-based CSP before accepting untrusted
  rich content; the application currently renders escaped plain text only.
- **Accepted transitional control:** ingestion and relationship administration
  use static high-entropy headers. Use workload identity or role-authenticated
  administration before real sources.
- **Not performed:** professional penetration testing, formal accessibility or
  privacy certification, container/image scanning, and disaster-recovery
  validation.
- **Policy review required:** published review snapshots and their underlying
  audit linkage are not silently erased by account deletion. The public
  publication remains pseudonymous; the final deletion/withdrawal rule for
  published contributions requires the provisional privacy/moderation review.
