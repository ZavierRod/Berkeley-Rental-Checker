import { createHash, randomBytes } from "node:crypto";
import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const composeService = "postgres";
const databaseUser = "berkeley_rental";
const databasePrefix = `brc_rehearsal_${randomBytes(6).toString("hex")}`;
const sourceDatabase = `${databasePrefix}_source`;
const restoredDatabase = `${databasePrefix}_restore`;
const defaultDatabaseUrl =
  "postgresql://berkeley_rental:berkeley_rental@localhost:5432/berkeley_rental_check?schema=public";
const migrationDirectory = new URL(
  "../packages/db/prisma/migrations/",
  import.meta.url
);

function databaseUrl(databaseName) {
  const url = new URL(process.env.DATABASE_URL ?? defaultDatabaseUrl);
  url.pathname = `/${databaseName}`;
  url.searchParams.set("schema", "public");
  return url.toString();
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: new URL("..", import.meta.url),
    encoding: Object.hasOwn(options, "encoding") ? options.encoding : "utf8",
    env: options.env ?? process.env,
    input: options.input,
    maxBuffer: 64 * 1024 * 1024
  });

  if (result.status !== 0) {
    const stderr =
      typeof result.stderr === "string"
        ? result.stderr
        : result.stderr?.toString("utf8");
    throw new Error(
      `${command} ${args.join(" ")} failed (${result.status ?? "signal"}): ${stderr ?? "no stderr"}`
    );
  }

  return result.stdout;
}

function dockerPostgres(args, options) {
  return run(
    "docker",
    ["compose", "exec", "-T", composeService, ...args],
    options
  );
}

function dropDatabase(databaseName) {
  if (!/^brc_rehearsal_[a-f0-9]{12}_(source|restore)$/.test(databaseName)) {
    throw new Error(`Refusing to drop unexpected database: ${databaseName}`);
  }
  dockerPostgres([
    "dropdb",
    "-U",
    databaseUser,
    "--maintenance-db=postgres",
    "--if-exists",
    "--force",
    databaseName
  ]);
}

function createDatabase(databaseName) {
  dockerPostgres([
    "createdb",
    "-U",
    databaseUser,
    "--maintenance-db=postgres",
    databaseName
  ]);
}

function runMigrations(databaseName) {
  run("pnpm", ["--filter", "@repo/db", "exec", "prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: databaseUrl(databaseName) }
  });
}

function runCohortImport(databaseName) {
  const output = run("node", ["packages/db/dist/pilot-cohort.js"], {
    env: { ...process.env, DATABASE_URL: databaseUrl(databaseName) }
  });
  return JSON.parse(output);
}

function queryMetrics(databaseName) {
  const sql = `
WITH approved_sources AS (
  SELECT id
  FROM data_sources
  WHERE slug IN (
    'city-berkeley-housing-element-2023',
    'city-berkeley-taxable-square-footage-9a47-nj4i'
  )
),
real_properties AS (
  SELECT id
  FROM properties
  WHERE is_fictional = false
),
metrics AS (
  SELECT 'appliedMigrations' AS key, COUNT(*)::text AS value
  FROM _prisma_migrations
  WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
  UNION ALL
  SELECT 'realProperties', COUNT(*)::text
  FROM real_properties
  UNION ALL
  SELECT 'approvedSources', COUNT(*)::text
  FROM approved_sources
  UNION ALL
  SELECT 'sourceRecords', COUNT(*)::text
  FROM source_records
  WHERE property_id IN (SELECT id FROM real_properties)
  UNION ALL
  SELECT 'ingestionRuns', COUNT(*)::text
  FROM ingestion_runs
  WHERE data_source_id IN (SELECT id FROM approved_sources)
  UNION ALL
  SELECT 'rawPayloads', COUNT(*)::text
  FROM source_records
  WHERE property_id IN (SELECT id FROM real_properties)
    AND raw_payload IS NOT NULL
  UNION ALL
  SELECT 'orphanSourceRecords', COUNT(*)::text
  FROM source_records
  WHERE data_source_id IN (SELECT id FROM approved_sources)
    AND property_id IS NULL
  UNION ALL
  SELECT 'unapprovedPropertyFacts', COUNT(*)::text
  FROM properties
  WHERE is_fictional = false
    AND (
      postal_code IS NOT NULL
      OR latitude IS NOT NULL
      OR longitude IS NOT NULL
      OR location IS NOT NULL
      OR property_type IS NOT NULL
      OR unit_count IS NOT NULL
      OR year_built IS NOT NULL
      OR neighborhood IS NOT NULL
    )
  UNION ALL
  SELECT 'realUnits', COUNT(*)::text
  FROM units
  WHERE property_id IN (SELECT id FROM real_properties)
  UNION ALL
  SELECT 'realOfficialRecords', COUNT(*)::text
  FROM official_records
  WHERE property_id IN (SELECT id FROM real_properties)
  UNION ALL
  SELECT 'realRelationships', COUNT(*)::text
  FROM property_relationships
  WHERE property_id IN (SELECT id FROM real_properties)
  UNION ALL
  SELECT 'realReviews', COUNT(*)::text
  FROM reviews
  WHERE property_id IN (SELECT id FROM real_properties)
  UNION ALL
  SELECT 'invalidPayloadShapes', COUNT(*)::text
  FROM source_records sr
  JOIN data_sources ds ON ds.id = sr.data_source_id
  WHERE sr.property_id IN (SELECT id FROM real_properties)
    AND (
      (
        ds.slug = 'city-berkeley-housing-element-2023'
        AND (
          (
            SELECT COUNT(*)
            FROM jsonb_object_keys(sr.normalized_payload)
          ) <> 3
          OR NOT sr.normalized_payload ?& ARRAY[
            'affordableUnitCount',
            'historicalRenterHousingAsOf',
            'historicalRenterHousingClassification'
          ]
        )
      )
      OR (
        ds.slug = 'city-berkeley-taxable-square-footage-9a47-nj4i'
        AND (
          (
            SELECT COUNT(*)
            FROM jsonb_object_keys(sr.normalized_payload)
          ) <> 2
          OR NOT sr.normalized_payload ?& ARRAY['apn', 'canonicalAddress']
        )
      )
    )
  UNION ALL
  SELECT 'payloadDigest',
    COALESCE(md5(string_agg(payload_hash, ',' ORDER BY data_source_id, external_id)), '')
  FROM source_records
  WHERE property_id IN (SELECT id FROM real_properties)
)
SELECT key || '=' || value
FROM metrics
ORDER BY key;
`;
  const output = dockerPostgres([
    "psql",
    "-U",
    databaseUser,
    "-d",
    databaseName,
    "-At",
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    sql
  ]);

  return Object.fromEntries(
    output
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf("=");
        return [line.slice(0, separator), line.slice(separator + 1)];
      })
  );
}

function assertMetrics(metrics, expectedMigrationCount) {
  const expected = {
    appliedMigrations: String(expectedMigrationCount),
    approvedSources: "2",
    ingestionRuns: "2",
    invalidPayloadShapes: "0",
    orphanSourceRecords: "0",
    rawPayloads: "0",
    realOfficialRecords: "0",
    realProperties: "10",
    realRelationships: "0",
    realReviews: "0",
    realUnits: "0",
    sourceRecords: "20",
    unapprovedPropertyFacts: "0"
  };

  for (const [key, value] of Object.entries(expected)) {
    if (metrics[key] !== value) {
      throw new Error(
        `Pilot integrity check failed for ${key}: expected ${value}, received ${metrics[key] ?? "missing"}.`
      );
    }
  }
  if (!/^[a-f0-9]{32}$/.test(metrics.payloadDigest ?? "")) {
    throw new Error("Pilot payload digest was missing or invalid.");
  }
}

async function main() {
  const expectedMigrationCount = (
    await readdir(migrationDirectory, { withFileTypes: true })
  ).filter((entry) => entry.isDirectory()).length;

  run("pnpm", ["--filter", "@repo/db", "build"]);
  dropDatabase(sourceDatabase);
  dropDatabase(restoredDatabase);

  try {
    createDatabase(sourceDatabase);
    runMigrations(sourceDatabase);
    const firstImport = runCohortImport(sourceDatabase);
    const secondImport = runCohortImport(sourceDatabase);
    const sourceMetrics = queryMetrics(sourceDatabase);
    assertMetrics(sourceMetrics, expectedMigrationCount);

    const dump = dockerPostgres(
      [
        "pg_dump",
        "-U",
        databaseUser,
        "-d",
        sourceDatabase,
        "--format=custom",
        "--no-owner",
        "--no-privileges"
      ],
      { encoding: null }
    );

    createDatabase(restoredDatabase);
    dockerPostgres(
      [
        "pg_restore",
        "-U",
        databaseUser,
        "-d",
        restoredDatabase,
        "--no-owner",
        "--no-privileges",
        "--exit-on-error"
      ],
      { encoding: null, input: dump }
    );
    const restoredMetrics = queryMetrics(restoredDatabase);
    assertMetrics(restoredMetrics, expectedMigrationCount);

    if (sourceMetrics.payloadDigest !== restoredMetrics.payloadDigest) {
      throw new Error(
        "Restored pilot payload digest did not match the source."
      );
    }

    process.stdout.write(
      `${JSON.stringify(
        {
          cleanup: "completed in finally",
          dump: {
            bytes: dump.length,
            sha256: createHash("sha256").update(dump).digest("hex")
          },
          firstImport,
          rehearsalScope:
            "Disposable local Docker databases; not a production restore approval.",
          restoredMetrics,
          secondImport,
          sourceMetrics,
          status: "passed"
        },
        null,
        2
      )}\n`
    );
  } finally {
    dropDatabase(restoredDatabase);
    dropDatabase(sourceDatabase);
  }
}

await main();
