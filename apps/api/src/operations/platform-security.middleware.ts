import { createHmac, randomBytes, randomUUID } from "node:crypto";

import { Inject, Injectable, type NestMiddleware } from "@nestjs/common";

import { OperationalMetricsService } from "./operational-metrics.service.js";

interface RequestLike {
  headers: Record<string, string | string[] | undefined>;
  ip?: string;
  method: string;
  originalUrl?: string;
  socket?: { remoteAddress?: string };
  url: string;
}

interface ResponseLike {
  json(body: unknown): void;
  on(event: "finish", listener: () => void): void;
  setHeader(name: string, value: string): void;
  status(code: number): ResponseLike;
  statusCode: number;
}

interface RateEntry {
  count: number;
  resetAt: number;
}

const unsafeMethods = new Set(["DELETE", "PATCH", "POST", "PUT"]);
const rateWindowMs = 15 * 60 * 1_000;

function firstHeader(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function categoryFor(path: string) {
  const first = path.split("?")[0]?.split("/").filter(Boolean)[1] ?? "unknown";
  const allowed = new Set([
    "account",
    "admin",
    "auth",
    "corrections",
    "health",
    "ingestion",
    "internal",
    "organizations",
    "properties",
    "report-shares",
    "research-requests",
    "resources",
    "responses",
    "reviews",
    "saved-properties",
    "shared-reports",
    "tour-checklists",
    "verifications"
  ]);
  return allowed.has(first) ? first : "other";
}

function analyticsEvent(method: string, path: string) {
  const pathname = path.split("?")[0] ?? "";
  if (method === "GET" && pathname === "/api/properties/search")
    return "property_search_completed";
  if (method === "GET" && /^\/api\/properties\/[0-9a-f-]{36}$/i.test(pathname))
    return "property_report_viewed";
  if (method === "POST" && pathname === "/api/research-requests")
    return "research_request_submitted";
  if (method === "POST" && pathname === "/api/saved-properties")
    return "property_saved";
  if (method === "POST" && pathname === "/api/saved-properties/compare")
    return "comparison_completed";
  if (method === "POST" && pathname === "/api/report-shares")
    return "report_share_created";
  if (method === "POST" && pathname === "/api/reviews") return "review_started";
  if (
    method === "POST" &&
    /\/api\/reviews\/[0-9a-f-]{36}\/submit$/i.test(pathname)
  )
    return "review_submitted";
  return null;
}

function rateLimitFor(method: string, category: string) {
  if (category === "auth" && unsafeMethods.has(method)) return 30;
  if (unsafeMethods.has(method) && category === "research-requests") return 40;
  if (unsafeMethods.has(method) && category === "verifications") return 100;
  if (
    unsafeMethods.has(method) &&
    ["corrections", "reviews"].includes(category)
  )
    return 200;
  if (category === "shared-reports") return 120;
  if (unsafeMethods.has(method)) return 120;
  return 600;
}

function durationBucket(durationMs: number) {
  if (durationMs <= 25) return "le_25ms";
  if (durationMs <= 100) return "le_100ms";
  if (durationMs <= 250) return "le_250ms";
  if (durationMs <= 1_000) return "le_1000ms";
  return "gt_1000ms";
}

@Injectable()
export class PlatformSecurityMiddleware implements NestMiddleware {
  private readonly clientKeySecret = randomBytes(32);
  private readonly rates = new Map<string, RateEntry>();

  constructor(
    @Inject(OperationalMetricsService)
    private readonly metrics: OperationalMetricsService
  ) {}

  use(request: RequestLike, response: ResponseLike, next: () => void) {
    const startedAt = performance.now();
    const path = request.originalUrl ?? request.url;
    const category = categoryFor(path);
    const requestId = randomUUID();

    this.setSecurityHeaders(response, category, requestId);

    if (
      process.env.PILOT_EMERGENCY_WRITE_FREEZE === "true" &&
      unsafeMethods.has(request.method)
    ) {
      response.setHeader("Cache-Control", "no-store");
      response.setHeader("Retry-After", "300");
      response.setHeader("X-Pilot-Write-Mode", "frozen");
      response.status(503).json({
        error: {
          code: "PILOT_WRITES_FROZEN",
          message:
            "Pilot state changes are temporarily unavailable. Public research and tenant resources remain available."
        }
      });
      return;
    }

    const origin = firstHeader(request.headers.origin);
    const fetchSite = firstHeader(request.headers["sec-fetch-site"]);
    const allowedOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";
    if (
      unsafeMethods.has(request.method) &&
      ((origin !== undefined && origin !== allowedOrigin) ||
        (origin === undefined && fetchSite === "cross-site"))
    ) {
      this.metrics.recordAbuseBlock("cross_site_write");
      response.status(403).json({
        error: {
          code: "CROSS_SITE_WRITE_BLOCKED",
          message: "Cross-site state-changing requests are not allowed."
        }
      });
      return;
    }

    const limit = rateLimitFor(request.method, category);
    const now = Date.now();
    if (this.rates.size > 10_000) {
      for (const [key, value] of this.rates) {
        if (value.resetAt <= now) this.rates.delete(key);
      }
    }
    const address =
      request.ip ?? request.socket?.remoteAddress ?? "unavailable-client";
    const clientKey = createHmac("sha256", this.clientKeySecret)
      .update(`${category}:${address}`)
      .digest("base64url");
    const existing = this.rates.get(clientKey);
    const entry =
      existing === undefined || existing.resetAt <= now
        ? { count: 0, resetAt: now + rateWindowMs }
        : existing;
    entry.count += 1;
    this.rates.set(clientKey, entry);
    response.setHeader("RateLimit-Limit", String(limit));
    response.setHeader(
      "RateLimit-Remaining",
      String(Math.max(0, limit - entry.count))
    );
    response.setHeader(
      "RateLimit-Reset",
      String(Math.ceil(entry.resetAt / 1_000))
    );
    if (entry.count > limit) {
      this.metrics.recordAbuseBlock(category);
      response.setHeader(
        "Retry-After",
        String(Math.ceil((entry.resetAt - now) / 1_000))
      );
      response.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests. Retry after the indicated delay."
        }
      });
      return;
    }

    response.on("finish", () => {
      const durationMs = performance.now() - startedAt;
      this.metrics.recordRequest(category, response.statusCode, durationMs);
      const event = analyticsEvent(request.method, path);
      if (event !== null && response.statusCode < 400)
        this.metrics.recordAnalytics(event);
      if (
        process.env.OPERATIONAL_LOGS_ENABLED === "true" ||
        response.statusCode >= 500
      ) {
        process.stdout.write(
          `${JSON.stringify({
            category,
            duration: durationBucket(durationMs),
            event: "http_request",
            method: request.method,
            requestId,
            status: response.statusCode
          })}\n`
        );
      }
    });
    next();
  }

  private setSecurityHeaders(
    response: ResponseLike,
    category: string,
    requestId: string
  ) {
    response.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    );
    response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    response.setHeader("Cross-Origin-Resource-Policy", "same-site");
    response.setHeader(
      "Permissions-Policy",
      "camera=(), geolocation=(), microphone=()"
    );
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("X-Request-Id", requestId);
    if (
      [
        "account",
        "admin",
        "auth",
        "corrections",
        "internal",
        "report-shares",
        "reviews",
        "saved-properties",
        "shared-reports",
        "verifications"
      ].includes(category)
    ) {
      response.setHeader("Cache-Control", "no-store");
    }
    if (process.env.NODE_ENV === "production") {
      response.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains"
      );
    }
  }
}
