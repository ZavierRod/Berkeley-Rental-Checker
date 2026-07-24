# Ingestion workspace

This workspace contains the version `1.0` Python adapter contract, retry
orchestration, authenticated API sink, and one fictional fixture adapter. It
does not connect to a real source.

Adapters retrieve and normalize a snapshot. They do not know about Prisma or
write to the database. The runner classifies retrieval failures, applies
bounded exponential retries, and submits one batch to the internal API. The
API owns validation, dry-run calculation, idempotency, provenance persistence,
and per-row error accounting.

Run the Python unit tests from the repository root:

```bash
pnpm test:python
```

With the API and database running, submit only the fictional fixture:

```bash
export INGESTION_JOB_TOKEN=local-fictional-ingestion-token-change-me
PYTHONPATH=scripts/ingestion/src python3 -m berkeley_rental_ingestion \
  --job-key fictional-local-001 \
  --dry-run
```

Remove `--dry-run` to persist it. Reusing the same job key returns the original
run. A new key retrieves a new snapshot and reports records as created,
updated, unchanged, or failed.

The command deliberately refuses non-fictional source definitions. Adding a
real adapter requires an approved T09 source record, field allowlist,
source-specific terms, and a separately reviewed API boundary.
