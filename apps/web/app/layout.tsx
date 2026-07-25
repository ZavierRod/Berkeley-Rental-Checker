import type { Metadata } from "next";
import Link from "next/link";
import React from "react";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ),
  title: "Berkeley Rental Check — Invite-only Pilot",
  description:
    "An invite-only Berkeley rental research pilot with explicit source scope and missing-data labels.",
  openGraph: {
    title: "Berkeley Rental Check — Invite-only Pilot",
    description:
      "A limited rental due-diligence pilot with transparent evidence labels.",
    images: [
      {
        alt: "Abstract fictional rental research documents on a paper map",
        height: 660,
        url: "/fictional-demo-social.jpg",
        width: 1200
      }
    ],
    type: "website"
  },
  robots: {
    follow: false,
    index: false
  }
};

export default function RootLayout({
  children
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <div id="main-content" tabIndex={-1}>
          {children}
        </div>
        <footer className="site-footer">
          <p>
            Independent invite-only pilot. Includes clearly labeled fictional
            demos and limited City-sourced facts. Not affiliated with or
            endorsed by UC Berkeley.
          </p>
          <nav aria-label="Legal and trust">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/disclaimer">Disclaimer</Link>
            <Link href="/review-policy">Review policy</Link>
            <Link href="/corrections">Corrections</Link>
            <Link href="/methodology/evidence-summary">Methodology</Link>
          </nav>
        </footer>
      </body>
    </html>
  );
}
