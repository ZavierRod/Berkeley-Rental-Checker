import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  importApprovedPilotCohort,
  loadPilotDataManifest
} from "./pilot-cohort.js";

const database = new PrismaClient();

describe("approved ten-property pilot import", () => {
  beforeAll(async () => {
    await importApprovedPilotCohort(database);
  });

  afterAll(async () => {
    await database.$disconnect();
  });

  it("persists exactly the approved real identities and two-source lineage", async () => {
    const manifest = await loadPilotDataManifest();
    const propertyIds = manifest.properties.map(
      (property) => property.propertyId
    );
    const properties = await database.property.findMany({
      include: {
        addressAliases: true,
        sourceRecords: { include: { dataSource: true } },
        units: true
      },
      where: { id: { in: propertyIds } }
    });

    expect(properties).toHaveLength(10);
    expect(properties.every((property) => !property.isFictional)).toBe(true);
    expect(properties.every((property) => property.postalCode === null)).toBe(
      true
    );
    expect(properties.every((property) => property.propertyType === null)).toBe(
      true
    );
    expect(properties.every((property) => property.unitCount === null)).toBe(
      true
    );
    expect(properties.every((property) => property.yearBuilt === null)).toBe(
      true
    );
    expect(properties.every((property) => property.units.length === 0)).toBe(
      true
    );
    expect(
      properties.every((property) => property.addressAliases.length === 0)
    ).toBe(true);
    expect(
      properties.every((property) => property.sourceRecords.length === 2)
    ).toBe(true);
    expect(
      properties
        .flatMap((property) => property.sourceRecords)
        .every(
          (record) =>
            !record.isFictional &&
            record.rawPayload === null &&
            record.propertyId !== null &&
            record.dataSource.approvalStatus === "PROTOTYPE_APPROVED" &&
            record.dataSource.enabled &&
            !record.dataSource.rawRetentionAllowed
        )
    ).toBe(true);
  });

  it("retains only the exact normalized payload keys approved per source", async () => {
    const records = await database.sourceRecord.findMany({
      include: { dataSource: true },
      where: {
        dataSource: {
          slug: {
            in: [
              "city-berkeley-housing-element-2023",
              "city-berkeley-taxable-square-footage-9a47-nj4i"
            ]
          }
        }
      }
    });

    expect(records).toHaveLength(20);
    for (const record of records) {
      expect(Object.keys(record.normalizedPayload as object).sort()).toEqual(
        record.dataSource.slug === "city-berkeley-housing-element-2023"
          ? [
              "affordableUnitCount",
              "historicalRenterHousingAsOf",
              "historicalRenterHousingClassification"
            ]
          : ["apn", "canonicalAddress"]
      );
    }
  });

  it("reruns without duplicate properties, sources, records, or jobs", async () => {
    const summary = await importApprovedPilotCohort(database);

    expect(summary).toMatchObject({
      propertiesCreated: 0,
      propertiesUnchanged: 10,
      recordsCreated: 0,
      recordsUnchanged: 20,
      reusedRuns: 2,
      sourceCount: 2
    });
    expect(
      await database.dataSource.count({
        where: {
          slug: {
            in: [
              "city-berkeley-housing-element-2023",
              "city-berkeley-taxable-square-footage-9a47-nj4i"
            ]
          }
        }
      })
    ).toBe(2);
    expect(
      await database.ingestionRun.count({
        where: {
          dataSource: {
            slug: {
              in: [
                "city-berkeley-housing-element-2023",
                "city-berkeley-taxable-square-footage-9a47-nj4i"
              ]
            }
          }
        }
      })
    ).toBe(2);
  });
});
