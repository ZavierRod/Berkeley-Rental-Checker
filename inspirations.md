# Berkeley Rental Check — Product Inspirations

_Researched July 23, 2026._

## Product thesis

Berkeley Rental Check should be a **rental due-diligence report**, not a blacklist or a generic review site.

The best version combines:

- The transparent public-record methodology of the NYC Landlord Watchlist
- The ownership and portfolio intelligence of JustFix's Who Owns What
- The structured, verified tenant experiences of Openigloo and RateMyPlace
- The local authority and unit-level detail of the Berkeley Rent Board
- A decision-oriented summary that tells a student what is known, what is unknown, and what to ask next

The product should help a renter make a better decision without pretending that incomplete public data can declare a property "safe" or "unsafe."

---

## 1. NYC Worst Landlord Watchlist

**Reference:** [landlordwatchlist.com](https://www.landlordwatchlist.com/) and its [methodology](https://www.landlordwatchlist.com/about)

### Worth borrowing

- **Public methodology.** The Watchlist explains its inputs, eligibility rules, severity weights, time window, and thresholds.
- **Normalize by unit count.** Raw violation totals make large buildings look worse simply because they are large. Per-unit figures are much more meaningful.
- **Use a time window rather than a one-day snapshot.** Its score uses monthly observations over twelve months, which reduces the effect of a temporary spike or stale snapshot.
- **Weight severity.** Serious health and safety issues should matter more than minor administrative records.
- **Separate property and portfolio views.** A student should be able to inspect one building and then see patterns across the owner or manager's other properties.
- **State exclusions and limitations.** The Watchlist explains which buildings qualify, which do not, and where source data may be incomplete.
- **Give both list and map entry points.** Search should remain primary, but a map is useful for exploration and recognizing geographic patterns.

### Do not copy

- Avoid "worst landlord," blacklist, or shame-oriented language.
- Avoid a single annual rank that can become stale while looking definitive.
- Do not treat an open record as proof that the underlying condition still exists.
- Do not combine unlike record types into one score without showing the components.
- Do not let a dramatic red visual treatment overwhelm dates, source context, and resolution status.

### Berkeley adaptation

Use live report language such as:

- `Records worth reviewing`
- `Questions to investigate`
- `Recent official activity`
- `Limited data available`
- `Management pattern across associated properties`

If a calculated summary is introduced, always show the time window, number of units, source coverage, and calculation beside it.

---

## 2. JustFix — Who Owns What

**References:** [JustFix](https://www.justfix.org/), [Who Owns What guide](https://whoownswhat.justfix.org/en/how-to-use), and an [example building and portfolio report](https://whoownswhat.justfix.org/en/address/BROOKLYN/275/ROCKAWAY%20PARKWAY/summary)

### Worth borrowing

- **Ownership as a graph, not a string.** Connect properties through people, LLCs, agents, site managers, management companies, and shared business addresses.
- **Show why an association exists.** Every owner-to-property link should name its source and relationship type.
- **Portfolio-level context.** Show the number of associated buildings and units, common issue categories, and patterns over time.
- **Local benchmarks.** A per-unit count becomes more understandable when compared with a relevant Berkeley baseline.
- **Candid entity-resolution caveats.** JustFix warns that registrations are self-reported and can be misleading. Berkeley Rental Check should similarly distinguish confirmed, source-reported, and inferred relationships.
- **Timeline plus summary.** Users need both quick signals and the underlying chronology.
- **Action after information.** A report should lead to source records, tenant resources, questions for the tour, or a correction flow.

### Berkeley adaptation

Each ownership or management relationship should have:

```text
entity
relationship_type
source
source_date
valid_from
valid_to
match_method
confidence
last_reviewed_at
```

Never present a shared mailing address or similar name as confirmed common ownership. Label such connections as possible matches until reviewed.

---

## 3. Openigloo

**References:** [Openigloo](https://www.openigloo.com/) and its [App Store product description](https://apps.apple.com/us/app/openigloo-nyc-apartment-finder/id1521697583)

### Worth borrowing

- **Structured review dimensions** instead of relying on a single star rating:
  - Maintenance response
  - Cleanliness
  - Pests
  - Heat, water, and ventilation
  - Noise
  - Security
  - Management communication
  - Privacy and notice before entry
  - Deposit handling
  - Listing accuracy
- **Anonymous but verified tenant reviews.**
- **Separate building and landlord or manager profiles.**
- **Evidence attachments** that can support a review, provided they remain private by default and are carefully redacted.
- **Historical context** such as permits, rent trends, renewal expectations, and tenant turnover when reliable data is available.
- **Positive as well as negative experiences.** A due-diligence platform should be able to surface well-managed buildings, not only problems.

### Do not copy

- Do not mix sponsored listings or paid placement into the evidence report.
- Do not put important public facts behind a paywall during the trust-building phase.
- Do not let an overall star rating flatten serious health issues and minor annoyances into the same signal.

---

## 4. RateMyPlace

**References:** [RateMyPlace](https://ratemyplace.org/), its [about and privacy approach](https://ratemyplace.org/about), and its [scoring methodology](https://ratemyplace.org/methodology)

### Worth borrowing

- **Evidence-based review questions.** RateMyPlace separates unit quality, building quality, and landlord experience rather than asking for an unstructured opinion.
- **Privacy by product design.** It displays tenancy dates as seasons rather than exact dates, removes personally identifying information, and moderates before publication.
- **Recency weighting.** Newer reports should count more, while older history remains visible.
- **Health-sensitive weighting.** Mold, pests, plumbing, climate control, structure, and security deserve more prominence than cosmetic issues.
- **Worked scoring examples.** If Berkeley Rental Check ever publishes a numeric score, a renter should be able to reproduce it from the explanation.
- **A clear dispute process.** Disagreement alone should not erase a verified negative review, but factual or policy violations need a documented review path.

### Berkeley adaptation

Keep three independent review summaries:

1. **Unit experience**
2. **Building experience**
3. **Owner or management experience**

This prevents a noisy unit from automatically becoming a claim about an entire portfolio, or a management complaint from being presented as a building-code fact.

---

## 5. Berkeley Rent Board

**References:** [Unit Information Lookup](https://rentboard.berkeleyca.gov/services/unit-information-lookup) and [rental registration guidance](https://rentboard.berkeleyca.gov/rights-responsibilities/registration)

### Worth borrowing

- **Address-first lookup with unit-level results.**
- **Plain-language explanations** for unfamiliar status codes and rent concepts.
- **A strong distinction between fully and partially covered units.**
- **Visible data limitations.** The Rent Board notes that records may be outdated or inaccurately reported and explains common causes.
- **A correction path tied to the authoritative agency.**
- **No account required for basic lookup.**

### Berkeley-specific opportunity

The report should translate official fields into a compact explanation:

```text
What the record says
What that may mean
What it does not prove
When it was last updated
Where to verify it
What to ask before signing
```

Do not infer that a blank field means "not rent controlled," "no violations," or "no complaints." A blank value may simply mean unavailable, not applicable, not reported, or not yet imported.

---

## Recommended product ideas to add before building

### 1. Use a two-axis summary

Do not launch with one opaque "risk score." Show:

- **Evidence summary:** what official records and verified tenants report
- **Data confidence:** how complete, current, and well-matched the underlying data is

A property can have few known issues and low data confidence. Those are not the same as a clean record.

### 2. Make every report a decision brief

The top of the property report should answer:

1. What do we know?
2. What is unclear or missing?
3. What should I ask before signing?
4. Where can I verify this?

This is more useful to a student than a dashboard full of counts.

### 3. Preserve scope everywhere

Every fact or experience should visibly belong to one scope:

- Unit
- Building
- Owner
- Management company
- Portfolio
- Neighborhood

Never silently promote a unit-level report into a building-wide claim.

### 4. Add a source-coverage panel

Show which sources were checked, the last retrieval time, and their result:

```text
Berkeley Rent Board       Found data       Updated July 2026
Building permits          Found data       Updated July 2026
Housing inspections       No matching data Checked July 2026
Verified tenant reports   2 reports        Latest Spring 2026
Ownership                 Partial match    Needs review
```

Use `No matching data found`, not `No issues`.

### 5. Track changes, not just current state

Store snapshots so the report can later say:

- Three records were resolved since the prior update.
- Management changed in January 2026.
- A permit was issued after the last tenant review.
- The source revised or removed a record.

Change history makes the product fairer and more informative than a permanent negative label.

### 6. Separate reported, verified, and inferred claims

Use consistent provenance badges:

- `Official source`
- `Verified tenant experience`
- `Owner or manager response`
- `Platform calculation`
- `Possible entity match`
- `Data unavailable`

Every number should be traceable to one or more underlying records.

### 7. Design reviews around events

In addition to ratings, ask:

- What happened?
- How often did it happen?
- When was it reported to management?
- How quickly did management respond?
- Was it resolved?
- Did it recur?
- Was the issue limited to the unit or building-wide?

This produces actionable information and more defensible reviews than broad character judgments.

### 8. Build a mobile "tour mode"

A student viewing an apartment should be able to open a short checklist:

- Confirm the exact unit and management company.
- Ask whether the unit is fully or partially covered.
- Test water pressure, heat, locks, windows, outlets, and ventilation.
- Look for moisture, pests, and signs of recent cosmetic cover-up.
- Ask which utilities and recurring fees are excluded from rent.
- Ask for promises or repairs in writing.
- Save private notes for comparing properties.

Private tour notes should never become public reviews automatically.

### 9. Treat no-result searches as a real product state

When no property matches:

- Offer close address matches.
- Let the user request research without creating an account.
- Provide direct official lookup links.
- Give the universal before-you-sign checklist.
- Record the normalized unmatched address for coverage planning without attaching user identity.

### 10. Support fair updates and corrections from day one

Every report should include:

- `Report incorrect information`
- `Claim or clarify a management relationship`
- `Submit evidence of resolution`
- `Dispute a tenant review`
- A visible `Under review` state
- A correction log for material changes

Corrections should append to history rather than silently rewriting it when possible.

### 11. Create stable, shareable report snapshots

Students often decide with roommates, parents, or guarantors. Allow a report to be shared with an `as of` date so everyone sees the same evidence set. A later visit can clearly show what changed.

### 12. Build for the Berkeley housing calendar

The experience should work especially well during high-pressure spring leasing:

- Fast mobile address lookup
- Save two or three finalists
- Side-by-side comparison
- Share with roommates
- A deadline-aware checklist
- A reminder to verify unresolved questions before paying a deposit

---

## Recommended MVP report layout

```text
Address and unit selector

Decision brief
├── What we found
├── What is unclear
└── Questions to ask

Rent regulation
├── Coverage type
├── Unit-level fields
└── Official lookup link

Official history
├── Active, resolved, and unknown status
├── Timeline
└── Source links and freshness

Verified tenant experience
├── Unit
├── Building
└── Management

Owner and management
├── Current relationships
├── Possible relationships
└── Associated properties

Data coverage and methodology

Corrections, resources, save, compare, and share
```

---

## Decisions to settle before implementation

1. **Primary object:** Start at the property level, but support a unit selector because rent coverage and tenant experience may differ by unit.
2. **Scoring:** Use label-based summaries and component counts in the MVP. Delay a single numeric score until real Berkeley data can be tested for bias and completeness.
3. **Ownership confidence:** Define explicit thresholds for confirmed, probable, possible, and rejected entity matches.
4. **Review verification:** Decide what evidence is accepted, who can view it, and exactly when it is deleted.
5. **Owner responses:** Decide whether responses attach to individual reviews, appear only as a general profile statement, or are handled through disputes and corrections.
6. **Freshness targets:** Define a refresh schedule and stale-data threshold for every source before ingestion code is written.
7. **Public-data rights:** Confirm which Berkeley sources permit automated access, storage, and republication.
8. **Safety language:** Have review guidelines, correction policy, privacy policy, and high-risk-claim escalation rules drafted before collecting public reviews.

---

## Suggested first prototype

Before building the full stack, create one realistic static report for a fictional Berkeley property with:

- Two units with different rent-regulation coverage
- One active official record, one resolved record, and one unknown-status record
- Two verified tenant experiences from different years
- A management company connected to three other properties
- Incomplete ownership confidence
- A visible source-coverage panel
- A correction state
- A mobile tour checklist

Test that single report with five to ten students. Ask them what they believe the report is claiming, what they would ask the landlord, and whether they can distinguish official data from tenant experience. Misinterpretations found here will be cheaper to fix than after the database and scoring system are built.
