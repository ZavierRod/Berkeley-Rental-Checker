"use client";

import React, {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent
} from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, Search, X } from "lucide-react";

import {
  propertySearchResponseSchema,
  type PropertySearchResult
} from "@repo/types";
import { Button } from "@repo/ui";

import { NoResultExperience } from "./no-result-experience";

const debounceMilliseconds = 300;
const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

function resultHref(result: PropertySearchResult): string {
  const base = `/property/${result.propertyId}`;

  return result.matchedUnit
    ? `${base}?unitId=${encodeURIComponent(result.matchedUnit.id)}`
    : base;
}

export function AddressAutocomplete() {
  const router = useRouter();
  const inputId = useId();
  const listboxId = useId();
  const statusId = useId();
  const requestSequence = useRef(0);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PropertySearchResult[]>([]);
  const [searchedQuery, setSearchedQuery] = useState("");

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      requestSequence.current += 1;
      setActiveIndex(-1);
      setError(false);
      setLoading(false);
      setOpen(false);
      setResults([]);
      setSearchedQuery("");
      return;
    }

    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    const abortController = new AbortController();
    const timer = window.setTimeout(async () => {
      setError(false);
      setLoading(true);
      setOpen(true);

      try {
        const response = await fetch(
          `${apiOrigin}/api/properties/search?q=${encodeURIComponent(trimmed)}`,
          {
            headers: {
              Accept: "application/json"
            },
            signal: abortController.signal
          }
        );

        if (!response.ok) {
          throw new Error(`Search failed with status ${response.status}.`);
        }

        const payload = propertySearchResponseSchema.parse(
          await response.json()
        );

        if (requestSequence.current !== sequence) {
          return;
        }

        setResults(payload.data);
        setSearchedQuery(trimmed);
        setActiveIndex(payload.data.length > 0 ? 0 : -1);
      } catch {
        if (
          abortController.signal.aborted ||
          requestSequence.current !== sequence
        ) {
          return;
        }

        setResults([]);
        setActiveIndex(-1);
        setError(true);
        setSearchedQuery(trimmed);
      } finally {
        if (requestSequence.current === sequence) {
          setLoading(false);
        }
      }
    }, debounceMilliseconds);

    return () => {
      window.clearTimeout(timer);
      abortController.abort();
    };
  }, [query]);

  function navigateTo(result: PropertySearchResult) {
    setOpen(false);
    router.push(resultHref(result));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = results[activeIndex] ?? results[0];

    if (result) {
      navigateTo(result);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (results.length === 0) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => (current + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        current <= 0 ? results.length - 1 : current - 1
      );
    } else if (event.key === "Enter" && open && activeIndex >= 0) {
      event.preventDefault();
      navigateTo(results[activeIndex]!);
    }
  }

  const statusMessage = loading
    ? "Searching fictional demo addresses."
    : error
      ? "Address search is temporarily unavailable."
      : searchedQuery && results.length === 0
        ? `No fictional demo matches for ${searchedQuery}.`
        : results.length > 0
          ? `${results.length} fictional demo ${results.length === 1 ? "match" : "matches"} available.`
          : "Enter at least two characters to search.";

  return (
    <form className="address-search" onSubmit={submit}>
      <label htmlFor={inputId}>Search the fictional demo addresses</label>
      <div className="autocomplete-shell">
        <Search aria-hidden="true" className="autocomplete-search-icon" />
        <input
          aria-activedescendant={
            open && activeIndex >= 0
              ? `${listboxId}-option-${activeIndex}`
              : undefined
          }
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-describedby={`search-help ${statusId}`}
          aria-expanded={open}
          autoComplete="off"
          id={inputId}
          name="address"
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => {
            if (query.trim().length >= 2) {
              setOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder="Try 2501 Example Ave or a demo unit"
          role="combobox"
          value={query}
        />
        {query ? (
          <button
            aria-label="Clear address search"
            className="autocomplete-clear"
            onClick={() => setQuery("")}
            type="button"
          >
            <X aria-hidden="true" />
          </button>
        ) : null}
        <Button disabled={results.length === 0} type="submit">
          View report <ArrowRight aria-hidden="true" />
        </Button>

        {open ? (
          <div className="autocomplete-panel">
            {loading ? (
              <p className="autocomplete-state">
                <LoaderCircle aria-hidden="true" className="loading-icon" />
                Searching demo addresses…
              </p>
            ) : error ? (
              <div
                className="autocomplete-state autocomplete-error"
                role="alert"
              >
                <strong>Search is temporarily unavailable.</strong>
                <span>
                  Check that the local API is running, then try again.
                </span>
              </div>
            ) : searchedQuery && results.length === 0 ? (
              <NoResultExperience address={searchedQuery} key={searchedQuery} />
            ) : results.length > 0 ? (
              <ul
                aria-label="Fictional address matches"
                id={listboxId}
                role="listbox"
              >
                {results.map((result, index) => (
                  <li
                    aria-selected={activeIndex === index}
                    id={`${listboxId}-option-${index}`}
                    key={`${result.propertyId}-${result.matchedUnit?.id ?? "property"}`}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      navigateTo(result);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    role="option"
                  >
                    <span>
                      <strong>{result.address}</strong>
                      <small>{result.matchExplanation}</small>
                    </span>
                    {result.matchKind === "CLOSE_MATCH" ? (
                      <em>Close match</em>
                    ) : null}
                    <ArrowRight aria-hidden="true" />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
      <p id="search-help">
        No account needed. Search activity is not linked to an identity.
      </p>
      <p className="sr-only" id={statusId} role="status" aria-live="polite">
        {statusMessage}
      </p>
    </form>
  );
}
