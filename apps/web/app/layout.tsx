import type { Metadata } from "next";
import Link from "next/link";
import React from "react";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "Berkeley Landlord Watchlist — Fictional Preview",
    template: "%s — Berkeley Landlord Watchlist"
  },
  description:
    "A fictional, evidence-first preview of a Berkeley landlord Watchlist and its underlying property research experience.",
  openGraph: {
    title: "Berkeley Landlord Watchlist — Fictional Preview",
    description:
      "See how a transparent Berkeley landlord Watchlist could connect rankings to official property evidence.",
    images: [
      {
        alt: "Fictional Preview — Berkeley Landlord Watchlist, rankings connected to evidence",
        height: 630,
        url: "/watchlist-social.webp",
        width: 1200
      }
    ],
    type: "website"
  },
  robots: {
    follow: false,
    index: false
  },
  twitter: {
    card: "summary_large_image",
    description:
      "See how a transparent Berkeley landlord Watchlist could connect rankings to official property evidence.",
    images: ["/watchlist-social.webp"],
    title: "Berkeley Landlord Watchlist — Fictional Preview"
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
            Independent research prototype. The public Watchlist preview uses
            invented landlords, addresses, findings, and rankings. Not
            affiliated with or endorsed by the City of Berkeley or UC Berkeley.
          </p>
          <nav aria-label="Legal and trust">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/disclaimer">Disclaimer</Link>
            <Link href="/review-policy">Review policy</Link>
            <Link href="/corrections">Corrections</Link>
            <Link href="/methodology/evidence-summary">Methodology</Link>
            <Link href="/methodology/watchlist">Watchlist method</Link>
          </nav>
        </footer>
      </body>
    </html>
  );
}
