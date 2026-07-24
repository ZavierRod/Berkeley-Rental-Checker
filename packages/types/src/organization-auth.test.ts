import { describe, expect, it } from "vitest";

import {
  localRegisterInputSchema,
  normalizeOrganizationName,
  organizationSearchQuerySchema,
  userProfileUpdateInputSchema
} from "./index.js";

describe("organization and authentication contracts", () => {
  it("normalizes punctuation and ampersands for organization search", () => {
    expect(normalizeOrganizationName("  Bear & Bay, LLC  ")).toBe(
      "bear and bay llc"
    );
  });

  it("bounds organization search input", () => {
    expect(
      organizationSearchQuerySchema.parse({ q: "Campanile" })
    ).toMatchObject({ limit: 8, q: "Campanile" });
    expect(() => organizationSearchQuerySchema.parse({ q: "x" })).toThrow();
  });

  it("requires strong local passwords and rejects role injection", () => {
    expect(() =>
      localRegisterInputSchema.parse({
        displayName: "Example",
        email: "example@example.invalid",
        password: "weak-password"
      })
    ).toThrow();
    expect(() =>
      localRegisterInputSchema.parse({
        displayName: "Example",
        email: "example@example.invalid",
        password: "FictionalPass123",
        role: "ADMINISTRATOR"
      })
    ).toThrow();
  });

  it("keeps role fields outside strict private profile updates", () => {
    expect(() =>
      userProfileUpdateInputSchema.parse({
        displayName: "Example",
        locale: "en-US",
        role: "ADMINISTRATOR"
      })
    ).toThrow();
  });
});
