import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { prisma, seedFictionalProperties } from "@repo/db";

import { AppModule } from "../src/app.module.js";

const token = "local-fictional-admin-token-change-me";
let createdRelationshipId: string | undefined;

describe("fictional relationship admin workflow", () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.ADMIN_REVIEW_TOKEN = token;
    await seedFictionalProperties(prisma);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
  });

  afterAll(async () => {
    if (createdRelationshipId) {
      await prisma.propertyRelationship.delete({
        where: { id: createdRelationshipId }
      });
    }
    await app.close();
  });

  it("requires an admin token for the review queue", async () => {
    await request(app.getHttpServer())
      .get("/api/internal/admin/relationships")
      .expect(401);
    await request(app.getHttpServer())
      .get("/api/internal/admin/relationships")
      .set("x-admin-token", "wrong")
      .expect(401);
  });

  it("keeps confidence and match method in the queue, including rejected internal evidence", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/internal/admin/relationships")
      .set("x-admin-token", token)
      .expect(200);

    expect(response.body.propertyRelationships).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          confidence: 0.42,
          matchMethod: "NAME_AND_ADDRESS",
          reviewState: "POSSIBLE"
        }),
        expect.objectContaining({ reviewState: "REJECTED" })
      ])
    );
  });

  it("rejects invalid confidence, overlapping date order, and self-parent links", async () => {
    const base = {
      confidence: 1.1,
      dataSourceId: "40000000-0000-4000-8000-000000000007",
      isFictional: true,
      matchMethod: "NAME_AND_ADDRESS",
      propertyId: "10000000-0000-4000-8000-000000000001",
      reviewState: "POSSIBLE",
      role: "MAILING_OWNER",
      sourceName: "Fictional relationship registry",
      sourceUrl: "https://relationships.invalid/invalid",
      subject: {
        id: "91000000-0000-4000-8000-000000000001",
        type: "PERSON"
      },
      validFrom: "2026-07-20",
      validTo: "2026-07-19"
    };
    await request(app.getHttpServer())
      .post("/api/internal/admin/relationships/properties")
      .set("x-admin-token", token)
      .send(base)
      .expect(400);

    await request(app.getHttpServer())
      .post("/api/internal/admin/relationships/organizations")
      .set("x-admin-token", token)
      .send({
        confidence: 0.5,
        childOrganizationId: "90000000-0000-4000-8000-000000000001",
        dataSourceId: "40000000-0000-4000-8000-000000000007",
        isFictional: true,
        matchMethod: "EXACT_IDENTIFIER",
        parentOrganizationId: "90000000-0000-4000-8000-000000000001",
        reviewState: "POSSIBLE",
        role: "PARENT_COMPANY",
        sourceName: "Fictional relationship registry",
        sourceUrl: "https://relationships.invalid/self"
      })
      .expect(400);
  });

  it("reviews and rejects through an audited state transition", async () => {
    const created = await request(app.getHttpServer())
      .post("/api/internal/admin/relationships/properties")
      .set("x-admin-token", token)
      .send({
        confidence: 0.55,
        dataSourceId: "40000000-0000-4000-8000-000000000007",
        isFictional: true,
        matchMethod: "NAME_AND_ADDRESS",
        propertyId: "10000000-0000-4000-8000-000000000001",
        reviewNotes: "Fictional candidate created by the API test.",
        reviewState: "POSSIBLE",
        role: "LEASING_AGENT",
        sourceName: "Fictional relationship registry",
        sourceUrl: "https://relationships.invalid/test-candidate",
        subject: {
          id: "91000000-0000-4000-8000-000000000001",
          type: "PERSON"
        }
      })
      .expect(201);
    createdRelationshipId = created.body.id as string;
    const before = await prisma.relationshipAuditEvent.count({
      where: { propertyRelationshipId: createdRelationshipId }
    });
    const response = await request(app.getHttpServer())
      .patch(
        `/api/internal/admin/relationships/properties/${createdRelationshipId}`
      )
      .set("x-admin-token", token)
      .send({
        notes: "Fictional candidate rejected in the API test.",
        reviewer: "relationship-test-reviewer",
        reviewState: "REJECTED"
      })
      .expect(200);

    expect(response.body).toMatchObject({
      confidence: 0.55,
      matchMethod: "NAME_AND_ADDRESS",
      reviewState: "REJECTED"
    });
    expect(
      await prisma.relationshipAuditEvent.count({
        where: { propertyRelationshipId: createdRelationshipId }
      })
    ).toBe(before + 1);
    expect(
      await prisma.relationshipAuditEvent.findFirst({
        orderBy: { createdAt: "desc" },
        where: {
          actor: "relationship-test-reviewer",
          propertyRelationshipId: createdRelationshipId
        }
      })
    ).toMatchObject({
      action: "REJECTED",
      newState: "REJECTED",
      previousState: "POSSIBLE"
    });
  });
});
