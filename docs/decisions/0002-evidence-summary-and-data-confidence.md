# ADR 0002: Separate evidence summary and data confidence

- **Status:** Accepted
- **Owner:** Product and Trust
- **Decision date:** 2026-07-23
- **Review trigger:** Real Berkeley data and user testing support a different
  transparent presentation without increasing misinterpretation.

## Context

A single score would combine unlike evidence and can make sparse data appear
conclusive. Few known issues with poor source coverage is not the same as a
well-documented clean history.

## Decision

The MVP uses two independent outputs:

1. A label-based **evidence summary** describing the official records and
   verified experiences available for review.
2. A **data confidence** label describing completeness, freshness, match
   quality, and sample size.

The public MVP has no single numeric risk, safety, landlord, or property score
and no best/worst ranking. Component counts, time windows, sample sizes,
freshness, and calculation rules remain visible. Missing data can reduce
confidence but cannot improve the evidence summary.

## Consequences

The summary engine must be deterministic, reproducible, and versioned.
Official records and tenant experiences remain separately inspectable. Numeric
internal diagnostics may be introduced later, but cannot become a public score
without a superseding ADR, bias testing on real data, and a public methodology.
