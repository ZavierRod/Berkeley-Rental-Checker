import { createHash } from "node:crypto";
import { access, chmod, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const BUILD_VERSION = "private-property-registry-v1";
const HISTORY_FILE = "rent-board-unit-history-privacy-filtered.csv";
const DETAILS_FILE = "rent-board-unit-full-details-privacy-filtered.csv";

function normalizeHeader(value) {
  return value.replace(/^\uFEFF/, "").trim();
}

function parseCsv(text, datasetName) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (quoted) {
    throw new Error(`${datasetName} ends inside a quoted CSV field.`);
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }

  while (
    rows.length > 0 &&
    rows.at(-1).every((value) => value.trim().length === 0)
  ) {
    rows.pop();
  }

  if (rows.length === 0) {
    throw new Error(`${datasetName} is empty.`);
  }

  const headers = rows[0].map(normalizeHeader);
  const duplicateHeaders = headers.filter(
    (header, index) => headers.indexOf(header) !== index
  );
  if (duplicateHeaders.length > 0) {
    throw new Error(`${datasetName} contains duplicate CSV headers.`);
  }
  if (headers.some((header) => header.length === 0)) {
    throw new Error(`${datasetName} contains an empty CSV header.`);
  }

  const malformedRows = rows
    .slice(1)
    .filter((values) => values.length !== headers.length).length;
  if (malformedRows > 0) {
    throw new Error(
      `${datasetName} contains ${malformedRows} malformed CSV row(s).`
    );
  }

  return {
    headers,
    records: rows
      .slice(1)
      .map((values) =>
        Object.fromEntries(
          headers.map((header, index) => [header, values[index]?.trim() ?? ""])
        )
      )
  };
}

function sha256(contents) {
  return createHash("sha256").update(contents).digest("hex");
}

function normalizeApn(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function normalizeUnit(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toUpperCase()
    .trim()
    .replace(/\s+/g, " ");
}

function nonblankDistinct(records, column) {
  return [
    ...new Set(
      records
        .map((record) => record[column]?.trim() ?? "")
        .filter((value) => value.length > 0)
    )
  ].sort((left, right) => left.localeCompare(right));
}

function labelSummary(records, column) {
  const values = nonblankDistinct(records, column);
  return {
    status:
      values.length === 0
        ? "MISSING"
        : values.length === 1
          ? "SINGLE_SOURCE_REPORTED_LABEL"
          : "MULTIPLE_SOURCE_REPORTED_LABELS_REVIEW_REQUIRED",
    values
  };
}

function integerSummary(records, column) {
  const rawValues = nonblankDistinct(records, column);
  if (rawValues.length === 0) {
    return { status: "MISSING", value: "" };
  }

  const parsed = rawValues.map((value) => Number(value));
  if (
    parsed.some(
      (value) =>
        !Number.isFinite(value) || !Number.isInteger(value) || value < 0
    )
  ) {
    return { status: "INVALID_REVIEW_REQUIRED", value: "" };
  }

  const values = [...new Set(parsed)].sort((left, right) => left - right);
  return values.length === 1
    ? { status: "CONSISTENT", value: values[0] }
    : { status: "CONFLICT_REVIEW_REQUIRED", value: "" };
}

function addressSummary(records) {
  const values = nonblankDistinct(records, "Master Property Address");
  return {
    status:
      values.length === 0
        ? "MISSING"
        : values.length === 1
          ? "CONSISTENT"
          : "CONFLICT_REVIEW_REQUIRED",
    value: values.length === 1 ? values[0] : ""
  };
}

function ownerBusinessRelationshipStatus(owners, businesses) {
  if (owners.length > 1 || businesses.length > 1) {
    return "MULTIPLE_LABELS_REVIEW_REQUIRED";
  }
  if (owners.length === 0 && businesses.length === 0) {
    return "MISSING_BOTH";
  }
  if (owners.length === 0) return "BUSINESS_ONLY";
  if (businesses.length === 0) return "OWNER_ONLY";
  return owners[0] === businesses[0]
    ? "SAME_SOURCE_LABEL"
    : "DISTINCT_SOURCE_LABELS_REQUIRE_CITY_DEFINITION";
}

function valueCounts(records, column) {
  const counts = new Map();
  for (const record of records) {
    const value = record[column]?.trim() ?? "";
    if (value.length === 0) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => left.localeCompare(right))
  );
}

function groupByApn(records, column, datasetName) {
  const groups = new Map();
  let blankRows = 0;

  for (const record of records) {
    const apn = normalizeApn(record[column]);
    if (apn.length === 0) {
      blankRows += 1;
      continue;
    }
    const group = groups.get(apn) ?? [];
    group.push(record);
    groups.set(apn, group);
  }

  if (blankRows > 0) {
    throw new Error(
      `${datasetName} contains ${blankRows} row(s) without a usable APN.`
    );
  }
  return groups;
}

function csvField(value) {
  const text =
    typeof value === "string"
      ? value
      : value === null || value === undefined
        ? ""
        : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function serializeCsv(headers, rows) {
  const lines = [headers.map(csvField).join(",")];
  for (const row of rows) {
    lines.push(headers.map((header) => csvField(row[header])).join(","));
  }
  return `${lines.join("\n")}\n`;
}

function statusCounts(rows, column) {
  const counts = new Map();
  for (const row of rows) {
    const status = row[column];
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  return Object.fromEntries(
    [...counts.entries()].sort(([left], [right]) => left.localeCompare(right))
  );
}

function findDataset(manifest, derivativeFile) {
  const dataset = manifest.datasets?.find(
    (candidate) => candidate.derivativeFile === derivativeFile
  );
  if (!dataset) {
    throw new Error(
      `Manifest does not define required derivative ${derivativeFile}.`
    );
  }
  return dataset;
}

function validateHeaders(actual, expected, datasetName) {
  if (
    actual.length !== expected.length ||
    actual.some((header, index) => header !== expected[index])
  ) {
    throw new Error(
      `${datasetName} headers do not exactly match the manifest allowlist.`
    );
  }
}

function isInside(parent, child) {
  const relative = path.relative(parent, child);
  return (
    relative.length > 0 &&
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

async function assertDoesNotExist(filePath) {
  try {
    await access(filePath);
  } catch {
    return;
  }
  throw new Error(
    `Refusing to overwrite ${path.basename(filePath)} without --overwrite.`
  );
}

function buildPropertyRows(detailGroups, historyGroups) {
  const rows = [];

  for (const apn of [...detailGroups.keys()].sort()) {
    const details = detailGroups.get(apn);
    const histories = historyGroups.get(apn) ?? [];
    const address = addressSummary(details);
    const totalUnits = integerSummary(
      details,
      "Number of total units on the property"
    );
    const exemptUnits = integerSummary(
      details,
      "Number of exempt units on the property"
    );
    const owners = labelSummary(details, "Owner Name");
    const businesses = labelSummary(details, "Primary Owner Business Name");
    const managers = labelSummary(details, "Manager Name");
    const ownerBusinessStatus = ownerBusinessRelationshipStatus(
      owners.values,
      businesses.values
    );
    const unitValues = details
      .map((record) => normalizeUnit(record["Unit Designation"]))
      .filter(Boolean);
    const distinctUnits = new Set(unitValues);
    const blankUnitRows = details.length - unitValues.length;

    rows.push({
      address_status: address.status,
      apn,
      blank_unit_designation_rows: blankUnitRows,
      build_version: BUILD_VERSION,
      coverage_type_counts: JSON.stringify(
        valueCounts(details, "Type of Coverage")
      ),
      distinct_unit_designations: distinctUnits.size,
      duplicate_unit_designation_rows: unitValues.length - distinctUnits.size,
      history_distinct_unit_names: new Set(
        histories
          .map((record) => normalizeUnit(record["Unit Name"]))
          .filter(Boolean)
      ).size,
      history_row_count: histories.length,
      history_unit_regulation_type_counts: JSON.stringify(
        valueCounts(histories, "Unit Regulation Type")
      ),
      manager_label_status: managers.status,
      manager_names: JSON.stringify(managers.values),
      master_property_address: address.value,
      owner_label_status: owners.status,
      owner_names: JSON.stringify(owners.values),
      party_review_required:
        owners.values.length > 1 ||
        businesses.values.length > 1 ||
        managers.values.length > 1 ||
        ownerBusinessStatus === "DISTINCT_SOURCE_LABELS_REQUIRE_CITY_DEFINITION"
          ? "true"
          : "false",
      owner_business_relationship_status: ownerBusinessStatus,
      primary_owner_business_label_status: businesses.status,
      primary_owner_business_names: JSON.stringify(businesses.values),
      registration_status_counts: JSON.stringify(
        valueCounts(details, "Registration Status")
      ),
      reported_exempt_units: exemptUnits.value,
      reported_exempt_units_status: exemptUnits.status,
      reported_total_units: totalUnits.value,
      reported_total_units_status: totalUnits.status,
      request_number: "26-2160",
      source_unit_detail_rows: details.length,
      unit_fee_status_counts: JSON.stringify(
        valueCounts(details, "Unit Fee Status")
      ),
      unit_status_code_counts: JSON.stringify(
        valueCounts(details, "Unit Status Code")
      )
    });
  }
  return rows;
}

function buildSafeMetrics(rows, detailGroups, historyGroups) {
  const historyKeys = new Set(historyGroups.keys());
  const detailKeys = new Set(detailGroups.keys());
  const matchedHistoryProperties = [...historyKeys].filter((apn) =>
    detailKeys.has(apn)
  ).length;

  return {
    addressStatus: statusCounts(rows, "address_status"),
    blankUnitDesignationRows: rows.reduce(
      (total, row) => total + row.blank_unit_designation_rows,
      0
    ),
    duplicateNormalizedUnitDesignationRows: rows.reduce(
      (total, row) => total + row.duplicate_unit_designation_rows,
      0
    ),
    historyOnlyProperties: historyKeys.size - matchedHistoryProperties,
    historyProperties: historyKeys.size,
    historyPropertiesMatchedToCurrentRegistry: matchedHistoryProperties,
    managerLabelStatus: statusCounts(rows, "manager_label_status"),
    ownerLabelStatus: statusCounts(rows, "owner_label_status"),
    ownerBusinessRelationshipStatus: statusCounts(
      rows,
      "owner_business_relationship_status"
    ),
    primaryOwnerBusinessLabelStatus: statusCounts(
      rows,
      "primary_owner_business_label_status"
    ),
    properties: rows.length,
    propertiesRequiringPartyReview: rows.filter(
      (row) => row.party_review_required === "true"
    ).length,
    propertiesWithUnitHistory: rows.filter((row) => row.history_row_count > 0)
      .length,
    reportedExemptUnitsStatus: statusCounts(
      rows,
      "reported_exempt_units_status"
    ),
    reportedTotalUnitsStatus: statusCounts(rows, "reported_total_units_status")
  };
}

export async function buildPrivatePropertyRegistry({
  manifestPath,
  outputPath,
  overwrite = false,
  privateDirectory,
  reportPath
}) {
  const absoluteManifestPath = path.resolve(manifestPath);
  const absolutePrivateDirectory = path.resolve(privateDirectory);
  const absoluteOutputPath = path.resolve(outputPath);
  const absoluteReportPath = path.resolve(reportPath);

  if (!isInside(absolutePrivateDirectory, absoluteOutputPath)) {
    throw new Error(
      "Registry output must be inside the private data directory."
    );
  }

  if (!overwrite) {
    await assertDoesNotExist(absoluteOutputPath);
    await assertDoesNotExist(absoluteReportPath);
  }

  const manifest = JSON.parse(
    await readFile(absoluteManifestPath, { encoding: "utf8" })
  );
  if (
    manifest.schemaVersion !== 1 ||
    manifest.requestNumber !== "26-2160" ||
    manifest.status !== "PRIVATE_RESEARCH_ONLY"
  ) {
    throw new Error("Manifest identity or private-research status is invalid.");
  }

  const historyDefinition = findDataset(manifest, HISTORY_FILE);
  const detailsDefinition = findDataset(manifest, DETAILS_FILE);
  const historyPath = path.join(absolutePrivateDirectory, HISTORY_FILE);
  const detailsPath = path.join(absolutePrivateDirectory, DETAILS_FILE);
  const [historyContents, detailsContents] = await Promise.all([
    readFile(historyPath),
    readFile(detailsPath)
  ]);

  if (sha256(historyContents) !== historyDefinition.derivativeSha256) {
    throw new Error(
      "Unit History derivative checksum does not match manifest."
    );
  }
  if (sha256(detailsContents) !== detailsDefinition.derivativeSha256) {
    throw new Error(
      "Unit Full Details derivative checksum does not match manifest."
    );
  }

  const history = parseCsv(historyContents.toString("utf8"), "Unit History");
  const details = parseCsv(
    detailsContents.toString("utf8"),
    "Unit Full Details"
  );
  validateHeaders(
    history.headers,
    historyDefinition.retainedColumns,
    "Unit History"
  );
  validateHeaders(
    details.headers,
    detailsDefinition.retainedColumns,
    "Unit Full Details"
  );
  if (history.records.length !== historyDefinition.dataRows) {
    throw new Error("Unit History row count does not match manifest.");
  }
  if (details.records.length !== detailsDefinition.dataRows) {
    throw new Error("Unit Full Details row count does not match manifest.");
  }

  const historyGroups = groupByApn(
    history.records,
    "APN Number",
    "Unit History"
  );
  const detailGroups = groupByApn(details.records, "APN", "Unit Full Details");
  const rows = buildPropertyRows(detailGroups, historyGroups);
  const headers = [
    "build_version",
    "request_number",
    "apn",
    "master_property_address",
    "address_status",
    "source_unit_detail_rows",
    "distinct_unit_designations",
    "blank_unit_designation_rows",
    "duplicate_unit_designation_rows",
    "reported_total_units",
    "reported_total_units_status",
    "reported_exempt_units",
    "reported_exempt_units_status",
    "registration_status_counts",
    "unit_status_code_counts",
    "unit_fee_status_counts",
    "coverage_type_counts",
    "owner_names",
    "owner_label_status",
    "primary_owner_business_names",
    "primary_owner_business_label_status",
    "owner_business_relationship_status",
    "manager_names",
    "manager_label_status",
    "party_review_required",
    "history_row_count",
    "history_distinct_unit_names",
    "history_unit_regulation_type_counts"
  ];
  const output = serializeCsv(headers, rows);
  const outputHash = sha256(output);
  const report = {
    buildVersion: BUILD_VERSION,
    inputs: {
      unitFullDetails: {
        columns: details.headers.length,
        fileName: DETAILS_FILE,
        rows: details.records.length,
        sha256: detailsDefinition.derivativeSha256
      },
      unitHistory: {
        columns: history.headers.length,
        fileName: HISTORY_FILE,
        rows: history.records.length,
        sha256: historyDefinition.derivativeSha256
      }
    },
    metrics: buildSafeMetrics(rows, detailGroups, historyGroups),
    output: {
      columns: headers.length,
      fileName: path.basename(absoluteOutputPath),
      rows: rows.length,
      sha256: outputHash
    },
    requestNumber: manifest.requestNumber,
    schemaVersion: 1,
    status: "PRIVATE_RESEARCH_ONLY"
  };

  await writeFile(absoluteOutputPath, output, {
    encoding: "utf8",
    flag: overwrite ? "w" : "wx",
    mode: 0o600
  });
  await chmod(absoluteOutputPath, 0o600);
  await writeFile(absoluteReportPath, `${JSON.stringify(report, null, 2)}\n`, {
    encoding: "utf8",
    flag: overwrite ? "w" : "wx"
  });

  return report;
}

function usage() {
  return `Usage:
  node scripts/build-private-property-registry.mjs \\
    --manifest PATH \\
    --private-directory PATH \\
    --output PATH \\
    --report PATH \\
    [--overwrite]

The property registry remains local and private. The report contains only
filenames, hashes, row counts, and aggregate quality metrics.
`;
}

function parseArguments(arguments_) {
  const result = {};
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === "--help" || argument === "-h") {
      result.help = true;
    } else if (argument === "--overwrite") {
      result.overwrite = true;
    } else if (
      ["--manifest", "--private-directory", "--output", "--report"].includes(
        argument
      )
    ) {
      const value = arguments_[index + 1];
      if (!value || value.startsWith("--")) {
        throw new Error(`${argument} requires a path.`);
      }
      result[
        argument
          .slice(2)
          .replace(/-([a-z])/g, (_, character) => character.toUpperCase())
      ] = value;
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${argument}`);
    }
  }
  return result;
}

async function main() {
  const arguments_ = parseArguments(process.argv.slice(2));
  if (arguments_.help) {
    process.stdout.write(usage());
    return;
  }
  for (const required of ["manifest", "privateDirectory", "output", "report"]) {
    if (!arguments_[required]) {
      throw new Error(`--${required} is required.\n\n${usage()}`);
    }
  }

  const report = await buildPrivatePropertyRegistry({
    manifestPath: arguments_.manifest,
    outputPath: arguments_.output,
    overwrite: arguments_.overwrite ?? false,
    privateDirectory: arguments_.privateDirectory,
    reportPath: arguments_.report
  });
  process.stdout.write(
    `${JSON.stringify(
      {
        output: report.output,
        properties: report.metrics.properties,
        status: report.status
      },
      null,
      2
    )}\n`
  );
}

const invokedPath = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : null;
if (invokedPath === import.meta.url) {
  main().catch((error) => {
    process.stderr.write(
      `Private property registry build failed: ${error.message}\n`
    );
    process.exitCode = 1;
  });
}
