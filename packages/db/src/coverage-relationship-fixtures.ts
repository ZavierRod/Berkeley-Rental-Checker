import { Prisma, PrismaClient } from "@prisma/client";

import { normalizeOrganizationName } from "@repo/types";

const propertyId = "10000000-0000-4000-8000-000000000001";
const unit2AId = "30000000-0000-4000-8000-000000000001";
const officialSourceId = "40000000-0000-4000-8000-000000000001";
const rentSourceId = "40000000-0000-4000-8000-000000000002";
const officialRunId = "50000000-0000-4000-8000-000000000001";
const previousRunId = "50000000-0000-4000-8000-000000000003";
const snapshotId = "80000000-0000-4000-8000-000000000001";
const relationshipSourceId = "40000000-0000-4000-8000-000000000007";
const asOf = new Date("2026-07-23T12:00:00.000Z");

const additionalSources = [
  {
    id: "40000000-0000-4000-8000-000000000003",
    name: "Fictional business registry fixture",
    slug: "fictional-business-registry",
    staleAfterHours: 720,
    targetRefreshHours: 336
  },
  {
    id: "40000000-0000-4000-8000-000000000004",
    name: "Fictional housing cases fixture",
    slug: "fictional-housing-cases",
    staleAfterHours: 336,
    targetRefreshHours: 168
  },
  {
    id: "40000000-0000-4000-8000-000000000005",
    name: "Fictional ownership fixture",
    slug: "fictional-ownership-coverage",
    staleAfterHours: 720,
    targetRefreshHours: 336
  },
  {
    id: "40000000-0000-4000-8000-000000000006",
    name: "Fictional parcel fixture",
    slug: "fictional-parcel-coverage",
    staleAfterHours: 2160,
    targetRefreshHours: 720
  },
  {
    id: relationshipSourceId,
    name: "Fictional relationship registry",
    slug: "fictional-relationship-registry",
    staleAfterHours: 720,
    targetRefreshHours: 336
  }
] as const;

const coverage = [
  {
    checkedAt: "2026-07-22T18:00:00.000Z",
    dataSourceId: officialSourceId,
    errorCode: null,
    id: "81000000-0000-4000-8000-000000000001",
    lastSuccessfulAt: "2026-07-22T18:00:00.000Z",
    recordsFound: 3,
    sourceUpdatedAt: "2026-07-21T00:00:00.000Z",
    state: "FOUND",
    statusDetail: "Fictional records were found for this property.",
    unitId: null
  },
  {
    checkedAt: "2026-07-22T18:00:00.000Z",
    dataSourceId: rentSourceId,
    errorCode: null,
    id: "81000000-0000-4000-8000-000000000002",
    lastSuccessfulAt: "2026-07-22T18:00:00.000Z",
    recordsFound: 1,
    sourceUpdatedAt: "2026-07-20T00:00:00.000Z",
    state: "PARTIAL",
    statusDetail:
      "The fictional unit source returned some fields; other fields remain unavailable.",
    unitId: unit2AId
  },
  {
    checkedAt: "2026-07-22T20:00:00.000Z",
    dataSourceId: additionalSources[0].id,
    errorCode: null,
    id: "81000000-0000-4000-8000-000000000003",
    lastSuccessfulAt: "2026-07-22T20:00:00.000Z",
    recordsFound: 0,
    sourceUpdatedAt: "2026-07-22T00:00:00.000Z",
    state: "NO_MATCHING_DATA",
    statusDetail:
      "The fictional source returned no matching data. This does not mean there are no issues.",
    unitId: null
  },
  {
    checkedAt: "2026-07-23T08:00:00.000Z",
    dataSourceId: additionalSources[1].id,
    errorCode: "FIXTURE_TIMEOUT",
    id: "81000000-0000-4000-8000-000000000004",
    lastSuccessfulAt: "2026-06-01T08:00:00.000Z",
    recordsFound: null,
    sourceUpdatedAt: null,
    state: "ERROR",
    statusDetail:
      "The fictional check failed. Prior data is not presented as current.",
    unitId: null
  },
  {
    checkedAt: null,
    dataSourceId: additionalSources[2].id,
    errorCode: null,
    id: "81000000-0000-4000-8000-000000000005",
    lastSuccessfulAt: null,
    recordsFound: null,
    sourceUpdatedAt: null,
    state: "NOT_CHECKED",
    statusDetail: "This source was not checked, so no conclusion is available.",
    unitId: null
  },
  {
    checkedAt: "2026-07-23T09:00:00.000Z",
    dataSourceId: additionalSources[3].id,
    errorCode: null,
    id: "81000000-0000-4000-8000-000000000006",
    lastSuccessfulAt: "2026-01-01T00:00:00.000Z",
    recordsFound: null,
    sourceUpdatedAt: null,
    state: "UNAVAILABLE",
    statusDetail:
      "The fictional source was unavailable. No clean-history inference is made.",
    unitId: null
  }
] as const;

const organizations = [
  {
    displayName: "Golden Bear Homes LLC",
    entityType: "LIMITED_LIABILITY_COMPANY",
    id: "90000000-0000-4000-8000-000000000001",
    jurisdiction: "California",
    legalName: "Golden Bear Homes LLC",
    normalizedName: "golden bear homes llc"
  },
  {
    displayName: "Bay Academic Housing Group",
    entityType: "CORPORATION",
    id: "90000000-0000-4000-8000-000000000002",
    jurisdiction: "California",
    legalName: "Bay Academic Housing Group, Inc.",
    normalizedName: "bay academic housing group"
  },
  {
    displayName: "Campanile Property Services",
    entityType: "PROPERTY_MANAGER",
    id: "90000000-0000-4000-8000-000000000003",
    jurisdiction: "California",
    legalName: "Campanile Property Services LLC",
    normalizedName: "campanile property services"
  },
  {
    displayName: "Former Demo Management",
    entityType: "PROPERTY_MANAGER",
    id: "90000000-0000-4000-8000-000000000004",
    jurisdiction: "California",
    legalName: "Former Demo Management LLC",
    normalizedName: "former demo management"
  },
  {
    displayName: "Campanile Property Service Group",
    entityType: "PROPERTY_MANAGER",
    id: "90000000-0000-4000-8000-000000000005",
    jurisdiction: "California",
    legalName: "Campanile Property Service Group LLC",
    normalizedName: "campanile property service group"
  }
] as const;

const organizationAliases = [
  {
    alias: "Golden Bear Residential",
    id: "96000000-0000-4000-8000-000000000001",
    organizationId: organizations[0].id
  },
  {
    alias: "Bay Academic Homes",
    id: "96000000-0000-4000-8000-000000000002",
    organizationId: organizations[1].id
  },
  {
    alias: "Campanile Property Management",
    id: "96000000-0000-4000-8000-000000000003",
    organizationId: organizations[2].id
  },
  {
    alias: "Former Demo Mgmt",
    id: "96000000-0000-4000-8000-000000000004",
    organizationId: organizations[3].id
  },
  {
    alias: "Campanile Property Management",
    id: "96000000-0000-4000-8000-000000000005",
    organizationId: organizations[4].id
  }
] as const;

const propertyRelationships = [
  {
    confidence: "0.9700",
    id: "92000000-0000-4000-8000-000000000001",
    matchMethod: "DIRECT_OFFICIAL_RECORD",
    organizationId: organizations[0].id,
    personId: null,
    reviewState: "SOURCE_REPORTED",
    role: "LEGAL_OWNER",
    validFrom: "2024-02-01",
    validTo: null
  },
  {
    confidence: "1.0000",
    id: "92000000-0000-4000-8000-000000000002",
    matchMethod: "MANUAL_REVIEW",
    organizationId: organizations[2].id,
    personId: null,
    reviewState: "CONFIRMED",
    role: "MANAGER",
    validFrom: "2025-01-01",
    validTo: null
  },
  {
    confidence: "0.4200",
    id: "92000000-0000-4000-8000-000000000003",
    matchMethod: "NAME_AND_ADDRESS",
    organizationId: null,
    personId: "91000000-0000-4000-8000-000000000001",
    reviewState: "POSSIBLE",
    role: "MAILING_OWNER",
    validFrom: null,
    validTo: null
  },
  {
    confidence: "0.9900",
    id: "92000000-0000-4000-8000-000000000004",
    matchMethod: "MANUAL_REVIEW",
    organizationId: organizations[3].id,
    personId: null,
    reviewState: "CONFIRMED",
    role: "MANAGER",
    validFrom: "2021-01-01",
    validTo: "2023-12-31"
  },
  {
    confidence: "0.2000",
    id: "92000000-0000-4000-8000-000000000005",
    matchMethod: "OTHER",
    organizationId: organizations[1].id,
    personId: null,
    reviewState: "REJECTED",
    role: "LEASING_AGENT",
    validFrom: null,
    validTo: null
  },
  {
    confidence: "0.9800",
    id: "92000000-0000-4000-8000-000000000006",
    matchMethod: "MANUAL_REVIEW",
    organizationId: organizations[2].id,
    personId: null,
    propertyId: "10000000-0000-4000-8000-000000000002",
    reviewState: "CONFIRMED",
    role: "MANAGER",
    validFrom: "2025-02-01",
    validTo: null
  },
  {
    confidence: "0.9500",
    id: "92000000-0000-4000-8000-000000000007",
    matchMethod: "MANUAL_REVIEW",
    organizationId: organizations[2].id,
    personId: null,
    propertyId: "10000000-0000-4000-8000-000000000003",
    reviewState: "SOURCE_REPORTED",
    role: "MANAGER",
    validFrom: "2024-09-01",
    validTo: null
  },
  {
    confidence: "0.4100",
    id: "92000000-0000-4000-8000-000000000008",
    matchMethod: "NAME_AND_ADDRESS",
    organizationId: organizations[0].id,
    personId: null,
    propertyId: "10000000-0000-4000-8000-000000000002",
    reviewState: "POSSIBLE",
    role: "LLC",
    validFrom: null,
    validTo: null
  }
] as const;

export async function seedFictionalCoverageAndRelationships(
  database: PrismaClient
) {
  await database.$transaction(async (transaction) => {
    for (const source of additionalSources) {
      await transaction.dataSource.upsert({
        create: {
          accessMethod: "Local fictional fixture importer",
          approvalStatus: "PROTOTYPE_APPROVED",
          baseUrl: `fixture://${source.slug}/v1`,
          enabled: true,
          id: source.id,
          isFictional: true,
          name: source.name,
          parserVersion: "fictional-coverage-1.0.0",
          rawRetentionAllowed: true,
          slug: source.slug,
          sourceType: "FICTIONAL_FIXTURE",
          staleAfterHours: source.staleAfterHours,
          targetRefreshHours: source.targetRefreshHours,
          lastSuccessfulAt: asOf,
          termsNotes: "Synthetic project fixture; no real people or records."
        },
        update: {
          staleAfterHours: source.staleAfterHours,
          targetRefreshHours: source.targetRefreshHours,
          lastSuccessfulAt: asOf
        },
        where: { id: source.id }
      });
    }

    await transaction.ingestionRun.upsert({
      create: {
        adapterVersion: "fictional-evidence-adapter-0.9.0",
        contractVersion: "1.0",
        dataSourceId: officialSourceId,
        finishedAt: new Date("2026-06-01T18:00:00.000Z"),
        id: previousRunId,
        jobKey: "fictional-official-records-previous",
        metrics: { fixture: true },
        parserVersion: "fictional-evidence-0.9.0",
        recordsCreated: 3,
        recordsRead: 3,
        retrievedAt: new Date("2026-06-01T18:00:00.000Z"),
        status: "SUCCEEDED"
      },
      update: { status: "SUCCEEDED" },
      where: { id: previousRunId }
    });

    await transaction.reportSnapshot.upsert({
      create: {
        asOf,
        id: snapshotId,
        isFictional: true,
        propertyId
      },
      update: { asOf },
      where: { id: snapshotId }
    });

    for (const item of coverage) {
      await transaction.sourceCoverage.upsert({
        create: {
          ...item,
          checkedAt: item.checkedAt ? new Date(item.checkedAt) : null,
          isFictional: true,
          lastSuccessfulAt: item.lastSuccessfulAt
            ? new Date(item.lastSuccessfulAt)
            : null,
          propertyId,
          snapshotId,
          sourceUpdatedAt: item.sourceUpdatedAt
            ? new Date(item.sourceUpdatedAt)
            : null
        },
        update: {
          checkedAt: item.checkedAt ? new Date(item.checkedAt) : null,
          errorCode: item.errorCode,
          lastSuccessfulAt: item.lastSuccessfulAt
            ? new Date(item.lastSuccessfulAt)
            : null,
          recordsFound: item.recordsFound,
          sourceUpdatedAt: item.sourceUpdatedAt
            ? new Date(item.sourceUpdatedAt)
            : null,
          state: item.state,
          statusDetail: item.statusDetail
        },
        where: { id: item.id }
      });
    }

    const changes = [
      {
        afterPayload: { severity: "MEDIUM" },
        beforePayload: { severity: "LOW" },
        changeType: "CHANGED",
        currentIngestionRunId: officialRunId,
        externalId: "DEMO-OFFICIAL-ACTIVE-001",
        id: "82000000-0000-4000-8000-000000000001",
        observedAt: "2026-07-22T18:00:00.000Z",
        summary: "Source-reported severity changed from low to medium."
      },
      {
        afterPayload: { apparentRentCeiling: 2485.5 },
        beforePayload: { apparentRentCeiling: 2475 },
        changeType: "CORRECTED",
        currentIngestionRunId: null,
        dataSourceId: rentSourceId,
        externalId: "DEMO-RENT-2A-001",
        id: "82000000-0000-4000-8000-000000000002",
        observedAt: "2026-07-22T19:00:00.000Z",
        summary: "Fictional rent ceiling value was corrected by the source.",
        unitId: unit2AId
      },
      {
        afterPayload: null,
        beforePayload: { status: "RESOLVED", title: "Prior fixture record" },
        changeType: "REMOVED",
        currentIngestionRunId: officialRunId,
        externalId: "DEMO-OFFICIAL-REMOVED-004",
        id: "82000000-0000-4000-8000-000000000003",
        observedAt: "2026-07-22T20:00:00.000Z",
        summary:
          "A prior fictional source record was no longer present; its previous value is retained here."
      }
    ] as const;

    for (const change of changes) {
      await transaction.evidenceChangeEvent.upsert({
        create: {
          afterPayload:
            change.afterPayload === null
              ? Prisma.DbNull
              : (change.afterPayload as Prisma.InputJsonValue),
          beforePayload:
            change.beforePayload === null
              ? Prisma.DbNull
              : (change.beforePayload as Prisma.InputJsonValue),
          changeType: change.changeType,
          currentIngestionRunId: change.currentIngestionRunId,
          dataSourceId:
            "dataSourceId" in change ? change.dataSourceId : officialSourceId,
          entityType: "FICTIONAL_RECORD",
          externalId: change.externalId,
          id: change.id,
          isFictional: true,
          observedAt: new Date(change.observedAt),
          parserVersion: "fictional-coverage-1.0.0",
          previousIngestionRunId: previousRunId,
          propertyId,
          summary: change.summary,
          unitId: "unitId" in change ? change.unitId : null
        },
        update: {
          afterPayload:
            change.afterPayload === null
              ? Prisma.DbNull
              : (change.afterPayload as Prisma.InputJsonValue),
          beforePayload:
            change.beforePayload === null
              ? Prisma.DbNull
              : (change.beforePayload as Prisma.InputJsonValue),
          summary: change.summary
        },
        where: { id: change.id }
      });
    }

    for (const organization of organizations) {
      await transaction.organization.upsert({
        create: { ...organization, isFictional: true },
        update: organization,
        where: { id: organization.id }
      });
    }
    for (const alias of organizationAliases) {
      await transaction.organizationAlias.upsert({
        create: {
          displayAlias: alias.alias,
          id: alias.id,
          isFictional: true,
          normalizedAlias: normalizeOrganizationName(alias.alias),
          organizationId: alias.organizationId,
          reviewedAt: asOf,
          sourceName: "Fictional relationship registry",
          sourceUrl: `https://relationships.invalid/aliases/${alias.id}`
        },
        update: {
          displayAlias: alias.alias,
          normalizedAlias: normalizeOrganizationName(alias.alias),
          reviewedAt: asOf
        },
        where: { id: alias.id }
      });
    }
    await transaction.person.upsert({
      create: {
        displayName: "Avery Example",
        id: "91000000-0000-4000-8000-000000000001",
        isFictional: true
      },
      update: { displayName: "Avery Example" },
      where: { id: "91000000-0000-4000-8000-000000000001" }
    });

    for (const relation of propertyRelationships) {
      const reviewed = relation.reviewState !== "POSSIBLE";
      const common = {
        confidence: relation.confidence,
        dataSourceId: relationshipSourceId,
        isFictional: true,
        matchMethod: relation.matchMethod,
        organizationId: relation.organizationId,
        personId: relation.personId,
        propertyId: "propertyId" in relation ? relation.propertyId : propertyId,
        reviewNotes:
          relation.reviewState === "REJECTED"
            ? "Fictional candidate rejected during fixture review."
            : "Fictional relationship fixture.",
        reviewState: relation.reviewState,
        reviewedAt: reviewed ? asOf : null,
        reviewer: reviewed ? "fictional-admin@example.invalid" : null,
        role: relation.role,
        sourceDate: new Date("2026-07-20"),
        sourceName: "Fictional relationship registry",
        sourceUrl: `https://relationships.invalid/${relation.id}`,
        validFrom: relation.validFrom ? new Date(relation.validFrom) : null,
        validTo: relation.validTo ? new Date(relation.validTo) : null
      };
      await transaction.propertyRelationship.upsert({
        create: { id: relation.id, ...common },
        update: common,
        where: { id: relation.id }
      });
      await transaction.relationshipAuditEvent.upsert({
        create: {
          action: relation.reviewState === "REJECTED" ? "REJECTED" : "CREATED",
          actor: reviewed
            ? "fictional-admin@example.invalid"
            : "fictional-fixture-adapter",
          id: relation.id.replace("92000000", "94000000"),
          newState: relation.reviewState,
          notes: common.reviewNotes,
          propertyRelationshipId: relation.id,
          snapshot: {
            confidence: relation.confidence,
            matchMethod: relation.matchMethod,
            reviewState: relation.reviewState,
            role: relation.role
          }
        },
        update: {
          snapshot: {
            confidence: relation.confidence,
            matchMethod: relation.matchMethod,
            reviewState: relation.reviewState,
            role: relation.role
          }
        },
        where: { id: relation.id.replace("92000000", "94000000") }
      });
    }

    const organizationRelationshipId = "93000000-0000-4000-8000-000000000001";
    await transaction.organizationRelationship.upsert({
      create: {
        childOrganizationId: organizations[0].id,
        confidence: "0.8800",
        id: organizationRelationshipId,
        isFictional: true,
        matchMethod: "EXACT_IDENTIFIER",
        parentOrganizationId: organizations[1].id,
        reviewNotes: "Fictional source-reported parent relationship.",
        reviewState: "SOURCE_REPORTED",
        reviewedAt: asOf,
        reviewer: "fictional-admin@example.invalid",
        role: "PARENT_COMPANY",
        sourceDate: new Date("2026-07-20"),
        sourceName: "Fictional relationship registry",
        sourceUrl: "https://relationships.invalid/parent-001",
        validFrom: new Date("2024-02-01")
      },
      update: { confidence: "0.8800", reviewState: "SOURCE_REPORTED" },
      where: { id: organizationRelationshipId }
    });
    await transaction.relationshipAuditEvent.upsert({
      create: {
        action: "REVIEWED",
        actor: "fictional-admin@example.invalid",
        id: "95000000-0000-4000-8000-000000000001",
        newState: "SOURCE_REPORTED",
        notes: "Fictional source-reported parent relationship.",
        organizationRelationshipId,
        snapshot: {
          confidence: 0.88,
          matchMethod: "EXACT_IDENTIFIER",
          reviewState: "SOURCE_REPORTED",
          role: "PARENT_COMPANY"
        }
      },
      update: { newState: "SOURCE_REPORTED" },
      where: { id: "95000000-0000-4000-8000-000000000001" }
    });
  });
}
