"use client";

import React from "react";
import { useEffect, useState } from "react";

import {
  beforeYouSignQuestionsResponseSchema,
  tenantResourceListSchema,
  tourChecklistSchema,
  type BeforeYouSignQuestion,
  type TourChecklist
} from "@repo/types";
import { EvidenceLabel } from "@repo/ui";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

export function GuidancePanel({
  propertyId,
  unitId
}: {
  propertyId: string;
  unitId: string | null;
}) {
  const [questions, setQuestions] = useState<BeforeYouSignQuestion[] | null>(
    null
  );
  const [resources, setResources] = useState<Array<{
    category: string;
    description: string;
    id: string;
    isEmergency: boolean;
    isOfficial: boolean;
    name: string;
    url: string;
  }> | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const query = unitId ? `?unitId=${encodeURIComponent(unitId)}` : "";
    setQuestions(null);
    setFailed(false);
    async function load() {
      try {
        const questionResponse = await fetch(
          `${apiOrigin}/api/properties/${propertyId}/questions${query}`
        );
        const resourceResponse = await fetch(`${apiOrigin}/api/resources`);
        if (!questionResponse.ok || !resourceResponse.ok) throw new Error();
        const nextQuestions = beforeYouSignQuestionsResponseSchema.parse(
          await questionResponse.json()
        ).questions;
        const nextResources = tenantResourceListSchema.parse(
          await resourceResponse.json()
        ).resources;
        setQuestions(nextQuestions);
        setResources(nextResources);
      } catch {
        setFailed(true);
      }
    }
    void load();
  }, [propertyId, unitId]);

  return (
    <>
      <section className="report-section guidance-panel" id="questions">
        <div className="section-heading">
          <p className="eyebrow">Evidence-linked investigation prompts</p>
          <h2>Before-you-sign questions</h2>
          <p>
            These deterministic prompts organize what to verify. They are not
            legal conclusions or lease analysis.
          </p>
        </div>
        {failed ? (
          <p role="alert">
            Questions are temporarily unavailable. Verify report records at
            their original sources.
          </p>
        ) : questions === null ? (
          <p aria-busy="true">Preparing evidence-linked questions…</p>
        ) : questions.length === 0 ? (
          <p className="record-empty">
            No report-specific question was triggered. This is not evidence that
            every issue has been resolved; use the tour checklist below.
          </p>
        ) : (
          <div className="question-grid">
            {questions.map((item) => (
              <article key={item.id}>
                <EvidenceLabel tone="status">
                  {item.priority.toLowerCase()} priority
                </EvidenceLabel>
                <h3>{item.prompt}</h3>
                <dl className="explanation-pattern">
                  <div>
                    <dt>What the record says</dt>
                    <dd>{item.whatItSays}</dd>
                  </div>
                  <div>
                    <dt>What it may mean</dt>
                    <dd>{item.mayMean}</dd>
                  </div>
                  <div>
                    <dt>What it does not prove</dt>
                    <dd>{item.doesNotProve}</dd>
                  </div>
                  <div>
                    <dt>Where to verify</dt>
                    <dd>
                      {item.verifyAt.url ? (
                        <a href={item.verifyAt.url}>{item.verifyAt.label}</a>
                      ) : (
                        item.verifyAt.label
                      )}
                    </dd>
                  </div>
                </dl>
                <details>
                  <summary>Why this question appears</summary>
                  <ul>
                    {item.triggers.map((trigger, index) => (
                      <li key={`${trigger.field}-${trigger.recordId}-${index}`}>
                        {trigger.sourceName}: {trigger.field} = {trigger.value}
                      </li>
                    ))}
                  </ul>
                </details>
              </article>
            ))}
          </div>
        )}
      </section>

      <TourMode propertyId={propertyId} unitId={unitId} />

      <section className="report-section resource-directory">
        <div className="section-heading">
          <p className="eyebrow">Maintained help directory</p>
          <h2>Tenant resources</h2>
        </div>
        {resources === null ? (
          <p aria-busy="true">Loading reviewed resources…</p>
        ) : (
          <div className="resource-grid">
            {resources.map((resource) => (
              <article
                className={resource.isEmergency ? "is-emergency" : ""}
                key={resource.id}
              >
                <EvidenceLabel
                  tone={resource.isEmergency ? "status" : "confidence"}
                >
                  {resource.isEmergency
                    ? "Emergency"
                    : resource.isOfficial
                      ? "Official"
                      : resource.category.toLowerCase().replaceAll("_", " ")}
                </EvidenceLabel>
                <h3>{resource.name}</h3>
                <p>{resource.description}</p>
                <a href={resource.url}>Open maintained resource</a>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function TourMode({
  propertyId,
  unitId
}: {
  propertyId: string;
  unitId: string | null;
}) {
  const [checklist, setChecklist] = useState<TourChecklist | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    const query = unitId ? `?unitId=${encodeURIComponent(unitId)}` : "";
    const response = await fetch(
      `${apiOrigin}/api/properties/${propertyId}/tour-checklist${query}`,
      { credentials: "include" }
    );
    if (response.status === 401) {
      setAuthRequired(true);
      setOpen(true);
      return;
    }
    if (!response.ok) {
      setMessage("Your private checklist is temporarily unavailable.");
      return;
    }
    setChecklist(tourChecklistSchema.parse(await response.json()));
    setOpen(true);
  }

  async function save(
    itemKey: string,
    completed: boolean,
    privateNote: string | null
  ) {
    if (!checklist) return;
    const response = await fetch(
      `${apiOrigin}/api/tour-checklists/${checklist.id}/items/${itemKey}`,
      {
        body: JSON.stringify({ completed, privateNote }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "PATCH"
      }
    );
    if (!response.ok) {
      setMessage("That private checklist change was not saved.");
      return;
    }
    setChecklist(tourChecklistSchema.parse(await response.json()));
    setMessage("Private checklist saved.");
  }

  return (
    <section className="report-section tour-mode">
      <div className="section-heading">
        <p className="eyebrow">Mobile apartment tour</p>
        <h2>Private tour checklist</h2>
        <p>
          Notes are visible only in your authenticated account. They are never
          added to public reviews, reports, resources, or share payloads.
        </p>
      </div>
      <button onClick={() => void load()} type="button">
        {open ? "Refresh private checklist" : "Open tour mode"}
      </button>
      {authRequired ? (
        <p role="status">
          <a href="/auth">Sign in</a> to save a private checklist.
        </p>
      ) : null}
      {checklist ? (
        <ol className="tour-checklist">
          {checklist.items.map((item) => (
            <li key={item.itemKey}>
              <label>
                <input
                  checked={item.completed}
                  onChange={(event) =>
                    void save(
                      item.itemKey,
                      event.currentTarget.checked,
                      item.privateNote
                    )
                  }
                  type="checkbox"
                />
                {item.label}
              </label>
              <label>
                Private note
                <textarea
                  defaultValue={item.privateNote ?? ""}
                  maxLength={2000}
                  onBlur={(event) =>
                    void save(
                      item.itemKey,
                      item.completed,
                      event.currentTarget.value.trim() || null
                    )
                  }
                />
              </label>
            </li>
          ))}
        </ol>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
    </section>
  );
}
