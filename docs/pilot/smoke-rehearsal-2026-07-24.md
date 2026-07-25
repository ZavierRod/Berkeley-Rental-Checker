# Local production-build pilot smoke rehearsal

**Date:** 2026-07-24  
**Environment:** Disposable production-build API and web processes,
disposable PostgreSQL database, temporary encrypted private storage, fictional
accounts/content, and the exact approved ten-property cohort  
**Command:** `pnpm pilot:rehearse-smoke`  
**Result:** Pass  
**Release effect:** Local engineering evidence only;
`PRODUCTION_SMOKE_EXERCISE` remains `PENDING`

## Scope

The command builds the current API and web artifacts, creates a narrowly named
disposable database, applies all migrations, seeds fictional workflow fixtures,
imports the governed ten-property cohort, starts the API with production
configuration and encrypted filesystem storage, and starts the production web
artifact. It then performs HTTP checks without retaining raw responses in its
result.

The passing run covered:

1. liveness, database/private-storage readiness, request IDs, and defensive
   headers;
2. exact approved-address search, the real basic report, provenance-aware
   source coverage, evidence summary, questions, and tenant resources;
3. a complete no-result path, anonymous normalized deduplication, and proof
   that a research request did not auto-publish a property;
4. the home, real property, Terms, Privacy, Disclaimer, Review Policy,
   Corrections, Methodology, and Resources web routes;
5. absence of a checkout API and prohibited payment calls to action;
6. unauthenticated denial, cross-site write denial, registration, production
   session-cookie flags, and authenticated session access;
7. real/fictional property save, comparison, stable public-only sharing,
   private-content exclusion, revocation, and post-revocation denial;
8. an approved-real-property correction and account visibility;
9. fictional building-scoped private review draft and submission;
10. administrator/moderator access, pending-review queue visibility,
    privacy-safe aggregate metrics, and an idempotent empty retention rerun;
    and
11. logout and session revocation.

Sanitized aggregate output:

```json
{
  "checks": [
    "liveness-readiness",
    "approved-property-public-report",
    "no-result-deduplication-no-autopublish",
    "web-policy-routes-free-only",
    "authentication-authorization",
    "save-compare-share-revoke",
    "correction-submit",
    "private-review-submit",
    "moderation-metrics-retention",
    "logout-revocation"
  ],
  "status": "passed"
}
```

The script always stops both processes, force-drops only a database matching
its `brc_smoke_<12 hex characters>` guard, and removes temporary storage and
keys, including after a failed assertion.

## Defects found and fixed

The first complete workflow run found two defects that narrower tests had not
covered:

- Save/share scope validation still required `isFictional: true`, so approved
  real pilot reports could be searched and viewed but not saved or shared.
  Eligibility now uses `PropertiesService.findPublicProperty`, the same
  provenance-aware fail-closed gate used by the public report. A disabled or
  unapproved real source therefore still removes the property from decision
  support.
- The moderation queue passed database-only review-detail fields into a strict
  contract and returned 500 for a submitted building review. Queue
  serialization now explicitly projects the allowed detail fields.

Both paths have API regression tests, and the corrected disposable smoke run
passes.

## Deliberate limitations

This is not a staging or production exercise. It does not prove DNS/TLS,
hosting configuration, deployed secrets, managed storage, production database
permissions, real email/alert delivery, load-balancer routing, external
monitoring, upload scanning, moderator publication, account deletion under a
named operator, or a real browser/device/assistive-technology flow. It uses
fictional identities and content and does not publish, contact, or research an
external source.

Before launch, a named tester and support/incident owner must repeat the full
smoke matrix against the deployed HTTPS release using approved disposable
identities, record only sanitized request IDs, and attach the completed
smoke-run record. Until then, `PRODUCTION_SMOKE_EXERCISE` remains `PENDING`.
