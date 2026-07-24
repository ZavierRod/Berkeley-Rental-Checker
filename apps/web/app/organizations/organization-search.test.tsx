import React from "react";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { OrganizationSearch } from "./organization-search";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function response(data: unknown) {
  return new Response(JSON.stringify(data), { status: 200 });
}

describe("organization search", () => {
  it("keeps two exact alias matches visibly distinct", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        response({
          data: [
            {
              aliases: ["Campanile Property Management"],
              displayName: "Campanile Property Service Group",
              entityType: "PROPERTY_MANAGER",
              id: "90000000-0000-4000-8000-000000000005",
              jurisdiction: "California",
              matchExplanation:
                "Matched reviewed alias “Campanile Property Management”.",
              matchedName: "Campanile Property Management",
              matchKind: "ALIAS",
              possibleAssociationCount: 0,
              reviewedAssociationCount: 0,
              roles: [],
              similarity: 1
            },
            {
              aliases: ["Campanile Property Management"],
              displayName: "Campanile Property Services",
              entityType: "PROPERTY_MANAGER",
              id: "90000000-0000-4000-8000-000000000003",
              jurisdiction: "California",
              matchExplanation:
                "Matched reviewed alias “Campanile Property Management”.",
              matchedName: "Campanile Property Management",
              matchKind: "ALIAS",
              possibleAssociationCount: 0,
              reviewedAssociationCount: 3,
              roles: ["MANAGER"],
              similarity: 1
            }
          ],
          meta: {
            demoData: true,
            normalizedQuery: "campanile property management",
            query: "Campanile Property Management",
            resultCount: 2
          }
        })
      )
    );
    render(<OrganizationSearch />);

    fireEvent.change(screen.getByLabelText(/organization name or alias/i), {
      target: { value: "Campanile Property Management" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(
      await screen.findByText(/multiple distinct entities match/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "Campanile Property Service Group"
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Campanile Property Services" })
    ).toBeInTheDocument();
    expect(screen.getAllByText("alias")).toHaveLength(2);
    expect(
      screen.getAllByRole("link", { name: /view sourced profile/i })
    ).toHaveLength(2);
  });

  it("renders a non-conclusive empty state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        response({
          data: [],
          meta: {
            demoData: true,
            normalizedQuery: "missing organization",
            query: "Missing Organization",
            resultCount: 0
          }
        })
      )
    );
    render(<OrganizationSearch />);
    fireEvent.change(screen.getByLabelText(/organization name or alias/i), {
      target: { value: "Missing Organization" }
    });
    fireEvent.submit(
      screen.getByRole("button", { name: "Search" }).closest("form")!
    );

    await waitFor(() =>
      expect(
        screen.getByText(/not proof that an owner or manager does not exist/i)
      ).toBeInTheDocument()
    );
  });
});
