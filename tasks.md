# Berkeley Rental Check — Execution Tasks

This file is the build control document for Berkeley Rental Check. It converts
the product vision in `berkeley_rental_check_product_spec.md` and the product
patterns in `inspirations.md` into bounded tasks that can be completed in
separate coding sessions.

The goal is not to finish the product in one prompt. The goal is to finish one
verified vertical slice at a time without losing product decisions, evidence,
or unfinished work.

## Project metadata

- GitHub SSH repository: `git@github.com:ZavierRod/Berkeley-Rental-Checker.git`
- Expected remote name: `origin`
- Record the remote during T01; do not overwrite an existing remote or push
  without explicit authorization.

---

## 1. Source-of-truth order

When documents disagree, use this order:

1. The current task and explicit user instructions
2. `tasks.md`
3. `berkeley_rental_check_product_spec.md`
4. `inspirations.md`
5. Existing implementation conventions

Do not silently resolve a material conflict. Record the decision under
**Decision log** in this file.

---

## 2. How to run a task

### Before starting

1. Pick the first task marked `READY` whose dependencies are complete.
2. Change only that task's status to `IN PROGRESS`.
3. Read this file, the product spec, the inspirations file, repository
   instructions, and the relevant implementation.
4. Inspect the current repository and preserve unrelated user changes.
5. Restate the task boundary before editing.

### While working

- Implement only the selected task.
- Prefer a working vertical slice over broad scaffolding.
- Add tests with the behavior, not in a later cleanup task.
- Use fictional data unless a task explicitly authorizes researched public
  data.
- Label fictional records clearly in the UI and fixtures.
- Keep official records, tenant experiences, owner responses, platform
  calculations, and inferred relationships distinguishable in code and UI.
- If new work is discovered, add it to **Discovered backlog** instead of
  expanding the current task.
- Do not begin the next task.

### When finishing

1. Run the task-specific checks and all practical affected tests.
2. Run lint, typecheck, and build when those commands exist and the task
   affects them.
3. Change the task status to `COMPLETE` only when every DoD item is satisfied.
4. Recalculate dependency states and mark any newly unblocked `NOT READY`
   tasks as `READY`.
5. Add completion evidence to the progress table:
   - Date
   - Important files
   - Commands and results
   - Decisions made
   - Known follow-up work
6. If blocked, set the status to `BLOCKED` and record the precise blocker. Do
   not mark partially implemented work complete.
7. End with a concise handoff. Do not start another task in the same session.

### Status values

- `BLOCKED` — cannot safely proceed without a decision or external change
- `NOT READY` — dependencies are incomplete
- `READY` — dependencies are complete and work may start
- `IN PROGRESS` — current active task
- `COMPLETE` — all task DoD requirements are verified
- `DEFERRED` — intentionally removed from the current release

Only one task should be `IN PROGRESS` at a time.

---

## 3. Global Definition of Done

Every implementation task must meet these requirements unless the task says
otherwise:

- The requested behavior works through the intended user-facing or internal
  path.
- Inputs are validated and failure states are handled.
- Loading, empty, error, and permission states are handled where applicable.
- Automated tests cover the important success and failure paths.
- Existing affected tests pass.
- Formatting, lint, typecheck, and build pass when configured.
- Accessibility basics are present: semantic HTML, labels, keyboard access,
  focus behavior, and useful error text.
- No secrets, private verification data, or sensitive document contents appear
  in source control, logs, analytics, URLs, or public responses.
- Public claims show their scope and provenance.
- Missing information is not described as proof that no issue exists.
- Documentation and example environment files are updated when setup or
  behavior changes.
- No unrelated refactor or feature is bundled into the task.
- `tasks.md` is updated with status and completion evidence.

---

## 4. Release guardrails

These rules apply across every task:

- The product is a due-diligence report, not a blacklist.
- Avoid labels such as "worst," "slumlord," "criminal," "scammer," "safe,"
  "unsafe," "legal," or "illegal."
- Do not launch with one opaque risk or safety score.
- Keep evidence summary and data confidence separate.
- Preserve unit, building, owner, manager, portfolio, and neighborhood scope.
- A blank field means unknown or unavailable unless the source explicitly says
  otherwise.
- Do not publish context-free ratings of a landlord or manager.
- A public management rating must be attached to a verified tenancy, property,
  approximate tenancy period, and entity relationship.
- Entity matches based on shared names or addresses are possible matches until
  reviewed.
- Do not expose exact reviewer identity or verification method publicly.
- Verification documents are private, short-lived, access-controlled, and
  excluded from analytics.
- Do not ingest or republish a real source until access terms and permitted
  fields have been documented.
- Corrections must leave an audit trail for material changes.

---

## 5. Build sequence

| ID  | Task                                                      | Depends on              | Status   |
| --- | --------------------------------------------------------- | ----------------------- | -------- |
| T00 | Lock initial product and engineering decisions            | None                    | COMPLETE |
| T01 | Bootstrap the monorepo and local platform                 | T00                     | COMPLETE |
| T02 | Build the fictional static report prototype               | T01                     | COMPLETE |
| T03 | Incorporate prototype usability findings                  | T02                     | BLOCKED  |
| T04 | Implement core property and unit data model               | T03                     | COMPLETE |
| T05 | Implement seeded property APIs                            | T04                     | COMPLETE |
| T06 | Implement address search and autocomplete                 | T05                     | COMPLETE |
| T07 | Implement the property report shell and decision brief    | T05, T06                | COMPLETE |
| T08 | Implement the no-result and research-request flow         | T06                     | COMPLETE |
| T09 | Audit Berkeley data sources and republication constraints | T00                     | COMPLETE |
| T10 | Build the ingestion and provenance framework              | T04, T09                | COMPLETE |
| T11 | Implement official records end to end                     | T07, T10                | COMPLETE |
| T12 | Implement rent-regulation information end to end          | T07, T10                | COMPLETE |
| T13 | Implement source coverage, freshness, and change history  | T11, T12                | COMPLETE |
| T14 | Implement owner and management relationships              | T04, T10                | COMPLETE |
| T15 | Implement organization search and public profiles         | T14                     | COMPLETE |
| T16 | Implement authentication and user foundations             | T01                     | COMPLETE |
| T17 | Implement structured tenant-experience submission         | T07, T16                | COMPLETE |
| T18 | Implement private tenancy verification                    | T17                     | COMPLETE |
| T19 | Implement moderation and public verified reviews          | T18                     | COMPLETE |
| T20 | Implement verified management ratings                     | T15, T19                | COMPLETE |
| T21 | Implement corrections, disputes, and audit history        | T13, T15, T19           | COMPLETE |
| T22 | Implement questions, resources, and mobile tour mode      | T11, T12, T15           | COMPLETE |
| T23 | Implement save, compare, and share                        | T13, T16, T20           | COMPLETE |
| T24 | Implement evidence summaries and data confidence          | T13, T20, T21           | COMPLETE |
| T25 | Complete security, privacy, and abuse hardening           | T18, T21, T24           | COMPLETE |
| T26 | Complete accessibility, performance, and observability    | T23, T24, T25           | COMPLETE |
| T27 | Validate and implement paid decision reports              | T23, T24, T25, T26      | BLOCKED  |
| T28 | Prepare and validate the pilot release                    | T22, T23, T24, T26, T27 | BLOCKED  |

`T09` can be worked on after `T00` while early UI tasks are underway, but only
one task should be active in this repository at a time unless the user
explicitly coordinates parallel work.

---

## 6. Task specifications and prompts

### T00 — Lock initial product and engineering decisions

**Goal:** Convert unresolved choices that would change architecture or trust
behavior into short decision records before code is generated.

**Scope:**

- Confirm property-first navigation with a unit selector.
- Confirm label-based evidence summaries for MVP; no single numeric public
  score.
- Set initial entity-match states: confirmed, source-reported, possible,
  rejected.
- Draft decisions for verification evidence, document retention, owner
  responses, source freshness, and high-risk review claims.
- Create `docs/decisions/` with numbered ADR-style Markdown records.
- Record decisions that still require legal or domain review as provisional.

**Out of scope:** Application code, detailed UI, source ingestion, final legal
advice, and choosing real production vendors.

**Definition of Done:**

- Each decision from `inspirations.md`'s "Decisions to settle before
  implementation" has an accepted or provisional record.
- Each record states context, decision, consequences, owner, review trigger,
  and status.
- No provisional decision is presented as legal approval.
- Repository-wide terms for provenance, confidence, and scope are documented.

**Copy/paste prompt:**

> Implement Task T00 from `tasks.md`. Read the full product spec and
> inspirations file first. Create concise decision records for the initial
> product, trust, privacy, freshness, and architecture choices listed in T00.
> Clearly mark decisions that require legal or data-source confirmation as
> provisional. Do not scaffold application code. Verify every T00 DoD item,
> update only T00's status and evidence in `tasks.md`, and stop.

---

### T01 — Bootstrap the monorepo and local platform

**Goal:** Establish a reproducible project foundation without implementing
product features.

**Scope:**

- pnpm workspace and Turborepo
- `apps/web`: Next.js, TypeScript, App Router, Tailwind, shadcn/ui foundation
- `apps/api`: NestJS and TypeScript
- `packages/db`: Prisma foundation
- `packages/types`, `packages/ui`, and `packages/config`
- `scripts/ingestion` Python workspace
- PostgreSQL with PostGIS through Docker Compose
- Environment validation and `.env.example`
- ESLint, formatting, strict TypeScript, test runners, and GitHub Actions
- Root README with exact local commands

**Out of scope:** Product schema, authentication, real data, report features,
and production deployment.

**Definition of Done:**

- A new developer can install, start dependencies, run web and API apps, and
  execute checks using documented commands.
- Web and API expose simple health pages or endpoints.
- Database connectivity is verified without product tables.
- CI runs formatting check, lint, typecheck, test, and build.
- No real credentials or machine-specific paths are committed.

**Copy/paste prompt:**

> Implement Task T01 from `tasks.md` and only that task. Bootstrap the
> documented pnpm/Turborepo, Next.js, NestJS, Prisma, PostGIS, shared-package,
> Python-ingestion, test, and CI foundation. Do not add product features or
> product tables. Prove the documented setup and checks work, update T01's
> status/evidence in `tasks.md`, record any discovered work in the backlog, and
> stop.

---

### T02 — Build the fictional static report prototype

**Goal:** Validate information architecture and claim separation before
database-driven development.

**Scope:**

- Homepage with mobile-first address-search presentation
- One fictional property report with two units
- Decision brief: known, unclear, questions to ask, and verification links
- Rent coverage that differs between the two units
- Active, resolved, and unknown-status fictional official records
- Two fictional verified tenant experiences from different periods
- Fictional manager linked to three properties
- Possible ownership relationship with visible confidence
- Source-coverage panel
- Correction-under-review state
- Mobile tour checklist
- Reusable provenance, confidence, scope, freshness, and status components

**Out of scope:** Backend, database, functional uploads, real public data,
authentication, and scoring.

**Definition of Done:**

- The entire prototype is conspicuously labeled fictional demo data.
- Official records, tenant reports, owner responses, calculations, and possible
  matches cannot be confused visually.
- Unit switching changes only unit-scoped facts.
- Mobile and desktop layouts are usable.
- Keyboard navigation and accessible names work.
- Component tests cover the critical state labels and unit switch.

**Copy/paste prompt:**

> Implement Task T02 from `tasks.md`. Build the fictional, static, responsive
> prototype described there using the established web app and shared UI. Focus
> on decision clarity and provenance separation. Use no real property claims,
> backend calls, auth, uploads, or scoring. Test the important states, verify
> every T02 DoD item, update T02's evidence/status, and stop.

---

### T03 — Incorporate prototype usability findings

**Goal:** Test whether students interpret the report correctly before its UI
becomes coupled to APIs and schema.

**Scope:**

- Create a short moderated test script for five to ten Berkeley renters.
- Test comprehension of source type, scope, status, confidence, and missing
  data.
- Test whether users can identify the next questions to ask.
- Record anonymized findings without collecting sensitive housing details.
- Revise the static prototype only for repeated or high-impact findings.
- Write a short findings and changes report.

**Out of scope:** Recruiting users on the assistant's behalf, production
analytics, database integration, and unrelated redesign.

**Definition of Done:**

- Test script and result template exist.
- Findings from actual sessions are recorded, or the task is explicitly
  blocked awaiting user-supplied sessions.
- Each prototype change maps to a finding.
- Unresolved findings are logged as backlog items.

**Copy/paste prompt:**

> Implement Task T03 from `tasks.md`. Prepare the usability test materials
> first. If completed session notes are available, synthesize them and make
> only evidence-backed prototype changes. If no real session results are
> available, do not invent them: finish the materials, mark T03 blocked with
> the exact user action needed, and stop. Update T03's status/evidence.

---

### T04 — Implement core property and unit data model

**Goal:** Create the durable property identity layer on which later evidence is
built.

**Scope:**

- Property, AddressAlias, and Unit models
- Normalized address and parcel identifiers
- Geographic fields suitable for PostGIS
- Property versus unit scope rules
- Created, updated, and source-review timestamps
- Migrations, factories, and fictional fixtures
- Shared API/domain types and validation

**Out of scope:** Search ranking, official records, organizations, reviews, and
real data ingestion.

**Definition of Done:**

- Schema enforces stable property identity and unit uniqueness.
- Address aliases cannot create ambiguous duplicate primary identities without
  an explicit resolution path.
- Migrations apply from an empty database and roll forward in CI.
- Model and constraint tests cover duplicates, units, and scope.
- All fixtures are labeled fictional.

**Copy/paste prompt:**

> Implement Task T04 from `tasks.md`. Add only the core Property,
> AddressAlias, and Unit domain/schema layer with migrations, shared types,
> validation, and fictional test factories. Preserve the property-versus-unit
> scope rules in the spec. Do not implement search or other product entities.
> Verify T04's DoD, update its status/evidence, and stop.

---

### T05 — Implement seeded property APIs

**Goal:** Serve fictional property data through stable, validated public APIs.

**Scope:**

- Seed at least five varied fictional Berkeley properties
- `GET /api/properties/:propertyId`
- Basic exact property lookup/search needed for the next task
- Unit collection and explicit scoped fields
- Not-found and validation responses
- OpenAPI or equivalent API contract documentation

**Out of scope:** Fuzzy search, autocomplete UI, official records, real
addresses presented as factual records, and authentication.

**Definition of Done:**

- API responses follow shared types and exclude internal/raw fields.
- Exact lookup, unit data, invalid ID, and not-found tests pass.
- Seed command is repeatable and idempotent.
- Fictional/demo status is present in API responses and UI consumers.

**Copy/paste prompt:**

> Implement Task T05 from `tasks.md`. Create the repeatable fictional property
> seed and the validated public property-detail/basic-search API needed by
> T06. Keep the contract unit-aware and clearly marked as demo data. Add
> integration tests and API documentation. Do not implement fuzzy search or
> later report domains. Verify, update T05, and stop.

---

### T06 — Implement address search and autocomplete

**Goal:** Deliver the primary address-first path from homepage to property.

**Scope:**

- Address normalization and aliases
- PostgreSQL trigram-based ranked matching
- Case, suffix, minor typo, and unit-number handling
- Debounced accessible autocomplete
- Loading, empty, error, close-match, and keyboard states
- Selection routing to the property report
- Privacy-preserving unmatched-search logging

**Out of scope:** Creating preliminary records and research requests; those
belong to T08.

**Definition of Done:**

- Tests cover exact address, `Avenue`/`Ave`, case, minor misspelling, unit
  search, ambiguous result, and no result.
- Search results explain the matched address and unit where relevant.
- Keyboard and screen-reader behavior is verified.
- Unmatched logs contain no user identity.

**Copy/paste prompt:**

> Implement Task T06 from `tasks.md`. Build fuzzy address normalization,
> ranked API search, and the accessible debounced autocomplete through
> navigation. Include every required loading/error/empty/keyboard state and
> the specified search test matrix. Do not implement the no-result research
> workflow. Verify T06, update its status/evidence, and stop.

---

### T07 — Implement the property report shell and decision brief

**Goal:** Connect the validated report design to property APIs while preserving
empty-domain states for later evidence tasks.

**Scope:**

- Data-driven `/property/[propertyId]`
- Address header and unit selector
- Decision brief with known, unclear, ask next, and verify
- Empty shells for rent, records, reviews, management, and coverage
- Freshness and demo-data treatment
- Public source/scope/provenance components from T02
- Not-found and API-error states

**Out of scope:** Implementing official records, rent data, reviews,
organizations, or scoring.

**Definition of Done:**

- Property and unit facts load from the API.
- Missing sections say unavailable/not yet checked rather than "no issues."
- Unit switching cannot leak facts between units.
- Responsive, accessibility, error, and integration tests pass.

**Copy/paste prompt:**

> Implement Task T07 from `tasks.md`. Replace the static report's property
> facts with the API-backed report shell and decision brief. Preserve the
> validated design and explicit empty states, but do not invent or implement
> later evidence domains. Test property loading, unit scope, missing data,
> not-found, and API failure. Update T07 and stop.

---

### T08 — Implement the no-result and research-request flow

**Goal:** Make an unmatched address useful while improving future coverage.

**Scope:**

- Close matches and address confirmation
- Anonymous research request
- Universal before-you-sign checklist
- Links to official lookup resources
- Privacy-preserving request storage and abuse controls
- Admin-readable request queue foundation

**Out of scope:** Automatically publishing a property, external research, and
real-time parcel ingestion.

**Definition of Done:**

- No-result users can submit a normalized address without an account.
- Duplicate requests are safely consolidated.
- The flow never implies that a property has a clean history.
- Rate limiting and validation exist.
- Tests cover duplicate, invalid, successful, and throttled requests.

**Copy/paste prompt:**

> Implement Task T08 from `tasks.md`. Add the complete no-result experience,
> anonymous deduplicated research requests, official-resource links, universal
> checklist, validation, and abuse controls. Do not auto-publish new
> properties or research external sources. Verify T08, update its
> status/evidence, and stop.

---

### T09 — Audit Berkeley data sources and republication constraints

**Goal:** Determine what real data may be accessed, stored, refreshed, and
shown before writing source-specific ingestion code.

**Scope:**

- Rent Board unit lookup and reports
- Berkeley open data, permits, housing inspections, fire-related records where
  relevant
- Alameda County parcel information
- California business records
- Official organization websites
- For each source: owner, URL, access method, authentication, terms, fields,
  scope, refresh expectation, corrections path, rate limits, retention,
  republication notes, and unresolved questions
- Produce `docs/data-sources.md`

**Out of scope:** Scraping, bulk downloads, production ingestion, or treating a
research note as legal approval.

**Definition of Done:**

- Every candidate source has a documented status: approved for prototype,
  needs permission/review, unsuitable, or unknown.
- Primary/official source documentation supports the findings.
- No source with unresolved access terms is approved for automated ingestion.
- Recommended first source is justified by usefulness, reliability, and risk.

**Copy/paste prompt:**

> Implement research Task T09 from `tasks.md`. Use current official/primary
> sources and document access, terms, fields, freshness, corrections, and
> republication constraints in `docs/data-sources.md`. Do not scrape, ingest,
> or claim legal approval. Mark uncertainty explicitly and recommend the
> safest useful first integration. Update T09's status/evidence and stop.

---

### T10 — Build the ingestion and provenance framework

**Goal:** Create reusable, auditable ingestion infrastructure before adding a
real source.

**Scope:**

- DataSource and IngestionRun models
- Raw-source metadata strategy
- Python importer interface and source adapter contract
- Idempotency, retries, dry-run, structured errors, and metrics
- Parser versioning and retrieval timestamps
- Fixture-based example adapter using fictional data
- Internal job authentication boundary

**Out of scope:** A real source adapter, public official-record UI, entity
resolution, and scoring.

**Definition of Done:**

- Re-running a fictional import creates no duplicates.
- Partial failure is recorded without corrupting successful records.
- Every imported value can retain source and retrieval metadata.
- Dry-run produces a useful change summary without database mutation.
- Tests cover repeat import, update, malformed row, and partial failure.

**Copy/paste prompt:**

> Implement Task T10 from `tasks.md`. Build the generic provenance-aware
> ingestion framework with DataSource/IngestionRun persistence, a versioned
> Python adapter contract, idempotency, dry-run, retries, error accounting, and
> a fictional fixture adapter. Do not connect a real source. Verify the
> required failure and rerun behavior, update T10, and stop.

---

### T11 — Implement official records end to end

**Goal:** Store and display sourced official history without overstating record
status.

**Scope:**

- OfficialRecord schema and shared contracts
- Status: active, resolved, unknown
- Severity: informational, low, medium, high, unknown
- Source URL, external ID, opened/resolved/retrieved dates, scope, and raw
  reference
- Fictional importer fixture and API
- Active/resolved/unknown grouping and chronological timeline
- Plain-language source and freshness treatment

**Out of scope:** Real-source ingestion and combined scoring.

**Definition of Done:**

- Unknown is never silently converted to active.
- Every record displays source, retrieval date, scope, and status.
- Resolved records remain visible historically.
- Idempotency and API/UI tests cover all statuses and missing dates.
- Demo records are clearly fictional.

**Copy/paste prompt:**

> Implement Task T11 from `tasks.md`. Add the full fictional official-record
> vertical slice: schema, contracts, importer fixture, API, report grouping,
> timeline, source links, freshness, and tests. Preserve active/resolved/unknown
> exactly and never infer status. Use no real claims or combined score. Update
> T11 and stop.

---

### T12 — Implement rent-regulation information end to end

**Goal:** Represent and explain unit-level Berkeley rent information without
making legal conclusions.

**Scope:**

- RentRecord model and API
- Fully covered, partially covered, exempt/other where supported, and unknown
- Reported initial/current rent, apparent ceiling, tenancy date, source, and
  retrieval date
- Unit-scoped report UI
- Required disclaimer and official verification link
- Fictional fixture adapter

**Out of scope:** Real Rent Board automation, determining legal rent, and lease
analysis.

**Definition of Done:**

- Blank, unavailable, not applicable, and unknown remain distinct.
- Two units at one property can show different coverage and fields.
- UI states what the source says, may mean, does not prove, and where to verify.
- Money/date validation and API/UI tests pass.

**Copy/paste prompt:**

> Implement Task T12 from `tasks.md`. Add the fictional, unit-scoped
> rent-regulation vertical slice with schema, API, report UI, source/freshness
> metadata, required disclaimer, official verification link, and tests. Do not
> infer legality or convert blanks to negative findings. Update T12 and stop.

---

### T13 — Implement source coverage, freshness, and change history

**Goal:** Show what was checked and what changed, not merely current values.

**Scope:**

- Per-property/unit source-coverage records
- States: found, no matching data, partial, unavailable, not checked, error
- Last checked, source freshness target, and stale indicator
- Snapshot/change events for material record updates
- Coverage panel and "since last update" presentation
- Stable `as of` timestamp support

**Out of scope:** Public share links, notifications, and summary scoring.

**Definition of Done:**

- "No matching data" is never rendered as "no issues."
- Staleness follows documented per-source targets.
- Changes preserve previous values and provenance.
- Tests cover stale, error, partial, removed, and corrected source data.

**Completion evidence (2026-07-23):**

- Added `ReportSnapshot`, `SourceCoverage`, and `EvidenceChangeEvent`
  persistence, database invariants, null-scope uniqueness, stable fictional
  fixtures, and idempotent seed coverage.
- Added shared coverage/change contracts and
  `GET /api/properties/:propertyId/source-coverage`; property responses use the
  stored snapshot `asOf` value and calculate staleness against each source's
  own threshold.
- Replaced the static coverage summary with property/unit scope, all six
  coverage states, per-source check/freshness detail, and durable
  before/after "Since last update" events. No-match, not-checked, error, and
  unavailable copy explicitly make no clean-property inference.
- API and report tests cover stable reruns, stale, partial, error, no match,
  not checked, unavailable, changed, corrected, and removed records with
  ingestion-run provenance.
- Verified with `pnpm db:migrate:status` and the full `pnpm check` pipeline
  (format, lint, strict typecheck, 84 TypeScript tests, 6 Python tests, and
  production builds).

**Copy/paste prompt:**

> Implement Task T13 from `tasks.md`. Add source-coverage state, per-source
> freshness, durable change history, stable `as of` data, and the report panel.
> Ensure no-match and not-checked states cannot imply a clean property. Test
> stale, partial, error, changed, and removed data. Update T13 and stop.

---

### T14 — Implement owner and management relationships

**Goal:** Model time-bound, sourced relationships among properties, people, and
organizations.

**Scope:**

- Organization, Person, PropertyRelationship, and OrganizationRelationship
- Roles including legal owner, mailing owner, LLC, parent company, manager,
  and leasing agent
- Validity period, source, match method, confidence, and review status
- Admin create/review/reject relationship endpoints and basic interface
- Fictional relationship graph

**Out of scope:** Automated real-world beneficial-owner conclusions, public
profile aggregates, and tenant ratings.

**Definition of Done:**

- Current and historical relationships are distinguishable.
- Confirmed, source-reported, possible, and rejected states follow T00.
- Possible matches never render as confirmed ownership.
- Relationship changes are audited.
- Graph, date-overlap, confidence, and permission tests pass.

**Completion evidence (2026-07-23):**

- Added fictional `Organization`, `Person`, `PropertyRelationship`,
  `OrganizationRelationship`, and `RelationshipAuditEvent` persistence with
  subject, confidence, date-range, graph-cycle, and audit-target constraints.
- Added shared create/review/public graph contracts. Public property and
  relationship endpoints preserve source, validity, confidence, match method,
  and current/historical state; rejected edges remain internal and possible
  edges always say they are not confirmed.
- Added token-protected internal create, queue, review, and reject endpoints
  for property and organization relationships plus the basic local
  `/admin/relationships` interface. Every state transition writes an audit
  event.
- Seeded only conspicuously fictional people, organizations, current and
  historical property links, a parent-company edge, a possible match, and a
  rejected internal candidate. No public aggregate, rating, real entity
  conclusion, or real-source connection was added.
- API/UI tests cover graph output, current versus historical dates,
  source-reported/possible/rejected handling, confidence and invalid date
  validation, authorization, audit transitions, public rejected-edge
  exclusion, and absence of ratings. The full `pnpm check` pipeline passes.

**Copy/paste prompt:**

> Implement Task T14 from `tasks.md`. Build the sourced, time-bound owner and
> management relationship graph plus a minimal admin review workflow using
> fictional entities. Preserve confidence and match method everywhere; never
> present a possible link as confirmed. Do not implement public aggregates or
> ratings. Verify T14 and stop.

---

### T15 — Implement organization search and public profiles

**Goal:** Let users find an owner or manager and understand its documented
Berkeley footprint.

**Scope:**

- `/organizations` search
- `/organization/[organizationId]`
- Aliases, role, associated properties, represented units, official-record
  summaries, relationship confidence, last reviewed date, and corrections link
- Portfolio counts normalized where appropriate
- Limited/unknown data states

**Out of scope:** Tenant rating aggregation, context-free reviews, and real
entity-resolution automation.

**Definition of Done:**

- Search handles aliases and distinguishes similarly named entities.
- Profile metrics link back to their underlying properties/records.
- Portfolio counts show time window, scope, and source coverage.
- Possible associations are visually separate from confirmed associations.
- Search, profile, empty-state, and ambiguity tests pass.

**Completion evidence (2026-07-23):**

- Added normalized organization names and reviewed aliases, PostgreSQL trigram
  search, exact-name/exact-alias ranking, and fictional fixtures that prove a
  shared alias can return distinct organizations without silently merging them.
- Added public search and profile APIs plus `/organizations` and
  `/organization/[organizationId]`. Profiles show roles, aliases, reviewed
  current and historical associations, represented units, normalized official
  record context, confidence, match method, provenance, freshness, coverage,
  corrections access, and links to underlying properties and records.
- Confirmed/source-reported associations alone contribute to portfolio totals;
  possible associations remain separately labeled and excluded. Limited and
  unknown coverage states are explicit, and no ratings were introduced.
- Eight organization API tests cover idempotent fixtures, ranking, shared-alias
  ambiguity, empty search, reviewed metrics, possible-association exclusion,
  limited data, validation, and not-found behavior. Web tests cover search,
  ambiguity, empty state, profile evidence links, correction access, limited
  data, and the absence of ratings. The full `pnpm check` pipeline passes.

**Copy/paste prompt:**

> Implement Task T15 from `tasks.md`. Add owner/management search and public
> profiles using the reviewed fictional relationship graph. Show aliases,
> roles, associated properties, normalized record context, confidence,
> provenance, freshness, and correction access. Do not add ratings yet. Verify
> ambiguity and possible-match behavior, update T15, and stop.

---

### T16 — Implement authentication and user foundations

**Goal:** Add the minimum secure identity layer required for private user and
moderation features.

**Scope:**

- Authentication provider abstraction and local development flow
- User and UserProfile
- Roles: user, moderator, administrator
- Session handling, protected routes, and authorization helpers
- Anonymous public browsing
- Account deletion/export foundations

**Out of scope:** Review forms, uploads, social profiles, and public reviewer
identity.

**Definition of Done:**

- Public reports require no account.
- Protected/API routes enforce server-side authorization.
- Role escalation cannot be performed by a regular user.
- Session, logout, unauthorized, forbidden, and account lifecycle tests pass.
- Logs do not expose tokens or sensitive profile fields.

**Completion evidence (2026-07-23):**

- Added a provider boundary with a deliberately local-only development
  provider, strict normalized registration/login contracts, scrypt password
  credentials, generic authentication failures, and no role-bearing public
  registration input.
- Added User, UserProfile, AuthenticationIdentity, UserSession, and
  AccountAuditEvent persistence with database constraints. Sessions use random
  opaque tokens, persist only SHA-256 token hashes, expire and revoke
  server-side, and use HttpOnly, SameSite=Strict cookies with production Secure
  enforcement.
- Added session authentication and server-side role guards for user,
  moderator, and administrator routes. Property and organization research
  remains anonymous; regular users cannot grant roles, while administrator
  role changes are audited.
- Added private profile update, account export, logout, and deletion. Export
  omits credential and session hashes; deletion removes identities and the
  private profile, revokes sessions, and tombstones the account identifier.
  No review, upload, social-profile, or public reviewer-identity feature was
  introduced.
- Eight authentication API tests cover anonymous public access, unauthorized
  and forbidden responses, strict registration, role-injection rejection,
  credential and cookie handling, duplicate normalized email, generic login
  failure, logout/revocation, administrator-only role changes, profile
  validation, export, expiry, and deletion. Source audit confirms auth code has
  no logging calls. The full `pnpm check` pipeline passes.

**Copy/paste prompt:**

> Implement Task T16 from `tasks.md`. Add the minimal secure authentication,
> user/profile, role, session, protected-route, and authorization foundation
> while keeping all public research account-free. Do not add reviews or
> uploads. Test unauthorized/forbidden/session/account cases, update T16, and
> stop.

---

### T17 — Implement structured tenant-experience submission

**Goal:** Collect useful, scoped tenant experience without immediately
publishing unmoderated allegations.

**Scope:**

- Review and ReviewDetail models
- Multi-step authenticated submission/edit flow
- Unit, building, and management scopes
- Structured condition, financial, lease, student-living, and event questions
- Approximate tenancy period, rent range, current/former tenant, and metadata
- Draft and submitted states
- Relevant manager selection when relationships overlap

**Out of scope:** Verification uploads, publication, aggregate ratings, and
owner responses.

**Definition of Done:**

- A submitted review is private and pending verification/moderation.
- Context-free organization ratings are impossible through UI and API.
- Scope and tenancy period are required and validated.
- Draft recovery and validation errors work without data loss.
- Tests cover each scope, invalid relationship, draft, submit, and edit rules.

**Completion evidence (2026-07-23):**

- Added Review and ReviewDetail persistence with database-enforced target,
  tenancy-period, rent-range, revision, submission-state, and event-context
  invariants. The model contains no rating, publication, aggregate, upload, or
  owner-response field.
- Added strict private APIs for create, list, recover, edit, and submit.
  Optimistic revisions reject stale saves; submitted records are immutable and
  remain `PENDING_VERIFICATION`. Owner-filtered not-found responses prevent
  another user from discovering a review.
- Unit scope requires a property unit, building scope forbids unit/entity
  targets, and management scope requires an exact reviewed organization/role
  relationship overlapping the approximate tenancy. Possible or rejected
  relationships cannot provide context.
- Added an authenticated three-step flow and account draft list at
  `/reviews/new` and `/reviews/[reviewId]/edit`. It saves context and structured
  events independently, preserves form state after validation/API errors,
  exposes a recovery link, and labels submission as private and unpublished.
- Contract, API, and UI tests cover all three scopes, approximate tenancy,
  current/former rules, invalid units/relationships, structured event
  conditions, draft recovery, stale writes, submit rules, immutable submitted
  data, authorization, validation without data loss, and the absence of
  ratings/publication. The full `pnpm check` pipeline passes.

**Copy/paste prompt:**

> Implement Task T17 from `tasks.md`. Build the private structured
> tenant-experience schema and multi-step draft/submission flow with explicit
> unit/building/management scope and event-oriented questions. Require property
> and approximate tenancy context. Do not add uploads, publication, or
> aggregates. Verify T17, update its evidence/status, and stop.

---

### T18 — Implement private tenancy verification

**Goal:** Verify tenancy while minimizing retention and exposure of sensitive
documents.

**Scope:**

- TenancyVerification model
- Accepted proof types from T00
- Private object-storage abstraction
- Direct/signed upload flow, file validation, size/type limits, malware-scan
  state, and redaction instructions
- Strict reviewer/moderator access
- Automatic deletion and retention metadata
- Audit access without logging document content

**Out of scope:** Public document display, automated document extraction, and
moderation decisions.

**Definition of Done:**

- Verification documents are never served from a public URL.
- Unauthorized users cannot enumerate, access, or infer documents.
- Rejected type/size/malware states are handled.
- Deletion job is idempotent and tested.
- Logs, analytics, and error responses contain no document contents or signed
  URLs.

**Completion evidence (2026-07-23):**

- Added TenancyVerification, one-time VerificationUploadGrant, and
  content-free VerificationAccessEvent persistence for ADR 0004's provisional
  proof types. Upload tokens are random, short-lived, single-use, and stored
  only as SHA-256 hashes.
- Added a private object-storage interface with an AES-256-GCM encrypted,
  process-local development adapter. Environment validation forbids that
  adapter in production, so no unreviewed storage vendor or production
  approval is implied.
- The authenticated upload flow enforces a 5 MiB limit, PDF/JPEG/PNG allowlist,
  strict base64, declared/actual byte equality, and magic-byte matching.
  Evidence remains inaccessible while scanning; clean evidence is available
  only through an audited private action to its owner or a
  moderator/administrator, while malware rejection deletes it immediately.
- Unauthorized and unknown verification IDs return the same shape. Queue and
  account-export payloads exclude contents, filenames, storage keys, content
  hashes, grant tokens, signed URLs, and reviewer identity. Source audit finds
  no logging calls in review/verification code.
- Added redaction guidance, private upload UI, scan states, server-side role
  guards, audited metadata/content access, account-deletion cleanup, and an
  hourly idempotent retention scheduler with an administrator trigger.
  Database constraints enforce the provisional 30-day post-decision and
  90-day post-upload ceilings plus explicit extension metadata.
- Deletion removes the object, upload grants, storage key, content type, byte
  size, upload timestamp, and content hash. Eleven API security/retention tests
  cover type/size/signature rejection, one-time grants, scan gating, identical
  anti-enumeration errors, role authorization, audit minimization, malware
  deletion, retention ceilings, idempotent reruns, safe export, and account
  deletion. Twelve migrations are current, and the full `pnpm check` pipeline
  passes.

**Copy/paste prompt:**

> Implement Task T18 from `tasks.md`. Add privacy-minimizing tenancy
> verification with private storage, safe upload validation, scan state,
> redaction guidance, strict authorization, auditable access, and automatic
> deletion per T00. Do not expose or parse documents publicly. Run security and
> retention tests, update T18, and stop.

---

### T19 — Implement moderation and public verified reviews

**Goal:** Publish only verified, policy-compliant tenant experiences with
privacy protection.

**Scope:**

- Moderator verification/review queue
- Approve, request changes, reject, redact, and escalate
- Serious-claim handling from T00
- Anonymous public display name
- Approximate public dates and optional hidden unit
- Public review API and report UI
- Review reporting

**Out of scope:** Owner responses/disputes and aggregate organization ratings.

**Definition of Done:**

- A review cannot publish without accepted tenancy verification and moderation.
- Public payloads exclude identity, verification method, documents, exact
  private dates, and hidden unit.
- Every moderation action is auditable.
- Tests cover PII redaction, unsupported accusation, approval, rejection,
  reporting, and authorization.

**Completion evidence (2026-07-23):**

- Added separate tenancy-verification decisions and review-moderation states,
  a restricted moderator queue, serious-claim/PII flags, senior escalation,
  approve/redact/change/reject/remove actions, and immutable action history.
- Publication is a distinct privacy-minimized snapshot. Database and service
  gates require an accepted tenancy verification plus a published moderation
  state. Public payloads contain a pseudonym and year-only tenancy period, omit
  account/document/verification details and exact dates, and honor the
  reviewer’s hidden-unit choice.
- Added anonymous public property/organization review APIs and UI, explicit
  empty/error states, claim-status language, and private review reporting.
  Verification is labeled as tenancy verification rather than validation of
  every allegation.
- Integration tests cover role authorization, both publication gates, PII
  redaction, unsupported serious accusations, senior escalation, approval,
  rejection, reporting, removal, hidden units, date coarsening, payload
  privacy, and audit history. UI tests cover public rendering, empty states,
  and reporting.
- ADR 0008 remains provisional and production launch still requires its legal
  and Trust Operations review. See
  `docs/moderated-reviews-and-ratings.md`.

**Copy/paste prompt:**

> Implement Task T19 from `tasks.md`. Build the moderator workflow and
> privacy-preserving public verified-review API/UI. Enforce accepted
> verification plus moderation before publication, serious-claim escalation,
> redaction, anonymous display, reporting, and audit history. Do not add owner
> responses or rating aggregates. Verify T19 and stop.

---

### T20 — Implement verified management ratings

**Goal:** Provide useful owner/manager rating summaries without allowing
unscoped or low-context reputation scores.

**Scope:**

- Management dimensions from the product spec
- Aggregate only published, verified, relationship-valid tenant experiences
- Property and tenancy-period linkage
- Minimum sample rule from T00
- Count, property coverage, date range, distribution, recency, and
  limited-data state
- Organization profile breakdown and underlying-review access

**Out of scope:** One opaque score, unverified ratings, paid placement, and
ranking landlords from best to worst.

**Definition of Done:**

- Invalid or uncertain entity-period relationships are excluded or held for
  review.
- Aggregate output is reproducible from eligible reviews.
- Small samples do not produce a misleading average.
- Distribution and context appear beside any average.
- Tests cover eligibility, relationship dates, recency, sample threshold,
  edits, removal, and multiple properties.

**Completion evidence (2026-07-23):**

- Added all eight product-spec management dimensions with 1–5 validation and a
  database trigger forbidding ratings without management, organization, role,
  property, and tenancy context. Building/unit experiences cannot carry
  organization ratings.
- Aggregates use only published, unremoved reviews with accepted verification
  and a `CONFIRMED`, role-matching organization/property relationship that
  overlaps the approximate tenancy. Source-reported, possible, rejected,
  expired, and non-overlapping relationships are excluded.
- Organization output/UI shows each dimension separately with count,
  represented-property coverage, tenancy date range, publication recency,
  1–5 distribution, explicit relationship exclusions, methodology, and
  underlying public reviews. No ranking or combined organization score exists.
- T00 did not actually choose the numeric minimum referenced by T20. A
  documented provisional, configurable default of three is used; averages and
  aggregate distributions are suppressed below it while limited-data context
  remains visible.
- API tests prove eligibility, relationship-period changes, the threshold,
  reproducible dimensions/distributions, removal recalculation, recency, and
  multiple-property coverage. UI tests prove suppression and contextual
  display. See `docs/moderated-reviews-and-ratings.md`.

**Copy/paste prompt:**

> Implement Task T20 from `tasks.md`. Add verified, tenancy- and
> property-linked management rating dimensions and transparent organization
> aggregates. Enforce the entity relationship period and minimum sample rule,
> show distribution/coverage/recency, and provide limited-data states. Never
> add context-free ratings, rankings, or one opaque score. Verify T20 and stop.

---

### T21 — Implement corrections, disputes, and audit history

**Goal:** Give tenants, owners, managers, and administrators a fair,
traceable way to challenge or update material information.

**Scope:**

- CorrectionRequest, OwnerResponse, and AuditLog
- Field-specific correction, resolution evidence, entity-link correction,
  review dispute, and profile claim
- Under-review labels
- Accept, partially accept, reject, and request-more-information outcomes
- Owner/manager response policy from T00
- Public material-change history without sensitive evidence

**Out of scope:** Legal adjudication and automatic deletion based on a
complainant's disagreement.

**Definition of Done:**

- High-impact data is never silently rewritten.
- Disputes do not expose reviewer identity or verification details.
- Resolution proof remains private.
- Authorization and conflict-of-interest rules are enforced.
- Tests cover every request type, outcome, visibility state, and audit event.

**Completion evidence (2026-07-23):**

- Added exact-target correction requests for field corrections, resolution
  evidence, entity links, review disputes, and profile claims, with private
  evidence, submitter supplements, administrator review, request-more-info,
  accepted/partial/rejected outcomes, and conflict-of-interest checks.
- Source-backed facts are never rewritten by a correction decision. Accepted
  changes create a public, append-only material-change overlay; reviewed entity
  links also create relationship and audit events. Database triggers make
  resolutions, evidence-access events, moderation events, and audit logs
  append-only.
- Public property, organization, and review payloads expose only under-review
  state, nonsensitive material-change history, and approved owner responses.
  Evidence content/storage metadata, submitter and reviewer identity, and
  tenancy-verification details remain private.
- Verified organization claims gate profile claims and owner responses.
  Responses use the shared review-safety checks, conflict rules, moderation,
  redaction, removal, one-response-per-review constraints, and reviewer
  notices; they never modify the review or its rating.
- Seven API integration tests cover every request type and decision outcome,
  private evidence access, visibility, conflicts, append-only enforcement,
  reviewer privacy, claim verification, owner-response moderation, and public
  history. Component tests cover the correction form, labels, history, and
  response presentation. See `docs/corrections-and-guidance.md`.

**Copy/paste prompt:**

> Implement Task T21 from `tasks.md`. Build the complete, auditable correction,
> resolution-evidence, entity-link, review-dispute, profile-claim, and
> owner-response workflow defined by T00. Protect private evidence and reviewer
> identity, show under-review/material-change states, and never silently rewrite
> high-impact data. Verify T21 and stop.

---

### T22 — Implement questions, resources, and mobile tour mode

**Goal:** Turn report evidence into safe, practical next steps.

**Scope:**

- Deterministic before-you-sign question rules
- Questions tied to underlying records, rent fields, management, or missing data
- Centrally managed tenant-resource directory
- Mobile tour checklist
- Private tour notes
- Plain-language "what it says / may mean / does not prove / verify" pattern

**Out of scope:** AI legal conclusions, automatic public posting of notes, and
lease analysis.

**Definition of Done:**

- Every generated question cites its trigger.
- Questions are framed as investigation prompts, not legal conclusions.
- Emergency and official resources are distinguishable and maintainable.
- Private tour notes are never included in public/share payloads.
- Rule, content, accessibility, and privacy tests pass.

**Completion evidence (2026-07-23):**

- Added versioned deterministic question rules for active, resolved, and
  unknown official records; missing/non-full rent coverage and current-rent
  fields; missing confirmed management; and unavailable source coverage.
  Every result includes its precise field/record/source/value trigger.
- Each question follows the required plain-language structure: what the
  evidence says, what it may mean, what it does not prove, and how to verify.
  Rules produce investigation prompts and no legal conclusion.
- Added a centrally managed directory with distinct emergency/official/help
  labels, review timestamps, public links, and administrator create/update
  controls. Seed links were reviewed against current official organization
  pages; production owners must maintain their freshness.
- Added authenticated property/unit-scoped mobile tour checklists with seven
  accessible template items and private owner-only notes. Public report,
  correction, review, and share-safe contracts never query or serialize tour
  notes.
- Seven API integration tests exercise every question trigger, resource
  maintenance/labels, authorization, checklist isolation, and private-note
  exclusion. Web tests cover explanation content, trigger attribution,
  accessible controls, resources, and mobile checklist behavior. The complete
  repository check and production builds pass. See
  `docs/corrections-and-guidance.md`.

**Copy/paste prompt:**

> Implement Task T22 from `tasks.md`. Add deterministic evidence-linked
> before-you-sign questions, centrally managed tenant resources, the
> plain-language explanation pattern, and a mobile tour checklist with private
> notes. Do not provide legal conclusions or publish private notes. Verify each
> question's trigger and all T22 DoD items, update T22, and stop.

---

### T23 — Implement save, compare, and share

**Goal:** Support the real roommate/parent decision workflow during apartment
hunting.

**Scope:**

- SavedProperty and shortlist states
- Private asking rent, deadlines, listing URL, tour date, and notes
- Compare two or three properties
- Stable public report snapshot/share link with `as of` date
- Clear changed-since-snapshot notice
- Share-safe serialization

**Out of scope:** Alerts, public user profiles, and collaborative editing.

**Definition of Done:**

- Compare preserves scope, provenance, freshness, and data confidence.
- Private notes and deadlines never appear in public links.
- Shared snapshots do not silently change.
- Revocation and expiration behavior follow T00 or a new decision record.
- Save/compare/share authorization, privacy, snapshot, and change tests pass.

**Completion evidence (2026-07-24):**

- Added authenticated, exact building/unit-scoped saves with shortlist state
  and private asking rent, application deadline, listing URL, tour date, and
  notes. Account export includes the owner's private records, while account
  deletion removes them and invalidates owned shares.
- Comparison accepts exactly two or three distinct owned saves and preserves
  private hunt details, exact scope, provenance, source freshness, coverage,
  evidence summary, and data confidence for each property.
- Public links are 256-bit bearer tokens whose hashes alone are stored. They
  serialize a frozen public-only report snapshot with an `as of` date,
  expiration, and a current-public-content fingerprint used solely for the
  changed-since-snapshot notice. Private save fields never enter the share
  request or snapshot.
- ADR 0011 records a provisional 30-day default and 90-day maximum expiration,
  final owner revocation, deletion behavior, identical unavailable responses,
  token handling, and immutable snapshot semantics.
- Six API integration tests cover authorization, exact scope, compare limits,
  token privacy, stability, change detection, expiration, revocation,
  immutability, export, and deletion. Component tests cover private save versus
  share serialization. See `docs/save-share-and-evidence-methodology.md`.

**Copy/paste prompt:**

> Implement Task T23 from `tasks.md`. Add authenticated saves and private
> hunting details, two-to-three-property comparison, and revocable stable
> public report snapshots with `as of` dates and change notices. Preserve
> provenance and never expose private notes. Verify authorization, privacy, and
> snapshot stability, update T23, and stop.

---

### T24 — Implement evidence summaries and data confidence

**Goal:** Produce a transparent decision brief without collapsing unlike
evidence into one risk score.

**Scope:**

- Evidence-summary labels based on documented deterministic rules
- Independent data-confidence calculation
- Components, time window, sample size, source coverage, and version
- ScoreSnapshot or renamed summary snapshot model
- Public methodology page with worked fictional examples
- Recalculation and historical versioning

**Out of scope:** "Safety score," best/worst rankings, hidden formula, and
machine-learned legal conclusions.

**Definition of Done:**

- Evidence and confidence can move independently.
- Missing data lowers confidence rather than improving the evidence label.
- Every output is reproducible from displayed components.
- Rules are versioned and historical snapshots remain interpretable.
- Boundary, missing-source, stale-source, single-review, and recalculation tests
  pass.

**Completion evidence (2026-07-24):**

- Added immutable, versioned `EvidenceSummarySnapshot` persistence with rule
  version, `as of` date, canonical input fingerprint, visible component JSON,
  methodology, exact property/unit scope, and interpretable history.
- Rule version `2026-07-24.1` counts current official signals and distinct
  concern-bearing tenant reviews without treating multiple events in one
  review as independent signals. Missing or stale evidence never improves the
  label.
- Data confidence is a separate output built from visible source coverage,
  freshness, relationship certainty, and sample-size components. Evidence and
  confidence can move independently; no combined score, safety score, or rank
  is stored or displayed.
- Report, comparison, and shared-report UI show meanings, component counts,
  36-month official and 24-month tenant windows, sample sizes, source
  coverage/freshness, rule version, and methodology. The methodology page
  includes worked fictional boundary and missing-data examples.
- Four pure rule tests cover independence, a single review, stale inputs, and
  reproducibility. Six API integration tests additionally cover exact unit
  scope, identical-input reuse, recalculation history, and database
  immutability; component tests verify visible methodology and the absence of
  a score. See `docs/save-share-and-evidence-methodology.md`.

**Copy/paste prompt:**

> Implement Task T24 from `tasks.md`. Add separate, deterministic,
> versioned evidence-summary labels and data-confidence outputs with visible
> components, time windows, sample sizes, source coverage, methodology, and
> worked fictional examples. Never create a safety score or hidden combined
> rank. Prove reproducibility and missing-data behavior, update T24, and stop.

---

### T25 — Complete security, privacy, and abuse hardening

**Goal:** Audit and close cross-cutting risks before real users or records are
introduced.

**Scope:**

- Threat model and data-flow inventory
- Authorization audit
- Rate limiting and abuse detection
- CSRF, XSS, injection, SSRF, upload, and signed-URL review
- Secret handling and dependency audit
- Sensitive-log and analytics audit
- Retention/deletion/export verification
- Backup and restore expectations
- Security headers and production configuration

**Out of scope:** Claiming formal compliance or professional penetration-test
certification.

**Definition of Done:**

- High-risk findings are fixed or explicitly block release.
- Automated security regression tests cover critical authorization and data
  exposure boundaries.
- Retention and account deletion are exercised end to end.
- Threat model and remaining accepted risks are documented.

**Completion evidence (2026-07-24):**

- Added a documented threat model, data-flow and trust-boundary inventory,
  authorization matrix, sensitive-data review, production configuration
  checks, backup expectations, and explicit accepted-risk/release-block list
  in `docs/security-privacy-audit.md`. No certification or legal approval is
  claimed.
- Added exact-origin unsafe-request protection; category-based abuse limits;
  privacy-preserving request IDs, security headers, no-store handling, bounded
  proxy/body settings, and administrator-only aggregate operational metrics.
- Correction evidence now has a malware-scan gate, private access audit,
  immediate reject deletion, and constrained 30-day retention. Account export,
  deletion, scheduled retention, and verification/correction object cleanup
  are tested end to end.
- Regression tests cover cross-site writes, authorization, injection-shaped
  input, bearer-link probing, scan/access boundaries, sensitive metric
  exclusion, retention, export, deletion, readiness failure, and production
  environment validation.
- The frozen-lockfile/offline dependency review found no Git/URL production
  dependencies and only explicitly permitted build scripts. A current external
  advisory scan was not authorized in this environment, so no clean advisory
  result is claimed; an approved scan remains a release block.

**Copy/paste prompt:**

> Implement Task T25 from `tasks.md`. Perform the cross-cutting threat,
> authorization, upload, injection, secrets, logging, analytics, retention,
> deletion, dependency, and production-header audit described there. Fix
> in-scope findings, add regression tests, and document accepted risks without
> claiming formal certification. Update T25 and stop.

---

### T26 — Complete accessibility, performance, and observability

**Goal:** Make the core experience usable, fast, and operable under pilot
conditions.

**Scope:**

- WCAG-oriented keyboard, focus, contrast, labels, error, and screen-reader
  audit
- Mobile performance and bundle review
- API/database query and index review
- Structured non-sensitive logs, health checks, metrics, and error monitoring
- Privacy-safe product analytics from the spec
- Operational runbook for common failures

**Out of scope:** Collecting sensitive analytics or guaranteeing a compliance
certification.

**Definition of Done:**

- Critical flows work with keyboard and common screen-reader semantics.
- Agreed performance budgets are documented and met for seeded pilot data.
- Logs and analytics contain no sensitive review/verification content.
- Alerts and runbook cover API, database, ingestion, storage, and job failure.

**Completion evidence (2026-07-24):**

- Added skip navigation, semantic main targeting, keyboard-visible two-color
  focus treatment, 44px action targets, reduced-motion support, page
  descriptions, and automated layout/header regression coverage. Cal Berkeley
  theme contrast pairs measure from 7.28:1 to 17.81:1.
- Added enforceable production budgets of 360 KiB gzip browser JavaScript,
  20 KiB gzip CSS, and 250 KiB per public asset. The verified build measured
  361,398 bytes, 10,036 bytes, and 200,606 bytes respectively.
- Seeded p95 checks cover property detail, search, and readiness; hot-path index
  assertions cover search, reviews, sharing, evidence retention, source
  records, corrections, and unmatched requests.
- Added liveness and dependency-aware readiness endpoints; aggregate request,
  latency, error, abuse, ingestion, storage, and retention health; allowlisted
  product events; structured content-free logs; alert thresholds; and
  API/database/ingestion/storage/retention/abuse runbooks in
  `docs/pilot-operations.md`.
- Automated semantics and contrast checks pass. Manual VoiceOver/NVDA,
  keyboard-only full-flow, 200% zoom, and real-device performance validation
  remain T28 release work; no accessibility certification is claimed.

**Copy/paste prompt:**

> Implement Task T26 from `tasks.md`. Audit and improve accessibility,
> mobile/web performance, API/database behavior, privacy-safe observability,
> analytics, health checks, and operational documentation. Establish and
> verify explicit pilot budgets. Do not collect sensitive user or verification
> data. Update T26 and stop.

---

### T27 — Validate and implement paid decision reports

**Goal:** Validate willingness to pay and, only if supported, implement the
free-evidence/paid-decision-report model without compromising report trust.

**Scope:**

- Test the single-report and 30-day Housing Hunt Pass offers from the product
  spec with representative students
- Document evidence for the selected price and entitlements
- Paid-report eligibility based only on source coverage and component
  availability
- Free versus paid entitlement rules
- One-time Rental Decision Report
- Optional 30-day Housing Hunt Pass if validation supports it
- Stable downloadable/web snapshot, personalized decision brief, questions,
  cost worksheet, sharing, and monitoring entitlements
- Hosted payment-provider checkout and webhook handling
- Purchase, entitlement, refund/credit, receipt, and expiration records
- Sponsored report credits
- Pricing, refund, and disclosure pages
- Privacy-safe monetization analytics

**Out of scope:** Withholding public evidence, landlord advertising, paid
placement, paid trust badges, recurring auto-renewal, personalized pricing,
selling user data, and lease-review monetization.

**Definition of Done:**

- Actual research or purchase/reservation evidence supports implementation; if
  not, payment code is not added and the task is blocked or deferred with
  findings.
- Free reports retain every public record, source link, verified review,
  correction path, confidence indicator, and tenant resource.
- Paid-report eligibility is independent of whether evidence is positive or
  negative.
- Ineligible/insufficient reports cannot be purchased, or are automatically
  refunded according to the documented policy.
- Checkout shows exact deliverables, one-time price, monitoring period, data
  limitations, and refund terms.
- Payment card data never enters application storage or logs.
- Webhooks are authenticated, replay-safe, idempotent, and tested.
- Purchases cannot influence evidence, moderation, search order, ratings, or
  corrections.
- Sponsored credits reveal no searched address to a sponsor without explicit
  user consent.
- Tests cover purchase, failed payment, duplicate webhook, refund, report
  eligibility, entitlement expiry, snapshot access, deletion of private notes,
  and authorization.

**Blocking evidence and preparation (2026-07-24):**

- Repository and research-material review found zero completed monetization
  interviews, offer-comparison sessions, refundable reservations, purchases,
  or accepted price/entitlement decisions. The `$9` single report and `$24`
  pass remain hypotheses, so payment code was deliberately not added.
- `docs/monetization-validation.md` preregisters the free and paid mock offers,
  representative 10–20 participant plan, privacy-minimized session protocol,
  `$7/$9/$12` and `$19/$24/$29` price-comprehension cards, evidence ledger, and
  an explicit ADR gate requiring real reservation/purchase evidence.
- Added research-only offer cards, a restricted-workspace session template, a
  product-decision template, and a governed empty evidence ledger. The verifier
  derives counts from the ledger and rejects unknown/free-text fields rather
  than trusting manually asserted totals.
- `config/pilot-release.json` keeps `paymentsEnabled: false` and
  `mode: FREE_ONLY`. The verifier fails closed if payments are enabled without
  completed research, transaction/reservation evidence, and an explicit
  product decision, or if public evidence, corrections, or tenant resources
  cease to be free.
- Ten tests reject unapproved payments/data, unsafe research or source fields,
  out-of-scope/unapproved properties, landlord
  influence, personalized pricing, recurring renewal, data sales, and false
  launch-ready declarations while proving properly coded future research and
  source/property approvals can pass their safety gates. No
  checkout, webhook, purchase, entitlement, refund, sponsored-credit, card
  handling, or monetization analytics flow was created.
- To unblock: complete consented research with representative Berkeley
  students, record real refundable reservation or purchase evidence, and have
  Product, Privacy, and Trust accept the price/offer/eligibility/refund ADR.
  Only a later T27 implementation may then add the payment safety matrix.

**Copy/paste prompt:**

> Implement Task T27 from `tasks.md`. Start by validating the one-time Rental
> Decision Report and 30-day Housing Hunt Pass offers and prices described in
> the product spec. Do not invent research findings or build payments without
> sufficient evidence and an explicit product decision. If validated,
> implement coverage-based eligibility, hosted one-time checkout,
> authenticated idempotent webhooks, purchases/entitlements/refunds, stable
> paid snapshots, sponsored credits, disclosures, and tests. Keep all public
> evidence and trust functions free; prohibit landlord influence, personalized
> pricing, recurring auto-renewal, and data sales. Update T27 and stop.

---

### T28 — Prepare and validate the pilot release

**Goal:** Produce a safe, repeatable, limited Berkeley pilot rather than a
premature broad launch.

**Scope:**

- Seed or ingest the approved initial property set
- Final data-quality sampling and source-link verification
- Production environment and migration checklist
- Terms, privacy, disclaimer, review, correction, and methodology pages
- Moderator and incident runbooks
- Smoke and rollback tests
- Pilot feedback/analytics plan
- Monetization readiness, pricing disclosure, and free-versus-paid entitlement
  review
- Launch readiness review against the product spec's MVP definition

**Out of scope:** Bay Area expansion, native apps, lease AI, listing scraping,
and guaranteed risk/safety claims.

**Definition of Done:**

- Every MVP requirement is mapped to working evidence or explicitly deferred
  with user approval.
- No unapproved data source is ingested or republished.
- Legal/trust documents are reviewed by the appropriate human owner.
- Backup, migration, smoke, rollback, moderation, and incident procedures are
  exercised.
- Paid reports cannot launch unless T27 validation and payment safety gates are
  complete; the pilot may remain free if monetization is deferred.
- Pilot scope, support owner, success metrics, and stop conditions are written.

**Blocking evidence and preparation (2026-07-24):**

- Added `docs/pilot-release-readiness.md` with the exact Berkeley geography,
  MVP evidence map, data-quality/source gate, production/migration checklist,
  draft-policy approval matrix, smoke and rollback procedures,
  moderation/incident staffing, privacy-safe feedback plan, success criteria,
  and stop conditions.
- Added human-approval, data-quality sample, smoke-run, and rollback-exercise
  record templates. Empty records never count as approval or an exercise.
- Replaced editable human-approval booleans with a versioned seven-role review
  packet bound to the SHA-256 digest of every assigned policy, data, security,
  and operations artifact. The verifier rejects changed/missing artifacts,
  role reassignment, unknown or identity fields, malformed decisions,
  condition-bearing approvals, and Data Steward approval before the independent
  full-cohort review. All six decisions remain honestly `PENDING`; named/signed
  records must remain in the restricted decision workspace. Product launch/MVP
  approval is separate from the already accepted ten-property scope.
- Replaced editable production-readiness booleans with a twelve-control evidence
  packet bound to the exact pilot-data and complete migration fingerprints. Any
  executed control requires a production deployment ID, release commit,
  application-build digest, privacy-minimized operator, role-correct independent
  reviewer, and hashed restricted run record. Missing/tampered controls,
  stale targets, same-person review, failed runs without governed issues, and
  passed runs with unresolved issues fail closed. The controls explicitly
  include migration, moderation, incident, feedback/analytics, and MVP review
  alongside the seven deployment controls. All twelve remain
  honestly `PENDING`.
- Added a governed pilot-data manifest. Following the Product Owner's explicit
  2026-07-24 approval, ADR 0012 now limits the invite-only pilot to ten
  properties and exactly address, APN, historical renter-housing
  classification, affordable-unit count, and provenance. Counts are derived
  from exact terms, field, retention, scope, and quality-sample records rather
  than editable release-summary numbers.
- Added a deterministic full-cohort Data Steward review packet bound to the
  canonical pilot-data manifest fingerprint. The release verifier rejects
  missing/duplicate properties, changed manifest values, wrong source scope,
  unknown fields, incomplete checks, or an asserted Data Steward approval
  before every row is independently accepted. The checked-in packet is valid
  but intentionally `PENDING`; the independent review has not been invented.
- Added draft Terms, Privacy, Disclaimer, and Review Policy pages with global
  trust navigation, plus existing Corrections, Methodology, and Resources
  pages. Every new policy page visibly says human review is outstanding.
- Added a versioned release manifest and executable verifier. It permits the
  honest free-only HOLD with the exact approved cohort but rejects unknown
  property fields, unapproved real data, public access mode, geographic
  expansion, unvalidated payments, prohibited monetization, and a false READY
  decision. Twenty-three verifier tests and four policy-page tests pass.
- A read-only smoke command passed against temporary local production-build
  servers for liveness, readiness, eight public routes, security headers, and
  absence of payment calls to action. It does not substitute for the blocked
  staging/production smoke and authenticated moderator exercises.
- Rechecked all seven maintained tenant-resource links against their current
  official/provider pages and updated only their review metadata. This did not
  ingest or approve any source dataset.
- Prepared a ten-property real Berkeley candidate cohort from the City's
  adopted Housing Element renter-housing table and cross-checked every selected
  address/APN against the City's 2025 Taxable Square Footage dataset. Several
  rows with inconsistent cross-source addresses were excluded. The resulting
  cohort is documented with provenance and limitations in
  `docs/pilot/ten-property-candidate-cohort.md`; it is not in the governed
  manifest and does not count as human approval.
- The Product Owner subsequently approved those ten rows for a free,
  invite-only pilot with the exact five-category allowlist. ADR 0012, the
  source audit, governed manifest, and cohort sample now record two approved
  narrow source slices and ten approved properties. A second-person Data
  Steward sample remains outstanding.
- Added a strict manifest-only cohort importer; it does not fetch or scrape a
  live source. It persists exactly ten real property identities and twenty
  source records, retains no raw payload, leaves all unapproved fields null,
  and reuses the two completed ingestion runs on rerun.
- The API and report shell now search and display the ten approved real
  properties with only address, APN, historical renter-housing
  classification, affordable-unit count, and two-source provenance. Later
  evidence domains remain explicit unchecked/non-finding empty states.
- Contract, database, API, and UI tests prove unknown-field rejection, exact
  persistence, idempotency, real/demo separation, report/search behavior, and
  fail-closed removal when either approved source is disabled.
- The full repository gate passes: formatting, lint, type checks, 215
  TypeScript tests, 6 Python tests, 23 release-gate tests, production builds,
  artifact budgets, and the safety-valid HOLD verifier.
- Added and ran `pnpm db:rehearse-pilot-restore`. It replayed all 22 migrations
  into an empty disposable database, proved first/second import behavior,
  streamed a dump, restored it into another empty database, matched the
  payload digest and exact 10/20/2/2 cohort counts, rejected raw/unapproved or
  later-domain data, and cleaned up both databases. This is local engineering
  evidence only; production backup/restore and rollback gates remain false.
- Ran current lockfile and container advisory scans. Three high transitive
  Sharp/libvips/PostCSS findings were remediated with narrow patched
  overrides. A later isolated-package lock refresh exposed one high
  `brace-expansion` development-tool advisory. The registry's patched 5.0.8
  major was tested but rejected because current minimatch consumers failed at
  runtime. The production-only audit, Sharp runtime conversion, and complete
  repository gate pass; the full audit retains the documented dev-only high
  finding without suppression. Docker Scout still reports 1
  critical/17 high findings in the best maintained PostGIS 16/3.5 Alpine
  candidate (down from 13/124 in the local 16/3.4 image), so no exception or
  clean-container claim was invented. CI uses the lower-finding candidate and
  local Postgres is loopback-only, but the production advisory gate remains
  false pending an actual deployment artifact and Production Security review.
- Ran a local production-build browser rehearsal of the approved-address
  autocomplete, keyboard result selection, canonical real report, 640px
  reflow equivalent, and 390×844 mobile layout. Both constrained layouts had
  no horizontal overflow and the browser logged no warnings or errors. The
  run also exposed a building-scope guidance UUID-filter defect; the fix has a
  regression case, the rebuilt endpoint returns its versioned response, and
  the complete repository gate passes. This does not flip the
  manual-accessibility gate because confirmed 200% browser zoom,
  VoiceOver/NVDA, physical devices, and deployed production remain outstanding.
- Added an API-wide emergency write freeze and ran
  `pnpm pilot:rehearse-write-freeze` against a disposable production process.
  Health, property research, and tenant resources stayed available while
  research requests, registration, reviews, corrections, and ingestion all
  failed closed with the documented 503 response. This proves local
  containment tooling, not production rollback or alert delivery.
- Added a disabled-by-default, administrator-only operational alert delivery
  path with a content-free allowlist, stable alert ID, HMAC authentication,
  bounded retry, and exact acknowledgement. A disposable receiver rehearsal
  verified signature, retry stability, and acknowledgement after an
  intentional first-attempt failure. Production provider delivery and named
  human acknowledgement remain outstanding.
- Added a production-shaped encrypted filesystem private-object adapter and
  ran `pnpm pilot:rehearse-private-storage`. The two-start production-process
  rehearsal proved ciphertext-at-rest, restrictive permissions, persistence,
  readiness, and deletion with the same disposable directory/key; tests cover
  tamper/wrong-key failure and traversal rejection. A real durable volume,
  managed key, encrypted backup, restore, and Production Security/Privacy
  approval remain outstanding.
- Added a separate signed, content-free deletion journal and dry-run-by-default
  restore applier, then ran `pnpm pilot:rehearse-private-restore`. The
  disposable exercise captured a pre-deletion database/object backup,
  reproduced the stale restore of one deleted object, rejected a tampered
  journal without mutation, removed the object and minimized its restored
  metadata with the authentic journal, and made zero changes on rerun. This is
  local engineering evidence only; an independently durable production
  journal, managed keys, encrypted production backups, approved RPO/RTO, and a
  deployed operator exercise remain outstanding.
- Added and ran `pnpm pilot:rehearse-rollback`. A disposable
  production-configured candidate retained liveness/private-storage health but
  failed database readiness, all writes remained frozen, and restarting the
  unchanged hashed known-good bundle/config restored readiness and two public
  reads. Isolated packaging exposed an undeclared direct API `zod` dependency;
  declaring it removed the ancestor-module dependency. This is not a real
  code-version, routing, credential, database, alert, or production-platform
  rollback, so the production control remains `PENDING`.
- Added and ran `pnpm pilot:rehearse-smoke`. A guarded disposable database,
  exact approved cohort, fictional workflow fixtures, encrypted temporary
  storage, and production API/web builds passed public report,
  no-result/deduplication/no-auto-publication, free-only policy,
  authentication, real-property save/compare/share/revoke, correction,
  private review, moderation, aggregate metrics, retention, and logout checks.
  The exercise found and drove regression-tested fixes for an obsolete
  fictional-only save/share gate and strict moderation-queue serialization.
  It did not use the deployed HTTPS release or named operators, so the
  production smoke control remains `PENDING`.
- Launch remains blocked by independent Data Steward sampling, seven
  human/support approvals, and twelve deployed/operational controls covering
  storage, restore, migration, smoke, rollback, moderation, incident,
  feedback/MVP review, advisory, accessibility, and alert delivery. T27
  remains unvalidated, so the cohort is explicitly free-only rather than
  blocked on payments.
- `pnpm verify:pilot-release:require-ready` is expected to fail until those
  gates are resolved. No live source was scraped or queried by the importer,
  no geography or scope was expanded, and no launch approval is claimed.

**Copy/paste prompt:**

> Implement Task T28 from `tasks.md`. Prepare the limited pilot using only
> approved data sources and the documented property scope. Complete data
> quality, production, migration, policy, moderation, incident, smoke,
> rollback, feedback, monetization-safety, and MVP-readiness checks. Paid
> reports may launch only if T27 is validated and complete; otherwise keep the
> pilot free. Do not expand geography or product scope. Record any human/legal
> approvals still required, update T28, and stop.

---

## 7. Progress evidence

Add one row when a task is completed or blocked. Keep entries concise and link
to detailed documents when useful.

| Task | Date       | Result                                                                                                                                                                                                                                                                               | Verification                                                                                                                                                                                                                                                                                                                                                                                                                                           | Decisions / follow-up                                                                                                                                                                                                                                                                                                                                                        |
| ---- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T00  | 2026-07-23 | Complete: 10 indexed ADRs covering product, trust, privacy, freshness, data rights, safety language, architecture, and shared vocabulary                                                                                                                                             | Read the complete product spec and inspirations; structural audit verified 10/10 ADRs contain status, owner, decision date, review trigger, context, decision, and consequences; decision index maps every pre-build question; no application code scaffolded                                                                                                                                                                                          | ADRs 0003–0008 are explicitly provisional pending their named data, legal, privacy, security, moderation, or user-research review. T01 and T09 dependencies are satisfied, but their statuses remain unchanged per the T00-only instruction.                                                                                                                                 |
| T01  | 2026-07-23 | Complete: pnpm/Turbo monorepo with Next.js web, NestJS API, shared TypeScript packages, Prisma, Python ingestion workspace, PostGIS Compose service, environment validation, test tooling, CI, and setup documentation                                                               | `pnpm db:generate`, `pnpm db:validate`, `pnpm db:check` against the healthy local PostGIS container, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass; Prisma schema contains no product models                                                                                                                                                                                                                  | Next build uses webpack because Turbopack's CSS worker cannot bind its local IPC port in the managed sandbox. The user-authorized sequential workflow proceeded to T02 only after these checks passed.                                                                                                                                                                       |
| T02  | 2026-07-23 | Complete: responsive fictional homepage/report prototype with two units, decision brief, evidence/status separation, official records, verified experiences, manager and possible-owner relationships, source coverage, correction notice, and tour checklist                        | `pnpm check` passes; component tests verify critical evidence labels and unit-scoped switching; browser checks at 390×844 and 1440×1000 verified no mobile overflow, named controls, stable building facts after switching, and no console errors                                                                                                                                                                                                      | All names, addresses, records, sources, and experiences are conspicuously fictional. No backend calls, auth, uploads, real claims, or scoring were added. T03 is now ready for real usability findings; do not invent study results.                                                                                                                                         |
| T03  | 2026-07-23 | Blocked after preparing the moderated test script, anonymized session-notes template, P01–P05 placeholder files, safe note-handling instructions, synthesis criteria, and finding-to-change report                                                                                   | Repository-wide filename and content search found no completed session notes; materials cover provenance, scope, status, data confidence, missing-data interpretation, and next actions for 5–10 Berkeley renters                                                                                                                                                                                                                                      | To unblock: run at least five actual sessions, replace `docs/usability/sessions/P01.md` through at least `P05.md` with anonymized completed notes, confirm prohibited sensitive details are absent, and ask Codex to resume T03. T04 proceeded under the user-authorized exception; T03 remains blocked before any research-backed prototype revision.                       |
| T04  | 2026-07-23 | Complete: core Property, AddressAlias, and Unit models; PostGIS-backed location data; two migrations; shared validation and scope types; and conspicuously fictional, directly insertable test factories                                                                             | `pnpm check`, Prisma generation/validation/status, and a clean-database migration proof pass; integration tests cover canonical and alias identity conflicts, unit uniqueness, normalized fields, scope, alias supersession, PostGIS coordinates, and cascades                                                                                                                                                                                         | T03 findings were not synthesized. The user explicitly authorized this dependency exception and will complete the placeholders later. T05 and T06 subsequently completed; official records, ownership/management, reviews, and rent-regulation models remain deferred.                                                                                                       |
| T05  | 2026-07-23 | Complete: repeatable stable-ID seed for five conspicuously fictional Berkeley properties, five aliases, and eight units; curated unit-aware property detail/basic-search contracts; validation and OpenAPI documentation                                                             | Seed ran twice without duplicates; clean-database proof found 5 properties, 5 aliases, and 8 units; API integration tests cover exact lookup, units/scopes, raw-field exclusion, invalid UUID, not found, query validation, and demo labels                                                                                                                                                                                                            | Only public basic property/unit facts are exposed. Search ranking, aliases, typo handling, and unmatched logging were completed in T06; official records, report evidence, organizations, reviews, authentication, and real ingestion remain deferred.                                                                                                                       |
| T06  | 2026-07-23 | Complete: `pg_trgm` ranked canonical/alias search with suffix, case, typo, ambiguity, and unit handling; privacy-minimized unmatched aggregation; accessible debounced autocomplete and canonical property navigation                                                                | API matrix passes exact, Avenue/Ave alias, case, misspelling, unit, ambiguous, and no-result cases; web tests verify debounce, loading/error/empty/close-match states, ARIA live/combobox semantics, Escape/arrows/Enter, and unit-aware routing; production build passes                                                                                                                                                                              | Unmatched logs contain only normalized query, aggregate count, and timestamps—no user/session/IP/user-agent fields. The no-result research/request workflow was not added. T07 and T08 are READY; choose one as the next single active task.                                                                                                                                 |
| T07  | 2026-07-23 | Complete: API-backed property report with canonical address header, building/unit selector, four-part decision brief, basic-fact provenance/freshness, and explicit empty shells for every later evidence domain                                                                     | Web tests cover loading, property facts, null fields, selected/unknown unit isolation, not found, API failure, and retry; accessible report landmarks and pressed-state controls render; `pnpm check` and production build pass                                                                                                                                                                                                                        | Only the curated fictional property/unit contract is used. Rent, official records, reviews, ownership/management, and source coverage remain unavailable/not yet checked; the report never converts missing evidence into “no issues.”                                                                                                                                       |
| T08  | 2026-07-23 | Complete: full no-result state with address confirmation, anonymous normalized request queue, atomic duplicate consolidation, official-resource links, universal checklist, validation, and volatile per-client throttling                                                           | API tests cover create, duplicate, invalid/out-of-area, no Property creation, identity-free queue columns, and HTTP 429; web tests cover confirmation, official links, checklist, success, validation, and throttled states; migration/status/schema and `pnpm check` pass                                                                                                                                                                             | Requests never auto-publish a property or trigger external research. Durable storage contains address, status, aggregate count, and timestamps only; no requester identity. The volatile limiter avoids identity persistence but multi-instance/adversarial hardening remains for T25.                                                                                       |
| T09  | 2026-07-23 | Complete: official-source audit covers Rent Board, City open data, permits, housing/fire records, Alameda parcel data, California business records, and organization sites, with access, terms, fields, freshness, corrections, retention, and republication constraints             | Reviewed current official/primary documentation linked in `docs/data-sources.md`; every candidate has an explicit status and unresolved question set; no endpoint, scrape, bulk download, or ingestion was performed                                                                                                                                                                                                                                   | No real source is approved. Conditional first recommendation is City Taxable Square Footage via its documented API after written resolution of dataset-license, access-rate, field-republication, cadence/correction, and raw-retention questions.                                                                                                                           |
| T10  | 2026-07-23 | Complete: provenance persistence, versioned Python adapter contract, authenticated fictional-only ingestion boundary, canonical idempotency, dry-run preview, bounded retries, structured errors/metrics, and synthetic adapter                                                      | Five migrations are current; API tests prove same-job rerun, unchanged rerun, update, malformed partial success, terminal failure, provenance, auth, real-source rejection, and zero-mutation dry-run; six Python contract/retry/sink tests and full `pnpm check` pass                                                                                                                                                                                 | No real adapter or official record was connected. Raw JSON retention is enabled only for the synthetic fixture; all future real integrations remain disabled behind T09 field/access approval and a new source-specific boundary.                                                                                                                                            |
| T11  | 2026-07-23 | Complete: fictional OfficialRecord persistence and provenance, exact active/resolved/unknown status contract, severity and property/unit scope, idempotent fixture import, grouped API, historical timeline, source links, and freshness treatment                                   | Fixture importer run twice without duplicates; API tests cover all statuses, missing dates, grouping, timeline, scope, source/retrieval metadata, and retained resolved history; UI tests and browser inspection verify exact labels and no inferred status                                                                                                                                                                                            | All records are conspicuously synthetic and linked to fictional DataSource/IngestionRun provenance. No real official source, combined score, or clean-history inference was added.                                                                                                                                                                                           |
| T12  | 2026-07-23 | Complete: fictional unit-scoped RentRecord persistence/API/UI with four coverage values, five explicit field states, source/freshness metadata, required legal-scope disclaimer, and official Rent Board verification link                                                           | Database and Zod checks enforce money/date state consistency and nonnegative money; API/UI tests prove different coverage and fields for two units, building/unknown-unit isolation, explicit blank/unavailable/not-applicable/unknown rendering, and source metadata                                                                                                                                                                                  | No Rent Board automation, lease analysis, legal-rent conclusion, or negative inference from blanks was added. The report distinguishes what the fictional source says, may mean, does not prove, and where users should verify.                                                                                                                                              |
| T17  | 2026-07-23 | Complete: private property-linked Review/ReviewDetail persistence and authenticated three-step draft/edit/submit flow with explicit unit, building, or reviewed management scope and event-oriented structured answers                                                               | Contract/API/UI tests cover all scopes, tenancy rules, invalid unit/entity context, stale revisions, recovery, preserved validation input, private submission, immutable submitted state, authorization, and no ratings/publication; full `pnpm check` passes                                                                                                                                                                                          | Submitted experiences stop at private `PENDING_VERIFICATION`. No public review endpoint, upload model in the T17 boundary, aggregate, rating, owner response, or moderation decision was added.                                                                                                                                                                              |
| T18  | 2026-07-23 | Complete: private verification metadata, encrypted development storage abstraction, hashed one-time upload grants, validation, redaction guidance, scan states, least-privilege access, audit, and automatic minimized deletion                                                      | Eleven security/retention API tests cover anti-enumeration, role access, type/size/magic bytes, grant reuse, scan gating/rejection, content-free audit/export, 30/90-day constraints, idempotent retention, and account deletion; 12 migrations and full `pnpm check` pass                                                                                                                                                                             | ADR 0004 remains provisional. Process-local storage is forbidden in production; a reviewed encrypted provider and legal/security approval remain required. No public URL, parsing/extraction, analytics, tenancy decision, or document reuse was added.                                                                                                                      |
| T19  | 2026-07-23 | Complete: two-gate verified moderation workflow, safety escalation/redaction, anonymous privacy-minimized publication snapshots, public property/organization review UI/API, reporting, removal, and append-only audit history                                                       | API/UI tests cover authorization, verification gate, moderation gate, PII, serious claims, escalation, approval, rejection, reporting, hidden unit, coarsened dates, removal, and public payload exclusions; migration constraints and full checks pass                                                                                                                                                                                                | ADR 0008 remains provisional; public launch requires legal and Trust Operations approval. Tenancy verification is never presented as verification of each allegation. No owner responses or rating aggregate was introduced within the T19 layer.                                                                                                                            |
| T20  | 2026-07-23 | Complete: eight property/tenancy-linked management dimensions and transparent organization aggregates with confirmed relationship-period eligibility, sample suppression, distributions, property coverage, recency, date range, exclusions, and underlying reviews                  | API tests cover eligibility, relationship-date changes, minimum threshold, reproducibility, removal, recency, and multiple properties; UI tests cover limited-data suppression and dimension context; schema triggers reject unscoped ratings and full checks pass                                                                                                                                                                                     | T00 omitted the numeric minimum that T20 referenced. The provisional configurable default is 3 (allowed 3–20); averages/distributions stay suppressed below it pending privacy/statistical/legal review. No opaque score, ranking, paid placement, or context-free rating exists.                                                                                            |
| T21  | 2026-07-23 | Complete: exact-target corrections, private evidence, administrator decisions, public material-change overlays, verified profile claims, review disputes, moderated owner responses, notices, and append-only audit/access history                                                   | Seven API tests cover every request type/outcome, access, conflicts, visibility, reviewer privacy, claims, responses, and append-only enforcement; component tests and full `pnpm check` pass                                                                                                                                                                                                                                                          | Source facts and review ratings are never silently rewritten. Public history omits evidence and identities. Owner-response/legal/moderation rules remain provisional and require the T00 reviews before public launch.                                                                                                                                                       |
| T22  | 2026-07-23 | Complete: versioned evidence-linked question rules, four-part safe explanations, centrally managed labeled resources, and authenticated property/unit tour checklists with private notes                                                                                             | Seven API tests exercise all triggers, safe wording, resource administration, authorization, isolation, and public-note exclusion; web tests cover attribution, accessibility, resources, and checklist behavior; full `pnpm check` and production builds pass                                                                                                                                                                                         | Resources were reviewed against current official pages and carry review timestamps, but need ongoing maintenance. Guidance is investigatory, not legal advice; notes are private and never auto-published.                                                                                                                                                                   |
| T23  | 2026-07-24 | Complete: authenticated exact-scope saves with private hunt details, two-to-three-property comparison, and revocable, expiring, immutable public report snapshots with `as of` and changed-since-snapshot notices                                                                    | Six API tests cover owner isolation, compare limits, share privacy, hashed tokens, stability, change detection, expiry, revocation, immutability, export, and deletion; UI serialization tests and full `pnpm check` pass                                                                                                                                                                                                                              | ADR 0011 provisionally sets 30-day default and 90-day maximum expiry. Public shares are bearer links and contain only a frozen public snapshot; private save data is never serialized. T25 must review production delivery, rate limits, and operational controls.                                                                                                           |
| T24  | 2026-07-24 | Complete: separate deterministic evidence-summary and data-confidence outputs with immutable versioned snapshots, visible components, exact scope, time windows, sample sizes, coverage/freshness, history, methodology, and fictional examples                                      | Four pure rule tests cover independence, boundaries, stale/missing inputs, and reproducibility; six API tests cover scope, reuse, recalculation history, and immutability; UI methodology/no-score tests and full `pnpm check` pass                                                                                                                                                                                                                    | Rule `2026-07-24.1` counts official signals and distinct concern-bearing reviews. Confidence separately reflects coverage, freshness, relationship certainty, and sample size. No score or rank exists; future rule changes require a new version.                                                                                                                           |
| T25  | 2026-07-24 | Complete: cross-cutting threat/authorization/privacy review plus origin enforcement, security headers, category abuse limits, production config guards, private correction scan/retention controls, broader export/deletion, and privacy-safe operational aggregation                | Security, auth, upload, access, retention, deletion, metrics, health, and config regressions pass; all 20 migrations replay cleanly; the full 184 TypeScript + 6 Python test/build/budget check passes                                                                                                                                                                                                                                                 | No formal certification or legal approval is claimed. Durable encrypted production storage, restore testing, provisional policy approvals, and a current authorized external dependency-advisory scan explicitly block a real-data release; single-process limits remain pilot-only.                                                                                         |
| T26  | 2026-07-24 | Complete: WCAG-oriented focus/keyboard/contrast improvements, enforceable web budgets, seeded API/index checks, privacy-safe metrics/events/logs, liveness/readiness, failure alerts, and operational runbooks                                                                       | Automated accessibility/security header checks, seeded latency/index assertions, readiness failure tests, production build, and `pnpm verify:pilot-budgets` pass; measured JS/CSS/asset sizes are 361,398/10,036/200,606 bytes                                                                                                                                                                                                                         | No accessibility certification is claimed. Manual assistive-technology, 200% zoom, real-device performance, production alert wiring, and recovery exercises remain T28 release work. T27 prerequisites were satisfied; its subsequent evidence audit controls payment work.                                                                                                  |
| T27  | 2026-07-24 | Blocked after evidence audit: `$9` single-report and `$24` pass offers remain unvalidated hypotheses, so no payment or entitlement code was added; a preregistered representative-student protocol, mock offer matrix, governed ledger, and explicit product-decision gate are ready | Repository search and the validated ledger prove zero completed sessions, reservations, purchases, or price ADR; verifier tests fail closed on missing/unsafe evidence and prohibited monetization while proving properly coded future evidence can pass the gate                                                                                                                                                                                      | To unblock: complete 10–20 consented representative sessions, obtain real refundable reservation/purchase evidence, and accept a Product/Privacy/Trust ADR selecting price, offer, eligibility, and refund rules. Public evidence, corrections, resources, and trust functions remain free.                                                                                  |
| T28  | 2026-07-24 | Blocked after implementing the free invite-only ten-property cohort through a strict manifest-only import and provenance-aware real basic report                                                                                                                                     | Import creates exactly 10 real properties/20 source records and reruns idempotently; manifest-bound Data Steward, seven-role approval, and twelve-control release-production packets are schema-valid and honestly pending; API/UI, local production-build smoke, browser reflow, write-freeze, alert-delivery, encrypted storage, deletion-journal, rollback, 215 TypeScript, 6 Python, and 23 release-verifier tests pass; release gate remains HOLD | No launch is approved. Remaining blockers are completion of the independent Data Steward packet, seven human/support approvals, twelve deployed/operational controls, including durable storage/restore, migration, smoke/rollback, moderation, incident, feedback/MVP, advisory, accessibility, and alert acknowledgement. No live source connector or payment code exists. |

| W2 | 2026-07-27 | Complete: fictional Watchlist neighborhood directory, nine static neighborhood profiles, responsive Watchlist navigation, and a selectable schematic building map with a complete list alternative | All 55 web tests pass; neighborhood coverage tests prove every fictional building appears exactly once and every invented map position is bounded; map tests cover selection and filtering; web lint, typecheck, production build, and local route probes pass | Familiar neighborhood labels are allowed only as nonofficial context. Marker positions, addresses, landlords, and results remain invented and isolated from private intake data. Real coordinates and public rankings remain blocked on approved official records, field definitions, methodology, and review. |

---

## 8. Decision log

Use this for short cross-task decisions. Put substantial decisions in
`docs/decisions/`.

| Date       | Task     | Decision                                                                                    | Reason                                                                                                                                                                  | Revisit when                                                                                       |
| ---------- | -------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 2026-07-23 | Planning | Build sequential vertical slices and keep one task in progress                              | Reduces scope drift and makes fresh-session handoff reliable                                                                                                            | If parallel teams are introduced                                                                   |
| 2026-07-23 | T04      | Proceed while T03 remains blocked; do not synthesize placeholders                           | User explicitly authorized filling usability notes later so core schema work can continue                                                                               | Before any T03-backed prototype revision                                                           |
| 2026-07-23 | T09      | Approve no real source from desk research alone                                             | Dataset-level terms and exact republication/retention rights remain unresolved                                                                                          | Written owner/reviewer answers arrive                                                              |
| 2026-07-23 | T10      | Expose only a fictional authenticated ingestion endpoint                                    | Proves the framework without turning generic infrastructure into real-source permission                                                                                 | A specific source is human-approved                                                                |
| 2026-07-23 | T20      | Use a configurable provisional minimum sample of three                                      | T00 did not select the numeric threshold referenced by T20; suppression is safer than inventing a public average                                                        | Before production after privacy, statistical, legal, and user-research review                      |
| 2026-07-23 | T21      | Preserve source facts and publish accepted corrections as overlays                          | Keeps the original provenance auditable while communicating material decisions without a silent rewrite                                                                 | If a source-specific correction contract requires a new source version                             |
| 2026-07-23 | T22      | Store resources centrally and version deterministic guidance rules                          | Makes resource freshness maintainable and each question reproducible from its evidence trigger                                                                          | When resource owners or approved guidance policy changes                                           |
| 2026-07-24 | T23      | Freeze public-only snapshots behind hashed, expiring bearer tokens                          | Stable sharing requires immutable content, while fingerprints can disclose that the current public report changed                                                       | During T25 security review or if authenticated collaboration is introduced                         |
| 2026-07-24 | T24      | Version separate evidence and confidence rules as `2026-07-24.1`                            | Distinct outputs preserve uncertainty and remain reproducible without implying a safety score or landlord ranking                                                       | When evidence policy changes; retain old snapshots and introduce a new version                     |
| 2026-07-24 | T25      | Fail closed on real data until production storage, restore, policy, and advisory gates pass | Process-local controls and an offline dependency inventory are useful for a fictional single-instance pilot but do not establish production assurance                   | Before any real-data or public-user release                                                        |
| 2026-07-24 | T26      | Enforce artifact and seeded API budgets and retain aggregate-only telemetry                 | A small pilot needs measurable regressions and operability without collecting review, verification, address, token, or identity content                                 | T28 real-device validation or a materially different deployment topology                           |
| 2026-07-24 | T27      | Do not add payment code; preregister research and keep the product free-only                | Stated competitor prices and an untested product-spec hypothesis are not purchase evidence or an explicit price decision                                                | Real representative sessions, reservation/purchase evidence, and an accepted price/offer ADR exist |
| 2026-07-24 | T28      | Record an executable HOLD instead of treating preparation as launch approval                | Cohort approval does not complete human, ingestion, storage, recovery, accessibility, alerting, or production exercises                                                 | Every manifest blocker is resolved and `pnpm verify:pilot-release:require-ready` passes            |
| 2026-07-24 | T28      | Use ten exact properties and five approved data categories for the free invite-only cohort  | The Product Owner explicitly approved the narrower validation scope; executable allowlisting prevents scope creep while the later public MVP remains 100-300 properties | Expansion, a new field/source, public access, or a source/freshness change                         |
| 2026-07-27 | W2       | Use a schematic map with invented percentage positions and a complete list alternative      | Testing geography now must not place fictional allegations on real parcels, and map-only interaction would exclude keyboard and screen-reader users                     | Approved official property coordinates, geographic rules, and publication review are available     |

---

## 9. Discovered backlog

New work found during a task belongs here until it is deliberately assigned,
merged into a future task, or deferred.

| ID    | Found in | Description                                                                        | Suggested task        | Status |
| ----- | -------- | ---------------------------------------------------------------------------------- | --------------------- | ------ |
| B-001 | Planning | Resolve the duplicated `Statuses:` heading in the product spec's watchlist section | Documentation cleanup | OPEN   |

---

## 10. Later roadmap — not part of the MVP task sequence

These features require their own planning and must not be pulled into the tasks
above without explicit approval:

- Lease checker
- Listing checker
- Student housing alerts
- Campus-oriented discovery map
- Broader personal property watchlist workflow
- Native mobile application
- Student-to-student messaging
- Bay Area expansion
- Lease-review and listing-checker monetization beyond T27
- Automated beneficial-ownership conclusions
- Public rankings of landlords
