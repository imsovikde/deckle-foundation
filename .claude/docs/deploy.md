# Deployment — Vercel and Cloudflare, simultaneously

`apps/web` builds and runs on **both** platforms from the same source. They are independent deployments of the same commit, not a fallback pair.

`apps/api` and `apps/worker` deploy to **neither**. They need a long-running Node runtime with a database credential (TRD §4.3) — Fly.io, Railway, Render, or a container host.

## What lives where

| File | Platform | Purpose |
|---|---|---|
| `/vercel.json` | Vercel | Framework, monorepo build command, security + cache headers |
| `apps/web/wrangler.jsonc` | Cloudflare | Worker name, `nodejs_compat`, assets binding, self-reference service, image binding |
| `apps/web/open-next.config.ts` | Cloudflare | OpenNext adapter config (incremental cache override) |
| `apps/web/public/_headers` | Cloudflare | Static-asset + security headers — the `vercel.json` equivalent |
| `apps/web/.dev.vars.example` | Cloudflare local | Template for `.dev.vars` (gitignored) |

**Parity rule:** `vercel.json` headers and `public/_headers` must express the same security posture. Change one, change the other in the same commit. `scripts/` does not yet check this — do it by hand.

## Vercel

Project settings:

- **Root Directory:** repository root (not `apps/web`) — the build command filters by workspace.
- **Framework preset:** Next.js
- **Install:** `pnpm install --frozen-lockfile`
- **Build:** `pnpm turbo run build --filter=@anneal/web...`
- **Output:** `apps/web/.next`
- **Node:** 22.x

Environment variables — the web tier is a BFF only. Set `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_APP_ENV`, `SESSION_COOKIE_SECRET`, `DEPLOY_TARGET=vercel`. **Never set `DATABASE_URL` here.** Preview deployments must point at the staging API; production Postgres has to be unreachable from the web tier by design.

```bash
vercel link
vercel env pull .env.local
vercel deploy          # preview
vercel deploy --prod
```

## Cloudflare Workers (OpenNext)

Uses `@opennextjs/cloudflare` — **not** the deprecated `@cloudflare/next-on-pages`. It takes the standard `next build` output in standalone mode and runs it in `workerd` via the Node.js compatibility layer.

```bash
cp apps/web/.dev.vars.example apps/web/.dev.vars
pnpm cf:preview        # build + run locally in the real Workers runtime
pnpm cf:deploy         # build + deploy
pnpm --filter @anneal/web run cf:typegen   # regenerate cloudflare-env.d.ts
```

Or connect the GitHub repo in the Cloudflare dashboard for build-on-push.

Set `DEPLOY_TARGET=cloudflare` in the Worker environment. `next.config.ts` reads it to switch on `output: "standalone"`, which OpenNext requires and Vercel does not want.

### Cloudflare constraints that will bite

- **Never add `export const runtime = "edge"`.** The Next.js edge runtime is not supported by the adapter. Node runtime only.
- `compatibility_date` must be **2025-04-01 or later** (currently `2026-07-01`) — that is when `process.env` population became default. `nodejs_compat` is mandatory.
- `.open-next/` is build output and is gitignored.
- Incremental cache is on the default override. To enable Next.js caching, create an R2 bucket, uncomment the `NEXT_INC_CACHE_R2_BUCKET` binding in `wrangler.jsonc`, and switch `open-next.config.ts` to `r2IncrementalCache`.
- `WORKER_SELF_REFERENCE.service` must match the worker `name`. Rename one, rename both.
- Check the Workers bundle-size limit before adding heavy dependencies to `apps/web`.

## Adding a dependency to `apps/web`

Ask: does it run in `workerd`? Anything reaching for Node-native modules, native addons, or long-lived sockets will build on Vercel and fail on Cloudflare. Run `pnpm cf:preview` before merging — it exercises the real runtime, `next dev` does not.

## Deployment checklist

- [ ] `pnpm verify` passes
- [ ] `pnpm cf:preview` boots and `/api/health` returns `target: "cloudflare"`
- [ ] Vercel preview boots and `/api/health` returns `target: "vercel"`
- [ ] `vercel.json` and `public/_headers` still agree
- [ ] No new `NEXT_PUBLIC_*` variable carries a secret
- [ ] No database credential reachable from `apps/web` on either platform
