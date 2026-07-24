import React from "react";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { demoDataNotice } from "@repo/types";

import { AddressAutocomplete } from "./address-autocomplete";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push })
}));

const closeMatch = {
  address: "2501 Example Avenue, Berkeley, CA 94704",
  demoData: true as const,
  demoNotice: demoDataNotice,
  matchedAddress: "2501 Example Avenue, Berkeley, CA 94704",
  matchedUnit: {
    id: "30000000-0000-4000-8000-000000000003",
    label: "Apartment A"
  },
  matchExplanation:
    "Close address match: 2501 Example Avenue, Berkeley, CA 94704. Unit match: Apartment A.",
  matchKind: "CLOSE_MATCH" as const,
  neighborhood: "Fictional Telegraph",
  propertyId: "10000000-0000-4000-8000-000000000002",
  rank: 0.72
};

function responseWith(data: (typeof closeMatch)[]) {
  return {
    data,
    meta: {
      demoData: true as const,
      demoNotice: demoDataNotice,
      normalizedQuery: "2501 exampel ave berkeley ca unit a",
      query: "2501 Exampel Ave Berkeley CA Unit A",
      resultCount: data.length
    }
  };
}

async function runDebounce() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  push.mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("address autocomplete", () => {
  it("exposes accessible combobox instructions before searching", () => {
    render(<AddressAutocomplete />);

    const input = screen.getByRole("combobox", {
      name: "Search the fictional demo addresses"
    });

    expect(input).toHaveAttribute("aria-autocomplete", "list");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByText(/search activity is not linked to an identity/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      /enter at least two characters/i
    );
  });

  it("debounces requests and announces the loading state", async () => {
    let resolveFetch: ((value: Response) => void) | undefined;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<AddressAutocomplete />);

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "2501 Example" }
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(299);
    });
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Searching demo addresses…")).toBeInTheDocument();

    await act(async () => {
      resolveFetch?.(
        new Response(JSON.stringify(responseWith([closeMatch])), {
          status: 200
        })
      );
    });
    expect(
      screen.getByRole("option", {
        name: /2501 example avenue/i
      })
    ).toBeInTheDocument();
  });

  it("shows close-match and unit explanations and supports keyboard navigation", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(responseWith([closeMatch])), {
          status: 200
        })
      )
    );
    render(<AddressAutocomplete />);
    const input = screen.getByRole("combobox");

    fireEvent.change(input, {
      target: { value: "2501 Exampel Ave Berkeley CA Unit A" }
    });
    await runDebounce();

    expect(screen.getByText("Close match")).toBeInTheDocument();
    expect(screen.getByText(/unit match: apartment a/i)).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(push).toHaveBeenCalledWith(
      "/property/10000000-0000-4000-8000-000000000002?unitId=30000000-0000-4000-8000-000000000003"
    );
  });

  it("renders the complete no-result entry point and a separate search error", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(responseWith([])), { status: 200 })
      )
      .mockResolvedValueOnce(new Response("unavailable", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AddressAutocomplete />);
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "9999 Imaginary Crescent" } });
    await runDebounce();
    expect(
      screen.getByRole("heading", {
        name: /confirm the address before requesting research/i
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /request research/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not create or publish a property/i)
    ).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "9998 Imaginary Crescent" } });
    await runDebounce();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /temporarily unavailable/i
    );

    fireEvent.keyDown(input, { key: "Escape" });
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
});
