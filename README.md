# Berkeley Rental Check

Berkeley Rental Check is a student-focused rental due-diligence project. The
repository currently contains the engineering foundation and a fictional,
static product prototype. It does not contain real property claims or public
data ingestion.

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
pnpm db:check
```

`db:check` performs a real `SELECT 1` through Prisma. The Prisma schema contains
no product tables yet.

## Run the apps

```bash
pnpm dev
```

- Web: <http://localhost:3000>
- API health: <http://localhost:3001/health>
- Database health: <http://localhost:3001/health/database>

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
live in `tasks.md`.
