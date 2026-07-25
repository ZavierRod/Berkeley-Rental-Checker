import { createHash, randomBytes } from "node:crypto";

import { Inject, Injectable, NotFoundException } from "@nestjs/common";

import { Prisma, prisma } from "@repo/db";
import {
  privateReportShareSchema,
  privateSavedPropertySchema,
  publicReportSnapshotSchema,
  publicSharedReportSchema,
  reportShareCreatedSchema,
  savedPropertyComparisonSchema
} from "@repo/types";

import { CorrectionsService } from "../corrections/corrections.service.js";
import { PropertiesService } from "../properties/properties.service.js";
import { PublicReviewsService } from "../public-reviews/public-reviews.service.js";
import {
  EvidenceSummaryService,
  fingerprint
} from "./evidence-summary.service.js";

type HuntingDetails = {
  applicationDeadline?: string | null;
  askingRentCents?: number | null;
  listingUrl?: string | null;
  privateNotes?: string | null;
  state?: "SAVED" | "SHORTLISTED" | "ARCHIVED";
  tourAt?: string | null;
};

function date(value: string | null | undefined) {
  return value === undefined
    ? undefined
    : value === null
      ? null
      : new Date(value);
}

function privateSave(row: {
  applicationDeadline: Date | null;
  askingRentCents: number | null;
  createdAt: Date;
  id: string;
  listingUrl: string | null;
  privateNotes: string | null;
  property: { displayAddress: string };
  propertyId: string;
  state: "SAVED" | "SHORTLISTED" | "ARCHIVED";
  tourAt: Date | null;
  unit: { id: string; unitLabel: string } | null;
  updatedAt: Date;
}) {
  return privateSavedPropertySchema.parse({
    address: row.property.displayAddress,
    applicationDeadline: row.applicationDeadline?.toISOString() ?? null,
    askingRentCents: row.askingRentCents,
    createdAt: row.createdAt.toISOString(),
    id: row.id,
    listingUrl: row.listingUrl,
    privateNotes: row.privateNotes,
    propertyId: row.propertyId,
    state: row.state,
    tourAt: row.tourAt?.toISOString() ?? null,
    unit:
      row.unit === null ? null : { id: row.unit.id, label: row.unit.unitLabel },
    updatedAt: row.updatedAt.toISOString()
  });
}

const saveInclude = {
  property: { select: { displayAddress: true } },
  unit: { select: { id: true, unitLabel: true } }
} satisfies Prisma.SavedPropertyInclude;

@Injectable()
export class SavesSharesService {
  constructor(
    @Inject(PropertiesService)
    private readonly properties: PropertiesService,
    @Inject(PublicReviewsService)
    private readonly reviews: PublicReviewsService,
    @Inject(CorrectionsService)
    private readonly corrections: CorrectionsService,
    @Inject(EvidenceSummaryService)
    private readonly summaries: EvidenceSummaryService
  ) {}

  private async assertScope(propertyId: string, unitId: string | null) {
    const property = await this.properties.findPublicProperty(propertyId);
    if (property === null) throw new NotFoundException("Property not found.");
    if (unitId !== null && !property.units.some((unit) => unit.id === unitId))
      throw new NotFoundException("Unit not found for this property.");
  }

  async list(userId: string) {
    const rows = await prisma.savedProperty.findMany({
      include: saveInclude,
      orderBy: { updatedAt: "desc" },
      where: { userId }
    });
    return { savedProperties: rows.map(privateSave) };
  }

  async save(
    userId: string,
    input: HuntingDetails & {
      propertyId: string;
      state: "SAVED" | "SHORTLISTED" | "ARCHIVED";
      unitId: string | null;
    }
  ) {
    await this.assertScope(input.propertyId, input.unitId);
    const existing = await prisma.savedProperty.findFirst({
      select: { id: true },
      where: {
        propertyId: input.propertyId,
        unitId: input.unitId,
        userId
      }
    });
    const data = {
      applicationDeadline: date(input.applicationDeadline),
      askingRentCents: input.askingRentCents,
      listingUrl: input.listingUrl,
      privateNotes: input.privateNotes,
      state: input.state,
      tourAt: date(input.tourAt)
    };
    const row =
      existing === null
        ? await prisma.savedProperty.create({
            data: {
              ...data,
              propertyId: input.propertyId,
              unitId: input.unitId,
              userId
            },
            include: saveInclude
          })
        : await prisma.savedProperty.update({
            data,
            include: saveInclude,
            where: { id: existing.id }
          });
    return privateSave(row);
  }

  async update(userId: string, savedPropertyId: string, input: HuntingDetails) {
    const existing = await prisma.savedProperty.findFirst({
      select: { id: true },
      where: { id: savedPropertyId, userId }
    });
    if (existing === null) throw new NotFoundException("Save not found.");
    const row = await prisma.savedProperty.update({
      data: {
        ...(input.applicationDeadline === undefined
          ? {}
          : { applicationDeadline: date(input.applicationDeadline) }),
        ...(input.askingRentCents === undefined
          ? {}
          : { askingRentCents: input.askingRentCents }),
        ...(input.listingUrl === undefined
          ? {}
          : { listingUrl: input.listingUrl }),
        ...(input.privateNotes === undefined
          ? {}
          : { privateNotes: input.privateNotes }),
        ...(input.state === undefined ? {} : { state: input.state }),
        ...(input.tourAt === undefined ? {} : { tourAt: date(input.tourAt) })
      },
      include: saveInclude,
      where: { id: existing.id }
    });
    return privateSave(row);
  }

  async remove(userId: string, savedPropertyId: string) {
    const deleted = await prisma.savedProperty.deleteMany({
      where: { id: savedPropertyId, userId }
    });
    if (deleted.count === 0) throw new NotFoundException("Save not found.");
    return { deleted: true };
  }

  async compare(userId: string, savedPropertyIds: string[]) {
    const rows = await prisma.savedProperty.findMany({
      include: saveInclude,
      where: { id: { in: savedPropertyIds }, userId }
    });
    if (rows.length !== savedPropertyIds.length)
      throw new NotFoundException(
        "One or more saved properties were not found."
      );
    const ordered = savedPropertyIds.map((id) =>
      rows.find((row) => row.id === id)!
    );
    return savedPropertyComparisonSchema.parse({
      comparedAt: new Date().toISOString(),
      entries: await Promise.all(
        ordered.map(async (row) => {
          const [property, evidence] = await Promise.all([
            this.properties.findPublicProperty(row.propertyId),
            this.summaries.current(row.propertyId, row.unitId)
          ]);
          if (property === null)
            throw new NotFoundException("Property not found.");
          return {
            evidence,
            property,
            saved: privateSave(row)
          };
        })
      )
    });
  }

  private async publicContent(propertyId: string, unitId: string | null) {
    const [property, evidence, reviews, correctionContext] = await Promise.all([
      this.properties.findPublicProperty(propertyId),
      this.summaries.current(propertyId, unitId),
      this.reviews.forPropertyScope(propertyId, unitId),
      this.corrections.publicContext({ propertyId })
    ]);
    if (property === null) throw new NotFoundException("Property not found.");
    return {
      correctionContext,
      evidence,
      property,
      reviews,
      scope: {
        propertyId,
        type: unitId === null ? ("PROPERTY" as const) : ("UNIT" as const),
        unitId
      }
    };
  }

  async createShare(
    userId: string,
    input: { expiresInDays: number; propertyId: string; unitId: string | null }
  ) {
    await this.assertScope(input.propertyId, input.unitId);
    const content = await this.publicContent(input.propertyId, input.unitId);
    const capturedAt = new Date();
    const snapshot = publicReportSnapshotSchema.parse({
      ...content,
      capturedAt: capturedAt.toISOString()
    });
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(
      capturedAt.getTime() + input.expiresInDays * 24 * 60 * 60 * 1000
    );
    const created = await prisma.publicReportShare.create({
      data: {
        asOf: capturedAt,
        evidenceSummarySnapshotId: content.evidence.id,
        expiresAt,
        propertyId: input.propertyId,
        snapshot: snapshot as Prisma.InputJsonValue,
        snapshotFingerprint: fingerprint(content),
        tokenHash: createHash("sha256").update(token).digest("hex"),
        unitId: input.unitId,
        userId
      }
    });
    return reportShareCreatedSchema.parse({
      ...this.privateShare(created),
      token
    });
  }

  private privateShare(row: {
    asOf: Date;
    createdAt: Date;
    expiresAt: Date;
    id: string;
    propertyId: string;
    revokedAt: Date | null;
    unitId: string | null;
  }) {
    return privateReportShareSchema.parse({
      asOf: row.asOf.toISOString(),
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      id: row.id,
      propertyId: row.propertyId,
      revokedAt: row.revokedAt?.toISOString() ?? null,
      unitId: row.unitId
    });
  }

  async shares(userId: string) {
    const rows = await prisma.publicReportShare.findMany({
      orderBy: { createdAt: "desc" },
      where: { userId }
    });
    return { shares: rows.map((row) => this.privateShare(row)) };
  }

  async revoke(userId: string, shareId: string) {
    const result = await prisma.publicReportShare.updateMany({
      data: { revokedAt: new Date() },
      where: { id: shareId, revokedAt: null, userId }
    });
    if (result.count === 0)
      throw new NotFoundException("Share link not found.");
    return { revoked: true };
  }

  async publicShare(token: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const row = await prisma.publicReportShare.findUnique({
      where: { tokenHash }
    });
    if (row === null || row.revokedAt !== null || row.expiresAt <= new Date())
      throw new NotFoundException("Shared report is unavailable.");
    const snapshot = publicReportSnapshotSchema.parse(row.snapshot);
    const current = await this.publicContent(row.propertyId, row.unitId);
    return publicSharedReportSchema.parse({
      changedSinceSnapshot: fingerprint(current) !== row.snapshotFingerprint,
      currentAsOf: current.evidence.asOf,
      expiresAt: row.expiresAt.toISOString(),
      snapshot
    });
  }
}
