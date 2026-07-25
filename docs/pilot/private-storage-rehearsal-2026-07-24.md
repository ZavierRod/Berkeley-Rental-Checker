# Local durable encrypted private-storage rehearsal

**Date:** 2026-07-24  
**Environment:** Two disposable production API starts, local PostgreSQL, and a
temporary filesystem directory  
**Command:** `pnpm pilot:rehearse-private-storage`  
**Result:** Pass  
**Release effect:** Engineering evidence only;
`DURABLE_ENCRYPTED_PRIVATE_STORAGE` remains `PENDING`

## Adapter and configuration

The API now supports two explicit private-object adapters:

- `encrypted-memory`, retained for tests and local development and still
  forbidden in production; and
- `encrypted-filesystem`, which requires an absolute non-root directory and a
  canonical base64-encoded 32-byte encryption key plus a separate signed
  deletion-journal path and HMAC key.

The filesystem adapter:

- encrypts every object independently with AES-256-GCM and a random 96-bit IV;
- authenticates the logical object key as additional data, preventing an
  encrypted file from being substituted under another object key;
- uses a versioned `BRCENC01` envelope;
- stores files under SHA-256 names instead of exposing logical storage keys;
- writes through an exclusive temporary file, syncs it, atomically renames it,
  and syncs the directory;
- enforces mode `0700` on the directory and `0600` on encrypted objects;
- treats missing reads/deletes idempotently;
- records only a signed opaque-key digest before deletion so a later restore
  can reapply post-backup deletions;
- excludes readiness-probe objects from that journal;
- rejects traversal and malformed object keys; and
- includes write/read/delete in the dependency-aware readiness probe.

Malformed envelopes, ciphertext modification, authentication-tag changes, and
the wrong encryption key fail decryption instead of returning corrupted
private content.

## Exercise

The rehearsal:

1. built the API;
2. created an explicitly prefixed temporary directory and random 32-byte key;
3. wrote a fictional private object;
4. proved the stored bytes did not contain the plaintext;
5. verified directory/file modes `0700`/`0600`;
6. started a production-configured API twice with the same directory and key;
7. received dependency-aware readiness success from both starts;
8. read the original object after both process restarts;
9. deleted it, verified no object remained, and verified one signed journal
   digest contained neither content nor logical object key; and
10. removed the temporary directories and keys.

Automated tests separately cover persistence across adapter instances,
confidentiality, permissions, ciphertext tampering, wrong-key failure,
idempotent deletion, content-free signed deletion events, journal
tamper/wrong-key failure, health-check exclusion, traversal rejection, invalid
key length, and environment-driven provider selection.

## Remaining production work

The temporary directory was not a provisioned durable volume, encrypted
backup, managed object store, or multi-instance shared store. The random key
was not held in a production secret manager or hardware-backed key service.
This exercise did not establish key rotation, disaster recovery, access
logging, capacity limits, geographic residency, backup deletion, RPO/RTO, or
vendor terms. The separate combined restore/deletion exercise is recorded in
`docs/pilot/private-restore-deletion-rehearsal-2026-07-24.md`.

Before launch, Production Security and Privacy must approve the selected
storage topology, volume/object-store durability, secret ownership and
rotation, least-privilege filesystem/container identity, backups, deletion
propagation, access monitoring, incident response, and restore evidence. The
deployed environment must then repeat readiness, retention, account deletion,
backup/restore, and rollback exercises. Until that happens, the production
storage and backup gates remain false.
