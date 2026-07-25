import { PrismaClient } from "@prisma/client";

export { Prisma, type Property, type Unit } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function checkDatabaseConnection(): Promise<true> {
  await prisma.$queryRaw`SELECT 1`;
  return true;
}

export { fictionalPropertySeeds, seedFictionalProperties } from "./seed.js";
export {
  importApprovedPilotCohort,
  loadPilotDataManifest,
  type PilotCohortImportSummary
} from "./pilot-cohort.js";
export {
  fictionalOfficialRecordFixtures,
  fictionalRentRecordFixtures,
  seedFictionalEvidence
} from "./evidence-fixtures.js";
export { seedFictionalCoverageAndRelationships } from "./coverage-relationship-fixtures.js";

export {
  makeFictionalAddressAliasData,
  makeFictionalPropertyData,
  makeFictionalPropertyFixture,
  makeFictionalUnitData
} from "./testing/factories.js";
