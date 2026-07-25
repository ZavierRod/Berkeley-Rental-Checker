import Link from "next/link";
import React from "react";
import type { ReactNode } from "react";

export function PolicyPage({
  children,
  title
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <main className="organization-shell policy-shell">
      <p className="eyebrow">Pilot policy draft · July 24, 2026</p>
      <h1>{title}</h1>
      <aside className="notice-card" aria-label="Review status">
        <strong>Not yet approved for public launch.</strong>
        <p>
          This engineering draft still requires the human legal, privacy, and
          Trust Operations reviews listed in the pilot release checklist.
        </p>
      </aside>
      {children}
      <nav aria-label="Policy pages" className="policy-nav">
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/disclaimer">Disclaimer</Link>
        <Link href="/review-policy">Review policy</Link>
        <Link href="/corrections">Corrections</Link>
        <Link href="/methodology/evidence-summary">Methodology</Link>
      </nav>
    </main>
  );
}
