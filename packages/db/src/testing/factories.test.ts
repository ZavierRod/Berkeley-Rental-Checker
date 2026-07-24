import { describe, expect, it } from "vitest";

import {
  makeFictionalAddressAliasData,
  makeFictionalPropertyData,
  makeFictionalPropertyFixture,
  makeFictionalUnitData
} from "./factories.js";

const propertyId = "1357cc3a-0528-4f2d-a6f9-9ce4e3269d7a";

describe("fictional core-model factories", () => {
  it("cannot be overridden into non-fictional records", () => {
    expect(makeFictionalPropertyData({ isFictional: false }).isFictional).toBe(
      true
    );
    expect(
      makeFictionalAddressAliasData(propertyId, { isFictional: false })
        .isFictional
    ).toBe(true);
    expect(
      makeFictionalUnitData(propertyId, { isFictional: false }).isFictional
    ).toBe(true);
  });

  it("builds a two-unit property fixture with explicit demo labels", () => {
    const fixture = makeFictionalPropertyFixture();

    expect(fixture.property.isFictional).toBe(true);
    expect(fixture.property.displayAddress).toContain("Fictional Test Lane");
    expect(fixture.units).toHaveLength(2);
    expect(fixture.units.every((unit) => unit.isFictional)).toBe(true);
    expect(
      fixture.units.every((unit) => unit.normalizedUnitLabel.startsWith("demo"))
    ).toBe(true);
    expect(fixture.addressAliases.every((alias) => alias.isFictional)).toBe(
      true
    );
  });
});
