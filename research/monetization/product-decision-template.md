# T27 product decision template

Create a numbered ADR only after the evidence gate is met. This template is not
an accepted decision.

- Decision ID:
- Status: Proposed / Accepted / Rejected
- Decision date:
- Product owner:
- Privacy owner:
- Trust owner:
- Evidence-ledger version/commit:
- Qualified sessions:
- Active refundable reservations/purchases:
- Representation limits:
- Contradictory findings:

## Decision

- Selected offer: Single / Pass / Both / Neither
- Single one-time price, if selected:
- Pass one-time price and duration, if selected:
- Exact deliverables:
- Coverage eligibility policy/version:
- Automatic refund/credit-restoration policy/version:
- Sponsored-credit consent boundary:

## Non-negotiable trust constraints

- All public evidence, sources, reviews, corrections, disputes, confidence,
  methodology, questions, and tenant resources stay free.
- Eligibility uses coverage/components only, never positive or negative
  evidence.
- No landlord influence, paid placement, paid badge, personalized pricing,
  recurring auto-renewal, artificial urgency, referral pressure, or data sale.
- Card data stays with hosted checkout.
- A purchase cannot influence search, evidence, wording, moderation, ratings,
  corrections, or source selection.

## Implementation authorization

Payment implementation is authorized only when status is Accepted and Product,
Privacy, and Trust have each signed. Otherwise leave `productDecision: null`,
`paymentsEnabled: false`, and `mode: FREE_ONLY`.
