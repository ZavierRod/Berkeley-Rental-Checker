# Monetization validation and no-build decision

**Decision date:** 2026-07-24  
**Task:** T27  
**Current decision:** **Not validated — do not build or expose payments**

This document is a preregistered research plan and evidence ledger. It does not
contain participant findings, reservations, purchases, or approval that have
not happened.

## Evidence audit

Repository and research-material review found:

- zero completed monetization interviews;
- zero completed offer-comparison sessions;
- zero refundable reservations or purchases;
- zero approved price or entitlement decisions; and
- no payment-provider, checkout, webhook, purchase, entitlement, refund, or
  sponsored-credit implementation.

The product specification labels `$9` for one Rental Decision Report and `$24`
for a 30-day, five-report Housing Hunt Pass as hypotheses. Competitor prices are
context, not evidence that Berkeley students will pay for this product.
Therefore T27 is blocked at its first Definition of Done item. Adding a
checkout now would contradict the specification and task prompt.

## Free and paid concepts to test

Every participant first sees the same free report:

- all available public records and source links;
- rent-regulation information and official verification links;
- published verified experiences;
- owner/management profiles and rating context;
- coverage, freshness, confidence, methodology, and correction history;
- basic before-you-sign questions, tenant resources, corrections, and disputes.

The paid concept adds workflow convenience only:

| Concept                  | Deliverables                                                                                                                                                                    | Price variants |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Rental Decision Report   | Stable as-of snapshot, one-page brief, organized timeline, personalized questions/tour checklist, cost worksheet, private notes, sharing, and 30 days of property monitoring    | `$7/$9/$12`    |
| 30-day Housing Hunt Pass | Up to five eligible reports, comparison, private notes/deadlines, shareable snapshots, monitoring during the pass, and one consolidated roommate/parent packet; no auto-renewal | `$19/$24/$29`  |

The mock must say that the report is educational information, not legal advice,
insurance, certification, a safety guarantee, or a UC Berkeley product. It must
show the exact one-time price, expiration, deliverables, data limitations,
eligibility, and proposed refund/credit-restoration terms before asking for a
commitment.

## Preregistered participant plan

Recruit 10–20 adults who currently search for Berkeley rentals or completed a
Berkeley rental search within the prior 12 months. Record only coarse,
voluntary segments needed to assess representation:

- current student versus recent student;
- first-time versus repeat Berkeley renter;
- domestic versus international student experience, optionally self-described;
- undergraduate, graduate, transfer, or other student housing context; and
- whether the participant typically decides alone or with roommates/family.

Do not collect searched addresses, landlord names, protected attributes,
immigration status, verification documents, or participant statements about a
specific identifiable landlord. Use participant codes and store consent
separately from notes.

Each session must:

1. show the complete free concept before either paid concept;
2. ask the participant to explain what remains difficult about a real rental
   decision;
3. randomize price-card order without changing deliverables;
4. ask what, if anything, the paid workflow would change in the decision;
5. test comprehension of the one-time charge, 30-day period, eligibility,
   limitations, and refund rule;
6. capture a stated preference as a weak signal; and
7. offer the same real, non-coercive refundable reservation mechanism to
   qualified participants only after product/privacy approval.

Compensation for research participation must be independent of the purchase or
reservation decision.

## Evidence ledger

Fill this only from completed, consented research.

| Evidence                                  | Current count | Required artifact                                       |
| ----------------------------------------- | ------------: | ------------------------------------------------------- |
| Qualified completed sessions              |             0 | Anonymized session record and consent confirmation      |
| Participants correctly explaining offer   |             0 | Coded comprehension result                              |
| Participants naming a changed decision    |             0 | Coded outcome without an address or landlord identity   |
| Refundable reservations or real purchases |             0 | Aggregate provider record; no card data in this project |
| Refund/cancellation requests              |             0 | Aggregate reason code                                   |
| Explicit product price decision           |             0 | Accepted ADR with owner and date                        |

No conversion rate, preferred price, willingness-to-pay result, or participant
quote may be written until its underlying evidence exists.

The governed machine-readable ledger is
`research/monetization/evidence.json`. Its checked-in arrays are empty and its
product decision is `null`. The release verifier derives counts from that file
rather than trusting hand-entered totals in the release manifest. It rejects
unknown/free-text session fields and accepts only participant/evidence codes,
coarse segments, assigned price/order, boolean coded outcomes, aggregate
transaction state with a hashed provider reference, and a fully accepted
Product/Privacy/Trust decision.

Research-only offer cards, the restricted-workspace session template, ledger
instructions, and the future decision template live in
`research/monetization/`. Completed raw notes and consent/contact records must
not be committed.

## Decision gate

Before payment implementation, Product, Privacy, and Trust must accept a new
ADR that:

- cites at least 10 qualified completed sessions and at least one real,
  refundable reservation or purchase at the selected disclosed price;
- explains representation limits and contradictory findings;
- selects either the single report, the pass, both, or neither;
- freezes coverage-based eligibility without using positive/negative evidence;
- freezes the one-time price, deliverables, expiration, and refund policy;
- confirms that all public evidence and trust functions remain free; and
- rejects landlord influence, personalized pricing, recurring auto-renewal,
  artificial urgency, and sale of user/search/reviewer data.

Passing this minimum does not automatically prove demand; it permits an
explicit product decision. Without the ADR, `paymentsEnabled` must remain
`false` in `config/pilot-release.json`.

## Requirements for a later implementation

If the gate is passed in a future task, implementation must use provider-hosted
one-time checkout so card data never enters this application. It must add
coverage-based eligibility, authenticated replay-safe idempotent webhooks,
purchases, entitlements, receipts, refunds/credit restoration, expiration,
stable paid snapshots, sponsored credits, disclosures, and the complete T27
test matrix. A sponsor must not receive an address or search history without
separate, explicit, specific consent.

Until then:

- no purchase call to action or checkout route may exist;
- no paid eligibility claim may be shown;
- the pilot remains free-only; and
- monetization analytics remain disabled because no monetization flow exists.
