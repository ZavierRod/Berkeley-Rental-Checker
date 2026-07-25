const apiOrigin = process.env.PILOT_API_ORIGIN;
const webOrigin = process.env.PILOT_WEB_ORIGIN;
const allowHttp = process.env.PILOT_ALLOW_HTTP === "true";

function requireOrigin(name, value) {
  if (!value) throw new Error(`${name} is required.`);
  const parsed = new URL(value);
  if (!allowHttp && parsed.protocol !== "https:") {
    throw new Error(`${name} must use HTTPS unless PILOT_ALLOW_HTTP=true.`);
  }
  return parsed.origin;
}

async function get(origin, path) {
  const response = await fetch(`${origin}${path}`, {
    redirect: "error",
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}.`);
  }
  return response;
}

const api = requireOrigin("PILOT_API_ORIGIN", apiOrigin);
const web = requireOrigin("PILOT_WEB_ORIGIN", webOrigin);
const results = [];

for (const path of ["/api/health/live", "/api/health/ready"]) {
  const response = await get(api, path);
  results.push({ path, status: response.status, surface: "api" });
}

const apiHealth = await get(api, "/api/health/live");
for (const header of [
  "content-security-policy",
  "x-content-type-options",
  "x-frame-options"
]) {
  if (!apiHealth.headers.get(header)) {
    throw new Error(`API response is missing ${header}.`);
  }
}

for (const path of [
  "/",
  "/terms",
  "/privacy",
  "/disclaimer",
  "/review-policy",
  "/corrections",
  "/methodology/evidence-summary",
  "/resources"
]) {
  const response = await get(web, path);
  const body = await response.text();
  if (/\b(buy now|checkout|subscribe now)\b/i.test(body)) {
    throw new Error(`${path} exposes a prohibited payment call to action.`);
  }
  results.push({ path, status: response.status, surface: "web" });
}

const webHome = await get(web, "/");
for (const header of [
  "content-security-policy",
  "strict-transport-security",
  "x-content-type-options",
  "x-frame-options"
]) {
  if (!webHome.headers.get(header)) {
    throw new Error(`Web response is missing ${header}.`);
  }
}

process.stdout.write(
  `${JSON.stringify({ results, status: "smoke-pass" }, null, 2)}\n`
);
