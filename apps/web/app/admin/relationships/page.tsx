"use client";

import { useState } from "react";

const apiOrigin =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

interface QueueItem {
  confidence: number | null;
  id: string;
  matchMethod: string;
  reviewState: string;
  role: string;
}

interface Queue {
  organizationRelationships: QueueItem[];
  propertyRelationships: QueueItem[];
}

const exampleCreateBody = JSON.stringify(
  {
    confidence: 0.5,
    dataSourceId: "40000000-0000-4000-8000-000000000007",
    isFictional: true,
    matchMethod: "NAME_AND_ADDRESS",
    propertyId: "10000000-0000-4000-8000-000000000001",
    reviewNotes: "Fictional candidate awaiting review.",
    reviewState: "POSSIBLE",
    role: "MAILING_OWNER",
    sourceName: "Fictional relationship registry",
    sourceUrl: "https://relationships.invalid/new-candidate",
    subject: {
      id: "91000000-0000-4000-8000-000000000001",
      type: "PERSON"
    }
  },
  null,
  2
);

export default function RelationshipAdminPage() {
  const [token, setToken] = useState("");
  const [queue, setQueue] = useState<Queue | null>(null);
  const [message, setMessage] = useState(
    "Enter the local admin token to load fictional relationships."
  );
  const [createBody, setCreateBody] = useState(exampleCreateBody);

  async function request(path: string, init?: RequestInit) {
    const response = await fetch(
      `${apiOrigin}/api/internal/admin/relationships${path}`,
      {
        ...init,
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": token,
          ...init?.headers
        }
      }
    );
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      throw new Error(
        body?.error?.message ?? `Request failed (${response.status}).`
      );
    }
    return response.json() as Promise<unknown>;
  }

  async function loadQueue() {
    try {
      const result = (await request("")) as Queue;
      setQueue(result);
      setMessage("Fictional review queue loaded.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Queue unavailable.");
    }
  }

  async function review(
    kind: "organizations" | "properties",
    id: string,
    reviewState: "CONFIRMED" | "REJECTED"
  ) {
    try {
      await request(`/${kind}/${id}`, {
        body: JSON.stringify({
          notes: `Fictional admin marked this ${reviewState.toLowerCase()}.`,
          reviewer: "local-fictional-admin",
          reviewState
        }),
        method: "PATCH"
      });
      await loadQueue();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Review failed.");
    }
  }

  async function createCandidate() {
    try {
      await request("/properties", {
        body: JSON.stringify(JSON.parse(createBody) as unknown),
        method: "POST"
      });
      setMessage(
        "Fictional property relationship created with an audit event."
      );
      await loadQueue();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Candidate creation failed."
      );
    }
  }

  const groups = [
    {
      items: queue?.propertyRelationships ?? [],
      kind: "properties" as const,
      title: "Property relationships"
    },
    {
      items: queue?.organizationRelationships ?? [],
      kind: "organizations" as const,
      title: "Organization relationships"
    }
  ];

  return (
    <main className="admin-shell">
      <p className="eyebrow">Internal fictional fixture workflow</p>
      <h1>Relationship review</h1>
      <p>
        This interface only operates on fictional entities. Confidence and match
        method stay visible; a possible match is not confirmation.
      </p>
      <div className="admin-token">
        <label htmlFor="admin-token">Admin review token</label>
        <input
          id="admin-token"
          onChange={(event) => setToken(event.target.value)}
          type="password"
          value={token}
        />
        <button onClick={() => void loadQueue()} type="button">
          Load queue
        </button>
      </div>
      <p role="status">{message}</p>

      {groups.map((group) => (
        <section key={group.kind}>
          <h2>{group.title}</h2>
          <div className="admin-relationship-list">
            {group.items.map((item) => (
              <article key={item.id}>
                <strong>{item.role.toLowerCase().replaceAll("_", " ")}</strong>
                <span>
                  {item.reviewState.toLowerCase().replaceAll("_", " ")}
                </span>
                <span>
                  {item.matchMethod.toLowerCase().replaceAll("_", " ")} ·
                  confidence {item.confidence ?? "not assigned"}
                </span>
                <div>
                  <button
                    onClick={() =>
                      void review(group.kind, item.id, "CONFIRMED")
                    }
                    type="button"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => void review(group.kind, item.id, "REJECTED")}
                    type="button"
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      <section>
        <h2>Create fictional property candidate</h2>
        <label htmlFor="relationship-json">Validated relationship JSON</label>
        <textarea
          id="relationship-json"
          onChange={(event) => setCreateBody(event.target.value)}
          rows={18}
          value={createBody}
        />
        <button onClick={() => void createCandidate()} type="button">
          Create candidate
        </button>
      </section>
    </main>
  );
}
