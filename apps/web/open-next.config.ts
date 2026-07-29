import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Incremental cache is intentionally left on the default (in-memory) override
// until an R2 bucket is provisioned. Bind NEXT_INC_CACHE_R2_BUCKET in
// wrangler.jsonc and swap in r2IncrementalCache when that happens.
// https://opennext.js.org/cloudflare/caching
export default defineCloudflareConfig({});
