# Limited pilot release readiness

**Review date:** 2026-07-24  
**Task:** T28  
**Decision:** **HOLD — ten-property cohort imported locally, not launched**

This is an engineering readiness record, not legal approval, accessibility
certification, production authorization, or a claim that the pilot has
launched. The machine-readable counterpart is
`config/pilot-release.json`; `pnpm verify:pilot-release` fails closed on unsafe
data, geography, monetization, or false-ready declarations.

## Scope and current blockers

The intended pilot is limited to Southside, the Telegraph corridor, Downtown
Berkeley, Northside, and areas immediately west of campus. Expansion is off.

Launch is blocked because:

1. the ten approved manifest rows pass the reviewed, manifest-only local
   import, but the independent Data Steward sample remains outstanding;
2. California counsel, Privacy, Trust Operations, Data Steward, Production
   Security, and a named support owner have not approved launch;
3. approved production durable encrypted storage, independently durable
   deletion journaling, and a deployed backup/restore exercise do not exist;
   and
4. production smoke, rollback, alert-delivery, external dependency advisory,
   manual assistive-technology, and real-device checks remain unperformed.

A ten-property, two-source cohort is documented in
`docs/pilot/ten-property-candidate-cohort.md`. The City Housing Element
identifies all ten as renter housing, and the newer City address dataset
confirms each address/APN. The Product Owner approved the invite-only scope and
exact field allowlist in ADR 0012. The governed manifest now derives ten
approved properties and two approved narrow source slices.

No real source may be enabled merely to satisfy the property-count target.
Approved source/property counts are derived from
`config/pilot-data-manifest.json`. The
release verifier rejects unknown fields, sources without exact
terms/field/retention/republication references, properties without an approved
source and quality-sample record, and properties outside the documented areas.
Counts are not hand-entered into the release declaration.

## MVP evidence map

The current code proves the allowlisted real-property identity/basic-fact
path locally and later evidence workflows against fictional fixtures. It does
not prove production or public-launch readiness.

| Product-spec MVP requirement                         | Current evidence                                                         | Release state                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------- |
| Search the ten invite-only pilot properties          | Ten approved real identities imported and covered by ranked-search tests | Independent Data Steward review outstanding  |
| Building report and basic facts                      | Real API report exposes only five approved categories and empty states   | Local engineering evidence complete          |
| Rent-regulation information                          | Unit-scoped, source-labeled fictional records and disclaimer             | Real source unapproved                       |
| Official records and links                           | Versioned fictional official-record flow                                 | Real source unapproved                       |
| Known owner/management information                   | Audited confirmed/possible relationship model                            | Real source unapproved; ADR 0003 provisional |
| Organization profile, properties, and rating context | Public profile/search and sample-suppressed aggregates                   | Fictional evidence complete                  |
| Property-linked verified management rating           | Private review, verification, moderation, and rating workflow            | Policies/storage not launch-ready            |
| Transparent report summary                           | Separate versioned evidence and confidence outputs                       | Fictional evidence complete                  |
| Submit, verify, moderate, and publish an experience  | End-to-end tests with private evidence controls                          | Counsel/Privacy/Trust approval required      |
| Report inaccurate information                        | Corrections, disputes, owner response, audit, and evidence retention     | Policies remain draft                        |
| Save, compare, and share                             | Owner-scoped saves, comparisons, and public-only frozen bearer snapshots | Fictional evidence complete                  |
| Tenant resources                                     | Maintained labeled resource directory                                    | Reverify links before launch                 |

Paid reports are not an MVP requirement and are disabled.

## Data-quality and source gate

For each proposed initial property, a Data Steward must approve a sampling
record containing:

- canonical address and unit identity checked against the approved source;
- every displayed field mapped to an approved source field and scope;
- source URL, dataset/version, retrieval time, source update time, parser
  version, and freshness state;
- a second-person review of a statistically useful sample, including missing,
  conflicting, stale, corrected, and unit-specific records;
- live source-link verification and correction contact;
- documented false-match and entity-match review; and
- confirmation that absence is rendered as unavailable/not checked rather than
  “no issues.”

Invite-only cohort acceptance requires ten in-scope Berkeley properties, zero
unapproved sources, zero unresolved critical mismatches in the launch sample,
and an owner and correction path for every source. Ten rows have Product Owner
approval and pass the local strict import; independent Data Steward acceptance
remains outstanding. The later public MVP target remains 100-300 properties.

Use `docs/pilot/data-quality-sample-template.md` for each approved sample.

The ten-property pilot also has a deterministic full-cohort review packet at
`config/pilot-data-review.json`, bound to the canonical pilot-data manifest
fingerprint. Every property, source, and check is exact-keyed.
`pnpm verify:pilot-data-review` fails on missing or duplicate rows, a changed
manifest value, wrong source scope, unknown fields, incomplete checks, or
anything other than a zero-failure independent acceptance. The checked-in
packet is schema-valid but `PENDING`, so the command exits nonzero and the Data
Steward gate remains false. The release verifier separately rejects setting
the Data Steward approval flag before this packet is genuinely accepted.

### Tenant-resource link check

On 2026-07-24, all seven maintained directory URLs resolved and their current
pages still supported the displayed resource labels:

- City of Berkeley emergency/crime reporting;
- Berkeley Rent Board Housing Counseling;
- City Housing Code Inspections;
- UC Berkeley Student Legal Services;
- California Civil Rights Department housing discrimination;
- East Bay Community Law Center Housing Services; and
- California LIHEAP energy-bill/weatherization assistance.

The resource review timestamp is updated by migration
`20260724180000_refresh_tenant_resource_links`. This is a link-and-label check,
not approval to copy, ingest, or republish records from those pages. Hours,
eligibility, funding, and intake capacity can change; the UI continues to tell
users to confirm them with the provider.

## Policy and human-review gate

The application includes draft Terms, Privacy, Disclaimer, Review Policy,
Corrections, Methodology, and Resources pages. Before launch:

- California counsel must review defamation, privacy, public-record use,
  consumer-review, disclaimer, correction, removal, appeal, and retention
  language;
- Privacy must approve data inventory, export/deletion behavior, analytics,
  evidence retention, backup deletion, and vendor terms;
- Trust Operations must approve moderation, serious-claim escalation,
  reviewer safety, owner responses, appeals, staffing, and response targets;
- the Data Steward and Legal must approve exact source fields, access, cadence,
  raw retention, attribution, and republication;
- Production Security must approve storage, secrets, dependency/container
  review, access monitoring, incident handling, and restore controls; and
- Product must name the support owner, pilot cohort owner, and launch/stop
  decision maker.

Draft pages must retain their review warning until these approvals are recorded
in an accepted, dated ADR or release record.

The executable approval packet is `config/pilot-human-approvals.json`. It binds
each of the seven roles to the exact SHA-256 digests of the artifacts that role
must review. `pnpm verify:pilot-human-approvals` rejects missing or additional
roles, unsupported fields, wrong role/artifact assignments, changed artifacts,
malformed decisions, unresolved approved conditions, and a Data Steward
approval without an accepted full-cohort review. All seven checked-in decisions
are intentionally `PENDING`.

Use `docs/pilot/human-approval-record-template.md` for the accountable
restricted decision. The repository records only a role-scoped reviewer code
and hash of that named/signed record; a hash does not establish identity or
authority, so the release owner must verify both outside the repository.
Product Owner launch approval is separate from the already accepted
ten-property cohort scope. Pending or unverifiable records are a HOLD, never
implied approval.

## Production and migration checklist

1. Provision separate production database and durable encrypted private-object
   storage with least-privilege credentials and audited key access.
2. Set HTTPS app/API origins, high-entropy internal credentials, bounded proxy
   hops/body limits, secure cookies, and content-free operational logs.
3. Run an approved dependency/container advisory scan and record remediation.
4. Back up the empty target, apply all migrations with `prisma migrate deploy`,
   verify status, seed only the approved property manifest, and run integrity
   counts/source checks.
5. Exercise restore into an isolated target and prove expired/deleted private
   evidence is not reintroduced beyond approved backup retention.
6. Exercise forward migration and rollback in staging using a production-like,
   non-sensitive copy. Database rollback means restore/forward-fix from the
   rehearsed plan, never `migrate reset` or ad hoc down migration.
7. Deploy an immutable application build, run the smoke matrix below, and
   record build/database/source versions.
8. Test alert delivery and on-call acknowledgement before inviting users.

The executable production record is
`config/pilot-production-evidence.json`. It is bound to the canonical pilot
data and the SHA-256 fingerprint of every migration file. The target release
commit, application-build digest, and deployment identifier remain null until
a real production candidate exists. Once any control is executed, all three
target identifiers are required.

For each control, the restricted evidence record must identify the target,
environment, operator, independent reviewer, procedure version, start/end
times, observed results, and attachments. It must additionally contain:

- **Durable storage:** provider/volume and managed-key identifiers, encryption
  and access-control evidence, persistence/readiness results, backup coverage,
  and deletion-journal durability.
- **Backup/restore:** backup identifier, approved RPO/RTO, isolated restore
  target, database/object integrity results, retention/deletion replay, and
  cleanup.
- **Migration:** pre-migration backup, `migrate deploy` status, exact migration
  head, cohort integrity checks, readiness, forward-fix/restore decision, and
  cleanup of any isolated rehearsal target.
- **Smoke:** deployed HTTPS URLs, cohort/build/database/source versions,
  public/authenticated/moderator matrix results, payment absence, and logs.
- **Moderation operations:** staffed queue ownership, serious-claim
  escalation, conflict handling, report/removal/appeal flow, response targets,
  and backlog/stop-condition results.
- **Incident response:** scenario and severity, incident owner, write freeze,
  evidence preservation, privacy/counsel escalation, communication decision,
  recovery, and retrospective issue references.
- **Feedback and analytics:** exact aggregate-only event fields, consent and
  free-text boundary, access/retention, minimum cohort threshold, stop metrics,
  and Privacy acceptance.
- **MVP readiness:** every product-spec MVP row, working evidence or explicitly
  accepted pilot deferral, cohort/geography, support owner, success/stop
  criteria, and the Product launch decision.
- **Rollback:** candidate and known-good digests, trigger, write containment,
  routing and credential actions, database strategy, recovery timing, public
  read checks, and alert acknowledgement.
- **Advisory scan:** exact application/database/container digests, scanner and
  database versions, findings, remediations, and approved expiring exceptions.
- **Accessibility:** browser/device matrix, actual 200% zoom, keyboard,
  VoiceOver or NVDA, focus/reflow/error results, and governed issues.
- **Alert delivery:** production provider, privacy-safe alert ID, delivery and
  retry results, named on-call acknowledgement, and elapsed time.

The repository stores only role-scoped operator/reviewer codes and the SHA-256
digest of the restricted record. `pnpm verify:pilot-production-evidence`
rejects missing controls, stale data or migrations, unknown/free-text fields,
an incomplete target, malformed records, wrong reviewer roles, same-person
review, and a passed run with unresolved issues. A digest binds content but
does not authenticate the operator or reviewer; the release owner must verify
the restricted record and identities. All twelve checked-in controls are
intentionally `PENDING`.

The 22 current migrations are applied and current in the local database. A
separate disposable exercise replayed all migrations, imported the ten
properties twice, streamed a custom-format dump, restored it into a second
empty database, and proved matching exact cohort metrics and payload digest.
The automated command is `pnpm db:rehearse-pilot-restore`; the dated evidence
is in `docs/pilot/database-rehearsal-2026-07-24.md`. It deliberately leaves the
production backup/restore and rollback gates false because it did not exercise
encrypted production storage, private-object retention, RPO/RTO, or approved
production access.

A second disposable exercise, `pnpm pilot:rehearse-private-restore`, captured a
database and encrypted-object backup before deleting fictional correction
evidence, proved the naive restore revived it, then used a separately stored,
HMAC-authenticated, content-free deletion journal to remove the restored
object and minimize its metadata. Dry-run, tamper rejection, and idempotent
rerun passed. The record is
`docs/pilot/private-restore-deletion-rehearsal-2026-07-24.md`. This closes a
local procedure gap, but does not flip the production gate: no production
backup provider, independently durable journal, managed key, approved RPO/RTO,
or deployed exercise exists.

### Dependency and container scan

The 2026-07-24 lockfile audit initially found three high findings in transitive
Sharp/libvips and PostCSS versions. Narrow patched overrides, an in-memory
Sharp conversion, and the full repository gate pass. The production-only audit
reports no known registry advisories and is enforced in CI. The later
development-only finding below supersedes the initial full-audit result.

The later isolated-package lock refresh found one additional high
`brace-expansion` denial-of-service advisory through development-only
ESLint/minimatch. The registry-patched 5.0.8 major is API-incompatible with the
current minimatch line and made lint fail, so the override was rejected.
Production-only audit and the complete gate pass; the full audit honestly
retains this one development finding. The dated scan record contains the exact
path, failed compatibility check, and compensating boundary.

The container portion is not complete. Docker Scout found 13 critical/124 high
findings in the current local PostGIS 16/3.4 image. The maintained PostGIS
16/3.5 Alpine candidate reduced that to 1 critical/17 high, and all migrations
plus 110 DB/API tests passed against it, so ephemeral CI now uses that
candidate. No container finding was suppressed; local Postgres is bound to
loopback; and neither image is approved as a production database artifact.
Exact digests, counts, remediation, limitations, and follow-up are recorded in
`docs/pilot/dependency-advisory-scan-2026-07-24.md`.

The `EXTERNAL_DEPENDENCY_ADVISORY_SCAN` control remains `PENDING` until the actual
production database and application artifacts are selected, scanned,
remediated or governed through expiring VEX/exception review, and accepted by
Production Security.

### Emergency containment rehearsal

The API now has a fail-closed emergency write freeze:
`PILOT_EMERGENCY_WRITE_FREEZE=true` rejects all unsafe HTTP methods with a
consistent 503 response while preserving health checks, property research, and
tenant resources. `pnpm pilot:rehearse-write-freeze` built a disposable
production API and proved readiness/resources/search remained available while
research requests, registration, reviews, corrections, and ingestion were
blocked before controller processing.

The dated record is
`docs/pilot/write-freeze-rehearsal-2026-07-24.md`. This local containment
exercise did not deploy a prior immutable build, restore production data,
revoke credentials, deliver an alert, exercise production infrastructure, or
obtain incident-owner acknowledgement. The production rollback and alert
gates therefore remain false.

`pnpm pilot:rehearse-rollback` subsequently exercised isolated candidate and
known-good release bundles. The candidate retained liveness and encrypted
storage but failed database readiness; writes remained frozen. The process was
terminated and the unchanged hashed known-good bundle/config restored
readiness and two public read paths. The exercise found and fixed an undeclared
direct API runtime dependency that workspace module lookup had masked. The
record is `docs/pilot/rollback-rehearsal-2026-07-24.md`.

Both local bundles contain the same compiled application code, and the run used
no deployment control plane, prior production version, routing layer, real
credentials, database change, alert acknowledgement, or named operator.
`PRODUCTION_ROLLBACK_EXERCISE` therefore remains `PENDING`.

### Alert-delivery rehearsal

The API now has a disabled-by-default, administrator-triggered operational
alert path with a strict content-free payload, stable opaque alert ID,
HMAC-SHA256 authentication, three bounded delivery attempts, and exact
acknowledgement validation. Production configuration requires HTTPS and a
strong non-placeholder secret.

`pnpm pilot:rehearse-alert-delivery` exercised the built sender against a
disposable receiver that verified the signature, failed the first request,
confirmed the retry was identical, and acknowledged the second request. The
record is `docs/pilot/alert-delivery-rehearsal-2026-07-24.md`.

The receiver was not the selected production provider and no named human was
paged or acknowledged it. The machine-readable alert-delivery gate therefore
remains false pending a deployed end-to-end test and on-call acknowledgement.

### Durable encrypted storage rehearsal

The API now supports a production-shaped `encrypted-filesystem` private-object
adapter alongside the production-forbidden memory adapter. Filesystem storage
requires an explicit absolute non-root directory and canonical 32-byte base64
key. It also requires a signed deletion-journal path outside the object
directory and a separate canonical 32-byte HMAC key. It provides versioned
AES-256-GCM envelopes, authenticated logical keys, atomic synced writes, hashed
filenames, restrictive modes, tamper/wrong-key failure, content-free deletion
digests, idempotent deletion, and readiness self-testing.

`pnpm pilot:rehearse-private-storage` started the production-configured API
twice against the same disposable directory and key, passed readiness both
times, and proved a fictional encrypted object remained confidential and
readable across restarts before deletion. The record is
`docs/pilot/private-storage-rehearsal-2026-07-24.md`.

The combined stale-backup rehearsal and dry-run-by-default restore applier are
documented in
`docs/pilot/private-restore-deletion-rehearsal-2026-07-24.md`.

This was not a durable volume, managed key, encrypted backup, shared
multi-instance store, or approved production topology. Production Security and
Privacy approval plus an independently durable deletion ledger and deployed
backup/restore, retention/deletion, capacity, access-monitoring, concurrency,
and key-rotation evidence remain required. The storage and backup gates remain
false.

## Smoke matrix

Run in staging and then production with fictional smoke identities:

- liveness and dependency-aware readiness;
- exact and close address search, no result, and research request;
- building and unit-scoped report with source/freshness labels;
- organization search/profile;
- registration, login, logout, export, and deletion;
- private review draft/submit, upload type/size/magic validation, scan gate,
  moderator decision, publication, report, correction, and owner response;
- save, compare, share, revoke, and expiry;
- resources, methodology, all draft policy pages, keyboard skip/focus, mobile
  layout, and 200% zoom;
- retention job and idempotent second run;
- aggregate metrics authorization and absence of sensitive content; and
- confirmation that checkout/payment routes and calls are absent.

Capture timestamp, build identifier, tester, result, sanitized request ID, and
issue link. Never paste identities, addresses, searches, reviews, or evidence
into the record.

`pnpm verify:pilot-smoke` provides the read-only deployed baseline: liveness,
readiness, public policy/trust pages, security headers, and absence of a payment
call to action. It requires HTTPS origins by default; `PILOT_ALLOW_HTTP=true`
exists only for an explicit local rehearsal. The authenticated and
moderator-write cases above remain a human staging smoke run because they
require approved disposable identities and content.

The command passed on 2026-07-24 against temporary local production-build
servers for both health endpoints and all eight public web routes. This proves
the script and built artifacts locally; it does not satisfy the still-false
production smoke gate in the release manifest.

`pnpm pilot:rehearse-smoke` now provides a deeper disposable
production-build exercise. It migrated a guarded temporary database, seeded
fictional workflow data, imported the exact approved cohort, started
production-configured API/web artifacts with encrypted private storage, and
passed public report, no-result/deduplication/no-auto-publication, free-only
policy, authentication, real-property save/compare/share/revoke, correction,
private review, moderation queue, aggregate metrics, retention, and logout
checks. The run exposed and led to regression-tested fixes for a
fictional-only save/share gate and unsafe moderation-detail serialization.
The dated evidence is in
`docs/pilot/smoke-rehearsal-2026-07-24.md`. Because it did not exercise the
deployed HTTPS release, hosting, managed dependencies, named operators, upload
scan/publication, or production alerts, `PRODUCTION_SMOKE_EXERCISE` remains
`PENDING`.

A separate local production-build browser rehearsal exercised keyboard
selection from the approved-address autocomplete into a canonical real report,
the 640px reflow equivalent of a 1280px desktop at 200% zoom, and a 390×844
mobile viewport. Both constrained layouts had no horizontal overflow, report
actions retained at least 44 CSS-pixel height, and no browser warnings or
errors were captured. The rehearsal also exposed and led to a regression-tested
fix for a building-scope guidance query that had been safely rendered as an
explicit unavailable state. The corrected rebuilt API returned the expected
versioned guidance response. The dated evidence is in
`docs/pilot/accessibility-rehearsal-2026-07-24.md`. Because the run did not use
confirmed browser zoom, VoiceOver, NVDA, physical devices, or the deployed
production environment, `MANUAL_ACCESSIBILITY_PASS` remains `PENDING`.

Record the complete staging/production run with
`docs/pilot/smoke-run-template.md`.

## Rollback and stop exercise

Before launch, rehearse:

1. disable invitations, uploads, review publication, and ingestion;
2. keep static tenant resources and an outage notice available;
3. revoke compromised sessions/shares/internal tokens as applicable;
4. roll back the immutable app build;
5. restore the rehearsed database backup only when schema/data rollback is
   necessary and the Privacy owner confirms deletion implications;
6. verify readiness and the smoke subset before reopening; and
7. record the decision, owner, times, and sanitized impact.

Stop the pilot immediately for private-evidence exposure, reviewer identity
exposure, unapproved source publication, false claims of safety/legal status,
unmanageable moderation backlog, unresolved critical data mismatch, failed
retention, or inability to correct/remove content. Pause affected features for
storage/readiness failures, sustained 5xx errors, or abuse spikes.

Record the rehearsal with `docs/pilot/rollback-exercise-template.md`.
The disposable artifact/config automation is recorded separately in
`docs/pilot/rollback-rehearsal-2026-07-24.md`.

## Moderation and incident staffing

Trust Operations must name primary and backup moderators, a senior serious-claim
reviewer, response targets, and an appeal owner. At least one trained moderator
must cover each invitation window. The incident owner must have authority to
disable publication/uploads and contact Privacy, Security, Legal, and the Data
Steward.

Use the detailed failure runbooks in `docs/pilot-operations.md`. Tickets and
alerts may contain only aggregate categories and sanitized request IDs, never
review text, verification/correction evidence, tokens, addresses, or identity.

## Feedback and success plan

Invite only a named, consented small Berkeley student cohort. Collect:

- aggregate successful/no-result search and report-view events;
- aggregate save/compare/share/review/correction funnel events;
- optional post-task usefulness rating and non-sensitive feedback;
- moderation volume/age, correction resolution time, source freshness, and
  support volume; and
- accessibility and data-accuracy reports through a private support channel.

Do not collect address text, search history tied to identity, document data,
private notes, reviewer identity, or arbitrary client analytics payloads.

Product must set numeric pilot success targets before invitations. Regardless
of those targets, continue only if no stop condition occurs, source coverage is
credible, participants understand uncertainty, critical corrections meet the
approved response target, and moderation remains safely staffed. Do not
reinterpret missing target values as success.

## Monetization safety

`docs/monetization-validation.md` records a no-build decision. The release
manifest enforces free-only mode, free public evidence/corrections/resources,
and disabled landlord influence, personalized pricing, recurring renewal, and
data sales. No paid CTA, checkout, payment webhook, purchase, entitlement, or
monetization analytics flow exists.

If T27 is later validated, T28 must be reopened for a separate payment-safety
review. A free pilot may proceed only after every non-monetization launch gate
above is actually approved and exercised.
