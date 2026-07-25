import { createHash, randomBytes } from "node:crypto";
import {
  cp,
  mkdir,
  mkdtemp,
  realpath,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile
} from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";

const rootUrl = new URL("..", import.meta.url);
const root = fileURLToPath(rootUrl);
const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://berkeley_rental:berkeley_rental@localhost:5432/berkeley_rental_check?schema=public";
const unavailableDatabaseUrl =
  "postgresql://rollback_rehearsal:unavailable@127.0.0.1:1/unavailable?schema=public";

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
    throw new Error("Could not allocate a disposable rollback port.");
  }
  await new Promise((resolve) => server.close(resolve));
  return address.port;
}

async function artifactHash(directory) {
  async function files(current) {
    const entries = await readdir(current, { withFileTypes: true });
    const nested = await Promise.all(
      entries.map(async (entry) => {
        const path = join(current, entry.name);
        if (entry.name === "node_modules" || entry.isSymbolicLink()) return [];
        return entry.isDirectory() ? files(path) : [path];
      })
    );
    return nested.flat();
  }
  const hash = createHash("sha256");
  for (const path of (await files(directory)).sort()) {
    hash.update(relative(directory, path));
    hash.update("\0");
    hash.update(await readFile(path));
    hash.update("\0");
  }
  return hash.digest("hex");
}

async function linkDependencies(target) {
  const source = join(root, "apps/api/node_modules");
  await mkdir(target, { recursive: true });
  for (const entry of await readdir(source, { withFileTypes: true })) {
    if (entry.name === ".bin" || entry.name === ".pnpm") continue;
    const sourcePath = join(source, entry.name);
    const targetPath = join(target, entry.name);
    if (entry.name.startsWith("@")) {
      await mkdir(targetPath, { recursive: true });
      for (const scopedEntry of await readdir(sourcePath, {
        withFileTypes: true
      })) {
        await symlink(
          await realpath(join(sourcePath, scopedEntry.name)),
          join(targetPath, scopedEntry.name)
        );
      }
    } else {
      await symlink(await realpath(sourcePath), targetPath);
    }
  }
}

async function prepareArtifact(parent, name, releaseId) {
  const artifact = join(parent, name);
  const dist = join(artifact, "dist");
  await cp(join(root, "apps/api/dist"), dist, { recursive: true });
  await writeFile(
    join(artifact, "release-metadata.json"),
    `${JSON.stringify({ releaseId, rehearsalOnly: true })}\n`,
    { mode: 0o600 }
  );
  await linkDependencies(join(artifact, "node_modules"));
  return {
    artifact,
    dist,
    hash: await artifactHash(artifact)
  };
}

function productionEnvironment(
  port,
  selectedDatabaseUrl,
  storageRoot,
  secrets
) {
  return {
    ...process.env,
    ADMIN_REVIEW_TOKEN: secrets.admin,
    API_PORT: String(port),
    DATABASE_URL: selectedDatabaseUrl,
    INGESTION_JOB_TOKEN: secrets.ingestion,
    LOCAL_AUTH_ENABLED: "true",
    NODE_ENV: "production",
    PILOT_EMERGENCY_WRITE_FREEZE: "true",
    PRIVATE_DELETION_JOURNAL_HMAC_KEY: secrets.journalKey,
    PRIVATE_DELETION_JOURNAL_PATH: join(
      storageRoot,
      "journal",
      "private-deletions.jsonl"
    ),
    PRIVATE_STORAGE_DIRECTORY: join(storageRoot, "objects"),
    PRIVATE_STORAGE_ENCRYPTION_KEY: secrets.storageKey,
    PRIVATE_STORAGE_PROVIDER: "encrypted-filesystem",
    WEB_ORIGIN: "https://pilot.example.test"
  };
}

function startArtifact(artifact, environment) {
  const child = spawn("node", [join(artifact.dist, "main.js")], {
    cwd: artifact.artifact,
    env: environment,
    stdio: ["ignore", "ignore", "pipe"]
  });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
  child.rehearsalStderr = () => stderr;
  return { child, stderr: () => stderr };
}

async function stopArtifact(process) {
  process.child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => process.child.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 2_000))
  ]);
  if (process.child.exitCode === null) process.child.kill("SIGKILL");
  if (process.stderr().trim() !== "") {
    throw new Error(
      `Rollback process ${basename(process.child.spawnfile)} wrote unexpected stderr.`
    );
  }
}

async function request(origin, path, options = {}) {
  const response = await fetch(`${origin}${path}`, {
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
    ...options
  });
  let body;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  return {
    body,
    headers: response.headers,
    status: response.status
  };
}

async function waitForStatus(
  origin,
  path,
  expectedStatus,
  child,
  timeout = 15_000
) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      const diagnostic =
        typeof child.rehearsalStderr === "function"
          ? child.rehearsalStderr().trim().slice(-2_000)
          : "";
      throw new Error(
        `Rollback rehearsal process exited early with code ${child.exitCode}.${diagnostic === "" ? "" : ` ${diagnostic}`}`
      );
    }
    try {
      const response = await request(origin, path);
      if (response.status === expectedStatus) return response;
    } catch {
      // Listener and dependency startup are expected to be briefly unavailable.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(
    `${path} did not return ${expectedStatus} within ${timeout}ms.`
  );
}

async function assertFrozen(origin) {
  const response = await request(origin, "/api/research-requests", {
    body: "{}",
    headers: {
      "content-type": "application/json",
      origin: "https://pilot.example.test"
    },
    method: "POST"
  });
  if (
    response.status !== 503 ||
    response.body?.error?.code !== "PILOT_WRITES_FROZEN" ||
    response.headers.get("x-pilot-write-mode") !== "frozen"
  ) {
    throw new Error("Emergency write freeze was not active during rollback.");
  }
}

async function assertPublicReads(origin) {
  for (const path of ["/api/resources", "/api/properties/search?q=fictional"]) {
    const response = await request(origin, path);
    if (response.status !== 200) {
      throw new Error(`${path} was unavailable after rollback.`);
    }
  }
}

async function main() {
  run("pnpm", ["--filter", "@repo/config", "build"]);
  run("pnpm", ["--filter", "@repo/db", "build"]);
  run("pnpm", ["--filter", "@repo/api", "build"]);

  const rehearsalRoot = await mkdtemp(
    join(tmpdir(), "brc-rollback-rehearsal-")
  );
  const artifactsRoot = join(rehearsalRoot, "artifacts");
  const storageRoot = join(rehearsalRoot, "private-storage");
  const secrets = {
    admin: randomBytes(32).toString("hex"),
    ingestion: randomBytes(32).toString("hex"),
    journalKey: randomBytes(32).toString("base64"),
    storageKey: randomBytes(32).toString("base64")
  };
  const knownGood = await prepareArtifact(
    artifactsRoot,
    "known-good",
    "local-known-good"
  );
  const candidate = await prepareArtifact(
    artifactsRoot,
    "candidate",
    "local-candidate"
  );
  if (knownGood.hash === candidate.hash) {
    throw new Error(
      "Candidate and known-good release bundles were not distinct."
    );
  }

  let activeProcess;
  const startedAt = Date.now();
  try {
    const baselinePort = await availablePort();
    activeProcess = startArtifact(
      knownGood,
      productionEnvironment(baselinePort, databaseUrl, storageRoot, secrets)
    );
    const baselineOrigin = `http://127.0.0.1:${baselinePort}`;
    await waitForStatus(
      baselineOrigin,
      "/api/health/ready",
      200,
      activeProcess.child
    );
    await assertPublicReads(baselineOrigin);
    await assertFrozen(baselineOrigin);
    await stopArtifact(activeProcess);
    activeProcess = undefined;

    const candidatePort = await availablePort();
    activeProcess = startArtifact(
      candidate,
      productionEnvironment(
        candidatePort,
        unavailableDatabaseUrl,
        storageRoot,
        secrets
      )
    );
    const candidateOrigin = `http://127.0.0.1:${candidatePort}`;
    await waitForStatus(
      candidateOrigin,
      "/api/health/live",
      200,
      activeProcess.child
    );
    const failedReadiness = await waitForStatus(
      candidateOrigin,
      "/api/health/ready",
      503,
      activeProcess.child
    );
    const failedChecks =
      failedReadiness.body?.checks ?? failedReadiness.body?.message?.checks;
    if (
      failedChecks?.database !== "unavailable" ||
      failedChecks?.privateStorage !== "ok"
    ) {
      throw new Error(
        "Candidate did not fail readiness for the intended dependency."
      );
    }
    await assertFrozen(candidateOrigin);
    await stopArtifact(activeProcess);
    activeProcess = undefined;

    const rollbackPort = await availablePort();
    const rollbackStartedAt = Date.now();
    activeProcess = startArtifact(
      knownGood,
      productionEnvironment(rollbackPort, databaseUrl, storageRoot, secrets)
    );
    const rollbackOrigin = `http://127.0.0.1:${rollbackPort}`;
    await waitForStatus(
      rollbackOrigin,
      "/api/health/ready",
      200,
      activeProcess.child
    );
    await assertPublicReads(rollbackOrigin);
    await assertFrozen(rollbackOrigin);
    const rollbackDurationMs = Date.now() - rollbackStartedAt;
    const finalKnownGoodHash = await artifactHash(knownGood.artifact);
    if (finalKnownGoodHash !== knownGood.hash) {
      throw new Error(
        "Known-good immutable artifact changed during rehearsal."
      );
    }

    process.stdout.write(
      `${JSON.stringify(
        {
          candidateLiveness: "ok",
          candidateReadiness: "unavailable",
          candidateStorageReadiness: "ok",
          knownGoodArtifactUnchanged: true,
          publicReadsAfterRollback: 2,
          rehearsalDurationMs: Date.now() - startedAt,
          rehearsalScope:
            "Disposable local release bundles, processes, configuration, storage, and database connection; not a production deployment-platform rollback approval.",
          rollbackDurationMs,
          rollbackReadiness: "ready",
          status: "passed",
          writeFreezeChecks: 3
        },
        null,
        2
      )}\n`
    );
  } finally {
    if (activeProcess !== undefined) {
      await stopArtifact(activeProcess).catch(() => undefined);
    }
    await rm(rehearsalRoot, { force: true, recursive: true });
  }
}

await main();
