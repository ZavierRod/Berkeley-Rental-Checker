# Berkeley Rental Check

Berkeley Rental Check is a student-focused rental due-diligence project. The
repository currently contains the engineering foundation, a fictional product
prototype, and five seeded fictional properties used by the public
property-search API. It does not contain real property claims or public data
ingestion.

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
`docs/data-sources.md`; the fictional-only ingestion boundary is documented in
`docs/ingestion-framework.md`. The fictional official-record and unit-scoped
rent slices are documented in `docs/official-and-rent-records.md`.
