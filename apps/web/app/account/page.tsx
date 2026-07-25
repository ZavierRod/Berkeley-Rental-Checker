"use client";

import React from "react";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

import {
  accountExportSchema,
  privateCorrectionSchema,
  privateReportShareSchema,
  privateReviewSchema,
  privateSavedPropertySchema,
  sessionResponseSchema,
  type AuthenticatedUser,
  type PrivateCorrection,
  type PrivateReview
} from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

type State =
  | { status: "loading" }
  | { status: "signed-out" }
  | { message: string; status: "error" }
  | { status: "ready"; user: AuthenticatedUser };
type ReportShare = ReturnType<typeof privateReportShareSchema.parse>;

export default function AccountPage() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [message, setMessage] = useState("");
  const [reviews, setReviews] = useState<PrivateReview[]>([]);
  const [corrections, setCorrections] = useState<PrivateCorrection[]>([]);
  const [savedProperties, setSavedProperties] = useState<
    ReturnType<typeof privateSavedPropertySchema.parse>[]
  >([]);
  const [reportShares, setReportShares] = useState<ReportShare[]>([]);
  const [notices, setNotices] = useState<
    Array<{
      createdAt: string;
      id: string;
      message: string;
      noticeType: string;
      readAt: string | null;
    }>
  >([]);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`${apiOrigin}/api/auth/session`, {
        credentials: "include"
      });
      if (response.status === 401) {
        setState({ status: "signed-out" });
        return;
      }
      if (!response.ok) throw new Error();
      const session = sessionResponseSchema.parse(await response.json());
      const reviewResponse = await fetch(`${apiOrigin}/api/reviews`, {
        credentials: "include"
      });
      if (!reviewResponse.ok) throw new Error();
      const reviewBody = (await reviewResponse.json()) as { reviews: unknown };
      setReviews(privateReviewSchema.array().parse(reviewBody.reviews));
      const [correctionResponse, noticeResponse, savedResponse, shareResponse] =
        await Promise.all([
          fetch(`${apiOrigin}/api/account/corrections`, {
            credentials: "include"
          }),
          fetch(`${apiOrigin}/api/account/notices`, {
            credentials: "include"
          }),
          fetch(`${apiOrigin}/api/saved-properties`, {
            credentials: "include"
          }),
          fetch(`${apiOrigin}/api/account/report-shares`, {
            credentials: "include"
          })
        ]);
      if (
        !correctionResponse.ok ||
        !noticeResponse.ok ||
        !savedResponse.ok ||
        !shareResponse.ok
      )
        throw new Error();
      setCorrections(
        privateCorrectionSchema
          .array()
          .parse((await correctionResponse.json()).corrections)
      );
      setNotices((await noticeResponse.json()).notices);
      setSavedProperties(
        privateSavedPropertySchema
          .array()
          .parse((await savedResponse.json()).savedProperties)
      );
      setReportShares(
        privateReportShareSchema
          .array()
          .parse((await shareResponse.json()).shares)
      );
      setState({ status: "ready", user: session.user });
    } catch {
      setState({
        message: "The private account API is unavailable.",
        status: "error"
      });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(`${apiOrigin}/api/account/profile`, {
      body: JSON.stringify({
        displayName: String(form.get("displayName") ?? ""),
        locale: String(form.get("locale") ?? "en-US")
      }),
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      method: "PATCH"
    });
    if (response.ok) {
      setMessage("Private profile updated.");
      await load();
    } else {
      setMessage("Profile update failed.");
    }
  }

  async function exportAccount() {
    const response = await fetch(`${apiOrigin}/api/account/export`, {
      credentials: "include"
    });
    if (!response.ok) {
      setMessage("Account export failed.");
      return;
    }
    const accountExport = accountExportSchema.parse(await response.json());
    const blob = new Blob([JSON.stringify(accountExport, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "berkeley-rental-check-account.json";
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage("Private account export prepared.");
  }

  async function logout() {
    await fetch(`${apiOrigin}/api/auth/logout`, {
      credentials: "include",
      method: "POST"
    });
    setState({ status: "signed-out" });
  }

  async function revokeShare(shareId: string) {
    const response = await fetch(`${apiOrigin}/api/report-shares/${shareId}`, {
      credentials: "include",
      method: "DELETE"
    });
    setMessage(
      response.ok ? "Public snapshot link revoked." : "Revocation failed."
    );
    if (response.ok) await load();
  }

  async function deleteAccount() {
    if (!window.confirm("Delete this local account and revoke all sessions?")) {
      return;
    }
    const response = await fetch(`${apiOrigin}/api/account`, {
      credentials: "include",
      method: "DELETE"
    });
    if (response.ok) setState({ status: "signed-out" });
    else setMessage("Account deletion failed.");
  }

  if (state.status === "loading") {
    return (
      <main aria-busy="true" className="report-state">
        <h1>Loading private account…</h1>
      </main>
    );
  }
  if (state.status === "signed-out") {
    return (
      <main className="report-state">
        <h1>Sign in required</h1>
        <Link href="/auth">Open local sign in</Link>
        <Link href="/">Continue public research</Link>
      </main>
    );
  }
  if (state.status === "error") {
    return (
      <main className="report-state" role="alert">
        <h1>Account unavailable</h1>
        <p>{state.message}</p>
      </main>
    );
  }

  return (
    <main className="account-shell">
      <p className="eyebrow">Private account</p>
      <h1>{state.user.profile.displayName}</h1>
      <p>
        {state.user.email} · {state.user.role.toLowerCase()}
      </p>
      <form className="account-form" onSubmit={updateProfile}>
        <label>
          Private display name
          <input
            defaultValue={state.user.profile.displayName}
            maxLength={120}
            name="displayName"
            required
          />
        </label>
        <label>
          Locale
          <input
            defaultValue={state.user.profile.locale}
            maxLength={20}
            name="locale"
            required
          />
        </label>
        <button type="submit">Update private profile</button>
      </form>
      <section
        className="account-review-list"
        aria-labelledby="shortlist-heading"
      >
        <h2 id="shortlist-heading">Private saved properties</h2>
        {savedProperties.length === 0 ? (
          <p>No saved properties.</p>
        ) : (
          <>
            <ul>
              {savedProperties.map((saved) => (
                <li key={saved.id}>
                  <Link
                    href={`/property/${saved.propertyId}${
                      saved.unit ? `?unitId=${saved.unit.id}` : ""
                    }`}
                  >
                    {saved.address}
                    {saved.unit ? ` · ${saved.unit.label}` : ""}
                  </Link>
                  <span>{saved.state.toLowerCase()}</span>
                </li>
              ))}
            </ul>
            <Link href="/compare">Compare two or three saves</Link>
          </>
        )}
      </section>
      <section className="account-review-list" aria-labelledby="shares-heading">
        <h2 id="shares-heading">Revocable public snapshots</h2>
        {reportShares.length === 0 ? (
          <p>No shared snapshots.</p>
        ) : (
          <ul>
            {reportShares.map((share) => (
              <li key={share.id}>
                <strong>
                  Created {new Date(share.createdAt).toLocaleDateString()}
                </strong>
                <span>
                  Expires {new Date(share.expiresAt).toLocaleDateString()} ·{" "}
                  {share.revokedAt ? "revoked" : "active"}
                </span>
                {share.revokedAt === null ? (
                  <button
                    onClick={() => void revokeShare(share.id)}
                    type="button"
                  >
                    Revoke link
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="account-review-list" aria-labelledby="drafts-heading">
        <h2 id="drafts-heading">Private tenant experiences</h2>
        {reviews.length === 0 ? (
          <p>
            No private drafts yet. Start from a property report so the
            experience always has property context.
          </p>
        ) : (
          <ul>
            {reviews.map((review) => (
              <li key={review.id}>
                <Link href={`/reviews/${review.id}/edit`}>
                  {review.property.address}
                </Link>
                <span>
                  {review.scope.toLowerCase()} ·{" "}
                  {review.status.toLowerCase().replace("_", " ")} · updated{" "}
                  {new Date(review.updatedAt).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section
        className="account-review-list"
        aria-labelledby="notices-heading"
      >
        <h2 id="notices-heading">Privacy-preserving review notices</h2>
        {notices.length === 0 ? (
          <p>No material dispute or response notices.</p>
        ) : (
          <ul>
            {notices.map((notice) => (
              <li key={notice.id}>
                <strong>
                  {notice.noticeType.toLowerCase().replaceAll("_", " ")}
                </strong>
                <span>{notice.message}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section
        className="account-review-list"
        aria-labelledby="corrections-heading"
      >
        <h2 id="corrections-heading">Correction and claim requests</h2>
        {corrections.length === 0 ? (
          <p>No correction requests.</p>
        ) : (
          <ul>
            {corrections.map((correction) => (
              <li key={correction.id}>
                <strong>
                  {correction.requestType.toLowerCase().replaceAll("_", " ")}
                </strong>
                <span>
                  {correction.status.toLowerCase().replaceAll("_", " ")}
                  {correction.resolution
                    ? ` — ${correction.resolution.publicDecisionSummary}`
                    : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="account-actions">
        <Link href="/">Choose a property to start a private experience</Link>
        <button onClick={() => void exportAccount()} type="button">
          Export account data
        </button>
        <button onClick={() => void logout()} type="button">
          Log out
        </button>
        <button onClick={() => void deleteAccount()} type="button">
          Delete account
        </button>
      </div>
      <p role="status">{message}</p>
      <Link href="/">Public research remains available without signing in</Link>
    </main>
  );
}
