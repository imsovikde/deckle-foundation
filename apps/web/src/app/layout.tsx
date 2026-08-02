import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import Script from "next/script";
import { themeColorMeta } from "@anneal/design";
import { SoundProvider, ThemeProvider } from "@/components/providers";
import { TactileLayer } from "@/components/TactileLayer";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: {
    default: BRAND.name,
    template: `%s — ${BRAND.name}`,
  },
  description: BRAND.metaDescription,
  applicationName: BRAND.nameTitle,
};

export const viewport: Viewport = {
  // These sit in the document head, before any stylesheet resolves, so they are
  // literals from @anneal/design rather than var() references.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: themeColorMeta.light },
    { media: "(prefers-color-scheme: dark)", color: themeColorMeta.dark },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${fraunces.variable}`}>
      <head>
        {/* Blocking theme-init: sets the dark class before first paint, no flash.
            Loaded from a static file (not dangerouslySetInnerHTML — TRD FE-03). */}
        <Script src="/theme-init.js" strategy="beforeInteractive" />
      </head>
      <body className="min-h-dvh antialiased">
        <ThemeProvider>
          <SoundProvider>
            <TactileLayer />
            {children}
          </SoundProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
