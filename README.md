<div align="center">

# Anneal

**A zero-friction personal operating system for doing, finishing, and remembering.**

Habits, tasks, and study retention — one account, one event log, one chart engine, and consented 1:1 accountability.

[![CI](https://github.com/imsovikde/Anneal/actions/workflows/ci.yml/badge.svg)](https://github.com/imsovikde/Anneal/actions/workflows/ci.yml)
[![CodeQL](https://github.com/imsovikde/Anneal/actions/workflows/codeql.yml/badge.svg)](https://github.com/imsovikde/Anneal/actions/workflows/codeql.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6)
![Node](https://img.shields.io/badge/Node-22-5FA04E)
![Deploys](https://img.shields.io/badge/deploys-Vercel%20%2B%20Cloudflare-black)
![Status](https://img.shields.io/badge/status-scaffold-orange)

</div>

> **Status: infrastructure scaffold.** The repository, agent instructions, monorepo, and both deployment targets are set up. No product features are implemented yet.

---

## What it is

Most people split habits, tasks, and revision across three apps with three separate datasets, so they can never ask a question that spans them. Anneal keeps three modules **separate in purpose but unified in substrate**.

| Module | The question it answers | Horizon |
|---|---|---|
| **Habits** | *Am I becoming the kind of person who does this consistently?* | Repeating, indefinite |
| **Tasks** | *What must get done, and did it?* | Discrete, finite |
| **Study** | *Do I actually still know this?* | Scheduled by forgetting, not by calendar |

Two things separate it from the crowded habit-tracker market:

- **A universal visualization engine.** Every data point from any module, from day one, is a first-class queryable metric. Any metric × any compatible chart type. Nothing hardcoded, nothing discarded, nothing summarised away — so the data becomes *more* valuable the longer it accumulates, not less.
- **Granular accountability partnerships.** Not a feed, and not an all-or-nothing profile switch. You choose precisely which habits, which subjects, at what depth, over what date range, are visible to each partner — because sharing a fitness habit should not require sharing a mental-health habit.

Study uses **FSRS** — a fitted memory model with a parameter optimiser, not an interval multiplier — because time-on-page is a poor proxy for recall.

## The governing principle

**Zero friction outranks feature richness, analytical depth, and visual sophistication.**

Logging a habit, completing a task, and rating a recall are each **one interaction** from the Today view. No confirmation, no modal, no navigation. Optional input never blocks. Reversible actions are never confirmed. Every feature area is within three interactions of every other, at every viewport down to 320px.

Mobile is the reference implementation, not a scaled-down desktop. No feature is hidden, disabled, or degraded on any viewport.

## Stack

TypeScript 5.9 · Node 22 · pnpm workspaces + Turborepo · Next.js 16 (App Router) + React 19 · PostgreSQL 15+ · Redis · Zod · Vitest

```
packages/domain      Pure logic — streaks, recurrence, FSRS, metrics. Zero I/O, zero platform APIs.
packages/contracts   Zod schemas for every request/response. One source of truth for both sides.
packages/policy      Sharing/authorization policy. Client-side for UX prediction only.
packages/sdk         Typed API client. Web today, React Native later, unchanged.
apps/web             Next.js. Deploys to Vercel AND Cloudflare Workers. BFF only — no DB credential.
apps/api             Authoritative long-running Node service. The only tier with DB credentials.
apps/worker          Background jobs. Own credentials, narrower grants.
```

`packages/domain` compiles and tests against the React Native target in CI **from day one, before any mobile client exists** — otherwise "mostly portable" quietly stops being portable and nobody notices.

## Quick start

```bash
corepack enable
pnpm install
pnpm dev
```

| Command | Does |
|---|---|
| `pnpm build` | Dependency-ordered build across the workspace |
| `pnpm verify` | Structural guards + format + lint + typecheck + test + build |
| `pnpm cf:preview` | Build and run `apps/web` in the real Cloudflare Workers runtime |
| `pnpm cf:deploy` | Deploy `apps/web` to Cloudflare Workers |

Copy `.env.example` to `.env.local` before running anything that talks to the API.

## Deployment

`apps/web` runs on **Vercel and Cloudflare Workers simultaneously** from the same source — two independent deployments of the same commit, not a fallback pair. `apps/api` and `apps/worker` deploy to neither; they need a long-running Node runtime.

Runbook and the constraints that bite: [`.claude/docs/deploy.md`](.claude/docs/deploy.md).

## Documentation

| Document | Contents |
|---|---|
| [`PRD_Anneal.md`](PRD_Anneal.md) | Product requirements — vision, modules, business logic, edge cases, metrics |
| [`TRD_Anneal.md`](TRD_Anneal.md) | Technical & security requirements. **Governs on any security-relevant conflict.** |
| [`CLAUDE.md`](CLAUDE.md) / [`AGENTS.md`](AGENTS.md) | Always-loaded agent brief. Kept deliberately lean. |
| [`.claude/docs/`](.claude/docs/) | Architecture, security rules, product rules, deploy, conventions, memory protocol |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Workflow, signed commits, verification gate |
| [`SECURITY.md`](SECURITY.md) | Vulnerability reporting and the security model |

## Security posture

Data classification treats free text as `SENSITIVE` by default — users store health-adjacent content whether or not you ask for it. The design assumes some attackers are authenticated users of the system, so every control must hold against a logged-in adversary.

Deny by default, fail closed, no client-side authorization, no raw database access from route handlers, no unbounded queries, and no user-supplied identifier is ever trusted. Cross-tenant references are made **structurally impossible at the database level** by composite foreign keys, not merely checked in application code.

Details in [`TRD_Anneal.md`](TRD_Anneal.md) and [`.claude/docs/security-rules.md`](.claude/docs/security-rules.md).

## License

Proprietary — all rights reserved. See [`LICENSE`](LICENSE).
