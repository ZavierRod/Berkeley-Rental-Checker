import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { auditProduction } from "./audit-watchlist-production.mjs";

async function writeFixture({
  housingHeader = "apn,case_id,finding_id,severity,opened_at,cleared_at",
  housingRows = [
    "P-001,C-001,F-001,HIGH,2025-01-03,2025-02-10",
    "P-001,C-002,F-002,MEDIUM,2025-04-08,",
    "P-002,C-003,F-003,HIGH,2025-06-01,"
  ],
  registryHeader = "apn,registered_units,registered_owner,owner_effective_at",
  registryRows = [
    "P001,10,Fictional Owner A LLC,2024-01-01",
    "P002,4,Fictional Owner B LLC,2024-06-01"
  ],
  statusRows = [
    "F-001,OPEN,2025-01-03",
    "F-001,CLEARED,2025-02-10",
    "F-002,OPEN,2025-04-08",
    "F-003,OPEN,2025-06-01"
  ]
} = {}) {
  const directory = await mkdtemp(
    path.join(os.tmpdir(), "watchlist-audit-test-")
  );
  await writeFile(
    path.join(directory, "housing.csv"),
    `${housingHeader}\n${housingRows.join("\n")}\n`
  );
  await writeFile(
    path.join(directory, "registry.csv"),
    `${registryHeader}\n${registryRows.join("\n")}\n`
  );
  await writeFile(
    path.join(directory, "status.csv"),
    `finding_id,status,effective_at\n${statusRows.join("\n")}\n`
  );

  const manifest = {
    asOfDate: "2026-06-30",
    housingFindings: {
      columns: {
        caseId: "case_id",
        clearedAt: "cleared_at",
        findingId: "finding_id",
        openedAt: "opened_at",
        propertyKey: "apn",
        seriousness: "severity"
      },
      file: "housing.csv"
    },
    productionId: "FICTIONAL-TEST",
    propertyKeyType: "apn",
    rentRegistry: {
      columns: {
        ownerEffectiveAt: "owner_effective_at",
        ownerName: "registered_owner",
        propertyKey: "apn",
        unitCount: "registered_units"
      },
      file: "registry.csv"
    },
    schemaVersion: 1,
    statusHistory: {
      columns: {
        effectiveAt: "effective_at",
        findingId: "finding_id",
        status: "status"
      },
      file: "status.csv"
    }
  };
  const manifestPath = path.join(directory, "manifest.json");
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return manifestPath;
}

test("a structurally complete fictional production reaches human review", async () => {
  const result = await auditProduction(await writeFixture());

  assert.equal(result.verdict, "READY_FOR_GATE_0_HUMAN_REVIEW");
  assert.equal(result.errors.length, 0);
  assert.equal(result.propertyJoin.matchRate, 1);
  assert.equal(result.findingHistoryJoin.historyMatchRate, 1);
  assert.ok(result.timelineCoverage.coveredDays >= 365);
  assert.equal(result.privacyFlags.length, 0);

  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes("Fictional Owner A LLC"), false);
  assert.equal(serialized.includes("Fictional Owner B LLC"), false);
});

test("sensitive-looking columns put an otherwise complete delivery on hold", async () => {
  const manifestPath = await writeFixture({
    housingHeader:
      "apn,case_id,finding_id,severity,opened_at,cleared_at,tenant_email",
    housingRows: [
      "P-001,C-001,F-001,HIGH,2025-01-03,2025-02-10,private@example.test",
      "P-001,C-002,F-002,MEDIUM,2025-04-08,,",
      "P-002,C-003,F-003,HIGH,2025-06-01,,"
    ]
  });
  const result = await auditProduction(manifestPath);

  assert.equal(result.verdict, "PRIVACY_REVIEW_REQUIRED");
  assert.deepEqual(result.privacyFlags, [
    { column: "tenant_email", dataset: "housingFindings" }
  ]);
  assert.equal(JSON.stringify(result).includes("private@example.test"), false);
});

test("duplicate finding identifiers fail the structural precheck", async () => {
  const manifestPath = await writeFixture({
    housingRows: [
      "P-001,C-001,F-001,HIGH,2025-01-03,2025-02-10",
      "P-001,C-002,F-001,MEDIUM,2025-04-08,",
      "P-002,C-003,F-003,HIGH,2025-06-01,"
    ]
  });
  const result = await auditProduction(manifestPath);

  assert.equal(result.verdict, "STRUCTURALLY_INCOMPLETE");
  assert.ok(result.errors.some(({ code }) => code === "DUPLICATE_FINDING_IDS"));
});

test("property keys are compared without APN punctuation", async () => {
  const result = await auditProduction(
    await writeFixture({
      registryRows: [
        "P001,10,Fictional Owner A LLC,2024-01-01",
        "P-002,4,Fictional Owner B LLC,2024-06-01"
      ]
    })
  );

  assert.equal(result.propertyJoin.matchRate, 1);
});

test("an all-blank cleared date is allowed but remains visible for review", async () => {
  const result = await auditProduction(
    await writeFixture({
      housingRows: [
        "P-001,C-001,F-001,HIGH,2025-01-03,",
        "P-001,C-002,F-002,MEDIUM,2025-04-08,",
        "P-002,C-003,F-003,HIGH,2025-06-01,"
      ]
    })
  );

  assert.equal(result.verdict, "READY_FOR_GATE_0_HUMAN_REVIEW");
  assert.ok(result.warnings.some(({ code }) => code === "ALL_VALUES_BLANK"));
});

test("ambiguous non-ISO date values fail closed", async () => {
  const result = await auditProduction(
    await writeFixture({
      housingRows: [
        "P-001,C-001,F-001,HIGH,01/03/2025,2025-02-10",
        "P-001,C-002,F-002,MEDIUM,2025-04-08,",
        "P-002,C-003,F-003,HIGH,2025-06-01,"
      ]
    })
  );

  assert.equal(result.verdict, "STRUCTURALLY_INCOMPLETE");
  assert.ok(result.errors.some(({ code }) => code === "INVALID_DATES"));
});

test("impossible calendar dates fail closed", async () => {
  const result = await auditProduction(
    await writeFixture({
      housingRows: [
        "P-001,C-001,F-001,HIGH,2025-02-30,2025-03-10",
        "P-001,C-002,F-002,MEDIUM,2025-04-08,",
        "P-002,C-003,F-003,HIGH,2025-06-01,"
      ]
    })
  );

  assert.equal(result.verdict, "STRUCTURALLY_INCOMPLETE");
  assert.ok(result.errors.some(({ code }) => code === "INVALID_DATES"));
});

test("CSV rows with the wrong field count fail closed", async () => {
  const result = await auditProduction(
    await writeFixture({
      housingRows: [
        "P-001,C-001,F-001,HIGH,2025-01-03,2025-02-10",
        "P-001,C-002,F-002,MEDIUM,2025-04-08",
        "P-002,C-003,F-003,HIGH,2025-06-01,"
      ]
    })
  );

  assert.equal(result.verdict, "STRUCTURALLY_INCOMPLETE");
  assert.ok(result.errors.some(({ code }) => code === "MALFORMED_CSV_ROWS"));
  assert.equal(result.datasets.housingFindings.malformedRowCount, 1);
});
