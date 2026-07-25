# Local pilot accessibility and responsive-layout rehearsal

**Date:** 2026-07-24  
**Environment:** Local production builds at `localhost`; approved
ten-property manifest imported  
**Release effect:** Engineering evidence only; `MANUAL_ACCESSIBILITY_PASS`
remains `PENDING`

## Scope exercised

- Opened the production homepage and one approved real-property report in the
  in-app Chromium browser.
- Verified that the address autocomplete exposes a named combobox, expanded
  listbox, selected option, result count status, and keyboard selection with
  Enter.
- Verified that keyboard selection opened the canonical approved report.
- Inspected the report's semantic headings, regions, status text, controls,
  provenance links, historical-data qualification, and explicit empty states.
- Tested the homepage and report at a 640 CSS-pixel viewport as a 200% reflow
  equivalent for a 1280 CSS-pixel desktop viewport.
- Tested the homepage and report at a 390×844 CSS-pixel mobile viewport.
- Checked both constrained layouts for document-width overflow and inspected
  viewport screenshots.
- Checked captured browser warnings and errors after the flows.

## Results

| Check                         | Result | Evidence                                                                                                                                    |
| ----------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Approved-address autocomplete | Pass   | One named combobox exposed one selected option and a live “1 pilot match available” status                                                  |
| Keyboard result selection     | Pass   | Enter opened the canonical real-property report                                                                                             |
| Report labeling               | Pass   | Historical 2023 classification/count, APN, retrieval/update dates, source links, and unchecked later-domain empty states remained explicit  |
| 640px reflow equivalent       | Pass   | Homepage and report document widths equaled the 640px viewport; no horizontal overflow                                                      |
| 390×844 mobile layout         | Pass   | Homepage and report document widths equaled the 390px viewport; no horizontal overflow; report actions remained at least 44 CSS pixels high |
| Browser console               | Pass   | No warnings or errors were captured                                                                                                         |

The first report run exposed a server-side defect that the report's explicit
error state safely contained: a non-UUID sentinel used to suppress unit rows at
building scope caused the guidance query to fail. The sentinel was replaced
with an empty UUID filter, and a building-scope regression case was added.
After the fix, all eight guidance API tests and the full repository gate
passed. A direct request against the rebuilt production API returned the
versioned building-scope question response without an API error.

The skip link and stable `#main-content` target were present and visibly
focusable in the constrained layout. The automated component suite remains the
authoritative keyboard regression evidence for skip activation and the full
autocomplete key matrix.

## Explicit limitations and remaining release work

This run did **not** use browser chrome at a confirmed 200% zoom setting. The
640px viewport is a standards-relevant reflow equivalent, not a claim that
actual zoom behavior was manually certified. It also did not use VoiceOver,
NVDA, a physical mobile device, staging/production infrastructure, or an
independent accessibility tester.

Before the release gate can change, an accountable tester must record:

1. actual 200% browser zoom on the deployed production build;
2. VoiceOver and NVDA passes for search, report, authentication, private
   review, correction, and moderation-critical flows;
3. representative physical mobile and desktop checks; and
4. any defects, fixes, and retest evidence in the pilot smoke record.

Until then, `MANUAL_ACCESSIBILITY_PASS` remains `PENDING` and T28
remains on HOLD.
