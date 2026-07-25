import { createHash } from "node:crypto";

import { Inject, Injectable, NotFoundException } from "@nestjs/common";

import { Prisma, prisma } from "@repo/db";
import {
  calculateEvidenceOutputs,
  evidenceSummaryHistorySchema,
  evidenceSummaryMethodology,
  evidenceSummaryRuleVersion,
  evidenceSummarySnapshotSchema,
  publicVerifiedReviewSchema,
  type EvidenceCalculationInput,
  type EvidenceSummarySnapshot
} from "@repo/types";

import { PropertiesService } from "../properties/properties.service.js";

const usableCoverageStates = new Set(["FOUND", "NO_MATCHING_DATA", "PARTIAL"]);

function canonicalJson(value: unknown): string {
  if (Array.isArray(value))
    return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  if (value !== null && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

export function fingerprint(value: unknown): string {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

function serialize(row: {
  asOf: Date;
  components: unknown;
  dataConfidenceLabel: "HIGH" | "MEDIUM" | "LOW";
  evidenceLabel:
    | "MULTIPLE_CURRENT_SIGNALS"
    | "CURRENT_SIGNAL"
    | "HISTORICAL_SIGNALS_ONLY"
    | "NO_SIGNALS_IN_AVAILABLE_EVIDENCE";
  id: string;
  inputFingerprint: string;
  methodology: unknown;
  propertyId: string;
  ruleVersion: string;
  unitId: string | null;
}): EvidenceSummarySnapshot {
  return evidenceSummarySnapshotSchema.parse({
    asOf: row.asOf.toISOString(),
    components: row.components,
    dataConfidence: {
      label: row.dataConfidenceLabel,
      meaning: {
        HIGH: "The displayed sources are complete and current for this scope, the entity relationship is confirmed, and the tenant sample meets the published threshold.",
        LOW: "Coverage, freshness, entity matching, or sample size is too limited for strong data confidence.",
        MEDIUM:
          "Some current evidence is available, but at least one confidence component remains limited."
      }[row.dataConfidenceLabel]
    },
    evidenceSummary: {
      label: row.evidenceLabel,
      meaning: {
        CURRENT_SIGNAL:
          "One current official-record or distinct verified-tenant signal is available for review.",
        HISTORICAL_SIGNALS_ONLY:
          "Only resolved official records or resolved tenant concerns appear in the displayed time windows.",
        MULTIPLE_CURRENT_SIGNALS:
          "Multiple current official-record or distinct verified-tenant signals are available for review.",
        NO_SIGNALS_IN_AVAILABLE_EVIDENCE:
          "No current or historical signals appear in the evidence currently available. This is not a safety finding."
      }[row.evidenceLabel]
    },
    id: row.id,
    inputFingerprint: row.inputFingerprint,
    methodology: row.methodology,
    propertyId: row.propertyId,
    ruleVersion: row.ruleVersion,
    unitId: row.unitId
  });
}

@Injectable()
export class EvidenceSummaryService {
  constructor(
    @Inject(PropertiesService)
    private readonly properties: PropertiesService
  ) {}

  private async input(
    propertyId: string,
    unitId: string | null
  ): Promise<EvidenceCalculationInput> {
    const property = await this.properties.findPublicProperty(propertyId);
    if (property === null) throw new NotFoundException("Property not found.");
    if (
      unitId !== null &&
      !property.units.some((candidate) => candidate.id === unitId)
    )
      throw new NotFoundException("Unit not found for this property.");

    const records = property.officialRecords.filter((record) =>
      unitId === null
        ? record.scope.type === "PROPERTY"
        : record.scope.type === "PROPERTY" || record.scope.unitId === unitId
    );
    const coverage = property.sourceCoverage
      .filter((item) =>
        unitId === null
          ? item.scope.type === "PROPERTY"
          : item.scope.type === "PROPERTY" || item.scope.unitId === unitId
      )
      .sort((left, right) =>
        `${left.source.name}:${left.scope.type}`.localeCompare(
          `${right.source.name}:${right.scope.type}`
        )
      );
    const publications = await prisma.reviewPublication.findMany({
      include: {
        review: {
          select: { scope: true, status: true, unitId: true }
        }
      },
      orderBy: { publishedAt: "asc" },
      where: {
        removedAt: null,
        review: {
          propertyId,
          status: "PUBLISHED",
          ...(unitId === null
            ? { scope: { in: ["BUILDING", "MANAGEMENT"] } }
            : {
                OR: [
                  { scope: { in: ["BUILDING", "MANAGEMENT"] } },
                  { scope: "UNIT", unitId }
                ]
              })
        }
      }
    });
    const windowEndCandidates = [
      new Date(property.asOf),
      ...records.map((record) => new Date(record.retrievedAt)),
      ...coverage.flatMap((item) =>
        [item.checkedAt, item.lastSuccessfulAt].flatMap((date) =>
          date === null ? [] : [new Date(date)]
        )
      ),
      ...publications.map((publication) => publication.publishedAt)
    ];
    const asOf = new Date(
      Math.max(...windowEndCandidates.map((date) => date.getTime()))
    );
    const officialWindowStart = new Date(asOf);
    officialWindowStart.setUTCMonth(
      officialWindowStart.getUTCMonth() -
        evidenceSummaryMethodology.officialRecordWindowMonths
    );
    const tenantWindowStart = new Date(asOf);
    tenantWindowStart.setUTCMonth(
      tenantWindowStart.getUTCMonth() -
        evidenceSummaryMethodology.tenantExperienceWindowMonths
    );
    const inWindowPublications = publications.filter(
      (publication) => publication.publishedAt >= tenantWindowStart
    );
    let currentConcernEvents = 0;
    let currentConcernReviews = 0;
    let resolvedConcernReviews = 0;
    for (const publication of inWindowPublications) {
      const publicReview = publicVerifiedReviewSchema.parse(
        publication.publicPayload
      );
      const occurred = publicReview.details.filter(
        (detail) => detail.eventOccurred
      );
      const current = occurred.filter(
        (detail) => detail.resolution !== "RESOLVED"
      );
      currentConcernEvents += current.length;
      if (current.length > 0) currentConcernReviews += 1;
      else if (occurred.length > 0) resolvedConcernReviews += 1;
    }
    const usable = coverage.filter((item) =>
      usableCoverageStates.has(item.state)
    );
    const current = usable.filter((item) => item.isStale === false);
    const confirmedCurrent =
      property.relationshipGraph.propertyRelationships.filter(
        (relationship) =>
          relationship.isCurrent && relationship.reviewState === "CONFIRMED"
      ).length;
    const limitedCurrent =
      property.relationshipGraph.propertyRelationships.filter(
        (relationship) =>
          relationship.isCurrent && relationship.reviewState !== "CONFIRMED"
      ).length;

    return {
      asOf: asOf.toISOString(),
      officialRecords: {
        active: records.filter((record) => record.status === "ACTIVE").length,
        resolvedInWindow: records.filter(
          (record) =>
            record.status === "RESOLVED" &&
            record.resolvedAt !== null &&
            new Date(record.resolvedAt) >= officialWindowStart
        ).length,
        unknown: records.filter((record) => record.status === "UNKNOWN").length
      },
      propertyId,
      relationships: { confirmedCurrent, limitedCurrent },
      sourceCoverage: {
        current: current.length,
        expected: coverage.length,
        missing: coverage.length - usable.length,
        sources: coverage.map((item) => ({
          isStale: item.isStale,
          name: item.source.name,
          scope: item.scope.type,
          state: item.state
        })),
        stale: usable.filter((item) => item.isStale === true).length,
        usable: usable.length
      },
      tenantExperiences: {
        currentConcernEvents,
        currentConcernReviews,
        publishedReviews: inWindowPublications.length,
        resolvedConcernReviews
      },
      unitId
    };
  }

  async current(
    propertyId: string,
    unitId: string | null
  ): Promise<EvidenceSummarySnapshot> {
    const input = await this.input(propertyId, unitId);
    const outputs = calculateEvidenceOutputs(input);
    const inputFingerprint = fingerprint(input);
    const existing = await prisma.evidenceSummarySnapshot.findFirst({
      where: {
        inputFingerprint,
        propertyId,
        ruleVersion: evidenceSummaryRuleVersion,
        unitId
      }
    });
    if (existing !== null) return serialize(existing);
    try {
      const created = await prisma.evidenceSummarySnapshot.create({
        data: {
          asOf: new Date(input.asOf),
          components: outputs.components as Prisma.InputJsonValue,
          dataConfidenceLabel: outputs.dataConfidence.label,
          evidenceLabel: outputs.evidenceSummary.label,
          inputFingerprint,
          methodology: outputs.methodology as Prisma.InputJsonValue,
          propertyId,
          ruleVersion: evidenceSummaryRuleVersion,
          unitId
        }
      });
      return serialize(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const raced = await prisma.evidenceSummarySnapshot.findFirstOrThrow({
          where: {
            inputFingerprint,
            propertyId,
            ruleVersion: evidenceSummaryRuleVersion,
            unitId
          }
        });
        return serialize(raced);
      }
      throw error;
    }
  }

  async history(propertyId: string, unitId: string | null) {
    await this.current(propertyId, unitId);
    const rows = await prisma.evidenceSummarySnapshot.findMany({
      orderBy: { createdAt: "desc" },
      where: { propertyId, unitId }
    });
    return evidenceSummaryHistorySchema.parse({
      snapshots: rows.map(serialize)
    });
  }
}
