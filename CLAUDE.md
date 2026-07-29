# Anneal

Zero-friction personal operating system: **habits + tasks + study retention**, one account, one event log, one chart engine, plus 1:1 accountability partnerships.

Governing documents: `PRD_Anneal.md` (product), `TRD_Anneal.md` (security/technical).
**Where they disagree on anything security-relevant, the TRD wins.**

> This file is loaded into context on every turn. Keep it under ~250 lines.
> Depth lives in `.claude/docs/` — read those files only when the task needs them.
> `AGENTS.md` is a byte-identical copy. Edit this file, then `cp CLAUDE.md AGENTS.md`.

## Commands

```bash
pnpm install                # bootstrap (pnpm 11, Node 22)
pnpm dev                    # all apps
pnpm build                  # turbo build, dependency-ordered
pnpm lint                   # eslint, zero warnings tolerated
pnpm typecheck              # tsc --noEmit everywhere
pnpm test                   # vitest
pnpm verify                 # everything above + structural guards. Run before every commit.
pnpm cf:preview             # build + run apps/web in the real Workers runtime
pnpm cf:deploy              # deploy apps/web to Cloudflare Workers
```

## Stack

TypeScript 5.9 · Node 22 · pnpm workspaces + Turborepo · Next.js 16 (App Router) + React 19 · PostgreSQL 15+ · Redis · Zod · Vitest.

## Layout

```
packages/domain      Pure logic: streaks, occurrence state, recurrence, FSRS, metrics, validation.
                     ZERO I/O. No DOM, no Node built-ins, no React. Time + randomness INJECTED.
                     Builds for the React Native target in CI from day one.
packages/contracts   Zod schemas for every request/response. One source of truth for both sides.
packages/policy      Sharing/authorization policy. Shipped to clients for UX prediction ONLY.
packages/sdk         Typed API client. Web today, mobile later, unchanged.
apps/web             Next.js. Deploys to BOTH Vercel and Cloudflare Workers. BFF only — NO DB credential.
apps/api             Authoritative long-running Node service. The only tier holding DB credentials.
apps/worker          Background jobs. Own credentials, narrower grants.
```

## Non-negotiable rules

Violating any of these is a defect, not a trade-off.

1. **Zero friction outranks everything** (PRD §1.3). One-tap primary log, two-tap secondary, never block on optional input, never confirm a reversible action, never lose in-progress work, every feature within three interactions. If a requirement fights this, escalate — never silently pick the heavier option.
2. **Mobile is the reference implementation.** Design at 320px, expand to 2560px+. No feature hidden, disabled, or degraded on any viewport. No hover-only affordance. Must work with an on-screen keyboard open at 320px.
3. **The log is sacred.** Append-only. Corrections write a new row with `supersedesId`; deletions tombstone. Streaks, adherence, "overdue", and retention are **derived, never stored**.
4. **No client-side authorization.** The frontend may hide things for usability; it may never be what prevents access. Every rule is re-enforced server-side in `apps/api`.
5. **No raw DB access from route handlers.** Everything flows through repositories that require an `ActorContext`. Every query against a user-owned table carries `ownerId` in its predicate.
6. **Deny by default, fail closed.** Routes, permissions, fields, CORS, CSP, egress, and DB grants all start closed. If authz, sessions, or policy are unavailable, the request fails — it never proceeds on a default-allow path.
7. **`packages/domain` stays pure.** No `window`, `document`, `process`, `Buffer`, `fetch`, `fs`, React, or ambient `Date.now()`/`Math.random()`. Enforced by `scripts/check-domain-boundary.mjs`.
8. **No native browser dialogs.** `alert`/`confirm`/`prompt` banned everywhere. Also `dangerouslySetInnerHTML`. Enforced in CI.
9. **UUID v7, client-generated**, for every entity and event. Unguessability is never treated as access control.
10. **UTC ISO-8601 + captured IANA zone.** `attributedDay` is frozen at write. Client-supplied times never drive a security decision.
11. **The web tier holds no secret** beyond the requesting user's own scope. No DB URL, no object-storage write key, no email-provider key in `apps/web`. Every `NEXT_PUBLIC_*` value is public by definition.
12. **Nothing is shared by default.** Accepting a partnership shares zero data until an explicit grant. Partner data is never persisted offline.

Detail: `.claude/docs/product-rules.md`, `.claude/docs/security-rules.md`, `.claude/docs/architecture.md`.

## Deployment — both targets, always

`apps/web` must build and run on **Vercel** and **Cloudflare Workers** from the same source.

- Vercel: `vercel.json` at the repo root.
- Cloudflare: `apps/web/wrangler.jsonc` + `open-next.config.ts` via `@opennextjs/cloudflare`.
- `apps/api` and `apps/worker` are **not** deployable to either — they need a long-running Node runtime (TRD §4.3).
- Never add `export const runtime = "edge"` — unsupported by the Cloudflare adapter.
- Security headers must stay identical across both: `vercel.json` and `apps/web/public/_headers`. Change one, change the other.

Detail: `.claude/docs/deploy.md`.

## Second Brain memory protocol

The Second Brain MCP is this project's long-term memory. It is **not** token-constrained — memory notes should be full, specific, and detailed, unlike this file.

**Writing — always, automatically, without asking.** After any decision, task, commit, architectural choice, resolved conflict, preference, or piece of context the user gives, save it. Write generously: what was decided, why, what was rejected, what it affects, file paths, dates. Tag every note `anneal` plus a topic tag (`anneal-git`, `anneal-architecture`, `anneal-security`, `anneal-product`, `anneal-deploy`, `anneal-decision`).

**Never leave a note stale or empty.** When something changes, `recall` the existing note and `update` or `append` to it. Do not create a second note that contradicts the first. Superseded decisions get linked with `supersedes`.

**Reading — never automatic.** Do **not** call `recall` at the start of a conversation or between turns. Read memory only when Rohit explicitly asks ("check memory", "what do you know about…", "recall…"). One narrow exception: **before any git commit or GitHub operation, recall the `anneal-git` notes** to apply the established commit conventions.

**Deleting — forbidden without permission.** Never call `forget`. If a note looks obsolete, say so, explain why, and wait for an explicit yes.

Detail: `.claude/docs/memory-protocol.md`.

## Git & GitHub

Repository: **private**, GitHub CLI (`gh`) is installed and authenticated on Rohit's machine.

- **Every commit is signed and shows Verified.** `git commit -S`. Never commit unsigned.
- **Commits are authored by Rohit alone.** Never add a `Co-Authored-By: Claude` trailer. Never add a "Generated with Claude Code" line. No AI attribution of any kind, anywhere in the message.
- Conventional Commits: `feat|fix|docs|chore|refactor|test|build|ci|perf(scope): subject`, imperative mood, no trailing period.
- Run `pnpm verify` before every commit.
- Never commit `.env`, `.dev.vars`, tokens, or real credentials.
- Before changing live GitHub settings (topics, branch protection, secrets, releases), show the exact command and wait for approval.

## Working style

- **Read `PRD_Anneal.md` / `TRD_Anneal.md` before implementing a feature.** Cite the rule ID (`ZF-3`, `AR-02`, `FE-09`, `DM-05`) in code comments and commit bodies so intent survives.
- Prefer editing an existing file over creating a new one. No unrequested README or doc files.
- If a PRD requirement and the zero-friction principle conflict, stop and raise it.
- Do not add product UI or feature code unless asked. This repository is currently infrastructure scaffold only.
