"use client";

import Link from "next/link";
import React from "react";
import { FormEvent, useCallback, useEffect, useState } from "react";

import {
  privateReviewSchema,
  privateVerificationSchema,
  publicPropertySchema,
  verificationInitiateResponseSchema,
  type PrivateReview,
  type PublicProperty
} from "@repo/types";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

const questions = [
  ["MAINTENANCE_RESPONSE", "Maintenance response", "MAINTENANCE"],
  ["PESTS", "Pests", "UNIT_CONDITION"],
  ["MOLD_OR_MOISTURE", "Mold or moisture", "UNIT_CONDITION"],
  ["HEATING", "Heating", "UNIT_CONDITION"],
  ["SURPRISE_CHARGES", "Unexpected charges", "FINANCIAL"],
  ["SECURITY_DEPOSIT_RETURN", "Security-deposit return", "FINANCIAL"],
  ["LISTING_ACCURACY", "Listing accuracy", "LEASE_AND_MANAGEMENT"],
  ["ENTRY_NOTICE", "Entry notice", "LEASE_AND_MANAGEMENT"],
  ["NOISE", "Noise", "STUDENT_LIVING"],
  ["LAUNDRY_RELIABILITY", "Laundry reliability", "STUDENT_LIVING"],
  ["PACKAGE_SECURITY", "Package security", "STUDENT_LIVING"]
] as const;

type Scope = "UNIT" | "BUILDING" | "MANAGEMENT";

interface FormState {
  anonymousDisplayName: string;
  comment: string;
  eventOccurred: boolean;
  eventScope: "UNIT" | "BUILDING" | "MANAGEMENT" | "UNKNOWN";
  frequency: "ONCE" | "OCCASIONAL" | "RECURRING" | "CONTINUOUS" | "UNKNOWN";
  hideUnitPublicly: boolean;
  monthlyRentMaximum: string;
  monthlyRentMinimum: string;
  organizationChoice: string;
  question: (typeof questions)[number][0];
  ratings: Record<string, number>;
  recurred: boolean;
  reportedToManagement: "NOT_APPLICABLE" | "NOT_REPORTED" | "REPORTED";
  resolution:
    | "RESOLVED"
    | "PARTIALLY_RESOLVED"
    | "NOT_RESOLVED"
    | "UNKNOWN"
    | "NOT_APPLICABLE";
  responseSpeed:
    "SAME_DAY" | "WITHIN_WEEK" | "OVER_WEEK" | "NO_RESPONSE" | "UNKNOWN";
  roommateCount: string;
  scope: Scope;
  tenantStatus: "CURRENT" | "FORMER";
  tenancyEndMonth: string;
  tenancyStartMonth: string;
  unitId: string;
  unitType: string;
}

const initialForm: FormState = {
  anonymousDisplayName: "Verified tenant",
  comment: "",
  eventOccurred: true,
  eventScope: "UNIT",
  frequency: "ONCE",
  hideUnitPublicly: true,
  monthlyRentMaximum: "",
  monthlyRentMinimum: "",
  organizationChoice: "",
  question: "MAINTENANCE_RESPONSE",
  ratings: {
    COMMUNICATION: 3,
    DEPOSIT_HANDLING: 3,
    LEASE_CLARITY: 3,
    MAINTENANCE_RESPONSIVENESS: 3,
    OVERALL_MANAGEMENT_EXPERIENCE: 3,
    PRIVACY_AND_ENTRY_NOTICE: 3,
    PROFESSIONALISM: 3,
    RENT_AND_FEE_PRACTICES: 3
  },
  recurred: false,
  reportedToManagement: "REPORTED",
  resolution: "UNKNOWN",
  responseSpeed: "UNKNOWN",
  roommateCount: "",
  scope: "BUILDING",
  tenantStatus: "FORMER",
  tenancyEndMonth: "",
  tenancyStartMonth: "",
  unitId: "",
  unitType: ""
};

type LoadState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { message: string; status: "error" }
  | { property: PublicProperty; status: "ready" };

function dollarsToCents(value: string) {
  if (value.trim() === "") return null;
  return Math.round(Number(value) * 100);
}

function formFromReview(review: PrivateReview): FormState {
  const detail = review.details[0];
  const supportedQuestion =
    detail && questions.some(([question]) => question === detail.question)
      ? (detail.question as FormState["question"])
      : "MAINTENANCE_RESPONSE";
  return {
    ...initialForm,
    anonymousDisplayName: review.anonymousDisplayName,
    comment: detail?.comment ?? "",
    eventOccurred: detail?.eventOccurred ?? true,
    eventScope: detail?.eventScope ?? "UNKNOWN",
    frequency: detail?.frequency ?? "UNKNOWN",
    hideUnitPublicly: review.hideUnitPublicly,
    monthlyRentMaximum:
      review.monthlyRentMaximumCents === null
        ? ""
        : String(review.monthlyRentMaximumCents / 100),
    monthlyRentMinimum:
      review.monthlyRentMinimumCents === null
        ? ""
        : String(review.monthlyRentMinimumCents / 100),
    organizationChoice:
      review.organization === null
        ? ""
        : `${review.organization.id}:${review.organization.role}`,
    question: supportedQuestion,
    ratings: Object.fromEntries(
      review.ratings.map((rating) => [rating.dimension, rating.value])
    ),
    recurred: detail?.recurred ?? false,
    reportedToManagement: detail?.reportedToManagement ?? "NOT_APPLICABLE",
    resolution: detail?.resolution ?? "UNKNOWN",
    responseSpeed: detail?.responseSpeed ?? "UNKNOWN",
    roommateCount:
      review.roommateCount === null ? "" : String(review.roommateCount),
    scope: review.scope,
    tenantStatus: review.tenantStatus,
    tenancyEndMonth: review.tenancyEndMonth ?? "",
    tenancyStartMonth: review.tenancyStartMonth,
    unitId: review.unit?.id ?? "",
    unitType: review.unitType ?? ""
  };
}

export function ReviewFlow({
  propertyId,
  reviewId: initialReviewId
}: {
  propertyId?: string;
  reviewId?: string;
}) {
  const [loadState, setLoadState] = useState<LoadState>({
    status: "loading"
  });
  const [form, setForm] = useState<FormState>(initialForm);
  const [review, setReview] = useState<PrivateReview | null>(null);
  const [step, setStep] = useState(1);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [verification, setVerification] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      let currentReview: PrivateReview | null = null;
      let targetPropertyId = propertyId;
      if (initialReviewId) {
        const response = await fetch(
          `${apiOrigin}/api/reviews/${initialReviewId}`,
          { credentials: "include" }
        );
        if (response.status === 401) {
          setLoadState({ status: "signed-out" });
          return;
        }
        if (!response.ok) throw new Error("The private draft is unavailable.");
        currentReview = privateReviewSchema.parse(await response.json());
        targetPropertyId = currentReview.property.id;
      }
      if (!targetPropertyId) {
        throw new Error("Start from a property report to provide context.");
      }
      const propertyResponse = await fetch(
        `${apiOrigin}/api/properties/${targetPropertyId}`
      );
      if (!propertyResponse.ok) throw new Error("The property is unavailable.");
      const property = publicPropertySchema.parse(
        await propertyResponse.json()
      );
      if (currentReview) {
        setReview(currentReview);
        setForm(formFromReview(currentReview));
        setStep(currentReview.status === "DRAFT" ? 1 : 3);
      }
      setLoadState({ property, status: "ready" });
    } catch (error) {
      setLoadState({
        message:
          error instanceof Error ? error.message : "The flow is unavailable.",
        status: "error"
      });
    }
  }, [initialReviewId, propertyId]);

  useEffect(() => {
    void load();
  }, [load]);

  function payload(property: PublicProperty, includeDetail: boolean) {
    const [organizationId, organizationRole] =
      form.scope === "MANAGEMENT"
        ? form.organizationChoice.split(":")
        : [null, null];
    const selectedQuestion = questions.find(
      ([question]) => question === form.question
    )!;
    return {
      anonymousDisplayName: form.anonymousDisplayName,
      details: includeDetail
        ? [
            {
              category: selectedQuestion[2],
              comment: form.comment.trim() || null,
              eventOccurred: form.eventOccurred,
              eventScope: form.eventOccurred ? form.eventScope : null,
              frequency: form.eventOccurred ? form.frequency : null,
              question: form.question,
              recurred: form.eventOccurred ? form.recurred : null,
              reportedToManagement: form.eventOccurred
                ? form.reportedToManagement
                : null,
              resolution: form.eventOccurred ? form.resolution : null,
              responseSpeed:
                form.eventOccurred && form.reportedToManagement === "REPORTED"
                  ? form.responseSpeed
                  : null
            }
          ]
        : [],
      hideUnitPublicly: form.hideUnitPublicly,
      monthlyRentMaximumCents: dollarsToCents(form.monthlyRentMaximum),
      monthlyRentMinimumCents: dollarsToCents(form.monthlyRentMinimum),
      organizationId: organizationId || null,
      organizationRole: organizationRole || null,
      propertyId: property.id,
      roommateCount:
        form.roommateCount === "" ? null : Number(form.roommateCount),
      scope: form.scope,
      ratings:
        form.scope === "MANAGEMENT"
          ? Object.entries(form.ratings).map(([dimension, value]) => ({
              dimension,
              value
            }))
          : [],
      tenantStatus: form.tenantStatus,
      tenancyEndMonth:
        form.tenantStatus === "CURRENT" ? null : form.tenancyEndMonth,
      tenancyStartMonth: form.tenancyStartMonth,
      unitId: form.scope === "UNIT" ? form.unitId : null,
      unitType: form.unitType.trim() || null
    };
  }

  async function save(includeDetail: boolean) {
    if (loadState.status !== "ready") return null;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(
        review
          ? `${apiOrigin}/api/reviews/${review.id}`
          : `${apiOrigin}/api/reviews`,
        {
          body: JSON.stringify({
            ...payload(loadState.property, includeDetail),
            ...(review ? { revision: review.revision } : {})
          }),
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          method: review ? "PATCH" : "POST"
        }
      );
      if (response.status === 401) {
        setLoadState({ status: "signed-out" });
        return null;
      }
      if (!response.ok) {
        const body = (await response.json()) as {
          error?: { issues?: string[]; message?: string };
        };
        setMessage(
          body.error?.issues?.join(" ") ??
            body.error?.message ??
            "The draft could not be saved."
        );
        return null;
      }
      const saved = privateReviewSchema.parse(await response.json());
      setReview(saved);
      setMessage("Private draft saved.");
      return saved;
    } catch {
      setMessage(
        "The private draft API is unavailable. Your form is unchanged."
      );
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function contextNext(event: FormEvent) {
    event.preventDefault();
    const saved = await save(false);
    if (saved) setStep(2);
  }

  async function detailNext(event: FormEvent) {
    event.preventDefault();
    const saved = await save(true);
    if (saved) setStep(3);
  }

  async function submit() {
    if (!review || loadState.status !== "ready") return;
    const saved = await save(true);
    if (!saved) return;
    setBusy(true);
    const response = await fetch(
      `${apiOrigin}/api/reviews/${saved.id}/submit`,
      {
        body: JSON.stringify({ revision: saved.revision }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST"
      }
    );
    if (response.ok) {
      const submitted = privateReviewSchema.parse(await response.json());
      setReview(submitted);
      setMessage(
        "Submitted privately. It is not published and now awaits tenancy verification."
      );
    } else {
      setMessage("Submission failed. Your saved draft remains available.");
    }
    setBusy(false);
  }

  async function uploadVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review) return;
    const data = new FormData(event.currentTarget);
    const file = data.get("proof");
    if (!(file instanceof File) || file.size === 0) {
      setMessage("Choose a PDF, JPEG, or PNG proof file.");
      return;
    }
    if (
      !["application/pdf", "image/jpeg", "image/png"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setMessage("Proof must be a PDF, JPEG, or PNG no larger than 5 MB.");
      return;
    }
    setBusy(true);
    const initiatedResponse = await fetch(
      `${apiOrigin}/api/reviews/${review.id}/verifications`,
      {
        body: JSON.stringify({
          contentType: file.type,
          proofType: String(data.get("proofType")),
          sizeBytes: file.size
        }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST"
      }
    );
    if (!initiatedResponse.ok) {
      setMessage("Private upload could not be initiated.");
      setBusy(false);
      return;
    }
    const initiated = verificationInitiateResponseSchema.parse(
      await initiatedResponse.json()
    );
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    const uploadResponse = await fetch(
      `${apiOrigin}/api/verifications/${initiated.verification.id}/upload`,
      {
        body: JSON.stringify({
          contentBase64: window.btoa(binary),
          uploadToken: initiated.upload.token
        }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST"
      }
    );
    if (uploadResponse.ok) {
      const uploaded = privateVerificationSchema.parse(
        await uploadResponse.json()
      );
      setVerification(uploaded.status);
      setMessage(
        "Evidence stored privately and queued for malware scanning. It is not public."
      );
    } else {
      setMessage("Private upload validation failed. No document was accepted.");
    }
    setBusy(false);
  }

  if (loadState.status === "loading") {
    return (
      <main aria-busy="true" className="report-state">
        <h1>Loading private experience…</h1>
      </main>
    );
  }
  if (loadState.status === "signed-out") {
    return (
      <main className="report-state">
        <h1>Sign in to save a private experience</h1>
        <p>Public property research still requires no account.</p>
        <Link href="/auth">Open local sign in</Link>
      </main>
    );
  }
  if (loadState.status === "error") {
    return (
      <main className="report-state" role="alert">
        <h1>Experience flow unavailable</h1>
        <p>{loadState.message}</p>
        <Link href="/">Return to property search</Link>
      </main>
    );
  }

  const managementChoices =
    loadState.property.relationshipGraph.propertyRelationships.filter(
      (relationship) =>
        relationship.entity.type === "ORGANIZATION" &&
        relationship.reviewState !== "POSSIBLE"
    );

  return (
    <main className="review-flow">
      <p className="eyebrow">Private tenant experience · step {step} of 3</p>
      <h1>{loadState.property.address.display}</h1>
      <p className="privacy-callout">
        Drafts and evidence remain private. Only a tenancy-verified,
        policy-compliant version can be published after moderation; documents,
        identity, exact dates, and hidden units are never public.
      </p>
      <ol aria-label="Submission progress" className="review-steps">
        <li aria-current={step === 1 ? "step" : undefined}>1. Context</li>
        <li aria-current={step === 2 ? "step" : undefined}>2. What happened</li>
        <li aria-current={step === 3 ? "step" : undefined}>3. Review</li>
      </ol>

      {step === 1 ? (
        <form className="review-form" onSubmit={contextNext}>
          <fieldset>
            <legend>What does this experience describe?</legend>
            {(["UNIT", "BUILDING", "MANAGEMENT"] as const).map((scope) => (
              <label key={scope}>
                <input
                  checked={form.scope === scope}
                  name="scope"
                  onChange={() => setForm({ ...form, scope })}
                  type="radio"
                />
                {scope.toLowerCase()} scope
              </label>
            ))}
          </fieldset>
          {form.scope === "UNIT" ? (
            <label>
              Exact unit for this private submission
              <select
                onChange={(event) =>
                  setForm({ ...form, unitId: event.target.value })
                }
                required
                value={form.unitId}
              >
                <option value="">Choose a unit</option>
                {loadState.property.units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {form.scope === "MANAGEMENT" ? (
            <label>
              Documented organization and role during the tenancy
              <select
                onChange={(event) =>
                  setForm({ ...form, organizationChoice: event.target.value })
                }
                required
                value={form.organizationChoice}
              >
                <option value="">Choose a reviewed relationship</option>
                {managementChoices.map((relationship) => (
                  <option
                    key={relationship.id}
                    value={`${relationship.entity.id}:${relationship.role}`}
                  >
                    {relationship.entity.displayName} ·{" "}
                    {relationship.role.toLowerCase().replace("_", " ")}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div className="review-form-grid">
            <label>
              Anonymous public display name
              <input
                maxLength={40}
                minLength={3}
                onChange={(event) =>
                  setForm({
                    ...form,
                    anonymousDisplayName: event.target.value
                  })
                }
                required
                value={form.anonymousDisplayName}
              />
            </label>
            <label>
              Approximate tenancy start
              <input
                onChange={(event) =>
                  setForm({ ...form, tenancyStartMonth: event.target.value })
                }
                required
                type="month"
                value={form.tenancyStartMonth}
              />
            </label>
            {form.scope === "UNIT" ? (
              <label>
                <input
                  checked={form.hideUnitPublicly}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      hideUnitPublicly: event.target.checked
                    })
                  }
                  type="checkbox"
                />
                Hide the exact unit from any approved public version
              </label>
            ) : null}
            <label>
              Current or former tenant
              <select
                onChange={(event) =>
                  setForm({
                    ...form,
                    tenantStatus: event.target.value as "CURRENT" | "FORMER",
                    tenancyEndMonth:
                      event.target.value === "CURRENT"
                        ? ""
                        : form.tenancyEndMonth
                  })
                }
                value={form.tenantStatus}
              >
                <option value="CURRENT">Current tenant</option>
                <option value="FORMER">Former tenant</option>
              </select>
            </label>
            {form.tenantStatus === "FORMER" ? (
              <label>
                Approximate tenancy end
                <input
                  onChange={(event) =>
                    setForm({ ...form, tenancyEndMonth: event.target.value })
                  }
                  required
                  type="month"
                  value={form.tenancyEndMonth}
                />
              </label>
            ) : null}
            <label>
              Unit type (optional)
              <input
                maxLength={80}
                onChange={(event) =>
                  setForm({ ...form, unitType: event.target.value })
                }
                value={form.unitType}
              />
            </label>
            <label>
              Monthly rent range minimum (optional)
              <input
                min="0"
                onChange={(event) =>
                  setForm({ ...form, monthlyRentMinimum: event.target.value })
                }
                step="1"
                type="number"
                value={form.monthlyRentMinimum}
              />
            </label>
            <label>
              Monthly rent range maximum (optional)
              <input
                min="0"
                onChange={(event) =>
                  setForm({ ...form, monthlyRentMaximum: event.target.value })
                }
                step="1"
                type="number"
                value={form.monthlyRentMaximum}
              />
            </label>
            <label>
              Number of roommates (optional)
              <input
                max="50"
                min="0"
                onChange={(event) =>
                  setForm({ ...form, roommateCount: event.target.value })
                }
                type="number"
                value={form.roommateCount}
              />
            </label>
          </div>
          <button disabled={busy} type="submit">
            Save context and continue
          </button>
        </form>
      ) : null}

      {step === 2 ? (
        <form className="review-form" onSubmit={detailNext}>
          {form.scope === "MANAGEMENT" ? (
            <fieldset>
              <legend>Management experience dimensions</legend>
              <p>
                Each rating stays linked to this property, tenancy period, and
                reviewed management relationship. There is no context-free
                organization rating.
              </p>
              {Object.entries(form.ratings).map(([dimension, value]) => (
                <label key={dimension}>
                  {dimension.toLowerCase().replaceAll("_", " ")}
                  <select
                    aria-label={dimension.toLowerCase().replaceAll("_", " ")}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        ratings: {
                          ...form.ratings,
                          [dimension]: Number(event.target.value)
                        }
                      })
                    }
                    value={value}
                  >
                    {[1, 2, 3, 4, 5].map((score) => (
                      <option key={score} value={score}>
                        {score} of 5
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </fieldset>
          ) : null}
          <label>
            Choose a structured topic
            <select
              onChange={(event) =>
                setForm({
                  ...form,
                  question: event.target.value as FormState["question"]
                })
              }
              value={form.question}
            >
              {questions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input
              checked={form.eventOccurred}
              onChange={(event) =>
                setForm({ ...form, eventOccurred: event.target.checked })
              }
              type="checkbox"
            />
            This happened during my tenancy
          </label>
          {form.eventOccurred ? (
            <div className="review-form-grid">
              <label>
                How often?
                <select
                  onChange={(event) =>
                    setForm({
                      ...form,
                      frequency: event.target.value as FormState["frequency"]
                    })
                  }
                  value={form.frequency}
                >
                  <option value="ONCE">Once</option>
                  <option value="OCCASIONAL">Occasionally</option>
                  <option value="RECURRING">Recurring</option>
                  <option value="CONTINUOUS">Continuous</option>
                  <option value="UNKNOWN">Unsure</option>
                </select>
              </label>
              <label>
                Where was it scoped?
                <select
                  onChange={(event) =>
                    setForm({
                      ...form,
                      eventScope: event.target.value as FormState["eventScope"]
                    })
                  }
                  value={form.eventScope}
                >
                  <option value="UNIT">Unit</option>
                  <option value="BUILDING">Building</option>
                  <option value="MANAGEMENT">Management interaction</option>
                  <option value="UNKNOWN">Unsure</option>
                </select>
              </label>
              <label>
                Was it reported to management?
                <select
                  onChange={(event) =>
                    setForm({
                      ...form,
                      reportedToManagement: event.target
                        .value as FormState["reportedToManagement"]
                    })
                  }
                  value={form.reportedToManagement}
                >
                  <option value="REPORTED">Reported</option>
                  <option value="NOT_REPORTED">Not reported</option>
                  <option value="NOT_APPLICABLE">Not applicable</option>
                </select>
              </label>
              {form.reportedToManagement === "REPORTED" ? (
                <label>
                  How quickly did management respond?
                  <select
                    onChange={(event) =>
                      setForm({
                        ...form,
                        responseSpeed: event.target
                          .value as FormState["responseSpeed"]
                      })
                    }
                    value={form.responseSpeed}
                  >
                    <option value="SAME_DAY">Same day</option>
                    <option value="WITHIN_WEEK">Within a week</option>
                    <option value="OVER_WEEK">More than a week</option>
                    <option value="NO_RESPONSE">No response</option>
                    <option value="UNKNOWN">Unsure</option>
                  </select>
                </label>
              ) : null}
              <label>
                What was the outcome?
                <select
                  onChange={(event) =>
                    setForm({
                      ...form,
                      resolution: event.target.value as FormState["resolution"]
                    })
                  }
                  value={form.resolution}
                >
                  <option value="RESOLVED">Resolved</option>
                  <option value="PARTIALLY_RESOLVED">Partially resolved</option>
                  <option value="NOT_RESOLVED">Not resolved</option>
                  <option value="UNKNOWN">Unsure</option>
                  <option value="NOT_APPLICABLE">Not applicable</option>
                </select>
              </label>
              <label>
                <input
                  checked={form.recurred}
                  onChange={(event) =>
                    setForm({ ...form, recurred: event.target.checked })
                  }
                  type="checkbox"
                />
                The issue recurred
              </label>
            </div>
          ) : null}
          <label>
            Optional factual context
            <textarea
              maxLength={1500}
              onChange={(event) =>
                setForm({ ...form, comment: event.target.value })
              }
              value={form.comment}
            />
          </label>
          <div className="review-actions">
            <button onClick={() => setStep(1)} type="button">
              Back
            </button>
            <button disabled={busy} type="submit">
              Save experience and continue
            </button>
          </div>
        </form>
      ) : null}

      {step === 3 && review ? (
        <section className="review-summary">
          <h2>
            {review.status === "DRAFT"
              ? "Review your private draft"
              : "Private submission received"}
          </h2>
          <dl>
            <div>
              <dt>Scope</dt>
              <dd>{review.scope.toLowerCase()}</dd>
            </div>
            <div>
              <dt>Tenancy</dt>
              <dd>
                {review.tenancyStartMonth} to{" "}
                {review.tenancyEndMonth ?? "current"}
              </dd>
            </div>
            <div>
              <dt>Structured topics</dt>
              <dd>{review.details.length}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{review.status.toLowerCase().replace("_", " ")}</dd>
            </div>
          </dl>
          {review.status === "DRAFT" ? (
            <div className="review-actions">
              <button onClick={() => setStep(2)} type="button">
                Back
              </button>
              <button
                disabled={busy}
                onClick={() => void submit()}
                type="button"
              >
                Submit privately for verification
              </button>
            </div>
          ) : (
            <form className="verification-form" onSubmit={uploadVerification}>
              <h3>Optional tenancy proof</h3>
              <p>
                This evidence is private and never appears on a property or
                organization page. Verification does not prove every statement.
              </p>
              <ul>
                <li>
                  Keep only the rental address and approximate tenancy period
                  visible.
                </li>
                <li>
                  Redact names, signatures, account and payment details, phone
                  numbers, emails, and unrelated addresses.
                </li>
                <li>
                  Upload only the needed page; never upload identification.
                </li>
              </ul>
              <label>
                Proof type
                <select name="proofType">
                  <option value="REDACTED_LEASE">Redacted lease</option>
                  <option value="REDACTED_UTILITY_BILL">
                    Redacted utility bill
                  </option>
                  <option value="REDACTED_RENT_RECEIPT">
                    Redacted rent receipt
                  </option>
                  <option value="REDACTED_OFFICIAL_MAIL">
                    Redacted official mail
                  </option>
                </select>
              </label>
              <label>
                Private proof file · PDF, JPEG, or PNG · 5 MB maximum
                <input
                  accept="application/pdf,image/jpeg,image/png"
                  name="proof"
                  required
                  type="file"
                />
              </label>
              <button disabled={busy || verification !== null} type="submit">
                {verification
                  ? "Private evidence queued for scanning"
                  : "Upload privately"}
              </button>
            </form>
          )}
        </section>
      ) : null}
      <p aria-live="polite" className="review-message">
        {message}
      </p>
      {review?.status === "DRAFT" ? (
        <p className="draft-recovery">
          Draft recovery link:{" "}
          <Link href={`/reviews/${review.id}/edit`}>
            /reviews/{review.id}/edit
          </Link>
        </p>
      ) : null}
    </main>
  );
}
