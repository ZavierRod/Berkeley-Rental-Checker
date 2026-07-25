# Local pilot database migration and restore rehearsal

- **Date:** 2026-07-24
- **Command:** `pnpm db:rehearse-pilot-restore`
- **Environment:** Local Docker PostGIS 16 development service
- **Scope:** Disposable databases containing only the approved pilot manifest
- **Result:** Passed
- **Production release effect:** None; this is not a production backup,
  restore, security, Privacy, or rollback approval

## Exercise

The automated rehearsal:

1. created an explicitly prefixed disposable source database;
2. replayed all 22 migrations from an empty database;
3. imported the approved cohort twice;
4. asserted the exact allowed real-data boundary;
5. streamed a custom-format `pg_dump` without writing a dump file;
6. restored it into a second empty disposable database;
7. repeated the integrity checks and compared the ordered payload digest; and
8. force-dropped only the two validated rehearsal database names in a
   `finally` cleanup.

An independent post-run query confirmed that no `brc_rehearsal_%` database
remained.

## Evidence

- First import: 10 properties and 20 source records created from 2 sources.
- Second import: 10 properties and 20 records unchanged; 2 ingestion runs
  reused.
- Applied migrations before and after restore: 22.
- Restored real properties/source records/sources/runs: 10/20/2/2.
- Raw payloads: 0.
- Orphan source records: 0.
- Invalid normalized-payload shapes: 0.
- Unapproved property facts: 0.
- Real units, official records, relationships, and reviews: 0.
- Source/restored ordered payload digest:
  `533ce375ed85b067db144cd66ea37030`.
- In-memory dump size: 234,951 bytes.
- In-memory dump SHA-256:
  `b6297a66dd73e5e0bc8deaed9dfee41309bd79755d0d88bfe9c8bc998909411a`.

## What this does not prove

This exercise did not use production infrastructure, encrypted backup storage,
separately managed keys, audited production access, production private-object
storage, or approved disposable user/review evidence. It therefore does not
prove the RPO/RTO targets, backup-expiry behavior, non-reintroduction of
deleted private evidence, production restore authorization, application
rollback, or a Privacy/Security approval.

The `BACKUP_RESTORE_EXERCISE` and `PRODUCTION_ROLLBACK_EXERCISE` controls
remain false until the corresponding production-like exercises and human
reviews are completed.
