import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";

const root = new URL("..", import.meta.url);
const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://berkeley_rental:berkeley_rental@localhost:5432/berkeley_rental_check?schema=public";
const internalToken = "local-rehearsal-token-not-for-production";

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
    throw new Error("Could not allocate a disposable rehearsal port.");
  }
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve()))
  );
  return address.port;
}

async function waitForReady(origin, child) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(
        `Rehearsal API exited before readiness with code ${child.exitCode}.`
      );
    }
    try {
      const response = await fetch(`${origin}/api/health/ready`, {
        signal: AbortSignal.timeout(500)
      });
      if (response.ok) return;
    } catch {
      // Startup connection failures are expected until the listener is ready.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Rehearsal API did not become ready within 15 seconds.");
}

async function request(origin, path, options = {}) {
  const response = await fetch(`${origin}${path}`, {
    redirect: "error",
    signal: AbortSignal.timeout(5_000),
    ...options
  });
  return {
    body: await response.json(),
    headers: Object.fromEntries(
      ["cache-control", "retry-after", "x-pilot-write-mode"]
        .map((name) => [name, response.headers.get(name)])
        .filter(([, value]) => value !== null)
    ),
    method: options.method ?? "GET",
    path,
    status: response.status
  };
}

function assertStatus(result, expectedStatus) {
  if (result.status !== expectedStatus) {
    throw new Error(
      `${result.method} ${result.path} returned ${result.status}; expected ${expectedStatus}.`
    );
  }
}

async function main() {
  run("pnpm", ["--filter", "@repo/api", "build"]);
  const port = await availablePort();
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn("node", ["apps/api/dist/main.js"], {
    cwd: root,
    env: {
      ...process.env,
      ADMIN_REVIEW_TOKEN: internalToken,
      API_PORT: String(port),
      DATABASE_URL: databaseUrl,
      INGESTION_JOB_TOKEN: internalToken,
      LOCAL_AUTH_ENABLED: "true",
      PILOT_EMERGENCY_WRITE_FREEZE: "true",
      WEB_ORIGIN: "http://localhost:3000"
    },
    stdio: ["ignore", "ignore", "pipe"]
  });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });

  try {
    await waitForReady(origin, child);
    const checks = [];

    for (const path of [
      "/api/health/ready",
      "/api/resources",
      "/api/properties/search?q=fictional"
    ]) {
      const result = await request(origin, path);
      assertStatus(result, 200);
      checks.push(result);
    }

    for (const [path, headers] of [
      ["/api/research-requests", {}],
      ["/api/auth/local/register", {}],
      ["/api/reviews", {}],
      ["/api/corrections", {}],
      [
        "/api/internal/ingestion/fictional",
        { "x-ingestion-token": internalToken }
      ]
    ]) {
      const result = await request(origin, path, {
        body: "{}",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          ...headers
        },
        method: "POST"
      });
      assertStatus(result, 503);
      if (
        result.body?.error?.code !== "PILOT_WRITES_FROZEN" ||
        result.headers["cache-control"] !== "no-store" ||
        result.headers["retry-after"] !== "300" ||
        result.headers["x-pilot-write-mode"] !== "frozen"
      ) {
        throw new Error(`${path} did not fail closed with freeze metadata.`);
      }
      checks.push(result);
    }

    process.stdout.write(
      `${JSON.stringify(
        {
          checks: checks.map((result) => ({
            errorCode: result.body?.error?.code ?? null,
            headers: result.headers,
            method: result.method,
            path: result.path,
            status: result.status
          })),
          rehearsalScope:
            "Disposable local production API process; no production state or approval.",
          status: "passed"
        },
        null,
        2
      )}\n`
    );
  } finally {
    child.kill("SIGTERM");
    await Promise.race([
      new Promise((resolve) => child.once("exit", resolve)),
      new Promise((resolve) => setTimeout(resolve, 2_000))
    ]);
    if (child.exitCode === null) child.kill("SIGKILL");
    if (stderr.trim() !== "") {
      process.stderr.write(stderr);
    }
  }
}

await main();
