"use client";

import React from "react";
import Link from "next/link";
import { FormEvent, use, useState } from "react";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

export default function RespondPage({
  params
}: {
  params: Promise<{ reviewId: string }>;
}) {
  const { reviewId } = use(params);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const response = await fetch(
      `${apiOrigin}/api/reviews/${reviewId}/responses`,
      {
        body: JSON.stringify({ body: data.get("body") }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST"
      }
    );
    setMessage(
      response.ok
        ? "Response submitted for moderation."
        : response.status === 403
          ? "A verified claim for the reviewed organization is required."
          : "The response could not be submitted."
    );
  }

  return (
    <main className="form-shell">
      <p className="eyebrow">Owner or manager response</p>
      <h1>Add context without identifying the reviewer</h1>
      <p>
        One response is permitted for a verified representative. It requires
        moderation, cannot speculate about the reviewer, and does not change the
        tenant rating. Factual challenges and private evidence belong in the
        dispute workflow.
      </p>
      <form onSubmit={submit}>
        <label>
          Public response
          <textarea maxLength={2000} minLength={20} name="body" required />
        </label>
        <button type="submit">Submit for moderation</button>
      </form>
      <Link
        href={`/corrections?requestType=REVIEW_DISPUTE&targetType=REVIEW&reviewId=${reviewId}`}
      >
        Open a private factual dispute instead
      </Link>
      {message ? <p role="status">{message}</p> : null}
    </main>
  );
}
