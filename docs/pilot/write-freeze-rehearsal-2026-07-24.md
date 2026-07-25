# Local pilot emergency write-freeze rehearsal

**Date:** 2026-07-24  
**Environment:** Disposable local production API process and local PostgreSQL  
**Command:** `pnpm pilot:rehearse-write-freeze`  
**Result:** Pass  
**Release effect:** Engineering evidence only;
`PRODUCTION_ROLLBACK_EXERCISE` remains `PENDING`

## Scenario

An incident owner needs to stop invitations and every API state change while
keeping public property research, health checks, and tenant resources
available. This models the first containment step for a private-data,
publication, ingestion, abuse, or operational incident.

## Control

Setting `PILOT_EMERGENCY_WRITE_FREEZE=true` causes the API middleware to reject
every `POST`, `PUT`, `PATCH`, and `DELETE` request before controller or body
processing. Each rejection returns:

- HTTP 503;
- error code `PILOT_WRITES_FROZEN`;
- `Cache-Control: no-store`;
- `Retry-After: 300`; and
- `X-Pilot-Write-Mode: frozen`.

`GET`, `HEAD`, and `OPTIONS` remain available. The switch is explicitly parsed
by production environment validation; values other than `true` or `false`
fail startup validation.

## Exercised checks

The rehearsal built and started a disposable production API on a temporary
localhost port with the freeze enabled. It proved:

| Surface                                  | Method | Expected            | Result |
| ---------------------------------------- | ------ | ------------------- | ------ |
| Dependency-aware readiness               | GET    | 200                 | Pass   |
| Tenant resources                         | GET    | 200                 | Pass   |
| Property search                          | GET    | 200                 | Pass   |
| Anonymous research request               | POST   | 503 freeze response | Pass   |
| Local pilot registration/invitation path | POST   | 503 freeze response | Pass   |
| Review creation                          | POST   | 503 freeze response | Pass   |
| Correction creation                      | POST   | 503 freeze response | Pass   |
| Internal ingestion                       | POST   | 503 freeze response | Pass   |

The focused configuration suite passed 9 tests and the focused security and
operations suite passed 7 tests. The latter also proves public reads remain
available while the unsafe-method gate is active.

## Limitations and production follow-up

This did not change production state, revoke sessions or shares, deploy a prior
immutable build, restore a production backup, exercise a real outage notice,
deliver an alert, measure RTO, or obtain an incident-owner acknowledgement.
The process was local and disposable.

Before launch, Production Security and the named incident owner must:

1. confirm where the environment switch is controlled and who may change it;
2. exercise the switch on staging and production infrastructure;
3. verify public web resources and an incident notice remain reachable;
4. decide whether sessions, shares, and internal credentials require
   revocation for the selected scenario;
5. execute the immutable-build and database decision portions of the rollback
   record;
6. test alert delivery and acknowledgement; and
7. record timings, sanitized impact, corrective work, and smoke results.

Until that evidence exists, the machine-readable production rollback and alert
gates remain false.
