import { PrismaClient, type Prisma } from "@prisma/client";

import {
  addressAliasCreateInputSchema,
  propertyCreateInputSchema,
  unitCreateInputSchema
} from "@repo/types";

import { seedFictionalEvidence } from "./evidence-fixtures.js";

const reviewedAt = new Date("2026-07-23T12:00:00.000Z");

interface FictionalSeedDefinition {
  aliases: Array<{ address: string; id: string }>;
  id: string;
  property: Omit<Prisma.PropertyUncheckedCreateInput, "id">;
  units: Array<{
    bathroomCount: number;
    bedroomCount: number;
    id: string;
    label: string;
  }>;
}

function property(
  id: string,
  data: {
    displayAddress: string;
    latitude: number;
    longitude: number;
    neighborhood: string;
    parcelNumber: string;
    postalCode: string;
    propertyType: string;
    streetName: string;
    streetNumber: string;
    unitCount: number;
    yearBuilt: number;
  },
  aliases: FictionalSeedDefinition["aliases"],
  units: FictionalSeedDefinition["units"]
): FictionalSeedDefinition {
  return {
    aliases,
    id,
    property: propertyCreateInputSchema.parse({
      city: "Berkeley",
      ...data,
      isFictional: true,
      sourceReviewedAt: reviewedAt,
      state: "CA"
    }),
    units
  };
}

export const fictionalPropertySeeds: FictionalSeedDefinition[] = [
  property(
    "10000000-0000-4000-8000-000000000001",
    {
      displayAddress: "2400 Demo Lane, Berkeley, CA 94704",
      latitude: 37.867,
      longitude: -122.258,
      neighborhood: "Fictional Southside",
      parcelNumber: "DEMO-2400-001",
      postalCode: "94704",
      propertyType: "Fictional apartment building",
      streetName: "Demo Lane",
      streetNumber: "2400",
      unitCount: 2,
      yearBuilt: 1964
    },
    [
      {
        address: "2400 Demo Ln, Berkeley, CA 94704",
        id: "20000000-0000-4000-8000-000000000001"
      }
    ],
    [
      {
        bathroomCount: 1,
        bedroomCount: 2,
        id: "30000000-0000-4000-8000-000000000001",
        label: "Unit 2A"
      },
      {
        bathroomCount: 1,
        bedroomCount: 0,
        id: "30000000-0000-4000-8000-000000000002",
        label: "Unit 3B"
      }
    ]
  ),
  property(
    "10000000-0000-4000-8000-000000000002",
    {
      displayAddress: "2501 Example Avenue, Berkeley, CA 94704",
      latitude: 37.869,
      longitude: -122.255,
      neighborhood: "Fictional Telegraph",
      parcelNumber: "DEMO-2501-002",
      postalCode: "94704",
      propertyType: "Fictional duplex",
      streetName: "Example Avenue",
      streetNumber: "2501",
      unitCount: 2,
      yearBuilt: 1928
    },
    [
      {
        address: "2501 Example Ave, Berkeley, CA 94704",
        id: "20000000-0000-4000-8000-000000000002"
      }
    ],
    [
      {
        bathroomCount: 1,
        bedroomCount: 1,
        id: "30000000-0000-4000-8000-000000000003",
        label: "Apartment A"
      },
      {
        bathroomCount: 1.5,
        bedroomCount: 2,
        id: "30000000-0000-4000-8000-000000000004",
        label: "Apartment B"
      }
    ]
  ),
  property(
    "10000000-0000-4000-8000-000000000003",
    {
      displayAddress: "2602 Fictional Street, Berkeley, CA 94709",
      latitude: 37.879,
      longitude: -122.263,
      neighborhood: "Fictional Northside",
      parcelNumber: "DEMO-2602-003",
      postalCode: "94709",
      propertyType: "Fictional student cooperative",
      streetName: "Fictional Street",
      streetNumber: "2602",
      unitCount: 4,
      yearBuilt: 1912
    },
    [
      {
        address: "2602 Fictional St, Berkeley, CA 94709",
        id: "20000000-0000-4000-8000-000000000003"
      }
    ],
    [
      {
        bathroomCount: 1,
        bedroomCount: 1,
        id: "30000000-0000-4000-8000-000000000005",
        label: "Unit 1"
      },
      {
        bathroomCount: 1,
        bedroomCount: 1,
        id: "30000000-0000-4000-8000-000000000006",
        label: "Unit 2"
      }
    ]
  ),
  property(
    "10000000-0000-4000-8000-000000000004",
    {
      displayAddress: "2703 Prototype Road, Berkeley, CA 94703",
      latitude: 37.86,
      longitude: -122.272,
      neighborhood: "Fictional Downtown",
      parcelNumber: "DEMO-2703-004",
      postalCode: "94703",
      propertyType: "Fictional mixed-use building",
      streetName: "Prototype Road",
      streetNumber: "2703",
      unitCount: 6,
      yearBuilt: 1986
    },
    [
      {
        address: "2703 Prototype Rd, Berkeley, CA 94703",
        id: "20000000-0000-4000-8000-000000000004"
      }
    ],
    [
      {
        bathroomCount: 2,
        bedroomCount: 3,
        id: "30000000-0000-4000-8000-000000000007",
        label: "Unit 4C"
      }
    ]
  ),
  property(
    "10000000-0000-4000-8000-000000000005",
    {
      displayAddress: "2804 Sample Boulevard, Berkeley, CA 94710",
      latitude: 37.857,
      longitude: -122.289,
      neighborhood: "Fictional West Berkeley",
      parcelNumber: "DEMO-2804-005",
      postalCode: "94710",
      propertyType: "Fictional courtyard apartments",
      streetName: "Sample Boulevard",
      streetNumber: "2804",
      unitCount: 8,
      yearBuilt: 1955
    },
    [
      {
        address: "2804 Sample Blvd, Berkeley, CA 94710",
        id: "20000000-0000-4000-8000-000000000005"
      }
    ],
    [
      {
        bathroomCount: 1,
        bedroomCount: 2,
        id: "30000000-0000-4000-8000-000000000008",
        label: "Unit 8"
      }
    ]
  )
];

export async function seedFictionalProperties(
  database: PrismaClient
): Promise<{ propertyCount: number }> {
  await database.$transaction(async (transaction) => {
    for (const seed of fictionalPropertySeeds) {
      await transaction.property.upsert({
        create: { id: seed.id, ...seed.property },
        update: seed.property,
        where: { id: seed.id }
      });

      for (const alias of seed.aliases) {
        const aliasData = addressAliasCreateInputSchema.parse({
          displayAddress: alias.address,
          isFictional: true,
          propertyId: seed.id,
          source: "Berkeley Rental Check fictional seed",
          sourceReviewedAt: reviewedAt,
          status: "ACTIVE"
        });

        await transaction.addressAlias.upsert({
          create: { id: alias.id, ...aliasData },
          update: aliasData,
          where: { id: alias.id }
        });
      }

      for (const unit of seed.units) {
        const unitData = unitCreateInputSchema.parse({
          bathroomCount: unit.bathroomCount,
          bedroomCount: unit.bedroomCount,
          isFictional: true,
          propertyId: seed.id,
          sourceReviewedAt: reviewedAt,
          unitLabel: unit.label
        });

        await transaction.unit.upsert({
          create: { id: unit.id, ...unitData },
          update: unitData,
          where: { id: unit.id }
        });
      }
    }
  });
  await seedFictionalEvidence(database);

  return { propertyCount: fictionalPropertySeeds.length };
}

async function main() {
  const database = new PrismaClient();

  try {
    const result = await seedFictionalProperties(database);
    console.info(`Seeded ${result.propertyCount} fictional demo properties.`);
  } finally {
    await database.$disconnect();
  }
}

if (process.argv[1]?.endsWith("seed.js")) {
  void main();
}
