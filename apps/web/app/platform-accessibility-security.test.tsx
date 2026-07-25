import React from "react";
import { describe, expect, it } from "vitest";

import nextConfig from "../next.config";
import RootLayout, { metadata } from "./layout";

describe("platform accessibility and browser security", () => {
  it("provides language, a keyboard skip target, and no-index pilot metadata", () => {
    const content = (
      <main>
        <h1>Pilot content</h1>
      </main>
    );
    const root = RootLayout({
      children: content
    }) as React.ReactElement<{
      children: React.ReactElement<{
        children: [
          React.ReactElement<{ className: string; href: string }>,
          React.ReactElement<{
            children: React.ReactNode;
            id: string;
            tabIndex: number;
          }>,
          React.ReactElement<{
            children: React.ReactNode;
            className: string;
          }>
        ];
      }>;
      lang: string;
    }>;
    const [skipLink, mainTarget, footer] = root.props.children.props.children;

    expect(root.props.lang).toBe("en");
    expect(skipLink.type).toBe("a");
    expect(skipLink.props).toMatchObject({
      className: "skip-link",
      href: "#main-content"
    });
    expect(mainTarget.props).toMatchObject({
      id: "main-content",
      tabIndex: -1
    });
    expect(mainTarget.props.children).toEqual(content);
    expect(footer.type).toBe("footer");
    expect(footer.props.className).toBe("site-footer");
    expect(metadata.robots).toEqual({ follow: false, index: false });
  });

  it("sets CSP, clickjacking, MIME, referrer, permission, and transport headers", async () => {
    const rules = await nextConfig.headers?.();
    const headers = Object.fromEntries(
      (rules?.[0]?.headers ?? []).map(({ key, value }) => [key, value])
    );
    expect(headers["Content-Security-Policy"]).toContain(
      "frame-ancestors 'none'"
    );
    expect(headers).toMatchObject({
      "Cross-Origin-Opener-Policy": "same-origin",
      "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY"
    });
  });
});
