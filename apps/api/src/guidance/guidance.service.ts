import {
  ConflictException,
  Injectable,
  NotFoundException
} from "@nestjs/common";

import { prisma } from "@repo/db";
import {
  beforeYouSignQuestionsResponseSchema,
  tenantResourceListSchema,
  tenantResourceSchema,
  tourChecklistSchema,
  type BeforeYouSignQuestion,
  type TenantResourceInput
} from "@repo/types";

const ruleVersion = "2026-07-23.1" as const;

const tourTemplate = [
  ["CONFIRM_SCOPE", "Confirm the exact unit and management company."],
  [
    "CONFIRM_COVERAGE",
    "Ask whether the exact unit is fully or partially covered by Berkeley rent protections."
  ],
  [
    "TEST_ESSENTIALS",
    "Test water pressure, heat, locks, windows, outlets, and ventilation."
  ],
  [
    "INSPECT_CONDITION",
    "Look for moisture, pests, damaged surfaces, and signs of recent cosmetic cover-up."
  ],
  [
    "CONFIRM_COSTS",
    "Ask which utilities and recurring fees are excluded from the advertised rent."
  ],
  [
    "GET_WRITING",
    "Ask for promised repairs, included services, and cost commitments in writing."
  ],
  [
    "VERIFY_OPEN_QUESTIONS",
    "Verify unresolved report questions before paying a deposit or signing."
  ]
] as const;

function question(
  input: Omit<BeforeYouSignQuestion, "ruleVersion">
): BeforeYouSignQuestion {
  return { ...input, ruleVersion };
}

function serializeResource(row: {
  active: boolean;
  availabilityNote: string | null;
  category:
    | "EMERGENCY"
    | "OFFICIAL"
    | "CAMPUS"
    | "FAIR_HOUSING"
    | "TENANT_ORGANIZATION"
    | "MEDIATION"
    | "UTILITY_SUPPORT";
  description: string;
  id: string;
  isEmergency: boolean;
  isOfficial: boolean;
  name: string;
  phone: string | null;
  reviewedAt: Date;
  slug: string;
  sortOrder: number;
  url: string;
}) {
  return tenantResourceSchema.parse({
    active: row.active,
    availabilityNote: row.availabilityNote,
    category: row.category,
    description: row.description,
    id: row.id,
    isEmergency: row.isEmergency,
    isOfficial: row.isOfficial,
    name: row.name,
    phone: row.phone,
    reviewedAt: row.reviewedAt.toISOString(),
    slug: row.slug,
    sortOrder: row.sortOrder,
    url: row.url
  });
}

@Injectable()
export class GuidanceService {
  async questions(propertyId: string, unitId: string | null) {
    const property = await prisma.property.findUnique({
      include: {
        officialRecords: {
          include: { dataSource: true },
          orderBy: { openedAt: "desc" },
          where:
            unitId === null
              ? { unitId: null }
              : { OR: [{ unitId: null }, { unitId }] }
        },
        propertyRelationships: {
          include: { organization: true },
          where: { role: { in: ["MANAGER", "LEASING_AGENT"] } }
        },
        sourceCoverage: {
          include: { dataSource: true },
          orderBy: { createdAt: "desc" },
          where:
            unitId === null
              ? { unitId: null }
              : { OR: [{ unitId: null }, { unitId }] }
        },
        units: {
          include: {
            rentRecords: {
              include: { dataSource: true },
              orderBy: { retrievedAt: "desc" },
              take: 1
            }
          },
          where: { id: { in: unitId === null ? [] : [unitId] } }
        }
      },
      where: { id: propertyId }
    });
    if (property === null) throw new NotFoundException("Property not found.");
    if (unitId !== null && property.units.length === 0)
      throw new NotFoundException("Unit not found for this property.");

    const questions: BeforeYouSignQuestion[] = [];
    for (const record of property.officialRecords) {
      const trigger = {
        field: "officialRecord.status",
        recordId: record.id,
        sourceName: record.sourceName,
        sourceUrl: record.sourceUrl,
        value: record.status
      };
      if (record.status === "ACTIVE") {
        questions.push(
          question({
            doesNotProve:
              "The record alone does not establish the unit's present condition or the outcome of a future inspection.",
            id: `active-record-${record.id}`,
            mayMean:
              "The source had not marked this record resolved when it was retrieved.",
            priority: "HIGH",
            prompt: `Ask for current documentation and any scheduled follow-up for “${record.title}.”`,
            triggers: [trigger],
            verifyAt: {
              label: `Verify with ${record.sourceName}`,
              url: record.sourceUrl
            },
            whatItSays: `The source labels this ${record.scope.toLowerCase()} record active.`
          })
        );
      } else if (record.status === "RESOLVED") {
        questions.push(
          question({
            doesNotProve:
              "A resolved source status does not guarantee that no related issue has recurred.",
            id: `resolved-record-${record.id}`,
            mayMean:
              "The source recorded a resolution or closure, sometimes after correction or reinspection.",
            priority: "MEDIUM",
            prompt: `Ask what work resolved “${record.title}” and request the closure or reinspection record.`,
            triggers: [trigger],
            verifyAt: {
              label: `Review the ${record.sourceName} record`,
              url: record.sourceUrl
            },
            whatItSays: "The source labels this historical record resolved."
          })
        );
      } else {
        questions.push(
          question({
            doesNotProve:
              "An unknown status is not evidence that the issue is active or resolved.",
            id: `unknown-record-${record.id}`,
            mayMean:
              "The source did not provide a status that this report can interpret.",
            priority: "HIGH",
            prompt: `Ask the issuing agency for the current status of “${record.title}.”`,
            triggers: [trigger],
            verifyAt: {
              label: `Check ${record.sourceName}`,
              url: record.sourceUrl
            },
            whatItSays: "The retrieved record has an unknown current status."
          })
        );
      }
    }

    const rent = property.units[0]?.rentRecords[0];
    if (unitId !== null && rent === undefined) {
      questions.push(
        question({
          doesNotProve:
            "Missing data does not establish that the unit is exempt, unregistered, or offered at an appropriate rent.",
          id: `missing-rent-${unitId}`,
          mayMean:
            "The available sources did not return unit-specific rent information.",
          priority: "HIGH",
          prompt:
            "Ask the Berkeley Rent Board to confirm coverage and available records for this exact unit.",
          triggers: [
            {
              field: "rentRecord",
              recordId: null,
              sourceName: "Berkeley Rental Check coverage",
              sourceUrl:
                "https://rentboard.berkeleyca.gov/services/unit-information-lookup",
              value: "MISSING"
            }
          ],
          verifyAt: {
            label: "Berkeley Rent Board Unit Information Lookup",
            url: "https://rentboard.berkeleyca.gov/services/unit-information-lookup"
          },
          whatItSays:
            "No unit-specific rent record is available in this report."
        })
      );
    }
    if (rent !== undefined) {
      const trigger = {
        field: "rentRecord.coverage",
        recordId: rent.id,
        sourceName: rent.sourceName,
        sourceUrl: rent.sourceUrl,
        value: rent.coverage
      };
      if (rent.coverage !== "FULLY_COVERED") {
        questions.push(
          question({
            doesNotProve:
              "The category alone is not a legal determination for a particular lease or tenant.",
            id: `rent-coverage-${rent.id}`,
            mayMean: rent.coverageDetail,
            priority: "HIGH",
            prompt:
              "Confirm which Berkeley rent protections apply to this exact unit and proposed tenancy.",
            triggers: [trigger],
            verifyAt: {
              label: `Verify through ${rent.sourceName}`,
              url: rent.sourceUrl
            },
            whatItSays: `The retrieved unit record reports ${rent.coverage.toLowerCase().replaceAll("_", " ")} coverage.`
          })
        );
      }
      if (rent.currentRentState === "REPORTED" && rent.currentRent !== null) {
        questions.push(
          question({
            doesNotProve:
              "A reported amount does not establish the lawful rent for a new tenancy or explain included utilities and fees.",
            id: `reported-rent-${rent.id}`,
            mayMean:
              "The source contains an amount worth comparing with the complete advertised cost.",
            priority: "HIGH",
            prompt:
              "Ask whether the advertised amount, unit scope, utilities, and recurring fees align with the current official unit record.",
            triggers: [
              {
                field: "rentRecord.currentRent",
                recordId: rent.id,
                sourceName: rent.sourceName,
                sourceUrl: rent.sourceUrl,
                value: rent.currentRent.toString()
              }
            ],
            verifyAt: {
              label: `Verify through ${rent.sourceName}`,
              url: rent.sourceUrl
            },
            whatItSays:
              "The source reports a unit rent amount for a particular record context."
          })
        );
      } else {
        questions.push(
          question({
            doesNotProve:
              "A blank or unavailable amount is not evidence that the advertised rent is correct.",
            id: `unreported-rent-${rent.id}`,
            mayMean:
              "The source did not provide a usable current-rent amount in this record.",
            priority: "MEDIUM",
            prompt:
              "Ask for the complete rent, utility, recurring-fee, and deposit amounts in writing.",
            triggers: [
              {
                field: "rentRecord.currentRentState",
                recordId: rent.id,
                sourceName: rent.sourceName,
                sourceUrl: rent.sourceUrl,
                value: rent.currentRentState
              }
            ],
            verifyAt: {
              label: `Review ${rent.sourceName}`,
              url: rent.sourceUrl
            },
            whatItSays: `The current-rent field is ${rent.currentRentState.toLowerCase().replaceAll("_", " ")}.`
          })
        );
      }
    }

    const confirmedManager = property.propertyRelationships.find(
      (relationship) =>
        relationship.reviewState === "CONFIRMED" &&
        (relationship.validTo === null ||
          relationship.validTo.getTime() >= Date.now())
    );
    const uncertainManagers = property.propertyRelationships.filter(
      (relationship) =>
        relationship.reviewState === "POSSIBLE" ||
        relationship.reviewState === "SOURCE_REPORTED"
    );
    if (confirmedManager === undefined) {
      questions.push(
        question({
          doesNotProve:
            "Missing confirmed relationship data does not mean the property has no manager or leasing agent.",
          id: `missing-manager-${property.id}`,
          mayMean:
            "The available relationship evidence has not confirmed who currently handles management.",
          priority: "HIGH",
          prompt:
            "Ask which legal entity will sign the lease and which company will handle maintenance, payments, and notices.",
          triggers: [
            {
              field: "propertyRelationship.currentManager",
              recordId: null,
              sourceName: "Berkeley Rental Check relationship review",
              sourceUrl: null,
              value: "NO_CONFIRMED_CURRENT_MANAGER"
            },
            ...uncertainManagers.map((relationship) => ({
              field: "propertyRelationship.reviewState",
              recordId: relationship.id,
              sourceName: relationship.sourceName,
              sourceUrl: relationship.sourceUrl,
              value: relationship.reviewState
            }))
          ],
          verifyAt: {
            label: "Request written identity and contact information",
            url: null
          },
          whatItSays:
            "This report does not have a confirmed current management relationship."
        })
      );
    }

    const failedCoverage = property.sourceCoverage.filter((coverage) =>
      ["UNAVAILABLE", "NOT_CHECKED", "ERROR"].includes(coverage.state)
    );
    if (failedCoverage.length > 0) {
      questions.push(
        question({
          doesNotProve:
            "Unavailable or unchecked sources do not show that no records exist.",
          id: `missing-sources-${property.id}`,
          mayMean:
            "Part of the evidence set could not be checked successfully for this report.",
          priority: "HIGH",
          prompt:
            "Open each unavailable official source and verify the address and exact unit directly.",
          triggers: failedCoverage.map((coverage) => ({
            field: "sourceCoverage.state",
            recordId: coverage.id,
            sourceName: coverage.dataSource.name,
            sourceUrl: coverage.dataSource.baseUrl,
            value: coverage.state
          })),
          verifyAt: {
            label: "Verify at the listed official sources",
            url: failedCoverage[0]?.dataSource.baseUrl ?? null
          },
          whatItSays: `${failedCoverage.length} source check${failedCoverage.length === 1 ? "" : "s"} were unavailable, unchecked, or returned an error.`
        })
      );
    }

    return beforeYouSignQuestionsResponseSchema.parse({
      questions,
      ruleVersion
    });
  }

  async resources() {
    const rows = await prisma.tenantResource.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      where: { active: true }
    });
    return tenantResourceListSchema.parse({
      resources: rows.map(serializeResource)
    });
  }

  async allResources() {
    const rows = await prisma.tenantResource.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }]
    });
    return tenantResourceListSchema.parse({
      resources: rows.map(serializeResource)
    });
  }

  async upsertResource(id: string | null, input: TenantResourceInput) {
    const data = {
      ...input,
      reviewedAt: new Date(input.reviewedAt)
    };
    const row =
      id === null
        ? await prisma.tenantResource.create({ data })
        : await prisma.tenantResource.update({ data, where: { id } });
    return serializeResource(row);
  }

  async checklist(userId: string, propertyId: string, unitId: string | null) {
    const property = await prisma.property.findUnique({
      select: {
        id: true,
        units:
          unitId === null
            ? false
            : { select: { id: true }, where: { id: unitId } }
      },
      where: { id: propertyId }
    });
    if (property === null) throw new NotFoundException("Property not found.");
    if (
      unitId !== null &&
      (!("units" in property) || property.units.length === 0)
    )
      throw new NotFoundException("Unit not found for this property.");
    let checklist = await prisma.tourChecklist.findFirst({
      include: { items: { orderBy: { sortOrder: "asc" } } },
      where: { propertyId, unitId, userId }
    });
    if (checklist === null) {
      checklist = await prisma.tourChecklist.create({
        data: {
          items: {
            create: tourTemplate.map(([itemKey, label], sortOrder) => ({
              itemKey,
              label,
              sortOrder
            }))
          },
          propertyId,
          unitId,
          userId
        },
        include: { items: { orderBy: { sortOrder: "asc" } } }
      });
    }
    return tourChecklistSchema.parse({
      ...checklist,
      updatedAt: checklist.updatedAt.toISOString()
    });
  }

  async updateChecklistItem(
    userId: string,
    checklistId: string,
    itemKey: string,
    input: { completed: boolean; privateNote: string | null }
  ) {
    const checklist = await prisma.tourChecklist.findFirst({
      select: { id: true },
      where: { id: checklistId, userId }
    });
    if (checklist === null) throw new NotFoundException("Checklist not found.");
    const result = await prisma.tourChecklistItem.updateMany({
      data: input,
      where: { checklistId, itemKey }
    });
    if (result.count === 0)
      throw new NotFoundException("Checklist item not found.");
    await prisma.tourChecklist.update({
      data: { updatedAt: new Date() },
      where: { id: checklistId }
    });
    const updated = await prisma.tourChecklist.findUniqueOrThrow({
      include: { items: { orderBy: { sortOrder: "asc" } } },
      where: { id: checklistId }
    });
    return tourChecklistSchema.parse({
      ...updated,
      updatedAt: updated.updatedAt.toISOString()
    });
  }

  async assertNoPrivateNotesInPublicPayload(value: unknown) {
    const serialized = JSON.stringify(value);
    if (/privateNote|tourChecklist/i.test(serialized))
      throw new ConflictException(
        "Private tour data cannot enter public payloads."
      );
    return value;
  }
}
