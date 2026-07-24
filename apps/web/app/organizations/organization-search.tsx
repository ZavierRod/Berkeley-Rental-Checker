"use client";

import React from "react";
import Link from "next/link";
import { FormEvent, useState } from "react";

import {
  organizationSearchResponseSchema,
  type OrganizationSearchResponse
} from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { message: string; status: "error" }
  | { response: OrganizationSearchResponse; status: "ready" };

export function OrganizationSearch() {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setState({
        message: "Enter at least two characters.",
        status: "error"
      });
      return;
    }
    setState({ status: "loading" });
    try {
      const response = await fetch(
        `${apiOrigin}/api/organizations/search?q=${encodeURIComponent(trimmed)}`,
        { headers: { Accept: "application/json" } }
      );
      if (!response.ok) throw new Error();
      setState({
        response: organizationSearchResponseSchema.parse(await response.json()),
        status: "ready"
      });
    } catch {
      setState({
        message: "Organization search is temporarily unavailable.",
        status: "error"
      });
    }
  }

  return (
    <main className="organization-shell">
      <p className="eyebrow">Fictional owner and manager directory</p>
      <h1>Find an organization</h1>
      <p>
        Search reviewed names and aliases. Similar names remain separate
        entities; a name match alone does not establish common ownership.
      </p>
      <form className="organization-search-form" onSubmit={search}>
        <label htmlFor="organization-query">Organization name or alias</label>
        <div>
          <input
            id="organization-query"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try Campanile Property Management"
            value={query}
          />
          <button disabled={state.status === "loading"} type="submit">
            {state.status === "loading" ? "Searching…" : "Search"}
          </button>
        </div>
      </form>
      {state.status === "error" ? <p role="alert">{state.message}</p> : null}
      {state.status === "ready" ? (
        <section aria-live="polite" className="organization-results">
          <div>
            <h2>Search results</h2>
            <span>{state.response.meta.resultCount} fictional matches</span>
          </div>
          {state.response.data.length > 1 ? (
            <p className="scope-warning">
              Multiple distinct entities match this name. Compare the legal
              name, aliases, roles, and profile evidence before selecting one.
            </p>
          ) : null}
          {state.response.data.length === 0 ? (
            <div className="record-empty">
              <strong>No matching fictional organization</strong>
              <p>
                No result is not proof that an owner or manager does not exist.
              </p>
            </div>
          ) : (
            <div className="organization-result-grid">
              {state.response.data.map((result) => (
                <article key={result.id}>
                  <span>
                    {result.matchKind.toLowerCase().replace("_", " ")}
                  </span>
                  <h3>{result.displayName}</h3>
                  <p>{result.entityType.toLowerCase().replaceAll("_", " ")}</p>
                  <p>{result.matchExplanation}</p>
                  <dl>
                    <div>
                      <dt>Reviewed properties</dt>
                      <dd>{result.reviewedAssociationCount}</dd>
                    </div>
                    <div>
                      <dt>Possible properties</dt>
                      <dd>{result.possibleAssociationCount}</dd>
                    </div>
                  </dl>
                  <p>
                    Roles:{" "}
                    {result.roles.length === 0
                      ? "Unknown"
                      : result.roles
                          .map((role) =>
                            role.toLowerCase().replaceAll("_", " ")
                          )
                          .join(", ")}
                  </p>
                  <Link href={`/organization/${result.id}`}>
                    View sourced profile
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </main>
  );
}
