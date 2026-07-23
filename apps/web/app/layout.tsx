import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ),
  title: "Berkeley Rental Check — Fictional Demo",
  description:
    "A conspicuously fictional prototype for checking rental information before signing.",
  openGraph: {
    title: "Berkeley Rental Check — Fictional Demo",
    description:
      "A fictional rental due-diligence report prototype with transparent evidence labels.",
    images: [
      {
        alt: "Abstract fictional rental research documents on a paper map",
        height: 660,
        url: "/fictional-demo-social.jpg",
        width: 1200
      }
    ],
    type: "website"
  }
};

export default function RootLayout({
  children
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
