/**
 * @anneal/api — the authoritative long-running Node service (TRD 4.3).
 *
 * This is the ONLY tier that holds a database credential. apps/web is a
 * Backend-for-Frontend and must never be given one. Every request passes the
 * ten ordered layers in TRD 4.2; no layer may be skipped, and no layer may
 * assume a previous one ran.
 *
 * NOT deployed to Vercel or Cloudflare Pages. See .claude/docs/deploy.md.
 * Nothing is implemented yet.
 */
export {};
