import type { NextConfig } from "next";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const workspaceRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
const apiOrigin = (() => {
  try {
    const configured = process.env.NEXT_PUBLIC_API_URL;
    const parsed = new URL(configured ?? "http://localhost:3001");
    if (
      process.env.NODE_ENV === "production" &&
      configured !== undefined &&
      parsed.protocol !== "https:"
    ) {
      throw new Error(
        "NEXT_PUBLIC_API_URL must use HTTPS in a production deployment."
      );
    }
    return parsed.origin;
  } catch {
    if (process.env.NEXT_PUBLIC_API_URL !== undefined) {
      throw new Error("NEXT_PUBLIC_API_URL must be a valid production URL.");
    }
    return "http://localhost:3001";
  }
})();

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  `connect-src 'self' ${apiOrigin}`,
  "font-src 'self' data:",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "img-src 'self' data:",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'"
].join("; ");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=()"
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin"
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains"
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" }
        ],
        source: "/(.*)"
      }
    ];
  },
  outputFileTracingRoot: workspaceRoot,
  turbopack: {
    root: workspaceRoot
  },
  transpilePackages: ["@repo/types", "@repo/ui"]
};

export default nextConfig;
