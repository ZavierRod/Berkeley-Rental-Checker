import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const REQUIRED_MAPPINGS = {
  housingFindings: [
    "propertyKey",
    "caseId",
    "findingId",
    "seriousness",
    "openedAt",
    "clearedAt"
  ],
  rentRegistry: ["propertyKey", "unitCount", "ownerName", "ownerEffectiveAt"],
  statusHistory: ["findingId", "status", "effectiveAt"]
};

const SENSITIVE_HEADER_PATTERNS = [
  /\btenant\b/i,
  /\bcomplainant\b/i,
  /\boccupant\b/i,
  /\broommate\b/i,
  /\bcontact\b/i,
  /\bemail\b/i,
  /\bphone\b/i,
  /\bmailing.?address\b/i,
  /\bhome.?address\b/i,
  /\bnarrative\b/i,
  /\bnotes?\b/i,
  /\bcomments?\b/i,
  /\bphotos?\b/i,
  /\bimages?\b/i,
  /\bsignatures?\b/i,
  /\baccess.?instructions?\b/i,
  /\battachments?\b/i,
  /\bdocuments?\b/i,
  /\bexact.?rent\b/i,
  /\bpayments?\b/i,
  /\bcredentials?\b/i,
  /\bpassword\b/i,
  /\bssn\b/i,
  /\bsocial.?security\b/i
];

function normalizeHeader(value) {
  return value.replace(/^\uFEFF/, "").trim();
}

function parseCsv(text) {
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
    throw new Error("CSV ends inside a quoted field.");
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
    throw new Error("CSV is empty.");
  }

  const headers = rows[0].map(normalizeHeader);
  const dataRows = rows.slice(1);
  const malformedRowCount = dataRows.filter(
    (values) => values.length !== headers.length
  ).length;
  const records = dataRows.map((values) =>
    Object.fromEntries(
      headers.map((header, index) => [header, values[index]?.trim() ?? ""])
    )
  );

  return { headers, malformedRowCount, records };
}

function sha256(contents) {
  return createHash("sha256").update(contents).digest("hex");
}

function sensitiveHeaders(headers) {
  return headers.filter((header) =>
    SENSITIVE_HEADER_PATTERNS.some((pattern) =>
      pattern.test(header.replaceAll("_", " "))
    )
  );
}

function issue(code, message, dataset = null) {
  return { code, dataset, message };
}

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === "";
}

function validDate(value) {
  if (isBlank(value)) return false;
  const text = String(value).trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
  if (!match || Number.isNaN(Date.parse(text))) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  return (
    calendarDate.getUTCFullYear() === year &&
    calendarDate.getUTCMonth() === month - 1 &&
    calendarDate.getUTCDate() === day
  );
}

function fieldMetrics(records, column) {
  const values = records.map((record) => record[column]);
  const nonblank = values.filter((value) => !isBlank(value));
  return {
    distinctNonblank: new Set(nonblank).size,
    missing: values.length - nonblank.length,
    nonblank: nonblank.length
  };
}

function normalizePropertyKey(value, type) {
  const normalized = String(value ?? "")
    .normalize("NFKC")
    .toUpperCase()
    .trim();

  if (type === "apn") return normalized.replace(/[^A-Z0-9]/g, "");
  if (type === "address") {
    return normalized
      .replace(/[^A-Z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  return normalized;
}

async function loadDataset(name, definition, manifestDirectory) {
  if (!definition || typeof definition !== "object") {
    throw new Error(`Manifest is missing the ${name} dataset definition.`);
  }
  if (typeof definition.file !== "string" || definition.file.length === 0) {
    throw new Error(`Manifest ${name}.file must be a non-empty string.`);
  }

  const absolutePath = path.resolve(manifestDirectory, definition.file);
  const contents = await readFile(absolutePath);
  const parsed = parseCsv(contents.toString("utf8"));
  const duplicateHeaders = parsed.headers.filter(
    (header, index) => parsed.headers.indexOf(header) !== index
  );

  return {
    absolutePath,
    columns: definition.columns ?? {},
    duplicateHeaders: [...new Set(duplicateHeaders)],
    emptyHeaders: parsed.headers.filter((header) => header.length === 0).length,
    fileName: path.basename(absolutePath),
    flaggedColumns: sensitiveHeaders(parsed.headers),
    headers: parsed.headers,
    malformedRowCount: parsed.malformedRowCount,
    records: parsed.records,
    sha256: sha256(contents)
  };
}

function validateMappings(name, dataset, errors) {
  for (const logicalField of REQUIRED_MAPPINGS[name]) {
    const column = dataset.columns[logicalField];
    if (typeof column !== "string" || column.length === 0) {
      errors.push(
        issue(
          "MISSING_MAPPING",
          `${name}.columns.${logicalField} is required.`,
          name
        )
      );
    } else if (!dataset.headers.includes(column)) {
      errors.push(
        issue(
          "MAPPED_COLUMN_NOT_FOUND",
          `${name}.${logicalField} maps to a column that is not present.`,
          name
        )
      );
    }
  }

  if (dataset.duplicateHeaders.length > 0) {
    errors.push(
      issue(
        "DUPLICATE_HEADERS",
        `${name} contains ${dataset.duplicateHeaders.length} duplicate header(s).`,
        name
      )
    );
  }
  if (dataset.emptyHeaders > 0) {
    errors.push(
      issue(
        "EMPTY_HEADERS",
        `${name} contains ${dataset.emptyHeaders} empty header(s).`,
        name
      )
    );
  }
  if (dataset.malformedRowCount > 0) {
    errors.push(
      issue(
        "MALFORMED_CSV_ROWS",
        `${name} contains ${dataset.malformedRowCount} row(s) whose field count differs from the header.`,
        name
      )
    );
  }
}

function mappedColumnExists(dataset, logicalField) {
  const column = dataset.columns[logicalField];
  return typeof column === "string" && dataset.headers.includes(column);
}

function checkCoverage(
  name,
  dataset,
  logicalField,
  errors,
  warnings,
  { allowAllBlank = false, requireEvery = false } = {}
) {
  if (!mappedColumnExists(dataset, logicalField)) return null;
  const metrics = fieldMetrics(dataset.records, dataset.columns[logicalField]);

  if (metrics.nonblank === 0) {
    if (allowAllBlank) {
      warnings.push(
        issue(
          "ALL_VALUES_BLANK",
          `${name}.${logicalField} has no populated values; confirm that every finding was still open as of the production date.`,
          name
        )
      );
    } else {
      errors.push(
        issue(
          "ALL_VALUES_MISSING",
          `${name}.${logicalField} has no populated values.`,
          name
        )
      );
    }
  } else if (metrics.missing > 0) {
    const target = requireEvery ? errors : warnings;
    target.push(
      issue(
        "MISSING_VALUES",
        `${name}.${logicalField} is blank in ${metrics.missing} of ${dataset.records.length} row(s).`,
        name
      )
    );
  }

  return metrics;
}

function checkDateField(
  name,
  dataset,
  logicalField,
  errors,
  warnings,
  options = {}
) {
  const metrics = checkCoverage(
    name,
    dataset,
    logicalField,
    errors,
    warnings,
    options
  );
  if (!metrics) return;

  const column = dataset.columns[logicalField];
  const invalid = dataset.records.filter(
    (record) => !isBlank(record[column]) && !validDate(record[column])
  ).length;
  if (invalid > 0) {
    errors.push(
      issue(
        "INVALID_DATES",
        `${name}.${logicalField} contains ${invalid} nonblank value(s) that are not parseable dates.`,
        name
      )
    );
  }
}

function publicDatasetSummary(dataset) {
  return {
    columnCount: dataset.headers.length,
    columns: dataset.headers,
    fileName: dataset.fileName,
    flaggedSensitiveColumns: dataset.flaggedColumns,
    malformedRowCount: dataset.malformedRowCount,
    rowCount: dataset.records.length,
    sha256: dataset.sha256
  };
}

function configuredValues(dataset, logicalField) {
  if (!mappedColumnExists(dataset, logicalField)) return [];
  const column = dataset.columns[logicalField];
  return dataset.records.map((record) => record[column]);
}

function calculateTimelineCoverage(manifest, housing, statusHistory, errors) {
  if (!validDate(manifest.asOfDate)) {
    errors.push(
      issue("INVALID_AS_OF_DATE", "Manifest asOfDate must be a parseable date.")
    );
    return null;
  }

  const dates = configuredValues(housing, "openedAt").filter(validDate);
  if (statusHistory) {
    dates.push(
      ...configuredValues(statusHistory, "effectiveAt").filter(validDate)
    );
  }

  if (dates.length === 0) return null;
  const earliest = Math.min(...dates.map((value) => Date.parse(value)));
  const latest = Date.parse(manifest.asOfDate);
  const coveredDays = Math.floor((latest - earliest) / 86_400_000);

  if (coveredDays < 365) {
    errors.push(
      issue(
        "LESS_THAN_TWELVE_MONTHS",
        `The production covers only ${Math.max(coveredDays, 0)} day(s) through the as-of date; twelve month-end observations cannot yet be tested.`
      )
    );
  }

  return {
    asOfDate: manifest.asOfDate,
    coveredDays: Math.max(coveredDays, 0),
    earliestEventDate: new Date(earliest).toISOString().slice(0, 10)
  };
}

function calculatePropertyJoin(
  housing,
  registry,
  propertyKeyType,
  errors,
  warnings
) {
  if (
    !mappedColumnExists(housing, "propertyKey") ||
    !mappedColumnExists(registry, "propertyKey")
  ) {
    return null;
  }

  const housingKeys = new Set(
    configuredValues(housing, "propertyKey")
      .filter((value) => !isBlank(value))
      .map((value) => normalizePropertyKey(value, propertyKeyType))
      .filter(Boolean)
  );
  const registryKeys = new Set(
    configuredValues(registry, "propertyKey")
      .filter((value) => !isBlank(value))
      .map((value) => normalizePropertyKey(value, propertyKeyType))
      .filter(Boolean)
  );
  const matched = [...housingKeys].filter((key) =>
    registryKeys.has(key)
  ).length;
  const unmatched = housingKeys.size - matched;

  if (housingKeys.size > 0 && matched === 0) {
    errors.push(
      issue(
        "ZERO_PROPERTY_JOIN",
        "No Housing Code property keys match the Rent Registry."
      )
    );
  } else if (unmatched > 0) {
    warnings.push(
      issue(
        "UNMATCHED_PROPERTIES",
        `${unmatched} of ${housingKeys.size} Housing Code propert${housingKeys.size === 1 ? "y" : "ies"} do not match the Rent Registry.`
      )
    );
  }

  return {
    housingProperties: housingKeys.size,
    matchedProperties: matched,
    matchRate:
      housingKeys.size === 0
        ? null
        : Number((matched / housingKeys.size).toFixed(4)),
    registryProperties: registryKeys.size,
    unmatchedHousingProperties: unmatched
  };
}

function calculateFindingHistoryJoin(housing, statusHistory, errors, warnings) {
  if (!statusHistory) {
    warnings.push(
      issue(
        "STATUS_HISTORY_NOT_PROVIDED",
        "No status-history dataset was supplied. A human reviewer must verify that opened and cleared dates fully represent corrections, reopenings, and status changes."
      )
    );
    return null;
  }
  if (
    !mappedColumnExists(housing, "findingId") ||
    !mappedColumnExists(statusHistory, "findingId")
  ) {
    return null;
  }

  const findings = new Set(
    configuredValues(housing, "findingId").filter((value) => !isBlank(value))
  );
  const histories = new Set(
    configuredValues(statusHistory, "findingId").filter(
      (value) => !isBlank(value)
    )
  );
  const matched = [...findings].filter((id) => histories.has(id)).length;
  const unmatched = findings.size - matched;

  if (findings.size > 0 && matched === 0) {
    errors.push(
      issue(
        "ZERO_STATUS_HISTORY_JOIN",
        "No finding identifiers match between findings and status history."
      )
    );
  } else if (unmatched > 0) {
    warnings.push(
      issue(
        "UNMATCHED_FINDING_HISTORY",
        `${unmatched} of ${findings.size} finding identifier(s) have no status-history row.`
      )
    );
  }

  return {
    findings: findings.size,
    findingsWithHistory: matched,
    historyMatchRate:
      findings.size === 0 ? null : Number((matched / findings.size).toFixed(4)),
    unmatchedFindings: unmatched
  };
}

export async function auditProduction(manifestPath) {
  const absoluteManifestPath = path.resolve(manifestPath);
  const manifestDirectory = path.dirname(absoluteManifestPath);
  const manifest = JSON.parse(await readFile(absoluteManifestPath, "utf8"));
  const errors = [];
  const warnings = [];

  if (manifest.schemaVersion !== 1) {
    errors.push(
      issue(
        "UNSUPPORTED_SCHEMA_VERSION",
        "Manifest schemaVersion must be exactly 1."
      )
    );
  }
  if (
    typeof manifest.productionId !== "string" ||
    manifest.productionId.length === 0
  ) {
    errors.push(
      issue(
        "MISSING_PRODUCTION_ID",
        "Manifest productionId must be a non-empty string."
      )
    );
  }
  if (
    manifest.propertyKeyType !== undefined &&
    !["address", "apn", "text"].includes(manifest.propertyKeyType)
  ) {
    errors.push(
      issue(
        "INVALID_PROPERTY_KEY_TYPE",
        'Manifest propertyKeyType must be "apn", "address", or "text".'
      )
    );
  }

  const housing = await loadDataset(
    "housingFindings",
    manifest.housingFindings,
    manifestDirectory
  );
  const registry = await loadDataset(
    "rentRegistry",
    manifest.rentRegistry,
    manifestDirectory
  );
  const statusHistory = manifest.statusHistory
    ? await loadDataset(
        "statusHistory",
        manifest.statusHistory,
        manifestDirectory
      )
    : null;

  validateMappings("housingFindings", housing, errors);
  validateMappings("rentRegistry", registry, errors);
  if (statusHistory) validateMappings("statusHistory", statusHistory, errors);

  checkCoverage("housingFindings", housing, "propertyKey", errors, warnings, {
    requireEvery: true
  });
  checkCoverage("housingFindings", housing, "caseId", errors, warnings, {
    requireEvery: true
  });
  const findingMetrics = checkCoverage(
    "housingFindings",
    housing,
    "findingId",
    errors,
    warnings,
    { requireEvery: true }
  );
  checkCoverage("housingFindings", housing, "seriousness", errors, warnings, {
    requireEvery: true
  });
  checkDateField("housingFindings", housing, "openedAt", errors, warnings, {
    requireEvery: true
  });
  checkDateField("housingFindings", housing, "clearedAt", errors, warnings, {
    allowAllBlank: true
  });

  if (
    findingMetrics &&
    findingMetrics.nonblank !== findingMetrics.distinctNonblank
  ) {
    errors.push(
      issue(
        "DUPLICATE_FINDING_IDS",
        `Housing findings contain ${findingMetrics.nonblank - findingMetrics.distinctNonblank} duplicate nonblank finding identifier(s).`,
        "housingFindings"
      )
    );
  }

  checkCoverage("rentRegistry", registry, "propertyKey", errors, warnings, {
    requireEvery: true
  });
  checkCoverage("rentRegistry", registry, "unitCount", errors, warnings, {
    requireEvery: true
  });
  checkCoverage("rentRegistry", registry, "ownerName", errors, warnings, {
    requireEvery: true
  });
  checkDateField(
    "rentRegistry",
    registry,
    "ownerEffectiveAt",
    errors,
    warnings,
    { requireEvery: true }
  );

  if (mappedColumnExists(registry, "unitCount")) {
    const invalidUnitCounts = configuredValues(registry, "unitCount").filter(
      (value) =>
        !isBlank(value) &&
        (!Number.isInteger(Number(value)) || Number(value) <= 0)
    ).length;
    if (invalidUnitCounts > 0) {
      errors.push(
        issue(
          "INVALID_UNIT_COUNTS",
          `Rent Registry contains ${invalidUnitCounts} nonblank unit count(s) that are not positive integers.`,
          "rentRegistry"
        )
      );
    }
  }

  if (statusHistory) {
    checkCoverage(
      "statusHistory",
      statusHistory,
      "findingId",
      errors,
      warnings,
      { requireEvery: true }
    );
    checkCoverage("statusHistory", statusHistory, "status", errors, warnings, {
      requireEvery: true
    });
    checkDateField(
      "statusHistory",
      statusHistory,
      "effectiveAt",
      errors,
      warnings,
      { requireEvery: true }
    );
  }

  const datasets = {
    housingFindings: publicDatasetSummary(housing),
    rentRegistry: publicDatasetSummary(registry)
  };
  if (statusHistory) {
    datasets.statusHistory = publicDatasetSummary(statusHistory);
  }

  const privacyFlags = Object.entries(datasets).flatMap(([dataset, summary]) =>
    summary.flaggedSensitiveColumns.map((column) => ({ column, dataset }))
  );
  const timelineCoverage = calculateTimelineCoverage(
    manifest,
    housing,
    statusHistory,
    errors
  );
  const propertyJoin = calculatePropertyJoin(
    housing,
    registry,
    manifest.propertyKeyType ?? "apn",
    errors,
    warnings
  );
  const findingHistoryJoin = calculateFindingHistoryJoin(
    housing,
    statusHistory,
    errors,
    warnings
  );

  const verdict =
    errors.length > 0
      ? "STRUCTURALLY_INCOMPLETE"
      : privacyFlags.length > 0
        ? "PRIVACY_REVIEW_REQUIRED"
        : "READY_FOR_GATE_0_HUMAN_REVIEW";

  return {
    datasets,
    errors,
    findingHistoryJoin,
    generatedAt: new Date().toISOString(),
    privacyFlags,
    productionId: manifest.productionId ?? null,
    propertyJoin,
    schemaVersion: 1,
    timelineCoverage,
    verdict,
    warnings
  };
}

function usage() {
  return `Usage:
  node scripts/audit-watchlist-production.mjs --manifest PATH [--output PATH]

The report contains only schema, counts, hashes, and aggregate diagnostics.
It never prints source-row values or landlord names.
`;
}

function parseArguments(arguments_) {
  const result = {};
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === "--help" || argument === "-h") {
      result.help = true;
    } else if (argument === "--manifest" || argument === "--output") {
      const value = arguments_[index + 1];
      if (!value || value.startsWith("--")) {
        throw new Error(`${argument} requires a path.`);
      }
      result[argument.slice(2)] = value;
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
  if (!arguments_.manifest) {
    throw new Error(`--manifest is required.\n\n${usage()}`);
  }

  const result = await auditProduction(arguments_.manifest);
  const output = `${JSON.stringify(result, null, 2)}\n`;
  if (arguments_.output) {
    await writeFile(path.resolve(arguments_.output), output, {
      encoding: "utf8",
      flag: "wx"
    });
  } else {
    process.stdout.write(output);
  }

  if (result.verdict === "STRUCTURALLY_INCOMPLETE") {
    process.exitCode = 2;
  } else if (result.verdict === "PRIVACY_REVIEW_REQUIRED") {
    process.exitCode = 3;
  }
}

const invokedPath = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : null;
if (invokedPath === import.meta.url) {
  main().catch((error) => {
    process.stderr.write(
      `Watchlist production audit failed: ${error.message}\n`
    );
    process.exitCode = 1;
  });
}
