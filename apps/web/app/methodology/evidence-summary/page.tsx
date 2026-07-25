import React from "react";
import Link from "next/link";

export default function EvidenceSummaryMethodologyPage() {
  return (
    <main className="methodology-shell">
      <p className="eyebrow">Public methodology · version 2026-07-24.1</p>
      <h1>Evidence summary and data confidence</h1>
      <p>
        Berkeley Rental Check deliberately publishes two separate labels. It
        does not calculate a safety score, landlord score, best/worst ranking,
        or hidden combined rank.
      </p>
      <section>
        <h2>Evidence-summary rules</h2>
        <p>
          Current signals are active or unknown official records and distinct
          verified tenant reviews with unresolved or partly resolved events. Two
          current official records, two distinct reviews, or one of each
          produces “multiple current signals.” One produces “current signal.”
          Resolved evidence alone produces “historical signals only.”
        </p>
        <p>
          Official records use a visible 36-month historical window. Verified
          experiences use a 24-month publication window. Missing sources never
          count as favorable evidence and never improve this label.
        </p>
      </section>
      <section>
        <h2>Data-confidence rules</h2>
        <p>
          Confidence separately displays source coverage, freshness, entity
          match quality, and tenant sample size. High confidence requires all
          expected sources usable and current, a confirmed current entity
          relationship, and at least three published experiences. Medium
          requires current usable coverage plus an entity match or experience.
          Other combinations are low confidence.
        </p>
      </section>
      <section>
        <h2>Worked fictional examples</h2>
        <div className="example-grid">
          <article>
            <h3>No signals · low confidence</h3>
            <p>
              A fictional property has no displayed records or experiences, but
              three of four expected sources were not checked. Its evidence
              label says only that no signals appear in available evidence;
              confidence is low. It is not described as safe or issue-free.
            </p>
          </article>
          <article>
            <h3>One signal · high confidence</h3>
            <p>
              A fictional property has one active source record, complete
              current coverage, a confirmed manager, and four experiences. Its
              evidence label is “current signal” while data confidence is high.
              High confidence does not erase the signal.
            </p>
          </article>
          <article>
            <h3>Historical signals · medium confidence</h3>
            <p>
              Two fictional records are resolved within 36 months, one source is
              stale, and one experience exists. The evidence label is
              “historical signals only”; the separate confidence label is
              medium.
            </p>
          </article>
        </div>
      </section>
      <section>
        <h2>Reproducibility and history</h2>
        <p>
          Every output stores its rule version, exact scope, as-of date,
          component counts, source states, time windows, and an input
          fingerprint. Recalculation creates a new immutable snapshot only when
          the displayed inputs change. Earlier versions remain interpretable.
        </p>
      </section>
      <Link href="/">Return to property search</Link>
    </main>
  );
}
