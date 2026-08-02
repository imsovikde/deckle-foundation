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
  // No `eslint` key: Next 16 removed `next lint` and dropped it from NextConfig.
  // Linting is enforced by the standalone `eslint . --max-warnings=0` script and
  // the CI quality job — never skipped, just no longer coupled to the build.
  typescript: { ignoreBuildErrors: false },
  transpilePackages: [
    "@anneal/domain",
    "@anneal/contracts",
    "@anneal/design",
    "@anneal/policy",
    "@anneal/sdk",
  ],
};

export default nextConfig;

// Gives `next dev` access to local Cloudflare bindings. No-op outside dev
// and on Vercel. See .claude/docs/deploy.md.
initOpenNextCloudflareForDev();
