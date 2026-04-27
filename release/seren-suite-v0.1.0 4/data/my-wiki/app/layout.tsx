import "./globals.css";
import type { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Wiki Kit Control Plane",
  description: "Operate a CLAUDE.md-driven wiki with Codex-backed ingestion, query, and lint jobs."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
