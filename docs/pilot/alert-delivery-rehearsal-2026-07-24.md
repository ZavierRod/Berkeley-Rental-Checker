# Local pilot alert-delivery rehearsal

**Date:** 2026-07-24  
**Environment:** Built API delivery module and disposable localhost receiver  
**Command:** `pnpm pilot:rehearse-alert-delivery`  
**Result:** Pass  
**Release effect:** Engineering evidence only; `ALERT_DELIVERY_TEST` remains
`PENDING`

## Contract and controls

Operational alert delivery is disabled by default. Enabling it requires:

- `ALERT_DELIVERY_ENABLED=true`;
- an alert receiver URL;
- a non-placeholder secret of at least 32 characters; and
- HTTPS for the receiver URL in production.

The payload contains only eight fixed operational fields: schema version,
opaque alert ID, fixed alert type, fixed severity, fixed state, environment,
timestamp, and fixed summary code. It has no free-text metadata, request ID,
address, search, property/unit/review/verification ID, account/session/token,
request body, document data, or user-agent field.

Each request includes:

- `X-BRC-Alert-Id`, retained across retries for receiver deduplication;
- `X-BRC-Alert-Timestamp`; and
- `X-BRC-Alert-Signature`, an HMAC-SHA256 signature over
  `timestamp.payload`.

Delivery uses three bounded attempts. Success requires a response no larger
than 1,024 bytes containing exactly the matching alert ID and
`acknowledged: true`. HTTP errors, network errors, invalid JSON, oversized
responses, extra fields, and mismatched acknowledgements do not count as
delivery.

The administrator-only
`POST /api/internal/operations/alerts/test` endpoint sends the fixed
`DELIVERY_TEST` alert. It returns a fail-closed 503 while delivery is
unconfigured.

## Exercise

The disposable receiver:

1. verified the HMAC signature and fixed alert ID;
2. intentionally returned HTTP 503 on the first request;
3. verified the second request used the identical payload, signature, and
   alert ID; and
4. returned a matching acknowledgement on the second attempt.

The sender reported:

- two attempts;
- signature verified;
- payload stable across retry;
- matching acknowledgement; and
- overall pass.

Automated tests additionally prove three-attempt failure for mismatched
acknowledgements, deterministic signature verification, the strict payload
allowlist, configuration validation, administrator authorization, and
fail-closed disabled behavior.

## Remaining production work

This receiver was local and disposable. It was not the production alert
provider, did not page a named human, did not exercise the production secret
store or network path, and did not measure an on-call acknowledgement time.

Before launch, Production Security and the named support/incident owner must
configure the selected receiver, run the test endpoint from the deployed
environment, verify the receiver's replay window and deduplication behavior,
acknowledge the alert through the real on-call path, record timing, and test a
representative firing/resolution pair. Until then, the production
`ALERT_DELIVERY_TEST` remains `PENDING`.
