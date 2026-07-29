import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Anneal",
  description: "A zero-friction personal operating system for habits, tasks, and study retention.",
  robots: { index: false, follow: false },
};

// PRD G7 / §16 — mobile is the primary target. 320px is the reference viewport.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
