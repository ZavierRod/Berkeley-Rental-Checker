"use client";

import React from "react";
import { useEffect, useState } from "react";

import {
  publicCorrectionContextSchema,
  type PublicCorrectionContext
} from "@repo/types";
import { EvidenceLabel } from "@repo/ui";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

export function CorrectionContext({ endpoint }: { endpoint: string }) {
  const [context, setContext] = useState<PublicCorrectionContext | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${apiOrigin}${endpoint}`);
        if (!response.ok) throw new Error();
        setContext(publicCorrectionContextSchema.parse(await response.json()));
      } catch {
        setFailed(true);
      }
    }
    void load();
  }, [endpoint]);

  if (failed) {
    return (
      <p className="correction-context-error" role="status">
        Correction status is temporarily unavailable.
      </p>
    );
  }
  if (context === null) return null;
  if (!context.underReview && context.materialChanges.length === 0) return null;

  return (
    <section className="report-section correction-context">
      {context.underReview ? (
        <div className="under-review-banner" role="status">
          <EvidenceLabel tone="status">Under review</EvidenceLabel>
          <p>
            {context.underReviewCount} material correction{" "}
            {context.underReviewCount === 1 ? "request is" : "requests are"}{" "}
            being reviewed. Existing source information remains visible while
            the evidence is assessed.
          </p>
        </div>
      ) : null}
      {context.materialChanges.length > 0 ? (
        <>
          <h2>Material change history</h2>
          <ol className="material-change-list">
            {context.materialChanges.map((change) => (
              <li key={change.id}>
                <strong>{change.targetLabel}</strong>
                <p>{change.summary}</p>
                <small>
                  Effective{" "}
                  {new Intl.DateTimeFormat("en-US", {
                    dateStyle: "medium"
                  }).format(new Date(change.effectiveAt))}
                </small>
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </section>
  );
}
