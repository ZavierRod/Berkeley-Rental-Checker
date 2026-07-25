# Combined private-evidence restore/deletion rehearsal

**Date:** 2026-07-24  
**Environment:** Disposable Docker PostgreSQL databases, temporary encrypted
filesystem object directories, and random rehearsal-only keys  
**Command:** `pnpm pilot:rehearse-private-restore`  
**Result:** Pass  
**Release effect:** Local engineering evidence only;
`BACKUP_RESTORE_EXERCISE` and `DURABLE_ENCRYPTED_PRIVATE_STORAGE` remain
`PENDING`

## Control exercised

Deleting an object after a backup is not sufficient by itself: restoring the
older database and object backup can restore both the encrypted bytes and the
old non-deleted metadata. The rehearsal therefore exercised a separate,
append-only deletion journal:

- the object adapter appends and syncs a deletion entry before unlinking an
  object;
- each entry contains only schema version, random event ID, deletion time, and
  SHA-256 of the opaque storage key;
- entries are authenticated with HMAC-SHA-256;
- neither the logical storage key, document content, user identity, property,
  correction, nor review identifier is written to the journal;
- health-check objects are excluded;
- configuration rejects a journal path inside the object-storage directory;
  and
- the restore applier defaults to dry-run and requires
  `PRIVATE_DELETION_RESTORE_APPLY=true` to mutate restored state.

The applier verifies the complete journal before touching state. It matches
verified hashes to restored private metadata, removes the corresponding hashed
object file first, then marks verification or correction evidence deleted and
nulls the storage key, upload time, content type, byte size, and content hash.
Reruns are idempotent.

## Exercise

The command:

1. created explicitly prefixed disposable source and restore databases;
2. replayed all migrations and imported the approved ten-property manifest;
3. created one fictional user/correction/evidence row and one encrypted
   fictional object;
4. captured a pre-deletion PostgreSQL dump and object-directory backup;
5. deleted the live object, producing one signed content-free journal digest,
   and minimized its live metadata;
6. restored the older database and object backup into isolated targets;
7. proved that this naive restore reproduced the privacy risk by making the
   old object and active metadata available again;
8. ran the journal applier in dry-run and found exactly one affected metadata
   row without changing it;
9. modified the deletion timestamp in a copied journal and proved signature
   verification rejected it without changing restored state;
10. applied the authentic journal, removed exactly one encrypted object,
    cleared exactly one metadata row, and proved the object could no longer be
    read;
11. reran the application and observed zero further changes; and
12. removed both databases, directories, and random keys.

The output was:

```json
{
  "backupRiskReproduced": true,
  "contentFreeSignedJournal": true,
  "deletedEvidenceReintroduced": false,
  "dryRunMatchedRows": 1,
  "metadataRowsCleared": 1,
  "objectRowsRemoved": 1,
  "rerunChanges": 0,
  "status": "passed",
  "tamperedJournalRejected": true
}
```

Focused tests also cover wrong-key rejection, content-free journal bytes,
restrictive permissions, duplicate deletion entries, health-check exclusion,
malformed/tampered entries, and configuration separation.

## Remaining production work

This did not exercise a production database, encrypted backup service, managed
key/HMAC secret, durable append-only ledger, object versioning/lifecycle,
cross-region recovery, multi-instance writers, or approved RPO/RTO. A journal
on the same failure domain as the object backup would not provide the required
protection.

Before launch, Privacy and Production Security must approve an independently
durable deletion-ledger topology, access and retention policy, concurrency
semantics, monitored append failures, key rotation, encrypted backup and
restore procedure, and deletion propagation through every retained backup.
The deployed production exercise must repeat the stale-backup scenario and
record named operator acknowledgement. Until then, the machine-readable
production storage and restore controls remain `PENDING`.
