import assert from "node:assert/strict";
import { chmod, mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { buildPrivatePropertyRegistry } from "./build-private-property-registry.mjs";

function sha256(contents) {
  return import("node:crypto").then(({ createHash }) =>
    createHash("sha256").update(contents).digest("hex")
  );
}

async function fixture({
  detailsRows = [
    "P-001,Registration Completed,100 Fictional Ave,100,Fictional,Ave,Berkeley,CA,94700,1,ACTIVE,PAID,FULL,2,0,Fictional Owner A,Fictional A LLC,Fictional Manager",
    "P001,Registration Completed,100 Fictional Ave,100,Fictional,Ave,Berkeley,CA,94700,2,ACTIVE,PAID,FULL,2,0,Fictional Owner A,Fictional A LLC,Fictional Manager",
    "P002,Registration Open,200 Fictional St,200,Fictional,St,Berkeley,CA,94700,,INACTIVE,DUE,EXEMPT,1,1,,Fictional B LLC,"
  ],
  historyRows = [
    "P001,1,100 Fictional Ave,FULL",
    "P001,1,100 Fictional Ave,FULL",
    "P001,2,100 Fictional Ave,FULL",
    "P999,1,999 Fictional Rd,EXEMPT"
  ]
} = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), "property-registry-test-"));
  const privateDirectory = path.join(root, "private");
  await import("node:fs/promises").then(({ mkdir }) =>
    mkdir(privateDirectory, { mode: 0o700 })
  );
  const historyHeader = "APN Number,Unit Name,Address,Unit Regulation Type";
  const detailsHeader = [
    "APN",
    "Registration Status",
    "Master Property Address",
    "House Number",
    "Street Name",
    "Street Type Cd",
    "City",
    "State",
    "Zip",
    "Unit Designation",
    "Unit Status Code",
    "Unit Fee Status",
    "Type of Coverage",
    "Number of total units on the property",
    "Number of exempt units on the property",
    "Owner Name",
    "Primary Owner Business Name",
    "Manager Name"
  ].join(",");
  const historyContents = `${historyHeader}\n${historyRows.join("\n")}\n`;
  const detailsContents = `${detailsHeader}\n${detailsRows.join("\n")}\n`;
  const historyPath = path.join(
    privateDirectory,
    "rent-board-unit-history-privacy-filtered.csv"
  );
  const detailsPath = path.join(
    privateDirectory,
    "rent-board-unit-full-details-privacy-filtered.csv"
  );
  await writeFile(historyPath, historyContents, { mode: 0o600 });
  await writeFile(detailsPath, detailsContents, { mode: 0o600 });
  const manifest = {
    datasets: [
      {
        dataRows: historyRows.length,
        derivativeFile: path.basename(historyPath),
        derivativeSha256: await sha256(historyContents),
        retainedColumns: historyHeader.split(",")
      },
      {
        dataRows: detailsRows.length,
        derivativeFile: path.basename(detailsPath),
        derivativeSha256: await sha256(detailsContents),
        retainedColumns: detailsHeader.split(",")
      }
    ],
    requestNumber: "26-2160",
    schemaVersion: 1,
    status: "PRIVATE_RESEARCH_ONLY"
  };
  const manifestPath = path.join(root, "manifest.json");
  const outputPath = path.join(privateDirectory, "registry.csv");
  const reportPath = path.join(root, "report.json");
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  return {
    manifestPath,
    outputPath,
    privateDirectory,
    reportPath
  };
}

test("builds one deterministic private registry row per current APN", async () => {
  const paths = await fixture();
  const report = await buildPrivatePropertyRegistry(paths);
  const output = await readFile(paths.outputPath, "utf8");

  assert.equal(report.output.rows, 2);
  assert.equal(report.metrics.properties, 2);
  assert.equal(report.metrics.historyOnlyProperties, 1);
  assert.equal(report.metrics.historyPropertiesMatchedToCurrentRegistry, 1);
  assert.equal(report.metrics.duplicateNormalizedUnitDesignationRows, 0);
  assert.equal(report.metrics.blankUnitDesignationRows, 1);
  assert.equal(report.metrics.propertiesRequiringPartyReview, 1);
  assert.match(output, /"P001"/);
  assert.match(output, /"P002"/);
  assert.doesNotMatch(output, /"P999"/);

  const firstHash = report.output.sha256;
  const second = await buildPrivatePropertyRegistry({
    ...paths,
    overwrite: true
  });
  assert.equal(second.output.sha256, firstHash);
});

test("safe report never contains names, addresses, or APNs", async () => {
  const paths = await fixture();
  const report = await buildPrivatePropertyRegistry(paths);
  const serialized = JSON.stringify(report);

  for (const prohibited of [
    "Fictional Owner",
    "Fictional Manager",
    "Fictional Ave",
    "P001",
    "P002",
    "P999"
  ]) {
    assert.equal(serialized.includes(prohibited), false);
  }
});

test("keeps owner, business, and manager roles separate", async () => {
  const paths = await fixture({
    detailsRows: [
      "P001,Registration Completed,100 Fictional Ave,100,Fictional,Ave,Berkeley,CA,94700,1,ACTIVE,PAID,FULL,2,0,Person One,Company One LLC,Manager One",
      "P001,Registration Completed,100 Fictional Ave,100,Fictional,Ave,Berkeley,CA,94700,2,ACTIVE,PAID,FULL,2,0,Person Two,Company One LLC,Manager One"
    ]
  });
  const report = await buildPrivatePropertyRegistry(paths);
  const output = await readFile(paths.outputPath, "utf8");

  assert.equal(report.metrics.propertiesRequiringPartyReview, 1);
  assert.match(output, /MULTIPLE_SOURCE_REPORTED_LABELS_REVIEW_REQUIRED/);
  assert.match(output, /Company One LLC/);
  assert.match(output, /Manager One/);
});

test("requires a City definition when owner and business labels differ", async () => {
  const paths = await fixture({
    detailsRows: [
      "P001,Registration Completed,100 Fictional Ave,100,Fictional,Ave,Berkeley,CA,94700,1,ACTIVE,PAID,FULL,1,0,Person One,Company One LLC,Manager One"
    ]
  });
  const report = await buildPrivatePropertyRegistry(paths);
  const output = await readFile(paths.outputPath, "utf8");

  assert.equal(report.metrics.propertiesRequiringPartyReview, 1);
  assert.match(output, /DISTINCT_SOURCE_LABELS_REQUIRE_CITY_DEFINITION/);
});

test("fails closed when a derivative checksum changes", async () => {
  const paths = await fixture();
  const detailsPath = path.join(
    paths.privateDirectory,
    "rent-board-unit-full-details-privacy-filtered.csv"
  );
  await writeFile(detailsPath, "tampered\n");

  await assert.rejects(
    buildPrivatePropertyRegistry(paths),
    /checksum does not match manifest/
  );
});

test("fails closed on unusable APNs without printing source values", async () => {
  const paths = await fixture({
    detailsRows: [
      ",Registration Completed,Private Address,100,Fictional,Ave,Berkeley,CA,94700,1,ACTIVE,PAID,FULL,1,0,Private Owner,Private LLC,Private Manager"
    ]
  });

  await assert.rejects(buildPrivatePropertyRegistry(paths), (error) => {
    assert.match(error.message, /without a usable APN/);
    assert.doesNotMatch(error.message, /Private/);
    return true;
  });
});

test("writes the registry with owner-only permissions", async () => {
  const paths = await fixture();
  await buildPrivatePropertyRegistry(paths);
  await chmod(paths.outputPath, 0o644);
  await buildPrivatePropertyRegistry({ ...paths, overwrite: true });
  const { mode } = await import("node:fs/promises").then(({ stat }) =>
    stat(paths.outputPath)
  );

  assert.equal(mode & 0o777, 0o600);
});
