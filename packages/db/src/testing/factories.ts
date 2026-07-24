import type { Prisma } from "@prisma/client";

import {
  addressAliasCreateInputSchema,
  propertyCreateInputSchema,
  unitCreateInputSchema,
  type AddressAliasCreateInput,
  type PropertyCreateInput,
  type UnitCreateInput
} from "@repo/types";

let fictionalSequence = 0;

function nextFictionalSequence(): string {
  fictionalSequence += 1;
  return fictionalSequence.toString().padStart(4, "0");
}

const reviewedAt = new Date("2026-07-23T12:00:00.000Z");

export function makeFictionalPropertyData(
  overrides: Partial<PropertyCreateInput> = {}
): Prisma.PropertyCreateInput {
  const sequence = nextFictionalSequence();
  const streetNumber = `${2400 + fictionalSequence}`;
  const displayAddress = `${streetNumber} Fictional Test Lane, Berkeley, CA 94704`;

  return propertyCreateInputSchema.parse({
    city: "Berkeley",
    displayAddress,
    latitude: 37.87,
    longitude: -122.27,
    neighborhood: "Demo District",
    parcelNumber: `DEMO-${sequence}`,
    postalCode: "94704",
    propertyType: "Fictional multifamily",
    sourceReviewedAt: reviewedAt,
    state: "CA",
    streetName: "Fictional Test Lane",
    streetNumber,
    unitCount: 2,
    yearBuilt: 2000,
    ...overrides,
    isFictional: true
  });
}

export function makeFictionalAddressAliasData(
  propertyId: string,
  overrides: Partial<AddressAliasCreateInput> = {}
): Prisma.AddressAliasUncheckedCreateInput {
  const sequence = nextFictionalSequence();

  return addressAliasCreateInputSchema.parse({
    displayAddress: `${sequence} Fictional Alias Avenue, Berkeley, CA 94704`,
    source: "fictional test fixture",
    sourceReviewedAt: reviewedAt,
    status: "ACTIVE",
    ...overrides,
    isFictional: true,
    propertyId
  });
}

export function makeFictionalUnitData(
  propertyId: string,
  overrides: Partial<UnitCreateInput> = {}
): Prisma.UnitUncheckedCreateInput {
  const sequence = nextFictionalSequence();

  return unitCreateInputSchema.parse({
    bathroomCount: 1,
    bedroomCount: 1,
    sourceReviewedAt: reviewedAt,
    unitLabel: `Demo ${sequence}`,
    ...overrides,
    isFictional: true,
    propertyId
  });
}

export function makeFictionalPropertyFixture() {
  const property = makeFictionalPropertyData();
  const fixturePropertyId = "00000000-0000-4000-8000-000000000001";
  const alias = makeFictionalAddressAliasData(fixturePropertyId, {
    displayAddress: `${property.streetNumber} Fictional Alternate Avenue, Berkeley, CA 94704`
  });
  const unit2A = makeFictionalUnitData(fixturePropertyId, {
    bathroomCount: 1,
    bedroomCount: 2,
    unitLabel: "Demo Unit 2A"
  });
  const unit3B = makeFictionalUnitData(fixturePropertyId, {
    bathroomCount: 1,
    bedroomCount: 0,
    unitLabel: "Demo Unit 3B"
  });
  const { propertyId: _aliasPropertyId, ...nestedAlias } = alias;
  const { propertyId: _unit2APropertyId, ...nestedUnit2A } = unit2A;
  const { propertyId: _unit3BPropertyId, ...nestedUnit3B } = unit3B;

  return {
    addressAliases: [nestedAlias],
    property,
    units: [nestedUnit2A, nestedUnit3B]
  };
}
