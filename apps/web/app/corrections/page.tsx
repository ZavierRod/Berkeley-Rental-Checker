import Link from "next/link";

export default function CorrectionsPage() {
  return (
    <main className="report-state">
      <p className="eyebrow">Correction access</p>
      <h1>Request a sourced correction</h1>
      <p>
        The full correction and dispute workflow belongs to T21. For now,
        preserve the organization URL and contact the project administrator with
        the source record, corrected value, and authoritative link. No change is
        automatically published.
      </p>
      <Link href="/organizations">Return to organization search</Link>
    </main>
  );
}
