# Local immutable-artifact/config rollback rehearsal

**Date:** 2026-07-24  
**Environment:** Disposable production-configured API processes, isolated
release bundles, temporary encrypted storage, and local PostgreSQL  
**Command:** `pnpm pilot:rehearse-rollback`  
**Result:** Pass  
**Release effect:** Local engineering evidence only;
`PRODUCTION_ROLLBACK_EXERCISE` remains `PENDING`

## Scenario

The exercise packaged two distinct release bundles from the current compiled
API, distinguished by immutable rehearsal release metadata. Both contained the
same compiled application code; this means the run exercises artifact
selection, configuration rollback, readiness routing, and containment—not a
real application-version downgrade.

The known-good bundle used the local pilot database. The candidate used a
deliberately unreachable database endpoint while retaining working encrypted
private storage. Every process started with the emergency write freeze enabled.

## Exercise

The command:

1. built configuration, database, and API packages;
2. copied the compiled API into isolated candidate and known-good release
   bundles and calculated content hashes;
3. started the known-good bundle with production configuration;
4. confirmed readiness, two public read paths, and write-freeze enforcement;
5. stopped the baseline process;
6. started the candidate with the unreachable database endpoint;
7. confirmed liveness remained healthy, database readiness failed closed,
   private-storage readiness stayed healthy, and writes remained frozen;
8. terminated the candidate instead of routing traffic to an unready release;
9. restarted the exact hashed known-good bundle with its known-good database
   configuration;
10. confirmed readiness, tenant resources, property search, and the write
    freeze after rollback;
11. recalculated the known-good bundle hash and proved it had not changed; and
12. deleted all temporary bundles, storage, keys, and processes.

Observed aggregate output:

```json
{
  "candidateLiveness": "ok",
  "candidateReadiness": "unavailable",
  "candidateStorageReadiness": "ok",
  "knownGoodArtifactUnchanged": true,
  "publicReadsAfterRollback": 2,
  "rehearsalDurationMs": 1722,
  "rollbackDurationMs": 562,
  "rollbackReadiness": "ready",
  "status": "passed",
  "writeFreezeChecks": 3
}
```

## Packaging defect found

The first isolated start failed before health checks because API controllers
import `zod` directly while `apps/api/package.json` did not declare it.
Workspace execution happened to find an unrelated ancestor installation,
masking the production-bundle defect. `zod` is now a direct API runtime
dependency. The rebuilt isolated bundle starts without relying on ancestor
modules.

## Remaining production work

This did not use a hosting control plane, load balancer, immutable registry
digest, deployed secrets, production database, real prior application build,
outage notice, alert provider, session/token revocation, database
restore/forward-fix, or named incident owner. It intentionally made no database
change, so database rollback and deletion-journal application were not invoked.

Before launch, the named incident owner must repeat the documented stop and
rollback scenario against the selected staging and production platform with a
real prior artifact digest. The exercise must include routing removal,
invitation/upload/publication/ingestion disablement, alert acknowledgement,
applicable credential revocation, deployed smoke checks, and—with Privacy
approval—database restore and deletion-journal application if the scenario
requires data rollback. Until that record exists, the production rollback gate
remains false.
