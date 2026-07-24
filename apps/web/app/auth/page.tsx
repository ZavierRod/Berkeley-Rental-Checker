"use client";

import React from "react";
import Link from "next/link";
import { FormEvent, useState } from "react";

import { sessionResponseSchema } from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

export default function AuthPage() {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [message, setMessage] = useState(
    "Local development accounts are private and are not needed for public research."
  );
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const response = await fetch(
        `${apiOrigin}/api/auth/local/${mode === "register" ? "register" : "login"}`,
        {
          body: JSON.stringify({
            ...(mode === "register"
              ? { displayName: String(form.get("displayName") ?? "") }
              : {}),
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? "")
          }),
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          method: "POST"
        }
      );
      const body = await response.json();
      if (!response.ok) {
        throw new Error(
          body?.error?.message ?? `Authentication failed (${response.status}).`
        );
      }
      const session = sessionResponseSchema.parse(body);
      setMessage(`Signed in as ${session.user.profile.displayName}.`);
      window.location.assign("/account");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Authentication failed."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="account-shell">
      <p className="eyebrow">Local authentication foundation</p>
      <h1>{mode === "register" ? "Create account" : "Sign in"}</h1>
      <p>
        Public property and organization research remains anonymous. Accounts
        are only a foundation for later private features.
      </p>
      <div className="unit-buttons">
        <button
          aria-pressed={mode === "register"}
          onClick={() => setMode("register")}
          type="button"
        >
          Register
        </button>
        <button
          aria-pressed={mode === "login"}
          onClick={() => setMode("login")}
          type="button"
        >
          Sign in
        </button>
      </div>
      <form className="account-form" onSubmit={submit}>
        {mode === "register" ? (
          <label>
            Private display name
            <input
              autoComplete="name"
              maxLength={120}
              name="displayName"
              required
            />
          </label>
        ) : null}
        <label>
          Email
          <input autoComplete="email" name="email" required type="email" />
        </label>
        <label>
          Password
          <input
            autoComplete={
              mode === "register" ? "new-password" : "current-password"
            }
            maxLength={128}
            minLength={mode === "register" ? 12 : 1}
            name="password"
            required
            type="password"
          />
        </label>
        <small>
          Registration requires at least 12 characters with uppercase,
          lowercase, and a number.
        </small>
        <button disabled={busy} type="submit">
          {busy ? "Working…" : mode === "register" ? "Register" : "Sign in"}
        </button>
      </form>
      <p role="status">{message}</p>
      <Link href="/">Continue public research without an account</Link>
    </main>
  );
}
