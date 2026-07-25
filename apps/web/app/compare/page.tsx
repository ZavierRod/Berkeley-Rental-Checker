"use client";

import React from "react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import {
  privateSavedPropertySchema,
  savedPropertyComparisonSchema,
  type PrivateSavedProperty
} from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";
type Comparison = ReturnType<typeof savedPropertyComparisonSchema.parse>;

function words(value: string) {
  return value.toLowerCase().replaceAll("_", " ");
}

export default function ComparePage() {
  const [saved, setSaved] = useState<PrivateSavedProperty[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [message, setMessage] = useState("Loading private saves…");

  useEffect(() => {
    void fetch(`${apiOrigin}/api/saved-properties`, {
      credentials: "include"
    }).then(async (response) => {
      if (response.status === 401) {
        setMessage("Sign in to compare private saved properties.");
        return;
      }
      if (!response.ok) {
        setMessage("Private saves are unavailable.");
        return;
      }
      const body = (await response.json()) as { savedProperties: unknown };
      setSaved(privateSavedPropertySchema.array().parse(body.savedProperties));
      setMessage("");
    });
  }, []);

  function toggle(id: string, checked: boolean) {
    setSelected((current) =>
      checked
        ? current.length < 3
          ? [...current, id]
          : current
        : current.filter((candidate) => candidate !== id)
    );
  }

  async function compare(event: FormEvent) {
    event.preventDefault();
    if (selected.length < 2 || selected.length > 3) {
      setMessage("Choose exactly two or three properties.");
      return;
    }
    const response = await fetch(`${apiOrigin}/api/saved-properties/compare`, {
      body: JSON.stringify({ savedPropertyIds: selected }),
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    if (!response.ok) {
      setMessage("The private comparison could not be loaded.");
      return;
    }
    setComparison(savedPropertyComparisonSchema.parse(await response.json()));
    setMessage("");
  }

  return (
    <main className="compare-shell">
      <p className="eyebrow">Private shortlist</p>
      <h1>Compare two or three properties</h1>
      <p>
        Private hunting details stay in your account. Evidence, scope,
        freshness, provenance, and confidence remain visible for each property.
      </p>
      <form className="compare-picker" onSubmit={compare}>
        <fieldset>
          <legend>Choose two or three saved scopes</legend>
          {saved.map((row) => (
            <label key={row.id}>
              <input
                checked={selected.includes(row.id)}
                disabled={!selected.includes(row.id) && selected.length >= 3}
                onChange={(event) => toggle(row.id, event.target.checked)}
                type="checkbox"
              />
              {row.address}
              {row.unit ? ` · ${row.unit.label}` : " · building"}
            </label>
          ))}
        </fieldset>
        <button type="submit">Compare selected properties</button>
      </form>
      {message ? <p role="status">{message}</p> : null}
      {comparison ? (
        <section className="comparison-grid" aria-label="Property comparison">
          {comparison.entries.map(({ evidence, property, saved: row }) => (
            <article key={row.id}>
              <p className="eyebrow">
                {row.unit ? `${row.unit.label} · unit` : "Building scope"}
              </p>
              <h2>{row.address}</h2>
              <dl>
                <div>
                  <dt>Evidence summary</dt>
                  <dd>{words(evidence.evidenceSummary.label)}</dd>
                </div>
                <div>
                  <dt>Data confidence</dt>
                  <dd>{words(evidence.dataConfidence.label)}</dd>
                </div>
                <div>
                  <dt>Sources</dt>
                  <dd>
                    {evidence.components.sourceCoverage.usable} of{" "}
                    {evidence.components.sourceCoverage.expected} usable;{" "}
                    {evidence.components.sourceCoverage.stale} stale
                  </dd>
                </div>
                <div>
                  <dt>Snapshot</dt>
                  <dd>{new Date(evidence.asOf).toLocaleDateString()}</dd>
                </div>
                <div>
                  <dt>Asking rent</dt>
                  <dd>
                    {row.askingRentCents == null
                      ? "Not saved"
                      : new Intl.NumberFormat("en-US", {
                          currency: "USD",
                          style: "currency"
                        }).format(row.askingRentCents / 100)}
                  </dd>
                </div>
                <div>
                  <dt>Private deadline</dt>
                  <dd>
                    {row.applicationDeadline
                      ? new Date(row.applicationDeadline).toLocaleString()
                      : "Not saved"}
                  </dd>
                </div>
                <div>
                  <dt>Private tour time</dt>
                  <dd>
                    {row.tourAt
                      ? new Date(row.tourAt).toLocaleString()
                      : "Not saved"}
                  </dd>
                </div>
                <div>
                  <dt>Private listing</dt>
                  <dd>
                    {row.listingUrl ? (
                      <a href={row.listingUrl} rel="noreferrer" target="_blank">
                        Open saved listing
                      </a>
                    ) : (
                      "Not saved"
                    )}
                  </dd>
                </div>
              </dl>
              {row.privateNotes ? (
                <p>
                  <strong>Private notes:</strong> {row.privateNotes}
                </p>
              ) : null}
              <p>
                Provenance:{" "}
                {property.sourceCoverage
                  .map((source) => source.source.name)
                  .join(", ") || "No sources checked"}
              </p>
              <Link
                href={`/property/${property.id}${row.unit ? `?unitId=${row.unit.id}` : ""}`}
              >
                Open current report
              </Link>
            </article>
          ))}
        </section>
      ) : null}
      <Link href="/">Search another address</Link>
    </main>
  );
}
