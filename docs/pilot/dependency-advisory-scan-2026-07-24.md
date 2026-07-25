# Pilot dependency and container advisory scan

- **Date:** 2026-07-24
- **Production application dependency result:** No known registry advisories
- **Development-tool dependency result:** One unresolved high advisory;
  production-unreachable and not suppressed
- **Database container result:** Unresolved high/critical findings
- **Production gate:** HOLD
- **Production Security approval:** Outstanding

This record contains scan and engineering evidence. It is not a vulnerability
exception, a VEX statement, a container approval, or proof that an eventual
production platform has been scanned.

## JavaScript dependency scan

Initial `pnpm audit --audit-level high` results:

| Dependency | Path             | Initial result | Patched version |
| ---------- | ---------------- | -------------: | --------------- |
| `sharp`    | `next > sharp`   |         1 high | `0.35.3`        |
| `postcss`  | `next > postcss` |         2 high | `8.5.22`        |

The Sharp advisory grouped four inherited libvips CVEs under one high finding.
The complete initial audit reported four vulnerabilities total: three high and
one moderate.

Narrow workspace overrides now replace only `sharp <0.35.0` and
`postcss <=8.5.17`. Because stable Next.js 16.2.11 currently declares
`sharp ^0.34.5`, the Sharp override intentionally crosses its declared minor
range and must remain covered by compatibility testing until stable Next.js
accepts Sharp 0.35 directly.

Verification after remediation:

- `pnpm audit --audit-level high`: no known vulnerabilities;
- `pnpm audit --prod --audit-level high`: no known vulnerabilities;
- in-memory Sharp conversion: Sharp `0.35.3`, libvips `8.18.3`, valid
  94-byte PNG output;
- complete formatting, lint, type-check, 198 TypeScript tests, 6 Python tests,
  23 release-gate tests, production builds, budgets, and HOLD verifier: pass.

CI now runs the production-only audit after frozen-lockfile installation.

### Runtime-dependency/lock refresh recheck

The isolated rollback package check later found that the API imported `zod`
directly without declaring it. After adding that runtime dependency and
refreshing the lockfile, the current full audit surfaced one new high
development-tool finding:

| Dependency        | Path                                   | Finding | Patched version |
| ----------------- | -------------------------------------- | ------: | --------------- |
| `brace-expansion` | `eslint > minimatch > brace-expansion` |  1 high | `5.0.8`         |

Registry advisory `GHSA-mh99-v99m-4gvg` reports unbounded expansion leading to
memory exhaustion for versions through 5.0.7. The only registry-patched line is
5.0.8, while current ESLint dependencies still require older `minimatch`
versions whose CommonJS contract expects the older `brace-expansion` API.

A 5.0.8 override was tested and rejected because it made lint fail with
`expand is not a function`; it was removed rather than masking the advisory or
shipping a broken toolchain. Current evidence is therefore:

- `pnpm audit --prod --audit-level high`: no known vulnerabilities;
- full `pnpm audit --audit-level high`: one high development-only finding;
- no vulnerable package is in the production dependency graph;
- lint receives repository-owned glob patterns, not public request data; and
- the external dependency gate remains false pending a compatible upstream
  ESLint/minimatch update and final deployment-artifact scan.

This is a documented temporary development-tool exposure, not a vulnerability
exception or a claim that the full dependency graph is clean.

## Database image scan

Docker Scout 1.17.1 scanned exact local `linux/amd64` image artifacts:

| Image                           | Digest prefix  | Critical | High | Disposition                                   |
| ------------------------------- | -------------- | -------: | ---: | --------------------------------------------- |
| `postgis/postgis:16-3.4`        | `44126d872ac9` |       13 |  124 | Reject for production use                     |
| `postgis/postgis:16-3.5`        | `f7679289c0a8` |       10 |   92 | Reject for production use                     |
| `postgis/postgis:16-3.5-alpine` | `40f6188236bd` |        1 |   17 | CI improvement, still not production-approved |

The maintained Alpine candidate reduced the scanned packages from 355 to 147
and findings from 137 to 18, but it did not produce a clean result. No finding
was suppressed or marked not affected. The remaining results require
Production Security review of reachability, fix availability, the current
scanner database, upstream refreshes, and the actual production database
platform.

The project now:

- binds the local development database port to `127.0.0.1`;
- uses the maintained `postgis/postgis:16-3.5-alpine` image in ephemeral CI;
- proved all 22 migrations, the approved cohort import, 14 database tests, and
  96 API tests against that CI candidate; and
- removed the disposable verification container and data after the run.

The local compose tag remains at PostGIS 3.4 to avoid silently upgrading an
existing developer volume without an extension-upgrade/restore rehearsal. It
is loopback-only and must not be reused as a production topology.

## Required follow-up

Before `EXTERNAL_DEPENDENCY_ADVISORY_SCAN` or Production Security can be marked
complete:

1. choose the actual production database platform and immutable build/image;
2. generate its current SBOM and high/critical scan;
3. remediate findings or record narrow, owner-approved VEX/exception evidence
   with reachability, compensating controls, and expiration;
4. scan the final application deployment artifact, not only the lockfile;
5. rerun the clean migration, restore, smoke, and rollback exercises on that
   platform; and
6. obtain dated Production Security acceptance.

Until then, `EXTERNAL_DEPENDENCY_ADVISORY_SCAN` remains `PENDING` and launch remains
on HOLD.
