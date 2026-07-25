# Pilot accessibility, performance, and operations

**Audit date:** 2026-07-24  
**Scope:** T26 seeded fictional pilot  
**Status:** Engineering audit complete; no accessibility or operational
certification is claimed.

## Accessibility audit

Critical search, report, no-result, authentication, private review, save/share,
comparison, correction, resources, and account flows were reviewed for:

- semantic headings, landmarks, lists, tables, forms, buttons, and links;
- programmatic labels, instructions, validation messages, loading/error/empty
  states, and live status text;
- keyboard interaction for autocomplete, selectors, dialogs/forms, and
  submission controls;
- visible focus for links, buttons, inputs, selects, textareas, and custom
  focusable elements;
- a first-focus skip link and stable `#main-content` target;
- 44 CSS-pixel minimum action height, mobile wrapping/overflow behavior, and
  reduced-motion handling;
- text/background pairs against WCAG-oriented contrast targets. Measured
  contrast is 13.65:1 for Berkeley blue/white, 17.81:1 for dark ink/light
  paper, and 7.28:1 for muted text/white. Focus uses a two-color white and
  medium-blue ring (medium blue/white is 8.11:1), so it remains distinguishable
  on both light and dark controls. Gold is an accent rather than small text on
  white.

Component regression tests cover keyboard autocomplete, ARIA live/combobox
behavior, critical report labels, explicit errors/empty states, private/public
serialization, and the global skip target/security metadata. A manual
VoiceOver/NVDA and 200% zoom pass on the production deployment remains part of
T28; this audit does not claim WCAG certification.

A 2026-07-24 local production-build browser rehearsal additionally exercised
the approved-address autocomplete by keyboard, the canonical real-property
report, 640px reflow as a 200%-zoom equivalent, and a 390×844 mobile viewport.
Both constrained layouts had no horizontal overflow and the browser produced
no warnings or errors. Exact results and limitations are recorded in
`docs/pilot/accessibility-rehearsal-2026-07-24.md`. This does not replace the
remaining actual-zoom, assistive-technology, physical-device, and deployed
production checks.

## Explicit seeded-pilot budgets

| Surface                          | Budget                                | Automated evidence                                 |
| -------------------------------- | ------------------------------------- | -------------------------------------------------- |
| Property detail API p95          | ≤250 ms over 20 warmed local requests | `security-operations.e2e-spec.ts`                  |
| Property search API p95          | ≤300 ms over 20 warmed local requests | `security-operations.e2e-spec.ts`                  |
| Readiness API p95                | ≤250 ms over 10 warmed local requests | `security-operations.e2e-spec.ts`                  |
| Total emitted browser JavaScript | ≤360 KiB gzip                         | `pnpm verify:pilot-budgets` after production build |
| Total emitted CSS                | ≤20 KiB gzip                          | Same gate                                          |
| Largest public asset             | ≤250 KiB raw                          | Same gate                                          |
| Pilot request body               | ≤7 MiB JSON; decoded evidence ≤5 MiB  | Startup configuration and upload tests             |
| Search results                   | ≤10                                   | Shared contract/API tests                          |

The 2026-07-24 production build measured 361,398 bytes of emitted browser
JavaScript gzip, 10,036 bytes of CSS gzip, and a 200,606-byte largest public
asset. All are below the table's enforced budgets.

These are pilot gates for the five-property fixture and local PostgreSQL, not
internet latency promises. The production deployment must record a new
baseline and alert when p95 exceeds its API budget for 10 minutes or when the
5xx ratio exceeds 2% for 5 minutes.

## Web and mobile performance

- The App Router retains route-level code splitting and server rendering where
  applicable. No third-party analytics, tag manager, external font, or runtime
  image host is loaded.
- The single social image is under the public-asset budget and is metadata
  content rather than a render-blocking page image.
- Responsive CSS uses fluid widths, constrained grids, wrapping, and reduced
  motion. Client requests are scoped to the active view and explicit states
  prevent blank loading.
- CI builds production artifacts and fails on JavaScript, CSS, or asset budget
  regression.

## API/database review

Input lengths and collection sizes are bounded by shared contracts. Prisma
parameters/tagged SQL prevent value interpolation. The hot property/address
search paths retain trigram indexes; property evidence, review status, source
coverage, share expiry, session expiry, queue, and both evidence-retention
paths have compound or partial indexes matching their filters. Regression
tests verify the critical index names and seeded p95 behavior.

The pilot remains intentionally small. Before expanding data volume, capture
`EXPLAIN (ANALYZE, BUFFERS)` for property search, organization search, report
assembly, aggregate ratings, evidence summaries, and moderation queues using a
production-like anonymized dataset. N+1/query-count monitoring is a deployment
follow-up because Prisma query events are not enabled where they might expose
parameters.

## Privacy-safe observability and analytics

Every API request receives an opaque request ID. Aggregate metrics contain only:

- fixed route category;
- status-class counts;
- coarse latency buckets;
- aggregate abuse blocks;
- background retention-job success/failure counts and timestamps;
- aggregate ingestion statuses and latest status/error count; and
- server-derived allowlisted product events:
  `property_search_completed`, `property_report_viewed`,
  `research_request_submitted`, `property_saved`, `comparison_completed`,
  `report_share_created`, `review_started`, and `review_submitted`.

No analytics ingestion endpoint accepts arbitrary client fields. Metrics and
structured logs never contain IP/client HMAC, email/account/session, address or
search text, property/unit/review/verification IDs, share/upload token, URL
query, headers, user agent, request/response body, private content, or document
metadata. The administrator-only metrics endpoint is
`GET /api/internal/operations/metrics`.

Structured logs are enabled with `OPERATIONAL_LOGS_ENABLED=true`; 5xx requests
are always logged. Each line contains request ID, fixed category, method,
status, and coarse latency only. A deployed error monitor may receive the same
allowlist plus a sanitized exception class; sending stack locals, request
bodies, or verification/review content is forbidden.

## Health checks and alerts

- `GET /api/health/live`: process liveness only.
- `GET /api/health/ready`: database and private-storage readiness; returns 503
  with component state if unavailable.
- `GET /api/health/database`: development diagnostic retained for compatibility.
- `GET /api/internal/operations/metrics`: administrator-only aggregate snapshot.

Recommended pilot alerts:

| Signal          | Warning                              | Page/stop condition                          |
| --------------- | ------------------------------------ | -------------------------------------------- |
| API readiness   | 1 failure                            | 2 consecutive failures over 2 minutes        |
| API 5xx ratio   | >2% for 5 minutes                    | >5% for 5 minutes                            |
| API p95         | Above route budget for 10 minutes    | >2× budget for 10 minutes                    |
| Database        | Connection errors or pool saturation | Readiness unavailable                        |
| Ingestion       | Any terminal fictional-job failure   | Repeated failure or source freshness breach  |
| Private storage | Probe failure                        | Readiness unavailable; disable uploads       |
| Retention job   | One failed run                       | No successful run for 2 configured intervals |
| Abuse           | Sustained category blocks            | Manual traffic and source review             |

## Emergency write freeze

Set `PILOT_EMERGENCY_WRITE_FREEZE=true` and restart or redeploy the API through
the approved configuration path to stop every `POST`, `PUT`, `PATCH`, and
`DELETE` request before controller or request-body processing. Frozen writes
return HTTP 503 with `PILOT_WRITES_FROZEN`, `Cache-Control: no-store`,
`Retry-After: 300`, and `X-Pilot-Write-Mode: frozen`. Public GET/HEAD requests,
including health, property research, and tenant resources, remain available.

This is an incident-containment control, not a complete rollback. The incident
owner must still decide whether to revoke sessions, shares, or internal tokens;
deploy a prior immutable build; restore or forward-fix the database; and
validate privacy/retention consequences. After disabling the freeze, rerun the
approved smoke subset before reopening invitations or writes.

Use `pnpm pilot:rehearse-write-freeze` for a disposable local production-build
check. The 2026-07-24 run is recorded in
`docs/pilot/write-freeze-rehearsal-2026-07-24.md`; it does not satisfy the
production rollback or alert-delivery gates.

`pnpm pilot:rehearse-rollback` additionally packages isolated candidate and
known-good release bundles, fails the candidate's database readiness while
writes stay frozen, and restores the unchanged known-good artifact/config plus
public reads. The dated record is
`docs/pilot/rollback-rehearsal-2026-07-24.md`. Because both bundles use the same
compiled application code and no deployment platform or production operator is
involved, this remains local artifact/config rollback evidence only.

Use `pnpm pilot:rehearse-smoke` for the disposable production-build baseline
before a deployed smoke run. It creates and destroys its own guarded database,
imports the exact approved cohort, starts production API/web artifacts, and
checks public research, no-result deduplication/no-auto-publication,
free-only policy routes, authentication, real-property save/share, correction,
private review, moderation queue, aggregate metrics, retention, and logout.
Its sanitized evidence is recorded in
`docs/pilot/smoke-rehearsal-2026-07-24.md`. The command does not satisfy the
production smoke or manual accessibility gates.

## Authenticated alert delivery

Alert delivery is disabled unless `ALERT_DELIVERY_ENABLED=true` and a receiver
URL plus strong shared secret are configured. Production requires HTTPS. The
sender uses an eight-field, content-free allowlist, a stable opaque alert ID,
HMAC-SHA256 authentication, three bounded attempts, and an exact matching
acknowledgement no larger than 1,024 bytes.

An administrator can invoke
`POST /api/internal/operations/alerts/test` to send the fixed delivery-test
event. Unconfigured delivery fails closed with 503. Never add request bodies,
addresses/searches, user/account/session data, property or moderation IDs,
private evidence, stack locals, tokens, or arbitrary free text to the alert
payload.

Run `pnpm pilot:rehearse-alert-delivery` to exercise authentication, retry,
payload stability, and acknowledgement against a disposable local receiver.
The 2026-07-24 result is recorded in
`docs/pilot/alert-delivery-rehearsal-2026-07-24.md`. It does not replace a
deployed test through the selected production provider and a named human
acknowledgement.

## Private-storage adapter and readiness

Production may not use `encrypted-memory`. The production-shaped
`encrypted-filesystem` adapter requires an explicit absolute non-root directory
and a canonical base64 32-byte key. It also requires
`PRIVATE_DELETION_JOURNAL_PATH` outside that directory and a separate canonical
32-byte `PRIVATE_DELETION_JOURNAL_HMAC_KEY`. It uses versioned AES-256-GCM
envelopes, authenticated logical keys, atomic synced writes, hashed filenames,
`0700` directory mode, and `0600` file mode. Invalid/tampered ciphertext and a
wrong key fail closed.

The readiness probe writes, reads, compares, and deletes a random encrypted
object. Use `pnpm pilot:rehearse-private-storage` for the disposable two-start
local exercise documented in
`docs/pilot/private-storage-rehearsal-2026-07-24.md`.

After any restore, first run `pnpm pilot:apply-private-deletions` without
`PRIVATE_DELETION_RESTORE_APPLY=true`. Review its aggregate dry-run counts,
verify the signed journal is the independently durable post-backup copy, then
set that switch for the authorized application. A signature failure stops
before mutation. Reapply until the summary reports zero matched rows. The
disposable combined exercise is `pnpm pilot:rehearse-private-restore` and is
documented in
`docs/pilot/private-restore-deletion-rehearsal-2026-07-24.md`.

A local directory is not proof of a durable production volume. Before launch,
record the selected volume/object-store durability, key manager and rotation,
runtime identity, access logging, capacity, encrypted backups, deletion
propagation, independently durable journal, RPO/RTO, restore, and multi-instance
append behavior. Do not flip the storage gate from the local rehearsals alone.

## Operational runbook

### API or readiness failure

1. Correlate the deployment and aggregate request ID/category/status data.
2. Check liveness, readiness, database connectivity, and configuration
   validation without logging secrets.
3. Roll back the application if the failure followed deployment; never bypass
   the production storage or secret gates.

### Database failure

1. Stop writes and ingestion; keep only safe static guidance available.
2. Check managed database health, connection/pool limits, migrations, and disk.
3. Restore only from an encrypted, access-audited backup after confirming the
   target and deletion-retention implications.
4. Verify and apply the independently retained deletion journal before
   enabling any private-content read or write path.

### Ingestion or freshness failure

1. Disable the affected `DataSource`; do not infer a clean result.
2. Inspect structured run/error counts without copying restricted raw rows into
   logs or tickets.
3. Dry-run the versioned adapter, then rerun the same job key to verify
   idempotency before enabling.

### Private-storage or scan failure

1. Disable new upload initiation and content access.
2. Preserve metadata/audit events but never copy object bytes into logs.
3. Confirm encryption/key access and malware scanner health. Delete rejected
   objects and run both retention paths after recovery.

### Retention-job failure

1. Run the administrator retention endpoint; it evaluates both verification
   and correction-evidence objects.
2. Confirm idempotent second runs report zero and inspect overdue counts.
3. Escalate if the documented ceiling was exceeded; do not silently extend.

### Abuse or suspected exposure

1. Preserve aggregate counters and sanitized request IDs; rotate affected
   bearer/internal secrets and revoke sessions/shares.
2. Disable the affected endpoint or upload path.
3. Follow the incident owner and notification policy established for T28. Do
   not place private evidence, review text, identity, or tokens in tickets.
