import { randomBytes } from "node:crypto";
import { rm, mkdtemp } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url);
const databaseUser = "berkeley_rental";
const databaseName = `brc_smoke_${randomBytes(6).toString("hex")}`;
const defaultDatabaseUrl =
  "postgresql://berkeley_rental:berkeley_rental@localhost:5432/berkeley_rental_check?schema=public";
const realPropertyId = "20e2b4bf-4b46-4461-be0a-ed3f68a765ac";
const fictionalPropertyId = "10000000-0000-4000-8000-000000000001";
const password = "FictionalSmokePass123";

function databaseUrl() {
  const url = new URL(process.env.DATABASE_URL ?? defaultDatabaseUrl);
  url.pathname = `/${databaseName}`;
  url.searchParams.set("schema", "public");
  return url.toString();
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    env: options.env ?? process.env,
    maxBuffer: 64 * 1024 * 1024
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed (${result.status ?? "signal"}): ${
        result.stderr || "no stderr"
      }`
    );
  }
  return result.stdout;
}

function dockerPostgres(args) {
  return run("docker", ["compose", "exec", "-T", "postgres", ...args]);
}

function createDatabase() {
  dockerPostgres([
    "createdb",
    "-U",
    databaseUser,
    "--maintenance-db=postgres",
    databaseName
  ]);
}

function dropDatabase() {
  if (!/^brc_smoke_[a-f0-9]{12}$/.test(databaseName)) {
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

function promoteUser(userId) {
  if (!/^[0-9a-f-]{36}$/i.test(userId)) {
    throw new Error("Smoke user ID was not a UUID.");
  }
  dockerPostgres([
    "psql",
    "-U",
    databaseUser,
    "-d",
    databaseName,
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    `UPDATE users SET role = 'ADMINISTRATOR' WHERE id = '${userId}';`
  ]);
}

async function requireAvailablePort(port) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
}

function start(command, args, env) {
  const child = spawn(command, args, {
    cwd: root,
    env,
    stdio: ["ignore", "pipe", "pipe"]
  });
  let output = "";
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => {
      output = `${output}${chunk}`.slice(-8_000);
    });
  }
  return { child, output: () => output };
}

async function stop(process) {
  if (!process || process.child.exitCode !== null) return;
  process.child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => process.child.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 2_000))
  ]);
  if (process.child.exitCode === null) process.child.kill("SIGKILL");
}

async function request(origin, path, options = {}) {
  const response = await fetch(`${origin}${path}`, {
    redirect: "error",
    signal: AbortSignal.timeout(7_500),
    ...options
  });
  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  return {
    body,
    headers: response.headers,
    method: options.method ?? "GET",
    path,
    status: response.status
  };
}

function assertStatus(result, expected) {
  if (result.status !== expected) {
    const diagnostic = JSON.stringify(result.body).slice(0, 500);
    throw new Error(
      `${result.method} ${result.path} returned ${result.status}; expected ${expected} (${diagnostic}).`
    );
  }
  return result;
}

async function waitFor(origin, path, process) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (process.child.exitCode !== null) {
      throw new Error(
        `Smoke process exited early with code ${process.child.exitCode}: ${process.output()}`
      );
    }
    try {
      const result = await request(origin, path);
      if (result.status === 200) return result;
    } catch {
      // A listener may briefly reject connections while the artifact starts.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`${path} did not become available within 20 seconds.`);
}

function jsonOptions(webOrigin, body, cookie) {
  return {
    body: JSON.stringify(body),
    headers: {
      "content-type": "application/json",
      origin: webOrigin,
      ...(cookie ? { cookie } : {})
    },
    method: "POST"
  };
}

function sessionCookie(response) {
  const value = response.headers.get("set-cookie");
  if (!value) throw new Error("Expected a session cookie.");
  if (
    !value.includes("HttpOnly") ||
    !value.includes("SameSite=Strict") ||
    !value.includes("Secure")
  ) {
    throw new Error("Production session cookie flags were incomplete.");
  }
  return value.split(";")[0];
}

function assertNoPrivateContent(value, forbidden) {
  const serialized = JSON.stringify(value);
  for (const text of forbidden) {
    if (serialized.includes(text)) {
      throw new Error("A public or aggregate response exposed smoke content.");
    }
  }
}

async function main() {
  const rehearsalRoot = await mkdtemp(join(tmpdir(), "brc-smoke-rehearsal-"));
  const storageRoot = join(rehearsalRoot, "private-storage");
  const apiPort = 3001;
  const webPort = 3000;
  const apiOrigin = `http://localhost:${apiPort}`;
  const webOrigin = `http://localhost:${webPort}`;
  const trustedWriteOrigin = "https://pilot.example.test";
  const dbUrl = databaseUrl();
  const runId = randomBytes(8).toString("hex");
  const email = `pilot-smoke-${runId}@example.invalid`;
  const privateNote = `Private smoke note ${runId}`;
  let apiProcess;
  let webProcess;
  let databaseCreated = false;

  try {
    await requireAvailablePort(apiPort);
    await requireAvailablePort(webPort);
    run("pnpm", ["--filter", "@repo/config", "build"]);
    run("pnpm", ["--filter", "@repo/types", "build"]);
    run("pnpm", ["--filter", "@repo/db", "build"]);
    run("pnpm", ["--filter", "@repo/api", "build"]);
    run("pnpm", ["--filter", "@repo/web", "build"]);

    createDatabase();
    databaseCreated = true;
    run(
      "pnpm",
      ["--filter", "@repo/db", "exec", "prisma", "migrate", "deploy"],
      { env: { ...process.env, DATABASE_URL: dbUrl } }
    );
    run("node", ["packages/db/dist/seed.js"], {
      env: { ...process.env, DATABASE_URL: dbUrl }
    });
    run("node", ["packages/db/dist/pilot-cohort.js"], {
      env: { ...process.env, DATABASE_URL: dbUrl }
    });

    apiProcess = start("node", ["apps/api/dist/main.js"], {
      ...process.env,
      ADMIN_REVIEW_TOKEN: randomBytes(24).toString("base64url"),
      ALERT_DELIVERY_ENABLED: "false",
      API_PORT: String(apiPort),
      DATABASE_URL: dbUrl,
      INGESTION_JOB_TOKEN: randomBytes(24).toString("base64url"),
      LOCAL_AUTH_ENABLED: "true",
      NODE_ENV: "production",
      OPERATIONAL_LOGS_ENABLED: "false",
      PILOT_EMERGENCY_WRITE_FREEZE: "false",
      PRIVATE_DELETION_JOURNAL_HMAC_KEY: randomBytes(32).toString("base64"),
      PRIVATE_DELETION_JOURNAL_PATH: join(
        storageRoot,
        "journal",
        "private-deletions.jsonl"
      ),
      PRIVATE_STORAGE_DIRECTORY: join(storageRoot, "objects"),
      PRIVATE_STORAGE_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
      PRIVATE_STORAGE_PROVIDER: "encrypted-filesystem",
      WEB_ORIGIN: trustedWriteOrigin
    });
    webProcess = start(
      "pnpm",
      [
        "--filter",
        "@repo/web",
        "exec",
        "next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        String(webPort)
      ],
      {
        ...process.env,
        NODE_ENV: "production"
      }
    );

    const checks = [];
    const live = assertStatus(
      await waitFor(apiOrigin, "/api/health/live", apiProcess),
      200
    );
    const ready = assertStatus(
      await request(apiOrigin, "/api/health/ready"),
      200
    );
    if (
      ready.body?.status !== "ready" ||
      ready.body?.checks?.database !== "ok" ||
      ready.body?.checks?.privateStorage !== "ok"
    ) {
      throw new Error("Production-shaped API readiness was incomplete.");
    }
    for (const header of [
      "content-security-policy",
      "x-content-type-options",
      "x-frame-options",
      "x-request-id"
    ]) {
      if (!live.headers.get(header)) {
        throw new Error(`API liveness response was missing ${header}.`);
      }
    }
    checks.push("liveness-readiness");

    const exactSearch = assertStatus(
      await request(
        apiOrigin,
        "/api/properties/search?q=2020%20Durant%20Avenue"
      ),
      200
    );
    if (
      exactSearch.body?.data?.length !== 1 ||
      exactSearch.body.data[0]?.propertyId !== realPropertyId ||
      exactSearch.body?.meta?.demoData !== false
    ) {
      throw new Error(
        "Approved exact-address search returned unexpected data."
      );
    }
    const property = assertStatus(
      await request(apiOrigin, `/api/properties/${realPropertyId}`),
      200
    );
    if (
      property.body?.id !== realPropertyId ||
      property.body?.parcelNumber !== "055189501801" ||
      property.body?.isFictional !== false
    ) {
      throw new Error("Approved real-property report identity was incorrect.");
    }
    for (const path of [
      `/api/properties/${realPropertyId}/source-coverage`,
      `/api/properties/${realPropertyId}/evidence-summary`,
      `/api/properties/${realPropertyId}/questions`,
      "/api/resources"
    ]) {
      assertStatus(await request(apiOrigin, path), 200);
    }
    checks.push("approved-property-public-report");

    const noResult = assertStatus(
      await request(
        apiOrigin,
        "/api/properties/search?q=9911%20Queue%20Example"
      ),
      200
    );
    if (noResult.body?.data?.length !== 0) {
      throw new Error("Unknown address unexpectedly returned a property.");
    }
    const researchAddress = "9911 Queue Example Street, Berkeley, CA 94704";
    const researchOne = assertStatus(
      await request(
        apiOrigin,
        "/api/research-requests",
        jsonOptions(trustedWriteOrigin, { address: researchAddress })
      ),
      201
    );
    const researchTwo = assertStatus(
      await request(
        apiOrigin,
        "/api/research-requests",
        jsonOptions(trustedWriteOrigin, {
          address: "9911 Queue Example St., Berkeley, California 94704"
        })
      ),
      201
    );
    if (
      researchOne.body?.data?.created !== true ||
      researchTwo.body?.data?.created !== false ||
      researchTwo.body?.data?.requestCount !== 2
    ) {
      throw new Error("Anonymous research-request deduplication failed.");
    }
    const stillNoResult = assertStatus(
      await request(
        apiOrigin,
        "/api/properties/search?q=9911%20Queue%20Example"
      ),
      200
    );
    if (stillNoResult.body?.data?.length !== 0) {
      throw new Error("Research request auto-published an unknown property.");
    }
    checks.push("no-result-deduplication-no-autopublish");

    assertStatus(await waitFor(webOrigin, "/", webProcess), 200);
    for (const path of [
      "/",
      `/property/${realPropertyId}`,
      "/terms",
      "/privacy",
      "/disclaimer",
      "/review-policy",
      "/corrections",
      "/methodology/evidence-summary",
      "/resources"
    ]) {
      const page = assertStatus(await request(webOrigin, path), 200);
      if (/\b(buy now|checkout|subscribe now)\b/i.test(String(page.body))) {
        throw new Error(`${path} exposed a prohibited payment call to action.`);
      }
      if (path === "/") {
        for (const header of [
          "content-security-policy",
          "strict-transport-security",
          "x-content-type-options",
          "x-frame-options"
        ]) {
          if (!page.headers.get(header)) {
            throw new Error(`Web home response was missing ${header}.`);
          }
        }
      }
    }
    assertStatus(await request(apiOrigin, "/api/checkout"), 404);
    checks.push("web-policy-routes-free-only");

    assertStatus(await request(apiOrigin, "/api/saved-properties"), 401);
    const crossSite = assertStatus(
      await request(apiOrigin, "/api/research-requests", {
        ...jsonOptions("https://attacker.example", {
          address: researchAddress
        })
      }),
      403
    );
    if (crossSite.body?.error?.code !== "CROSS_SITE_WRITE_BLOCKED") {
      throw new Error("Cross-site write rejection returned the wrong code.");
    }

    const registration = assertStatus(
      await request(
        apiOrigin,
        "/api/auth/local/register",
        jsonOptions(trustedWriteOrigin, {
          displayName: "Fictional Pilot Smoke User",
          email,
          password
        })
      ),
      201
    );
    const userId = registration.body?.user?.id;
    if (typeof userId !== "string") {
      throw new Error("Registration did not return a user ID.");
    }
    const cookie = sessionCookie(registration);
    assertStatus(
      await request(apiOrigin, "/api/auth/session", {
        headers: { cookie }
      }),
      200
    );
    checks.push("authentication-authorization");

    const realSave = assertStatus(
      await request(
        apiOrigin,
        "/api/saved-properties",
        jsonOptions(
          trustedWriteOrigin,
          {
            privateNotes: privateNote,
            propertyId: realPropertyId,
            state: "SHORTLISTED"
          },
          cookie
        )
      ),
      201
    );
    const fictionalSave = assertStatus(
      await request(
        apiOrigin,
        "/api/saved-properties",
        jsonOptions(
          trustedWriteOrigin,
          { propertyId: fictionalPropertyId },
          cookie
        )
      ),
      201
    );
    const comparison = assertStatus(
      await request(
        apiOrigin,
        "/api/saved-properties/compare",
        jsonOptions(
          trustedWriteOrigin,
          {
            savedPropertyIds: [realSave.body?.id, fictionalSave.body?.id]
          },
          cookie
        )
      ),
      201
    );
    if (comparison.body?.entries?.length !== 2) {
      throw new Error("Saved-property comparison did not return two entries.");
    }
    const share = assertStatus(
      await request(
        apiOrigin,
        "/api/report-shares",
        jsonOptions(
          trustedWriteOrigin,
          { expiresInDays: 30, propertyId: realPropertyId },
          cookie
        )
      ),
      201
    );
    const publicShare = assertStatus(
      await request(apiOrigin, `/api/shared-reports/${share.body?.token}`),
      200
    );
    assertNoPrivateContent(publicShare.body, [privateNote, email, userId]);
    assertStatus(
      await request(apiOrigin, `/api/report-shares/${share.body?.id}`, {
        headers: { cookie, origin: trustedWriteOrigin },
        method: "DELETE"
      }),
      200
    );
    assertStatus(
      await request(apiOrigin, `/api/shared-reports/${share.body?.token}`),
      404
    );
    checks.push("save-compare-share-revoke");

    const correction = assertStatus(
      await request(
        apiOrigin,
        "/api/corrections",
        jsonOptions(
          trustedWriteOrigin,
          {
            disputedField: "affordableUnitCount",
            explanation:
              "This fictional smoke request asks staff to independently verify the displayed approved field.",
            officialRecordId: null,
            organizationId: null,
            propertyId: realPropertyId,
            propertyRelationshipId: null,
            proposedValue: 43,
            rentRecordId: null,
            requestType: "FIELD_CORRECTION",
            reviewId: null,
            targetType: "PROPERTY"
          },
          cookie
        )
      ),
      201
    );
    if (correction.body?.status !== "SUBMITTED") {
      throw new Error("Correction did not enter the submitted state.");
    }
    const mine = assertStatus(
      await request(apiOrigin, "/api/account/corrections", {
        headers: { cookie }
      }),
      200
    );
    if (!JSON.stringify(mine.body).includes(correction.body.id)) {
      throw new Error("Submitted correction was absent from the account.");
    }
    checks.push("correction-submit");

    const review = assertStatus(
      await request(
        apiOrigin,
        "/api/reviews",
        jsonOptions(
          trustedWriteOrigin,
          {
            anonymousDisplayName: "Fictional Smoke Tenant",
            details: [
              {
                category: "UNIT_CONDITION",
                comment:
                  "Fictional structured smoke detail for workflow verification.",
                eventOccurred: true,
                eventScope: "BUILDING",
                frequency: "ONCE",
                question: "PLUMBING",
                recurred: false,
                reportedToManagement: "REPORTED",
                resolution: "RESOLVED",
                responseSpeed: "WITHIN_WEEK"
              }
            ],
            hideUnitPublicly: true,
            monthlyRentMaximumCents: null,
            monthlyRentMinimumCents: null,
            organizationId: null,
            organizationRole: null,
            propertyId: fictionalPropertyId,
            ratings: [],
            roommateCount: 1,
            scope: "BUILDING",
            tenantStatus: "FORMER",
            tenancyEndMonth: "2026-05",
            tenancyStartMonth: "2025-08",
            unitId: null,
            unitType: "Fictional two-bedroom"
          },
          cookie
        )
      ),
      201
    );
    const submittedReview = assertStatus(
      await request(
        apiOrigin,
        `/api/reviews/${review.body?.id}/submit`,
        jsonOptions(
          trustedWriteOrigin,
          { revision: review.body?.revision },
          cookie
        )
      ),
      201
    );
    if (submittedReview.body?.status !== "PENDING_VERIFICATION") {
      throw new Error("Review did not enter pending verification.");
    }
    checks.push("private-review-submit");

    const accountExport = assertStatus(
      await request(apiOrigin, "/api/account/export", {
        headers: { cookie }
      }),
      200
    );
    if (
      !JSON.stringify(accountExport.body).includes(correction.body.id) ||
      !JSON.stringify(accountExport.body).includes(review.body.id)
    ) {
      throw new Error("Account export omitted private workflow records.");
    }

    promoteUser(userId);
    const moderationAccess = assertStatus(
      await request(apiOrigin, "/api/internal/moderation/access-check", {
        headers: { cookie }
      }),
      200
    );
    if (moderationAccess.body?.role !== "ADMINISTRATOR") {
      throw new Error("Administrator access check returned the wrong role.");
    }
    const pending = assertStatus(
      await request(apiOrigin, "/api/admin/reviews/pending", {
        headers: { cookie }
      }),
      200
    );
    if (!JSON.stringify(pending.body).includes(review.body.id)) {
      throw new Error("Moderator queue omitted the submitted review.");
    }
    const metrics = assertStatus(
      await request(apiOrigin, "/api/internal/operations/metrics", {
        headers: { cookie }
      }),
      200
    );
    assertNoPrivateContent(metrics.body, [
      email,
      privateNote,
      researchAddress,
      "Fictional structured smoke detail"
    ]);
    const retentionOne = assertStatus(
      await request(
        apiOrigin,
        "/api/internal/verifications/retention/run",
        jsonOptions(trustedWriteOrigin, {}, cookie)
      ),
      201
    );
    const retentionTwo = assertStatus(
      await request(
        apiOrigin,
        "/api/internal/verifications/retention/run",
        jsonOptions(trustedWriteOrigin, {}, cookie)
      ),
      201
    );
    if (retentionOne.body?.deleted !== 0 || retentionTwo.body?.deleted !== 0) {
      throw new Error("Empty retention rehearsal was not idempotent.");
    }
    checks.push("moderation-metrics-retention");

    assertStatus(
      await request(
        apiOrigin,
        "/api/auth/logout",
        jsonOptions(trustedWriteOrigin, {}, cookie)
      ),
      201
    );
    assertStatus(
      await request(apiOrigin, "/api/auth/session", {
        headers: { cookie }
      }),
      401
    );
    checks.push("logout-revocation");

    process.stdout.write(
      `${JSON.stringify(
        {
          checks,
          rehearsalScope:
            "Disposable local production-build API/web processes, disposable database, fictional identities, approved ten-property cohort; not staging or production approval.",
          status: "passed"
        },
        null,
        2
      )}\n`
    );
  } catch (error) {
    const diagnostics = [apiProcess?.output(), webProcess?.output()].filter(
      Boolean
    );
    if (diagnostics.length > 0) {
      process.stderr.write(
        `\nSmoke process diagnostics:\n${diagnostics.join("\n")}\n`
      );
    }
    throw error;
  } finally {
    await stop(webProcess);
    await stop(apiProcess);
    if (databaseCreated) dropDatabase();
    await rm(rehearsalRoot, { recursive: true, force: true });
  }
}

await main();
