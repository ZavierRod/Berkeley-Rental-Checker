import { PrismaClient } from "@prisma/client";
import { afterAll, afterEach, describe, expect, it } from "vitest";

import {
  makeFictionalAddressAliasData,
  makeFictionalPropertyData,
  makeFictionalPropertyFixture,
  makeFictionalUnitData
} from "./testing/factories.js";

const database = new PrismaClient();
const createdPropertyIds: string[] = [];

async function createProperty(
  data = makeFictionalPropertyData()
): Promise<Awaited<ReturnType<typeof database.property.create>>> {
  const property = await database.property.create({ data });
  createdPropertyIds.push(property.id);
  return property;
}

afterEach(async () => {
  if (createdPropertyIds.length > 0) {
    await database.property.deleteMany({
      where: { id: { in: createdPropertyIds.splice(0) } }
    });
  }
});

afterAll(async () => {
  await database.$disconnect();
});

describe("core property and unit database constraints", () => {
  it("inserts the complete fictional property fixture", async () => {
    const fixture = makeFictionalPropertyFixture();
    const property = await database.property.create({
      data: {
        ...fixture.property,
        addressAliases: { create: fixture.addressAliases },
        units: { create: fixture.units }
      },
      include: {
        addressAliases: true,
        units: true
      }
    });
    createdPropertyIds.push(property.id);

    expect(property.isFictional).toBe(true);
    expect(property.addressAliases).toHaveLength(1);
    expect(property.addressAliases[0]?.isFictional).toBe(true);
    expect(property.units).toHaveLength(2);
    expect(property.units.every((unit) => unit.isFictional)).toBe(true);
  });

  it("rejects duplicate canonical property identities", async () => {
    const canonical = makeFictionalPropertyData();
    await createProperty(canonical);

    await expect(
      createProperty({
        ...makeFictionalPropertyData(),
        displayAddress: canonical.displayAddress,
        normalizedAddress: canonical.normalizedAddress
      })
    ).rejects.toBeTruthy();
  });

  it("rejects non-normalized identity fields at the database boundary", async () => {
    await expect(
      createProperty({
        ...makeFictionalPropertyData(),
        normalizedAddress: "Not Normalized, Address"
      })
    ).rejects.toBeTruthy();

    await expect(
      createProperty({
        ...makeFictionalPropertyData(),
        parcelNumber: "not-normalized-001"
      })
    ).rejects.toBeTruthy();
  });

  it("enforces normalized unit uniqueness within a property only", async () => {
    const firstProperty = await createProperty();
    const secondProperty = await createProperty();
    const unit = makeFictionalUnitData(firstProperty.id, {
      unitLabel: "Unit 2-A"
    });

    await database.unit.create({ data: unit });

    await expect(
      database.unit.create({
        data: makeFictionalUnitData(firstProperty.id, {
          unitLabel: "#2 A"
        })
      })
    ).rejects.toBeTruthy();

    await expect(
      database.unit.create({
        data: makeFictionalUnitData(secondProperty.id, {
          unitLabel: "Apartment 2-A"
        })
      })
    ).resolves.toMatchObject({
      normalizedUnitLabel: "2a",
      propertyId: secondProperty.id
    });
  });

  it("prevents active aliases from becoming ambiguous identities", async () => {
    const firstProperty = await createProperty();
    const secondProperty = await createProperty();
    const activeAlias = makeFictionalAddressAliasData(firstProperty.id);

    await database.addressAlias.create({ data: activeAlias });

    await expect(
      database.addressAlias.create({
        data: {
          ...makeFictionalAddressAliasData(secondProperty.id),
          displayAddress: activeAlias.displayAddress,
          normalizedAddress: activeAlias.normalizedAddress
        }
      })
    ).rejects.toBeTruthy();

    await expect(
      database.addressAlias.create({
        data: {
          ...makeFictionalAddressAliasData(firstProperty.id),
          displayAddress: firstProperty.displayAddress,
          normalizedAddress: firstProperty.normalizedAddress
        }
      })
    ).rejects.toBeTruthy();
  });

  it("requires a successor before an alias can be superseded", async () => {
    const property = await createProperty();

    await expect(
      database.addressAlias.create({
        data: {
          ...makeFictionalAddressAliasData(property.id),
          status: "SUPERSEDED",
          supersededById: null
        }
      })
    ).rejects.toBeTruthy();

    const successor = await database.addressAlias.create({
      data: makeFictionalAddressAliasData(property.id)
    });

    await expect(
      database.addressAlias.create({
        data: makeFictionalAddressAliasData(property.id, {
          status: "SUPERSEDED",
          supersededById: successor.id
        })
      })
    ).resolves.toMatchObject({
      status: "SUPERSEDED",
      supersededById: successor.id
    });
  });

  it("creates a PostGIS point and rejects incomplete coordinate pairs", async () => {
    const property = await createProperty();
    const [location] = await database.$queryRaw<
      Array<{ geometryType: string; srid: number }>
    >`
      SELECT
        GeometryType("location"::geometry) AS "geometryType",
        ST_SRID("location"::geometry)::integer AS "srid"
      FROM "properties"
      WHERE "id" = ${property.id}::uuid
    `;

    expect(location).toEqual({
      geometryType: "POINT",
      srid: 4326
    });

    await expect(
      createProperty({
        ...makeFictionalPropertyData(),
        longitude: null
      })
    ).rejects.toBeTruthy();
  });

  it("cascades unit and alias identities when a property is deleted", async () => {
    const property = await createProperty();
    const alias = await database.addressAlias.create({
      data: makeFictionalAddressAliasData(property.id)
    });
    const unit = await database.unit.create({
      data: makeFictionalUnitData(property.id)
    });

    await database.property.delete({ where: { id: property.id } });
    createdPropertyIds.splice(createdPropertyIds.indexOf(property.id), 1);

    expect(await database.addressAlias.count({ where: { id: alias.id } })).toBe(
      0
    );
    expect(await database.unit.count({ where: { id: unit.id } })).toBe(0);
  });
});
