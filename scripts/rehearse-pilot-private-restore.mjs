import { createHash, randomBytes } from "node:crypto";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url);
const composeService = "postgres";
const databaseUser = "berkeley_rental";
const databasePrefix = `brc_private_restore_${randomBytes(5).toString("hex")}`;
const sourceDatabase = `${databasePrefix}_source`;
const restoredDatabase = `${databasePrefix}_restore`;
const defaultDatabaseUrl =
  "postgresql://berkeley_rental:berkeley_rental@localhost:5432/berkeley_rental_check?schema=public";
const userId = "c1000000-0000-4000-8000-000000000001";
const correctionId = "c2000000-0000-4000-8000-000000000001";
const evidenceId = "c3000000-0000-4000-8000-000000000001";
const objectKey = `corrections/${correctionId}/${evidenceId}`;
const privateContent = Buffer.from(
  "fictional disposable evidence for combined restore rehearsal"
);

function databaseUrl(databaseName) {
  const url = new URL(process.env.DATABASE_URL ?? defaultDatabaseUrl);
  url.pathname = `/${databaseName}`;
  url.searchParams.set("schema", "public");
  return url.toString();
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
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

function runExpectFailure(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    env: options.env ?? process.env,
    maxBuffer: 64 * 1024 * 1024
  });
  if (result.status === 0) {
    throw new Error(`${command} unexpectedly accepted a tampered journal.`);
  }
}

function dockerPostgres(args, options) {
  return run(
    "docker",
    ["compose", "exec", "-T", composeService, ...args],
    options
  );
}

function dropDatabase(databaseName) {
  if (
    !/^brc_private_restore_[a-f0-9]{10}_(source|restore)$/.test(databaseName)
  ) {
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

function psql(databaseName, sql) {
  return dockerPostgres([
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
}

function runMigrations(databaseName) {
  run("pnpm", ["--filter", "@repo/db", "exec", "prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: databaseUrl(databaseName) }
  });
}

function runCohortImport(databaseName) {
  run("node", ["packages/db/dist/pilot-cohort.js"], {
    env: { ...process.env, DATABASE_URL: databaseUrl(databaseName) }
  });
}

function evidenceState(databaseName) {
  const output = psql(
    databaseName,
    `SELECT
      (storage_key IS NOT NULL)::int || '|' ||
      (deleted_at IS NOT NULL)::int || '|' ||
      (content_type IS NULL)::int || '|' ||
      (byte_size IS NULL)::int || '|' ||
      (content_sha256 IS NULL)::int || '|' ||
      (uploaded_at IS NULL)::int
    FROM correction_evidence
    WHERE id = '${evidenceId}'::uuid;`
  ).trim();
  const values = output.split("|").map(Number);
  if (values.length !== 6 || values.some(Number.isNaN)) {
    throw new Error("Could not read restored private-evidence state.");
  }
  return {
    contentMetadataCleared: values.slice(2).every((value) => value === 1),
    deleted: values[1] === 1,
    storageKeyPresent: values[0] === 1
  };
}

function applierEnvironment(
  databaseName,
  storageDirectory,
  journalPath,
  encodedJournalKey,
  apply
) {
  return {
    ...process.env,
    DATABASE_URL: databaseUrl(databaseName),
    PRIVATE_DELETION_JOURNAL_HMAC_KEY: encodedJournalKey,
    PRIVATE_DELETION_JOURNAL_PATH: journalPath,
    PRIVATE_DELETION_RESTORE_APPLY: apply ? "true" : "false",
    PRIVATE_STORAGE_DIRECTORY: storageDirectory
  };
}

async function main() {
  run("pnpm", ["--filter", "@repo/config", "build"]);
  run("pnpm", ["--filter", "@repo/db", "build"]);
  run("pnpm", ["--filter", "@repo/api", "build"]);
  const [
    { EncryptedFilesystemPrivateObjectStorage },
    { PrivateDeletionJournal }
  ] = await Promise.all([
    import("../apps/api/dist/verifications/private-object-storage.js"),
    import("../apps/api/dist/verifications/private-deletion-journal.js")
  ]);

  const rehearsalRoot = await mkdtemp(
    join(tmpdir(), "brc-combined-private-restore-")
  );
  const sourceObjects = join(rehearsalRoot, "source-objects");
  const backupObjects = join(rehearsalRoot, "object-backup");
  const restoredObjects = join(rehearsalRoot, "restored-objects");
  const journalPath = join(
    rehearsalRoot,
    "deletion-ledger",
    "private-deletions.jsonl"
  );
  const tamperedJournalPath = join(
    rehearsalRoot,
    "deletion-ledger",
    "tampered.jsonl"
  );
  const encryptionKey = randomBytes(32);
  const journalKey = randomBytes(32);
  const encodedJournalKey = journalKey.toString("base64");
  const journal = new PrivateDeletionJournal(journalPath, journalKey);
  const sourceStorage = new EncryptedFilesystemPrivateObjectStorage(
    sourceObjects,
    encryptionKey,
    journal
  );

  dropDatabase(sourceDatabase);
  dropDatabase(restoredDatabase);
  try {
    createDatabase(sourceDatabase);
    runMigrations(sourceDatabase);
    runCohortImport(sourceDatabase);
    const propertyId = psql(
      sourceDatabase,
      "SELECT id FROM properties WHERE is_fictional = false ORDER BY id LIMIT 1;"
    ).trim();
    if (!/^[a-f0-9-]{36}$/i.test(propertyId)) {
      throw new Error("Could not select a disposable pilot property.");
    }

    await sourceStorage.put(objectKey, privateContent);
    const contentHash = createHash("sha256")
      .update(privateContent)
      .digest("hex");
    psql(
      sourceDatabase,
      `INSERT INTO users
        (id, email, normalized_email, updated_at)
       VALUES
        ('${userId}', 'restore-rehearsal@example.invalid',
         'restore-rehearsal@example.invalid', CURRENT_TIMESTAMP);
       INSERT INTO correction_requests
        (id, submitter_user_id, request_type, target_type, property_id,
         disputed_field, explanation, updated_at)
       VALUES
        ('${correctionId}', '${userId}', 'FIELD_CORRECTION', 'PROPERTY',
         '${propertyId}', 'rehearsal_only',
         'Fictional disposable restore rehearsal.', CURRENT_TIMESTAMP);
       INSERT INTO correction_evidence
        (id, correction_id, storage_key, content_type, byte_size,
         content_sha256, malware_scan_status, delete_after)
       VALUES
        ('${evidenceId}', '${correctionId}', '${objectKey}',
         'application/pdf', ${privateContent.byteLength}, '${contentHash}',
         'CLEAN', CURRENT_TIMESTAMP + INTERVAL '1 day');`
    );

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
    await cp(sourceObjects, backupObjects, { recursive: true });

    await sourceStorage.delete(objectKey);
    psql(
      sourceDatabase,
      `UPDATE correction_evidence
       SET storage_key = NULL, content_type = NULL, byte_size = NULL,
           content_sha256 = NULL, uploaded_at = NULL,
           deleted_at = CURRENT_TIMESTAMP
       WHERE id = '${evidenceId}';`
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
    await cp(backupObjects, restoredObjects, { recursive: true });

    const restoredStorage = new EncryptedFilesystemPrivateObjectStorage(
      restoredObjects,
      encryptionKey
    );
    if (
      !evidenceState(restoredDatabase).storageKeyPresent ||
      !(await restoredStorage.read(objectKey))?.equals(privateContent)
    ) {
      throw new Error(
        "The pre-deletion backup did not reproduce the expected privacy risk."
      );
    }

    const dryRun = JSON.parse(
      run("node", ["scripts/apply-private-deletion-journal.mjs"], {
        env: applierEnvironment(
          restoredDatabase,
          restoredObjects,
          journalPath,
          encodedJournalKey,
          false
        )
      })
    );
    if (
      dryRun.status !== "dry-run" ||
      dryRun.matchedMetadataRows !== 1 ||
      !evidenceState(restoredDatabase).storageKeyPresent
    ) {
      throw new Error(
        "Deletion restore dry-run changed state or missed evidence."
      );
    }

    const signedJournal = await readFile(journalPath, "utf8");
    const tampered = JSON.parse(signedJournal.trim());
    tampered.event.deletedAt = "2026-07-25T00:00:00.000Z";
    await writeFile(tamperedJournalPath, `${JSON.stringify(tampered)}\n`);
    runExpectFailure("node", ["scripts/apply-private-deletion-journal.mjs"], {
      env: applierEnvironment(
        restoredDatabase,
        restoredObjects,
        tamperedJournalPath,
        encodedJournalKey,
        true
      )
    });
    if (!evidenceState(restoredDatabase).storageKeyPresent) {
      throw new Error("Tampered journal altered restored metadata.");
    }

    const applied = JSON.parse(
      run("node", ["scripts/apply-private-deletion-journal.mjs"], {
        env: applierEnvironment(
          restoredDatabase,
          restoredObjects,
          journalPath,
          encodedJournalKey,
          true
        )
      })
    );
    const restoredState = evidenceState(restoredDatabase);
    if (
      applied.metadataRowsCleared !== 1 ||
      !restoredState.deleted ||
      restoredState.storageKeyPresent ||
      !restoredState.contentMetadataCleared ||
      (await restoredStorage.read(objectKey)) !== null
    ) {
      throw new Error("Verified deletion was reintroduced by restore.");
    }

    const rerun = JSON.parse(
      run("node", ["scripts/apply-private-deletion-journal.mjs"], {
        env: applierEnvironment(
          restoredDatabase,
          restoredObjects,
          journalPath,
          encodedJournalKey,
          true
        )
      })
    );
    if (
      rerun.matchedMetadataRows !== 0 ||
      rerun.metadataRowsCleared !== 0 ||
      rerun.objectsRemoved !== 0
    ) {
      throw new Error("Deletion restore application was not idempotent.");
    }

    process.stdout.write(
      `${JSON.stringify(
        {
          backupRiskReproduced: true,
          contentFreeSignedJournal: true,
          deletedEvidenceReintroduced: false,
          dryRunMatchedRows: dryRun.matchedMetadataRows,
          metadataRowsCleared: applied.metadataRowsCleared,
          objectRowsRemoved: applied.objectsRemoved,
          rehearsalScope:
            "Disposable local databases, directories, and keys; not a production backup, storage, or key-management approval.",
          rerunChanges: 0,
          status: "passed",
          tamperedJournalRejected: true
        },
        null,
        2
      )}\n`
    );
  } finally {
    dropDatabase(restoredDatabase);
    dropDatabase(sourceDatabase);
    await rm(rehearsalRoot, { force: true, recursive: true });
  }
}

await main();
