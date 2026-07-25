import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url);
const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://berkeley_rental:berkeley_rental@localhost:5432/berkeley_rental_check?schema=public";
const token = "local-storage-rehearsal-token-with-32-characters";

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    env: process.env
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed: ${result.stderr || "no stderr"}`
    );
  }
}

async function availablePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    server.close();
    throw new Error("Could not allocate a disposable storage rehearsal port.");
  }
  await new Promise((resolve) => server.close(resolve));
  return address.port;
}

async function waitForReady(origin, child) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(
        `Storage rehearsal API exited before readiness with code ${child.exitCode}.`
      );
    }
    try {
      const response = await fetch(`${origin}/api/health/ready`, {
        signal: AbortSignal.timeout(500)
      });
      if (response.ok) {
        const body = await response.json();
        if (
          body?.checks?.database === "ok" &&
          body?.checks?.privateStorage === "ok"
        ) {
          return;
        }
      }
    } catch {
      // Startup connection failures are expected until the listener is ready.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Storage rehearsal API was not ready within 15 seconds.");
}

async function startAndVerify(
  directory,
  encodedKey,
  journalPath,
  encodedJournalKey
) {
  const port = await availablePort();
  const child = spawn("node", ["apps/api/dist/main.js"], {
    cwd: root,
    env: {
      ...process.env,
      ADMIN_REVIEW_TOKEN: token,
      API_PORT: String(port),
      DATABASE_URL: databaseUrl,
      INGESTION_JOB_TOKEN: token,
      NODE_ENV: "production",
      PRIVATE_DELETION_JOURNAL_HMAC_KEY: encodedJournalKey,
      PRIVATE_DELETION_JOURNAL_PATH: journalPath,
      PRIVATE_STORAGE_DIRECTORY: directory,
      PRIVATE_STORAGE_ENCRYPTION_KEY: encodedKey,
      PRIVATE_STORAGE_PROVIDER: "encrypted-filesystem",
      WEB_ORIGIN: "https://pilot.example.test"
    },
    stdio: ["ignore", "ignore", "pipe"]
  });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
  try {
    await waitForReady(`http://127.0.0.1:${port}`, child);
  } finally {
    child.kill("SIGTERM");
    await Promise.race([
      new Promise((resolve) => child.once("exit", resolve)),
      new Promise((resolve) => setTimeout(resolve, 2_000))
    ]);
    if (child.exitCode === null) child.kill("SIGKILL");
    if (stderr.trim() !== "") process.stderr.write(stderr);
  }
}

async function main() {
  run("pnpm", ["--filter", "@repo/api", "build"]);
  const { EncryptedFilesystemPrivateObjectStorage } =
    await import("../apps/api/dist/verifications/private-object-storage.js");
  const { PrivateDeletionJournal } =
    await import("../apps/api/dist/verifications/private-deletion-journal.js");
  const rehearsalRoot = await mkdtemp(
    join(tmpdir(), "brc-private-storage-rehearsal-")
  );
  const directory = join(rehearsalRoot, "objects");
  const journalPath = join(
    rehearsalRoot,
    "deletion-journal",
    "private-deletions.jsonl"
  );
  const encryptionKey = randomBytes(32);
  const encodedKey = encryptionKey.toString("base64");
  const journalKey = randomBytes(32);
  const encodedJournalKey = journalKey.toString("base64");
  const objectKey =
    "private-verifications/00000000-0000-4000-8000-000000000001/rehearsal";
  const content = Buffer.from("fictional private storage rehearsal content");

  try {
    const beforeRestart = new EncryptedFilesystemPrivateObjectStorage(
      directory,
      encryptionKey,
      new PrivateDeletionJournal(journalPath, journalKey)
    );
    await beforeRestart.put(objectKey, content);
    const [filename] = await readdir(directory);
    if (filename === undefined) {
      throw new Error("Private storage did not create an encrypted object.");
    }
    const encrypted = await readFile(join(directory, filename));
    if (encrypted.includes(content)) {
      throw new Error("Private rehearsal content appeared in stored bytes.");
    }
    if (
      ((await stat(directory)).mode & 0o777) !== 0o700 ||
      ((await stat(join(directory, filename))).mode & 0o777) !== 0o600
    ) {
      throw new Error("Private storage permissions were not restrictive.");
    }

    await startAndVerify(directory, encodedKey, journalPath, encodedJournalKey);
    await startAndVerify(directory, encodedKey, journalPath, encodedJournalKey);

    const afterRestart = new EncryptedFilesystemPrivateObjectStorage(
      directory,
      encryptionKey,
      new PrivateDeletionJournal(journalPath, journalKey)
    );
    if (!(await afterRestart.read(objectKey))?.equals(content)) {
      throw new Error("Private object did not survive the process restarts.");
    }
    await afterRestart.delete(objectKey);
    if ((await readdir(directory)).length !== 0) {
      throw new Error("Private storage cleanup left an object behind.");
    }
    const journalContent = await readFile(journalPath, "utf8");
    if (
      journalContent.includes(objectKey) ||
      journalContent.includes(content.toString("utf8"))
    ) {
      throw new Error(
        "Deletion journal retained private content or an object key."
      );
    }
    if (
      (
        await new PrivateDeletionJournal(
          journalPath,
          journalKey
        ).readVerifiedDigests()
      ).size !== 1
    ) {
      throw new Error("Deletion journal did not retain one verified digest.");
    }

    process.stdout.write(
      `${JSON.stringify(
        {
          apiStarts: 2,
          atRestPlaintextAbsent: true,
          directoryMode: "0700",
          deletionJournalContentFree: true,
          deletionJournalVerifiedDigests: 1,
          fileMode: "0600",
          objectPersistedAcrossStarts: true,
          readinessChecks: 2,
          rehearsalScope:
            "Disposable local directory and key; not a production durable-volume or key-management approval.",
          status: "passed"
        },
        null,
        2
      )}\n`
    );
  } finally {
    await rm(rehearsalRoot, { force: true, recursive: true });
  }
}

await main();
