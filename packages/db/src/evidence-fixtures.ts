import { createHash } from "node:crypto";

import { PrismaClient, type Prisma } from "@prisma/client";

import {
  officialRecordFixtureInputSchema,
  rentRecordFixtureInputSchema,
  type OfficialRecordFixtureInput,
  type RentRecordFixtureInput
} from "@repo/types";
import { seedFictionalCoverageAndRelationships } from "./coverage-relationship-fixtures.js";

const propertyId = "10000000-0000-4000-8000-000000000001";
const unit2AId = "30000000-0000-4000-8000-000000000001";
const unit3BId = "30000000-0000-4000-8000-000000000002";
const officialSourceId = "40000000-0000-4000-8000-000000000001";
const rentSourceId = "40000000-0000-4000-8000-000000000002";
const officialRunId = "50000000-0000-4000-8000-000000000001";
const rentRunId = "50000000-0000-4000-8000-000000000002";
const retrievedAt = "2026-07-22T18:00:00.000Z";
const parserVersion = "fictional-evidence-1.0.0";

export const fictionalOfficialRecordFixtures: OfficialRecordFixtureInput[] = [
  officialRecordFixtureInputSchema.parse({
    description:
      "A synthetic open maintenance case used only to demonstrate an active record.",
    externalId: "DEMO-OFFICIAL-ACTIVE-001",
    openedAt: "2026-06-10T00:00:00.000Z",
    propertyId,
    rawReference: "fixture://official-records/active-001",
    resolvedAt: null,
    retrievedAt,
    severity: "MEDIUM",
    sourceName: "Fictional Berkeley Records Lab — not an agency",
    sourceUrl: "https://official-records.invalid/active-001",
    status: "ACTIVE",
    title: "Synthetic exterior maintenance follow-up",
    unitId: null
  }),
  officialRecordFixtureInputSchema.parse({
    description:
      "A synthetic historical case that remains visible after its fictional resolution.",
    externalId: "DEMO-OFFICIAL-RESOLVED-002",
    openedAt: "2025-11-02T00:00:00.000Z",
    propertyId,
    rawReference: "fixture://official-records/resolved-002",
    resolvedAt: "2025-12-14T00:00:00.000Z",
    retrievedAt,
    severity: "LOW",
    sourceName: "Fictional Berkeley Records Lab — not an agency",
    sourceUrl: "https://official-records.invalid/resolved-002",
    status: "RESOLVED",
    title: "Synthetic unit ventilation follow-up",
    unitId: unit2AId
  }),
  officialRecordFixtureInputSchema.parse({
    description:
      "A synthetic record whose source status and event dates are unknown; the product does not infer them.",
    externalId: "DEMO-OFFICIAL-UNKNOWN-003",
    openedAt: null,
    propertyId,
    rawReference: null,
    resolvedAt: null,
    retrievedAt,
    severity: "UNKNOWN",
    sourceName: "Fictional Berkeley Records Lab — not an agency",
    sourceUrl: "https://official-records.invalid/unknown-003",
    status: "UNKNOWN",
    title: "Synthetic record with incomplete status",
    unitId: unit3BId
  })
];

export const fictionalRentRecordFixtures: RentRecordFixtureInput[] = [
  rentRecordFixtureInputSchema.parse({
    apparentRentCeiling: { state: "REPORTED", value: 2_485.5 },
    coverage: "FULLY_COVERED",
    coverageDetail:
      "The fictional fixture labels this unit fully covered. This is not a legal determination.",
    currentRent: { state: "BLANK", value: null },
    externalId: "DEMO-RENT-2A-001",
    initialRent: { state: "REPORTED", value: 2_350 },
    rawReference: "fixture://rent-records/unit-2a",
    retrievedAt,
    sourceName: "Fictional Rent Registry Lab — not the Rent Board",
    sourceUrl: "https://rent-records.invalid/unit-2a",
    tenancyStartDate: {
      state: "REPORTED",
      value: "2024-08-01T00:00:00.000Z"
    },
    unitId: unit2AId
  }),
  rentRecordFixtureInputSchema.parse({
    apparentRentCeiling: { state: "NOT_APPLICABLE", value: null },
    coverage: "PARTIALLY_COVERED",
    coverageDetail:
      "The fictional fixture labels this unit partially covered. Coverage can differ by unit and must be verified.",
    currentRent: { state: "REPORTED", value: 1_895 },
    externalId: "DEMO-RENT-3B-002",
    initialRent: { state: "UNAVAILABLE", value: null },
    rawReference: "fixture://rent-records/unit-3b",
    retrievedAt,
    sourceName: "Fictional Rent Registry Lab — not the Rent Board",
    sourceUrl: "https://rent-records.invalid/unit-3b",
    tenancyStartDate: { state: "UNKNOWN", value: null },
    unitId: unit3BId
  })
];

function hashPayload(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function fieldValue(field: { state: string; value: number | string | null }) {
  return field.state === "REPORTED" ? field.value : null;
}

async function upsertSourceRecord(
  transaction: Prisma.TransactionClient,
  dataSourceId: string,
  ingestionRunId: string,
  externalId: string,
  payload: Prisma.InputJsonValue
) {
  await transaction.sourceRecord.upsert({
    create: {
      dataSourceId,
      externalId,
      ingestionRunId,
      isFictional: true,
      normalizedPayload: payload,
      parserVersion,
      payloadHash: hashPayload(payload),
      rawPayload: payload,
      rawReference: `fixture://${externalId}`,
      retrievedAt: new Date(retrievedAt)
    },
    update: {
      ingestionRunId,
      normalizedPayload: payload,
      parserVersion,
      payloadHash: hashPayload(payload),
      rawPayload: payload,
      retrievedAt: new Date(retrievedAt)
    },
    where: { dataSourceId_externalId: { dataSourceId, externalId } }
  });
}

export async function seedFictionalEvidence(database: PrismaClient) {
  await database.$transaction(async (transaction) => {
    await transaction.dataSource.upsert({
      create: {
        accessMethod: "Local fictional fixture importer",
        approvalStatus: "PROTOTYPE_APPROVED",
        baseUrl: "fixture://official-records/v1",
        enabled: true,
        id: officialSourceId,
        isFictional: true,
        name: "Fictional official records fixture",
        parserVersion,
        rawRetentionAllowed: true,
        slug: "fictional-official-records",
        sourceType: "FICTIONAL_FIXTURE",
        staleAfterHours: 336,
        targetRefreshHours: 168,
        termsNotes: "Synthetic project fixture; no real official records."
      },
      update: { parserVersion },
      where: { id: officialSourceId }
    });
    await transaction.dataSource.upsert({
      create: {
        accessMethod: "Local fictional fixture importer",
        approvalStatus: "PROTOTYPE_APPROVED",
        baseUrl: "fixture://rent-records/v1",
        enabled: true,
        id: rentSourceId,
        isFictional: true,
        name: "Fictional rent records fixture",
        parserVersion,
        rawRetentionAllowed: true,
        slug: "fictional-rent-records",
        sourceType: "FICTIONAL_FIXTURE",
        staleAfterHours: 1440,
        targetRefreshHours: 720,
        termsNotes: "Synthetic project fixture; no real Rent Board records."
      },
      update: { parserVersion },
      where: { id: rentSourceId }
    });

    for (const run of [
      {
        count: fictionalOfficialRecordFixtures.length,
        id: officialRunId,
        sourceId: officialSourceId,
        jobKey: "fictional-official-records-v1"
      },
      {
        count: fictionalRentRecordFixtures.length,
        id: rentRunId,
        sourceId: rentSourceId,
        jobKey: "fictional-rent-records-v1"
      }
    ]) {
      await transaction.ingestionRun.upsert({
        create: {
          adapterVersion: "fictional-evidence-adapter-1.0.0",
          contractVersion: "1.0",
          dataSourceId: run.sourceId,
          finishedAt: new Date(retrievedAt),
          id: run.id,
          jobKey: run.jobKey,
          metrics: { fixture: true },
          parserVersion,
          recordsCreated: run.count,
          recordsRead: run.count,
          retrievedAt: new Date(retrievedAt),
          status: "SUCCEEDED"
        },
        update: {
          recordsCreated: run.count,
          recordsRead: run.count,
          status: "SUCCEEDED"
        },
        where: {
          dataSourceId_jobKey: {
            dataSourceId: run.sourceId,
            jobKey: run.jobKey
          }
        }
      });
    }

    for (const [index, record] of fictionalOfficialRecordFixtures.entries()) {
      const payload = record as unknown as Prisma.InputJsonValue;
      await upsertSourceRecord(
        transaction,
        officialSourceId,
        officialRunId,
        record.externalId,
        payload
      );
      await transaction.officialRecord.upsert({
        create: {
          ...record,
          dataSourceId: officialSourceId,
          id: `60000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
          ingestionRunId: officialRunId,
          isFictional: true,
          openedAt: record.openedAt ? new Date(record.openedAt) : null,
          parserVersion,
          resolvedAt: record.resolvedAt ? new Date(record.resolvedAt) : null,
          retrievedAt: new Date(record.retrievedAt),
          scope: record.unitId ? "UNIT" : "PROPERTY"
        },
        update: {
          description: record.description,
          openedAt: record.openedAt ? new Date(record.openedAt) : null,
          resolvedAt: record.resolvedAt ? new Date(record.resolvedAt) : null,
          severity: record.severity,
          status: record.status,
          title: record.title
        },
        where: {
          dataSourceId_externalId: {
            dataSourceId: officialSourceId,
            externalId: record.externalId
          }
        }
      });
    }

    for (const [index, record] of fictionalRentRecordFixtures.entries()) {
      const payload = record as unknown as Prisma.InputJsonValue;
      await upsertSourceRecord(
        transaction,
        rentSourceId,
        rentRunId,
        record.externalId,
        payload
      );
      await transaction.rentRecord.upsert({
        create: {
          apparentRentCeiling: fieldValue(record.apparentRentCeiling),
          apparentRentCeilingState: record.apparentRentCeiling.state,
          coverage: record.coverage,
          coverageDetail: record.coverageDetail,
          currentRent: fieldValue(record.currentRent),
          currentRentState: record.currentRent.state,
          dataSourceId: rentSourceId,
          externalId: record.externalId,
          id: `70000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
          ingestionRunId: rentRunId,
          initialRent: fieldValue(record.initialRent),
          initialRentState: record.initialRent.state,
          isFictional: true,
          parserVersion,
          rawReference: record.rawReference,
          retrievedAt: new Date(record.retrievedAt),
          sourceName: record.sourceName,
          sourceUrl: record.sourceUrl,
          tenancyStartDate: record.tenancyStartDate.value
            ? new Date(record.tenancyStartDate.value)
            : null,
          tenancyStartDateState: record.tenancyStartDate.state,
          unitId: record.unitId
        },
        update: {
          apparentRentCeiling: fieldValue(record.apparentRentCeiling),
          apparentRentCeilingState: record.apparentRentCeiling.state,
          coverage: record.coverage,
          coverageDetail: record.coverageDetail,
          currentRent: fieldValue(record.currentRent),
          currentRentState: record.currentRent.state,
          initialRent: fieldValue(record.initialRent),
          initialRentState: record.initialRent.state,
          tenancyStartDate: record.tenancyStartDate.value
            ? new Date(record.tenancyStartDate.value)
            : null,
          tenancyStartDateState: record.tenancyStartDate.state
        },
        where: {
          dataSourceId_externalId: {
            dataSourceId: rentSourceId,
            externalId: record.externalId
          }
        }
      });
    }
  });
  await seedFictionalCoverageAndRelationships(database);

  return {
    officialRecordCount: fictionalOfficialRecordFixtures.length,
    rentRecordCount: fictionalRentRecordFixtures.length
  };
}
