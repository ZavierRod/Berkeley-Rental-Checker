# Monetization research workspace

This directory supports the T27 validation gate. It is not evidence that
research happened.

## Before recruiting

1. Product, Privacy, and the research owner approve the protocol in
   `docs/monetization-validation.md`.
2. Confirm adult participants, consent language, compensation, secure note
   storage, and retention/deletion dates.
3. Use `offer-cards.md` without adding hidden evidence, urgency, recurring
   billing, or landlord-funded influence.
4. Copy `session-record-template.md` into an access-controlled research
   workspace. Do not commit raw notes, consent forms, recordings, contact
   details, quotes, or searched addresses here.

## Evidence flow

After a session is quality-checked, add only its coded aggregate fields to
`evidence.json`. The ledger accepts:

- `M###` participant codes that cannot identify a person;
- coarse approved segment codes;
- the randomized offer order and displayed price variants;
- boolean comprehension, changed-decision, qualification, and
  reservation-offered results.

For a real refundable reservation or purchase, store provider records in the
approved payment/research system and add only an `E###` evidence code, amount,
status, type, date, and SHA-256 hash of the provider reference. Never commit a
provider customer ID, payment token, receipt, email, name, address, card data,
or free-text cancellation reason.

`productDecision` remains `null` until Product, Privacy, and Trust accept the
required ADR. The release verifier derives its counts from this ledger and
rejects unknown fields.

Run:

```bash
pnpm test:release
pnpm verify:pilot-release
```

The first command validates fail-closed behavior. The second must continue to
report zero evidence and `FREE_ONLY` until real records are deliberately
entered and reviewed.
