import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const isCloudflare = process.env.DEPLOY_TARGET === "cloudflare";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // TRD FE-13 — source maps are never published to production.
  productionBrowserSourceMaps: false,
  // Required by @opennextjs/cloudflare; harmless (and unset) on Vercel.
  ...(isCloudflare ? { output: "standalone" as const } : {}),
  typedRoutes: true,
  eslint: { ignoreDuringBuilds: false },
  typescript: { ignoreBuildErrors: false },
  transpilePackages: ["@anneal/domain", "@anneal/contracts", "@anneal/policy", "@anneal/sdk"],
};

export default nextConfig;

// Gives `next dev` access to local Cloudflare bindings. No-op outside dev
// and on Vercel. See .claude/docs/deploy.md.
initOpenNextCloudflareForDev();
