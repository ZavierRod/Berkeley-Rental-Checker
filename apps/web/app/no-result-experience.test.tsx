import React from "react";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NoResultExperience } from "./no-result-experience";

const address = "9911 Queue Example Street, Berkeley, CA 94704";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("no-result experience", () => {
  it("provides official links, address confirmation, and a universal checklist", () => {
    render(<NoResultExperience address={address} />);

    expect(
      screen.getByRole("heading", { name: /confirm the address/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /berkeley rent board unit lookup/i })
    ).toHaveAttribute(
      "href",
      "https://rentboard.berkeleyca.gov/services/unit-information-lookup"
    );
    expect(
      screen.getByRole("link", { name: /city of berkeley permit records/i })
    ).toHaveAttribute("target", "_blank");
    expect(
      screen.getByRole("heading", {
        name: "Universal before-you-sign checklist"
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/get promised repairs.*in writing/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Request research" })
    ).toBeDisabled();
    expect(
      screen.getByText(/does not create or publish a property/i)
    ).toBeInTheDocument();
  });

  it("submits a confirmed anonymous request and shows its normalized identity", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            created: true,
            displayAddress: address,
            id: "80000000-0000-4000-8000-000000000001",
            normalizedAddress: "9911 queue example st berkeley ca 94704",
            requestCount: 1,
            status: "QUEUED"
          },
          message: "Your anonymous research request was added to the queue."
        }),
        { status: 201 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<NoResultExperience address={address} />);

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /i confirm this is the berkeley/i
      })
    );
    fireEvent.click(screen.getByRole("button", { name: "Request research" }));

    expect(
      await screen.findByText(/anonymous research request was added/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/queue identity: 9911 queue example st/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Request queued" })
    ).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/research-requests",
      expect.objectContaining({
        body: JSON.stringify({ address }),
        method: "POST"
      })
    );
  });

  it("validates Berkeley addresses before sending", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(
      <NoResultExperience address="9911 Queue Example Street, Oakland, CA" />
    );

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Request research" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      /currently support berkeley, ca/i
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a recoverable throttled state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: "RATE_LIMITED",
              message: "Too many research requests. Please try again later.",
              retryAfterSeconds: 120
            }
          }),
          { status: 429 }
        )
      )
    );
    render(<NoResultExperience address={address} />);

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Request research" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        /request limit reached.*try again in about 2 minutes/i
      )
    );
    expect(
      screen.getByRole("button", { name: "Request research" })
    ).toBeEnabled();
  });
});
