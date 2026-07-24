import { describe, expect, it } from "vitest";

import {
  addressAliasCreateInputSchema,
  normalizeAddressIdentity,
  normalizeAddressSearch,
  normalizeParcelIdentifier,
  normalizeUnitLabel,
  parseAddressSearch,
  propertyCreateInputSchema,
  scopedEntityReferenceSchema,
  unitCreateInputSchema
} from "./property.js";

const propertyId = "1357cc3a-0528-4f2d-a6f9-9ce4e3269d7a";
const unitId = "0cc88d85-2882-4681-a95d-a292f9ad7bd4";

describe("core property validation", () => {
  it("normalizes durable address, parcel, and unit identities", () => {
    expect(normalizeAddressIdentity(" 2400 Demo Lane, Berkeley, CA ")).toBe(
      "2400 demo lane berkeley ca"
    );
    expect(normalizeParcelIdentifier("057-2012-004")).toBe("0572012004");
    expect(normalizeUnitLabel("Apartment 2-A")).toBe("2a");
    expect(
      normalizeAddressSearch("2501 Example Avenue, Berkeley, California")
    ).toBe("2501 example ave berkeley ca");
    expect(
      parseAddressSearch("2501 Example Ave, Berkeley, CA Unit 2-A")
    ).toEqual({
      normalizedAddress: "2501 example ave berkeley ca",
      normalizedAddressIdentity: "2501 example ave berkeley ca",
      normalizedUnitLabel: "2a"
    });
  });

  it("requires latitude and longitude together", () => {
    const result = propertyCreateInputSchema.safeParse({
      city: "Berkeley",
      displayAddress: "2400 Demo Lane, Berkeley, CA 94704",
      isFictional: true,
      latitude: 37.87,
      postalCode: "94704",
      state: "ca",
      streetName: "Demo Lane",
      streetNumber: "2400"
    });

    expect(result.success).toBe(false);
  });

  it("requires an explicit successor for a superseded alias", () => {
    const result = addressAliasCreateInputSchema.safeParse({
      displayAddress: "2400 Fictional Avenue",
      isFictional: true,
      propertyId,
      source: "fictional fixture",
      status: "SUPERSEDED"
    });

    expect(result.success).toBe(false);
  });

  it("normalizes equivalent unit labels to the same identity", () => {
    const unitA = unitCreateInputSchema.parse({
      isFictional: true,
      propertyId,
      unitLabel: "Unit 2-A"
    });
    const unitB = unitCreateInputSchema.parse({
      isFictional: true,
      propertyId,
      unitLabel: "#2 A"
    });

    expect(unitA.normalizedUnitLabel).toBe(unitB.normalizedUnitLabel);
  });

  it("keeps property and unit scope structurally distinct", () => {
    expect(
      scopedEntityReferenceSchema.safeParse({
        propertyId,
        scope: "PROPERTY",
        unitId
      }).success
    ).toBe(false);
    expect(
      scopedEntityReferenceSchema.safeParse({
        propertyId,
        scope: "UNIT"
      }).success
    ).toBe(false);
    expect(
      scopedEntityReferenceSchema.safeParse({
        propertyId,
        scope: "UNIT",
        unitId
      }).success
    ).toBe(true);
  });
});
