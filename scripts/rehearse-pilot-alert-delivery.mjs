import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import { spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url);
const secret = "local-rehearsal-alert-secret-32-characters";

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

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let bytes = 0;
    request.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes > 4_096) {
        reject(new Error("Rehearsal receiver rejected an oversized alert."));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });
}

async function main() {
  run("pnpm", ["--filter", "@repo/api", "build"]);
  const { createDeliveryTestAlert, deliverPilotAlert } =
    await import("../apps/api/dist/operations/alert-delivery.service.js");

  let attempts = 0;
  let firstBody = null;
  let firstAlertId = null;
  const receiver = createServer(async (request, response) => {
    try {
      attempts += 1;
      const body = await readBody(request);
      const timestamp = request.headers["x-brc-alert-timestamp"];
      const signature = request.headers["x-brc-alert-signature"];
      const alertId = request.headers["x-brc-alert-id"];
      const expected = `v1=${createHmac("sha256", secret)
        .update(`${timestamp}.${body}`)
        .digest("hex")}`;
      if (
        request.method !== "POST" ||
        typeof timestamp !== "string" ||
        signature !== expected ||
        typeof alertId !== "string"
      ) {
        response.writeHead(401).end();
        return;
      }
      if (firstBody === null) {
        firstBody = body;
        firstAlertId = alertId;
        response.writeHead(503).end();
        return;
      }
      if (body !== firstBody || alertId !== firstAlertId) {
        response.writeHead(409).end();
        return;
      }
      response
        .writeHead(200, { "content-type": "application/json" })
        .end(JSON.stringify({ acknowledged: true, alertId }));
    } catch {
      response.writeHead(500).end();
    }
  });

  await new Promise((resolve, reject) => {
    receiver.once("error", reject);
    receiver.listen(0, "127.0.0.1", resolve);
  });
  const address = receiver.address();
  if (address === null || typeof address === "string") {
    receiver.close();
    throw new Error("Could not start the disposable alert receiver.");
  }

  try {
    const alert = createDeliveryTestAlert("local");
    const result = await deliverPilotAlert(alert, {
      secret,
      url: `http://127.0.0.1:${address.port}/alerts`
    });
    if (
      result.acknowledged !== true ||
      result.alertId !== alert.alertId ||
      result.attempts !== 2 ||
      attempts !== 2
    ) {
      throw new Error(
        "Alert retry and acknowledgement evidence did not match."
      );
    }
    process.stdout.write(
      `${JSON.stringify(
        {
          acknowledgementMatched: true,
          attempts,
          authentication: "HMAC-SHA256 signature verified",
          payloadStableAcrossRetry: true,
          rehearsalScope:
            "Disposable localhost receiver; not production on-call approval.",
          status: "passed"
        },
        null,
        2
      )}\n`
    );
  } finally {
    await new Promise((resolve) => receiver.close(resolve));
  }
}

await main();
