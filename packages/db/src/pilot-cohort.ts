import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { Prisma, PrismaClient } from "@prisma/client";

import {
  normalizeAddressIdentity,
  normalizeParcelIdentifier,
  pilotDataManifestSchema,
  type PilotDataManifest,
  type PilotPropertyApproval
} from "@repo/types";

const defaultManifestUrl = new URL(
  "../../../config/pilot-data-manifest.json",
  import.meta.url
);
const parserVersion = "ten-property-pilot-fields-v1";
const contractVersion = "pilot-manifest-1";
const adapterVersion = "approved-manifest-adapter-1.0.0";

const sourceSettings = {
  "city-berkeley-housing-element-2023": {
    accessMethod: "Manual approved factual slice from adopted City PDF",
    baseUrl:
      "https://berkeleyca.gov/sites/default/files/documents/Berkeley_2023-2031%20Housing%20Element_02-17-2023v2_1.pdf",
    name: "City of Berkeley 2023-2031 Housing Element",
    sourceType: "OFFICIAL_PORTAL" as const
  },
  "city-berkeley-taxable-square-footage-9a47-nj4i": {
    accessMethod: "Bounded Socrata reads for ten approved address/APN rows",
    baseUrl:
      "https://data.cityofberkeley.info/City-Government/Taxable-Square-Footage/9a47-nj4i",
    name: "City of Berkeley Taxable Square Footage",
    sourceType: "OPEN_DATA" as const
  }
} satisfies Record<
  PilotDataManifest["sources"][number]["sourceId"],
  {
    accessMethod: string;
    baseUrl: string;
    name: string;
    sourceType: "OFFICIAL_PORTAL" | "OPEN_DATA";
  }
>;

export interface PilotCohortImportSummary {
  manifestHash: string;
  propertiesCreated: number;
  propertiesUnchanged: number;
  propertiesUpdated: number;
  recordsCreated: number;
  recordsUnchanged: number;
  recordsUpdated: number;
  reusedRuns: number;
  sourceCount: number;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableJson).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, nested]) => `${JSON.stringify(key)}:${stableJson(nested)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

function sha256(value: unknown): string {
  return createHash("sha256").update(stableJson(value)).digest("hex");
}

function asTimestamp(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function addressParts(canonicalAddress: string): {
  streetName: string;
  streetNumber: string;
} {
  const match = canonicalAddress.match(/^(\d+[A-Za-z]?)\s+(.+)$/);
  if (!match?.[1] || !match[2]) {
    throw new Error(`Unsupported canonical address: ${canonicalAddress}`);
  }
  return { streetName: match[2], streetNumber: match[1] };
}

function propertyPersistenceData(property: PilotPropertyApproval) {
  const { streetName, streetNumber } = addressParts(property.canonicalAddress);
  const displayAddress = `${property.canonicalAddress}, Berkeley, CA`;

  return {
    city: "Berkeley",
    displayAddress,
    isFictional: false,
    latitude: null,
    longitude: null,
    neighborhood: null,
    normalizedAddress: normalizeAddressIdentity(displayAddress),
    parcelNumber: normalizeParcelIdentifier(property.apn),
    postalCode: null,
    propertyType: null,
    sourceReviewedAt: asTimestamp(property.approvedAt),
    state: "CA",
    streetName,
    streetNumber,
    unitCount: null,
    yearBuilt: null
  };
}

function normalizedPayload(
  property: PilotPropertyApproval,
  sourceId: PilotDataManifest["sources"][number]["sourceId"]
): Prisma.InputJsonObject {
  return sourceId === "city-berkeley-housing-element-2023"
    ? {
        affordableUnitCount: property.affordableUnitCount,
        historicalRenterHousingAsOf: property.historicalRenterHousingAsOf,
        historicalRenterHousingClassification:
          property.historicalRenterHousingClassification
      }
    : {
        apn: property.apn,
        canonicalAddress: property.canonicalAddress
      };
}

function propertyChanged(
  existing: {
    city: string;
    displayAddress: string;
    isFictional: boolean;
    neighborhood: string | null;
    normalizedAddress: string;
    parcelNumber: string | null;
    postalCode: string | null;
    propertyType: string | null;
    state: string;
    streetName: string;
    streetNumber: string;
    unitCount: number | null;
    yearBuilt: number | null;
  },
  expected: ReturnType<typeof propertyPersistenceData>
): boolean {
  return (
    existing.city !== expected.city ||
    existing.displayAddress !== expected.displayAddress ||
    existing.isFictional !== expected.isFictional ||
    existing.neighborhood !== expected.neighborhood ||
    existing.normalizedAddress !== expected.normalizedAddress ||
    existing.parcelNumber !== expected.parcelNumber ||
    existing.postalCode !== expected.postalCode ||
    existing.propertyType !== expected.propertyType ||
    existing.state !== expected.state ||
    existing.streetName !== expected.streetName ||
    existing.streetNumber !== expected.streetNumber ||
    existing.unitCount !== expected.unitCount ||
    existing.yearBuilt !== expected.yearBuilt
  );
}

export async function loadPilotDataManifest(
  manifestUrl: URL = defaultManifestUrl
): Promise<PilotDataManifest> {
  return pilotDataManifestSchema.parse(
    JSON.parse(await readFile(manifestUrl, "utf8"))
  );
}

export async function importApprovedPilotCohort(
  database: PrismaClient,
  manifestUrl: URL = defaultManifestUrl
): Promise<PilotCohortImportSummary> {
  const manifest = await loadPilotDataManifest(manifestUrl);
  const manifestHash = sha256(manifest);

  return database.$transaction(async (transaction) => {
    const summary: PilotCohortImportSummary = {
      manifestHash,
      propertiesCreated: 0,
      propertiesUnchanged: 0,
      propertiesUpdated: 0,
      recordsCreated: 0,
      recordsUnchanged: 0,
      recordsUpdated: 0,
      reusedRuns: 0,
      sourceCount: manifest.sources.length
    };
    const sources = new Map<
      PilotDataManifest["sources"][number]["sourceId"],
      { id: string }
    >();
    const runs = new Map<string, { id: string; reused: boolean }>();

    for (const approvedSource of manifest.sources) {
      const settings = sourceSettings[approvedSource.sourceId];
      const existingSource = await transaction.dataSource.findUnique({
        where: { slug: approvedSource.sourceId }
      });
      if (existingSource?.isFictional) {
        throw new Error(
          `Approved real source conflicts with fictional source ${approvedSource.sourceId}.`
        );
      }

      const source = await transaction.dataSource.upsert({
        create: {
          accessMethod: settings.accessMethod,
          approvalStatus: "PROTOTYPE_APPROVED",
          baseUrl: settings.baseUrl,
          enabled: true,
          isFictional: false,
          name: settings.name,
          parserVersion,
          rawRetentionAllowed: false,
          slug: approvedSource.sourceId,
          sourceType: settings.sourceType,
          termsNotes: `${approvedSource.termsReference}; ${approvedSource.republicationApprovalRef}; ${approvedSource.retentionPolicyVersion}`,
          termsReviewedAt: asTimestamp(approvedSource.approvedAt)
        },
        update: {
          accessMethod: settings.accessMethod,
          approvalStatus: "PROTOTYPE_APPROVED",
          baseUrl: settings.baseUrl,
          enabled: true,
          isFictional: false,
          name: settings.name,
          parserVersion,
          rawRetentionAllowed: false,
          sourceType: settings.sourceType,
          termsNotes: `${approvedSource.termsReference}; ${approvedSource.republicationApprovalRef}; ${approvedSource.retentionPolicyVersion}`,
          termsReviewedAt: asTimestamp(approvedSource.approvedAt)
        },
        where: { slug: approvedSource.sourceId }
      });
      sources.set(approvedSource.sourceId, source);

      const jobKey = `approved-pilot-${manifestHash.slice(0, 16)}-${approvedSource.sourceId}`;
      const existingRun = await transaction.ingestionRun.findUnique({
        where: {
          dataSourceId_jobKey: {
            dataSourceId: source.id,
            jobKey
          }
        }
      });
      if (existingRun?.status === "RUNNING") {
        throw new Error(
          `Approved pilot ingestion is already running: ${jobKey}`
        );
      }
      if (existingRun) {
        summary.reusedRuns += 1;
        runs.set(approvedSource.sourceId, {
          id: existingRun.id,
          reused: true
        });
      } else {
        const run = await transaction.ingestionRun.create({
          data: {
            adapterVersion,
            contractVersion,
            dataSourceId: source.id,
            jobKey,
            parserVersion,
            recordsRead: manifest.properties.length,
            retrievedAt: asTimestamp(
              manifest.properties[0]!.provenance.find(
                (entry) => entry.sourceId === approvedSource.sourceId
              )!.retrievedAt
            ),
            status: "RUNNING"
          }
        });
        runs.set(approvedSource.sourceId, { id: run.id, reused: false });
      }
    }

    for (const approvedProperty of manifest.properties) {
      const data = propertyPersistenceData(approvedProperty);
      const existingByAddress = await transaction.property.findUnique({
        where: { normalizedAddress: data.normalizedAddress }
      });
      if (
        existingByAddress !== null &&
        existingByAddress.id !== approvedProperty.propertyId
      ) {
        throw new Error(
          `Canonical address belongs to another property: ${approvedProperty.canonicalAddress}.`
        );
      }
      const existing = await transaction.property.findUnique({
        where: { id: approvedProperty.propertyId }
      });
      if (existing === null) {
        summary.propertiesCreated += 1;
      } else if (propertyChanged(existing, data)) {
        summary.propertiesUpdated += 1;
      } else {
        summary.propertiesUnchanged += 1;
      }
      await transaction.property.upsert({
        create: { id: approvedProperty.propertyId, ...data },
        update: data,
        where: { id: approvedProperty.propertyId }
      });

      for (const provenance of approvedProperty.provenance) {
        const source = sources.get(provenance.sourceId)!;
        const run = runs.get(provenance.sourceId)!;
        const payload = normalizedPayload(
          approvedProperty,
          provenance.sourceId
        );
        const payloadDigest = sha256(payload);
        const existingRecord = await transaction.sourceRecord.findUnique({
          where: {
            dataSourceId_externalId: {
              dataSourceId: source.id,
              externalId: approvedProperty.propertyId
            }
          }
        });
        if (existingRecord === null) {
          summary.recordsCreated += 1;
        } else if (
          existingRecord.payloadHash === payloadDigest &&
          existingRecord.propertyId === approvedProperty.propertyId
        ) {
          summary.recordsUnchanged += 1;
        } else {
          summary.recordsUpdated += 1;
        }

        await transaction.sourceRecord.upsert({
          create: {
            dataSourceId: source.id,
            externalId: approvedProperty.propertyId,
            ingestionRunId: run.id,
            isFictional: false,
            normalizedPayload: payload,
            parserVersion,
            payloadHash: payloadDigest,
            propertyId: approvedProperty.propertyId,
            rawPayload: Prisma.DbNull,
            rawReference: provenance.sourceRecordRef,
            retrievedAt: asTimestamp(provenance.retrievedAt),
            sourceUpdatedAt: asTimestamp(provenance.sourceUpdatedAt)
          },
          update: {
            ingestionRunId: run.id,
            isFictional: false,
            normalizedPayload: payload,
            parserVersion,
            payloadHash: payloadDigest,
            propertyId: approvedProperty.propertyId,
            rawPayload: Prisma.DbNull,
            rawReference: provenance.sourceRecordRef,
            retrievedAt: asTimestamp(provenance.retrievedAt),
            sourceUpdatedAt: asTimestamp(provenance.sourceUpdatedAt)
          },
          where: {
            dataSourceId_externalId: {
              dataSourceId: source.id,
              externalId: approvedProperty.propertyId
            }
          }
        });
      }
    }

    for (const [sourceId, run] of runs) {
      const source = sources.get(
        sourceId as PilotDataManifest["sources"][number]["sourceId"]
      )!;
      if (!run.reused) {
        await transaction.ingestionRun.update({
          data: {
            errorSummary: { rowErrors: [] },
            finishedAt: new Date(),
            recordsCreated: manifest.properties.length,
            recordsFailed: 0,
            status: "SUCCEEDED"
          },
          where: { id: run.id }
        });
      }
      await transaction.dataSource.update({
        data: {
          lastSuccessfulAt: asTimestamp(
            manifest.properties[0]!.provenance.find(
              (entry) => entry.sourceId === sourceId
            )!.retrievedAt
          )
        },
        where: { id: source.id }
      });
    }

    return summary;
  });
}

async function main() {
  const database = new PrismaClient();
  try {
    const summary = await importApprovedPilotCohort(database);
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  } finally {
    await database.$disconnect();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  void main();
}
