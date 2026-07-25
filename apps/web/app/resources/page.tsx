"use client";

import React from "react";
import Link from "next/link";
import { useEffect, useState } from "react";

import {
  tenantResourceListSchema,
  type TenantResourceInput
} from "@repo/types";
import { EvidenceLabel } from "@repo/ui";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

type Resource = TenantResourceInput & { id: string };

export default function ResourcesPage() {
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${apiOrigin}/api/resources`);
        if (!response.ok) throw new Error();
        setResources(
          tenantResourceListSchema.parse(await response.json()).resources
        );
      } catch {
        setFailed(true);
      }
    }
    void load();
  }, []);

  return (
    <main className="organization-shell">
      <p className="eyebrow">Reviewed help directory</p>
      <h1>Berkeley tenant resources</h1>
      <p>
        Emergency and official services are explicitly labeled. Availability,
        hours, eligibility, and contact details can change; confirm them on the
        linked provider page. This directory is information, not legal advice.
      </p>
      {failed ? (
        <p role="alert">The maintained directory is temporarily unavailable.</p>
      ) : resources === null ? (
        <p aria-busy="true">Loading maintained resources…</p>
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
              <h2>{resource.name}</h2>
              <p>{resource.description}</p>
              {resource.phone ? <p>Phone: {resource.phone}</p> : null}
              {resource.availabilityNote ? (
                <p>{resource.availabilityNote}</p>
              ) : null}
              <a href={resource.url}>Open provider page</a>
              <small>
                Directory entry reviewed{" "}
                {new Intl.DateTimeFormat("en-US", {
                  dateStyle: "medium"
                }).format(new Date(resource.reviewedAt))}
              </small>
            </article>
          ))}
        </div>
      )}
      <Link href="/">Return to property search</Link>
    </main>
  );
}
