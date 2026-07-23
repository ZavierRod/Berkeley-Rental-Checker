# ADR 0009: Modular monorepo architecture

- **Status:** Accepted
- **Owner:** Engineering
- **Decision date:** 2026-07-23
- **Review trigger:** T01 uncovers an unsupported dependency, operational
  evidence shows the split is unjustified, or scale requires an architectural
  boundary change.

## Context

The product needs a public web experience, authenticated/moderation APIs,
PostgreSQL geospatial and fuzzy search, private documents, and source-specific
data ingestion. It does not yet need independent microservices or a specialized
search cluster.

## Decision

Use a pnpm/Turborepo modular monorepo:

- Next.js App Router web application
- NestJS TypeScript API
- PostgreSQL with PostGIS and `pg_trgm`
- Prisma for schema, migrations, and typed database access
- Shared packages for types, UI, configuration, and later summary rules
- Python source adapters under `scripts/ingestion`
- Background jobs behind explicit authenticated interfaces
- PostgreSQL search first; no Elasticsearch/Typesense until measured need
- Provider abstractions for authentication, private object storage, jobs,
  analytics, error monitoring, and payments

Deploy as a modular monolith initially. Domain boundaries remain explicit, but
components are not split into separately owned services without evidence.
Production vendors remain unselected until the task that needs them.

## Consequences

T01 establishes multiple runtimes and shared CI, which adds setup work but
supports growing ingestion and moderation needs. Cross-domain contracts belong
in shared packages; raw database objects do not become public API contracts.
Vendor selection can change without rewriting domain rules.
