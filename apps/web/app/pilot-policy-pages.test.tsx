import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import DisclaimerPage from "./disclaimer/page";
import PrivacyPage from "./privacy/page";
import ReviewPolicyPage from "./review-policy/page";
import TermsPage from "./terms/page";

describe("pilot policy drafts", () => {
  it("keeps the pilot free and discloses independence and review status", () => {
    const html = renderToStaticMarkup(<TermsPage />);

    expect(html).toContain("Not yet approved for public launch");
    expect(html).toContain("not operated, sponsored, or endorsed");
    expect(html).toContain("Free-only pilot");
    expect(html).toContain(
      "Public evidence, corrections, and tenant resources"
    );
    expect(html).not.toContain("Buy now");
    expect(html).not.toContain("Checkout");
  });

  it("states sensitive-data, analytics, retention, and production limits", () => {
    const html = renderToStaticMarkup(<PrivacyPage />);

    expect(html).toContain("Public and private boundaries");
    expect(html).toContain("exclude address/search text");
    expect(html).toContain("Correction evidence has a 30-day ceiling");
    expect(html).toContain("Real evidence collection must remain disabled");
  });

  it("avoids safety/legal guarantees and explains verification limits", () => {
    const html = renderToStaticMarkup(<DisclaimerPage />);

    expect(html).toContain("does not provide legal");
    expect(html).toContain("does not independently verify each");
    expect(html).toContain("never means that no issue exists");
    expect(html).toContain("not affiliated with or endorsed by UC Berkeley");
  });

  it("documents review eligibility, serious-claim review, and privacy", () => {
    const html = renderToStaticMarkup(<ReviewPolicyPage />);

    expect(html).toContain("accepted private tenancy verification");
    expect(html).toContain("Serious allegations require senior review");
    expect(html).toContain("cannot change a moderation result");
    expect(html).toContain("Retaliation");
  });
});
