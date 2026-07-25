"use client";

import React from "react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import {
  privateSavedPropertySchema,
  reportShareCreatedSchema,
  type PrivateSavedProperty
} from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

export function SaveSharePanel({
  propertyId,
  unitId
}: {
  propertyId: string;
  unitId: string | null;
}) {
  const [saved, setSaved] = useState<PrivateSavedProperty | null>(null);
  const [message, setMessage] = useState("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch(`${apiOrigin}/api/saved-properties`, {
          credentials: "include"
        });
        if (!response?.ok) return;
        const body = (await response.json()) as { savedProperties: unknown };
        const rows = privateSavedPropertySchema
          .array()
          .parse(body.savedProperties);
        setSaved(
          rows.find(
            (row) =>
              row.propertyId === propertyId &&
              row.unit?.id === (unitId ?? undefined)
          ) ?? null
        );
      } catch {
        // A public report remains usable when the private account API is absent.
      }
    })();
  }, [propertyId, unitId]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const dollars = String(data.get("askingRent") ?? "").trim();
    const value = {
      applicationDeadline: data.get("applicationDeadline")
        ? new Date(String(data.get("applicationDeadline"))).toISOString()
        : null,
      askingRentCents:
        dollars === "" ? null : Math.round(Number(dollars) * 100),
      listingUrl: String(data.get("listingUrl") ?? "").trim() || null,
      privateNotes: String(data.get("privateNotes") ?? "").trim() || null,
      propertyId,
      state: data.get("state"),
      tourAt: data.get("tourAt")
        ? new Date(String(data.get("tourAt"))).toISOString()
        : null,
      unitId
    };
    const response = await fetch(`${apiOrigin}/api/saved-properties`, {
      body: JSON.stringify(value),
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    if (response.status === 401) {
      setMessage("Sign in to save private hunting details.");
      return;
    }
    if (!response.ok) {
      setMessage("The private save could not be updated.");
      return;
    }
    setSaved(privateSavedPropertySchema.parse(await response.json()));
    setMessage("Private hunting details saved.");
  }

  async function share() {
    const response = await fetch(`${apiOrigin}/api/report-shares`, {
      body: JSON.stringify({ expiresInDays: 30, propertyId, unitId }),
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      method: "POST"
    });
    if (response.status === 401) {
      setMessage("Sign in to create a stable public snapshot.");
      return;
    }
    if (!response.ok) {
      setMessage("The shared snapshot could not be created.");
      return;
    }
    const created = reportShareCreatedSchema.parse(await response.json());
    const url = `${window.location.origin}/share/${created.token}`;
    setShareUrl(url);
    setMessage(
      "Stable 30-day snapshot created. Revoke it from your account at any time."
    );
  }

  return (
    <section
      aria-labelledby="save-share-heading"
      className="report-section save-share-panel"
    >
      <div className="section-heading">
        <p className="eyebrow">Private apartment hunt</p>
        <h2 id="save-share-heading">Save, compare, and share</h2>
        <p>
          Asking rent, deadlines, tour time, listing URL, and notes are private.
          Shared links contain a frozen public report only.
        </p>
      </div>
      <form onSubmit={save}>
        <label>
          Shortlist state
          <select defaultValue={saved?.state ?? "SAVED"} name="state">
            <option value="SAVED">Saved</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </label>
        <label>
          Asking rent (USD)
          <input
            defaultValue={
              saved?.askingRentCents == null
                ? ""
                : String(saved.askingRentCents / 100)
            }
            min="0"
            name="askingRent"
            step="0.01"
            type="number"
          />
        </label>
        <label>
          Application deadline
          <input name="applicationDeadline" type="datetime-local" />
        </label>
        <label>
          Tour time
          <input name="tourAt" type="datetime-local" />
        </label>
        <label>
          Listing URL
          <input
            defaultValue={saved?.listingUrl ?? ""}
            name="listingUrl"
            placeholder="https://"
            type="url"
          />
        </label>
        <label>
          Private notes
          <textarea
            defaultValue={saved?.privateNotes ?? ""}
            maxLength={4000}
            name="privateNotes"
          />
        </label>
        <button type="submit">Save private details</button>
      </form>
      <div className="save-share-actions">
        <button onClick={() => void share()} type="button">
          Create 30-day public snapshot
        </button>
        <Link href="/compare">Compare saved properties</Link>
        <Link href="/auth">Sign in or create an account</Link>
      </div>
      {message ? <p role="status">{message}</p> : null}
      {shareUrl ? (
        <p className="share-result">
          Public snapshot: <a href={shareUrl}>{shareUrl}</a>
        </p>
      ) : null}
    </section>
  );
}
