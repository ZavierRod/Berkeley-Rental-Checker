# Berkeley Rental Check

Berkeley Rental Check is a student-focused rental due-diligence project. The
repository contains five conspicuously fictional workflow fixtures and a free,
invite-only ten-property Berkeley pilot. Real pilot facts are limited to the
approved address, APN, historical 2023 renter-housing classification,
affordable-unit count, and provenance manifest; later evidence domains remain
explicitly unavailable. This is not a public launch.

## Prerequisites

- Node.js 22 or newer
- pnpm 11
- Python 3.9 or newer
- Docker Desktop with Docker Compose

## Install

```bash
cp .env.example .env
pnpm install
pnpm db:generate
```

## Start PostgreSQL with PostGIS

```bash
pnpm db:up
pnpm db:migrate:deploy
pnpm db:seed
pnpm db:check
```

`db:seed` is repeatable and idempotent. It upserts five conspicuously fictional
Berkeley demo properties, aliases, and units with stable IDs. `db:check`
performs a real `SELECT 1` through Prisma.

## Run the apps

```bash
pnpm dev
```

- Web: <http://localhost:3000>
- API health: <http://localhost:3001/api/health>
- API liveness: <http://localhost:3001/api/health/live>
- API readiness: <http://localhost:3001/api/health/ready>
- Database health: <http://localhost:3001/api/health/database>
- Property search:
  <http://localhost:3001/api/properties/search?q=2501%20Example%20Ave>

## Verify the repository

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm verify:pilot-budgets
pnpm verify:pilot-release
```

Run all checks in order with:

```bash
pnpm check
```

## Stop local services

```bash
pnpm db:down
```

## Workspace map

```text
apps/web            Next.js App Router web app
apps/api            NestJS API
packages/config     Environment validation
packages/db         Prisma client and database health check
packages/types      Shared TypeScript contracts
packages/ui         Shared React UI components
scripts/ingestion   Python ingestion workspace
```

Product decisions live in `docs/decisions/`. Build progress and task prompts
live in `tasks.md`. Core T04 identity and scope invariants are documented in
`docs/core-property-model.md`. The public property API and search behavior are
documented in `docs/property-api.md`, with a machine-readable contract in
`docs/api/openapi.yaml`. The current official-source research gate is in
`docs/data-sources.md`; the fictional adapter and strict approved-cohort
manifest import boundaries are documented in `docs/ingestion-framework.md`.
The fictional Berkeley Landlord Watchlist preview and its route, fixture, and
safety boundaries are documented in `docs/fictional-watchlist-preview.md`.
The fictional official-record and unit-scoped rent slices are documented in
`docs/official-and-rent-records.md`.
The T25 threat/privacy audit is in `docs/security-privacy-audit.md`; T26
accessibility budgets, observability rules, alerts, and runbooks are in
`docs/pilot-operations.md`.
The T27 evidence gate and current no-build decision are in
`docs/monetization-validation.md`. T28's launch matrix, approvals,
smoke/rollback procedures, and current HOLD decision are in
`docs/pilot-release-readiness.md`. `pnpm verify:pilot-release` validates that
the checked-in HOLD is internally safe;
`pnpm verify:pilot-release:require-ready` remains nonzero until every launch
blocker in `config/pilot-release.json` is resolved.
`pnpm db:rehearse-pilot-restore` performs a destructive-safe, explicitly
prefixed disposable local migration/import/dump/restore exercise and cleans up
its two temporary databases. It is local engineering evidence, not production
restore approval.
`pnpm verify:pilot-data-review` verifies that the independent full-cohort Data
Steward packet matches the exact pilot-data manifest and is genuinely
accepted. It intentionally exits nonzero while the checked-in review remains
pending.
`pnpm verify:pilot-human-approvals` verifies the exact role-to-artifact review
packet and intentionally exits nonzero while any counsel, Privacy, Trust, Data
Steward, Product, Production Security, or support-owner decision remains
pending.
`pnpm verify:pilot-production-evidence` verifies the exact deployed-run packet
against the current pilot data and complete migration set. It intentionally
exits nonzero while any production storage, restore, migration, smoke,
moderation, incident, feedback, MVP, rollback, advisory, accessibility, or
alert control remains pending or failed.
`pnpm pilot:rehearse-write-freeze`,
`pnpm pilot:rehearse-alert-delivery`, and
`pnpm pilot:rehearse-private-storage` exercise disposable local containment,
authenticated alert retry/acknowledgement, and two-start encrypted storage.
`pnpm pilot:rehearse-private-restore` additionally reproduces a stale-backup
privacy failure and applies a signed, content-free post-backup deletion
journal. `pnpm pilot:apply-private-deletions` is dry-run by default and is the
restore-time operator control. `pnpm pilot:rehearse-rollback` verifies local
failed-readiness containment and restoration of an unchanged known-good
release bundle/config. None substitutes for its deployed production gate or
human acknowledgement.
`pnpm pilot:rehearse-smoke` builds the API and web artifacts, creates a
guarded disposable database, imports the approved cohort, and exercises public,
authenticated, correction, private-review, moderation, retention, and
free-only flows. It is local engineering evidence and does not replace the
deployed HTTPS smoke run or manual accessibility pass.
Against a deployed environment, set `PILOT_API_ORIGIN` and
`PILOT_WEB_ORIGIN`, then run `pnpm verify:pilot-smoke`. HTTP is rejected unless
`PILOT_ALLOW_HTTP=true` is set for an explicit local rehearsal.
Privacy-minimized T27 evidence and research-only materials live in
`research/monetization/`; human launch, data-quality, smoke, and rollback record
templates live in `docs/pilot/`.
Exact source and property approvals must be recorded in
`config/pilot-data-manifest.json`; the release verifier derives readiness
counts from it.
