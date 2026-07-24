# T03 findings and changes report

## Current study state

- **Status:** Awaiting actual sessions
- **Sessions completed:** 0 of 5–10
- **Synthesis date:** Not available
- **Prototype changes from research:** None

No completed usability-session notes were present in the repository when these
materials were prepared. Findings must not be invented, and the static
prototype must not be revised in the name of research until actual notes are
available.

Files `sessions/P01.md` through `sessions/P05.md` are explicitly marked
placeholders. Their presence does not change the completed-session count.

## Synthesis method

After 5–10 sessions:

1. Read every anonymized session note.
2. Cluster observations by provenance, scope, status, data confidence, missing
   data, and next action.
3. Create a finding when either:
   - the same decision-relevant problem appears in at least two sessions, or
   - one session exposes a high-severity risk of a materially unsupported
     conclusion.
4. Include contrary evidence and the number of sessions in which the behavior
   was observed.
5. Prefer the smallest interface change that directly addresses the finding.
6. Re-test any changed comprehension path and preserve unrelated prototype
   behavior.

Frequency supports prioritization but does not replace severity or judgment.
Do not claim statistical generalizability from a 5–10 person study.

## Findings

Complete from actual session evidence only.

| ID  | Finding | Evidence and session IDs | Frequency | Severity | Decision | Status |
| --- | ------- | ------------------------ | --------- | -------- | -------- | ------ |
|     |         |                          |           |          |          |        |

## Finding-to-change traceability

Every prototype change must map to a finding above. If there is no finding ID,
do not make the change under T03.

| Change ID | Finding ID | Exact prototype change         | Files | Verification                             | Result            |
| --------- | ---------- | ------------------------------ | ----- | ---------------------------------------- | ----------------- |
| None      | —          | No research-backed changes yet | —     | Repository inspected for completed notes | Awaiting sessions |

## Unresolved findings

Add every deferred or unresolved finding to the `tasks.md` discovered backlog
and reference its backlog ID here.

| Finding ID | Backlog ID | Reason unresolved                 | Recommended next step |
| ---------- | ---------- | --------------------------------- | --------------------- |
| —          | —          | No findings exist before sessions | Complete the study    |

## Exact action required to unblock T03

The user or a human research collaborator must:

1. Run at least five actual sessions using `moderated-test-script.md`.
2. Replace placeholders `docs/usability/sessions/P01.md` through at least
   `P05.md` with one anonymized completed copy of `session-notes-template.md`
   per participant.
3. Confirm the notes contain no names, contact details, exact addresses, real
   landlord names, protected characteristics, financial details, legal
   disputes, or verification documents.
4. Provide those completed notes in this repository and ask Codex to resume
   T03.

Once supplied, the notes can be synthesized and only repeated or high-impact
findings may drive prototype changes.
