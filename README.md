<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/logo-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/brand/logo-light.svg">
  <img alt="Anneal" src="assets/brand/logo-light.svg" width="420">
</picture>

**A zero-friction personal operating system for doing, finishing, and remembering.**

Habits, tasks, and study retention — one account, one event log, one chart engine, and consented 1:1 accountability.

[![CI](https://github.com/imsovikde/Anneal/actions/workflows/ci.yml/badge.svg)](https://github.com/imsovikde/Anneal/actions/workflows/ci.yml)
[![CodeQL](https://github.com/imsovikde/Anneal/actions/workflows/codeql.yml/badge.svg)](https://github.com/imsovikde/Anneal/actions/workflows/codeql.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6)
![Node](https://img.shields.io/badge/Node-22-5FA04E)
![Deploys](https://img.shields.io/badge/deploys-Vercel%20%2B%20Cloudflare-black)
![License](https://img.shields.io/badge/license-proprietary-lightgrey)
![Status](https://img.shields.io/badge/status-scaffold-orange)

[**Product spec**](PRD_Anneal.md) · [**Security spec**](TRD_Anneal.md) · [**Architecture**](.claude/docs/architecture.md) · [**Deploy runbook**](.claude/docs/deploy.md) · [**Contributing**](docs/CONTRIBUTING.md) · [**Security policy**](SECURITY.md) · [**Design system**](docs/design-system/README.md)

</div>

> [!NOTE]
> **Status: infrastructure scaffold.** The monorepo, agent instructions, verification gate, and both deployment targets are wired up. **No product feature code is written yet** — every module below describes intended behaviour governed by the specs, not shipped functionality.

---

<details>
<summary><strong>Contents</strong></summary>

- [What it is](#what-it-is)
- [The governing principle](#the-governing-principle)
- [Architecture](#architecture)
- [Non-negotiables](#non-negotiables)
- [What actually exists today](#what-actually-exists-today)
- [Quick start](#quick-start)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Security posture](#security-posture)
- [Brand](#brand)
- [License](#license)

</details>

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

## Architecture

TypeScript 5.9 · Node 22 · pnpm workspaces + Turborepo · Next.js 16 (App Router) + React 19 · PostgreSQL 15+ · Redis · Zod · Vitest

The most important edge below is `apps/web → apps/api`. **The web tier never holds a database credential** — it is a Backend-for-Frontend that reaches data only through a typed SDK call to the authoritative tier. Note that no arrow crosses from the edge tier directly to PostgreSQL; that absence is the design.

```mermaid
flowchart LR
  subgraph edge["Edge tier — deploys to Vercel AND Cloudflare Workers"]
    web["apps/web<br/><i>Next.js BFF</i><br/>no DB credential"]
  end

  subgraph node["Authoritative tier — long-running Node"]
    api["apps/api<br/><i>every rule re-enforced here</i>"]
    worker["apps/worker<br/><i>background jobs</i>"]
  end

  subgraph data["Data"]
    pg[("PostgreSQL — append-only log")]
    redis[("Redis")]
  end

  web -.->|"typed SDK · HTTPS only"| api
  api --> pg
  api --> redis
  worker --> pg

  shared["packages/domain · contracts · policy · sdk<br/><i>shared, pure, portable</i>"]
  shared -.-> web
  shared -.-> api
  shared -.-> worker
```

Workspace layout, and the one-line contract each package is held to:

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

## Non-negotiables

Twelve rules are treated as defects when violated, not trade-offs to be weighed. The ones with teeth:

| Rule | Why it exists | Enforced by |
|---|---|---|
| **The log is append-only** | Corrections write a new row with `supersedesId`; deletions tombstone. Streaks, adherence, and retention are *derived, never stored* — so a bug in a metric is never a bug in your history. | Schema + repository layer |
| **No client-side authorization** | The frontend may hide things for usability. It may never be the thing preventing access. | Re-enforced in `apps/api` |
| **`packages/domain` stays pure** | No `window`, `fetch`, `fs`, React, or ambient `Date.now()`. Time and randomness are injected, so logic is testable and portable to mobile unchanged. | [`check-domain-boundary.mjs`](scripts/check-domain-boundary.mjs) |
| **No native browser dialogs** | `alert`/`confirm`/`prompt` block the main thread and cannot be styled, translated, or made accessible. Also bans `dangerouslySetInnerHTML`. | [`check-no-native-dialogs.mjs`](scripts/check-no-native-dialogs.mjs) + ESLint |
| **Nothing is shared by default** | Accepting a partnership shares *zero* data until an explicit, scoped grant. | Policy layer + API |
| **UUID v7, client-generated** | Enables offline-first writes. Unguessability is never treated as access control. | Contracts |

The full list, with rationale, is in [`CLAUDE.md`](CLAUDE.md); the security half is governed by [`TRD_Anneal.md`](TRD_Anneal.md).

## What actually exists today

Honest scoreboard — this repository is scaffold, and the table says so.

| Area | State |
|---|---|
| Monorepo, workspaces, Turborepo pipeline | ✅ Working |
| Verification gate (`pnpm verify`) | ✅ Passing locally — guards, format, lint, typecheck, test, build |
| Structural guards (domain purity, no native dialogs, agent-doc sync) | ✅ Written and passing; wired into CI |
| Vercel build target | ✅ Builds from source |
| Cloudflare Workers build target | 🟡 Configured — see the Windows caveat under [Deployment](#deployment) |
| React Native target for `packages/domain` | ✅ Compiles and tests |
| Product specs (PRD + TRD) | ✅ Written and governing |
| Brand identity | ✅ Hand-authored SVG, adaptive light/dark |
| Habits / Tasks / Study modules | ⬜ Not started |
| Visualization engine | ⬜ Not started |
| Accountability partnerships | ⬜ Not started |
| Database schema, auth, API surface | ⬜ Not started |

> [!WARNING]
> Because no product code exists yet, `packages/*` currently export placeholder surfaces. Treat every module description above as *specified intent*, not shipped behaviour.

## Quick start

**Prerequisites:** Node `>=22.11` and pnpm `>=11`. The exact pnpm version is pinned in `package.json` via `packageManager`, so `corepack` will fetch the right one for you.

```bash
corepack enable
pnpm install
pnpm dev
```

Run the full gate before every commit. CI runs this same chain, plus a build of each deploy target:

```bash
pnpm verify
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

> [!IMPORTANT]
> **`cf:build` does not run on native Windows.** The OpenNext adapter copies a pnpm `node_modules` tree containing directory symlinks, and Windows refuses to traverse them — `lstat` succeeds while `stat` fails with `EPERM`, so esbuild reports `Cannot read directory … Access is denied`. This is a platform limitation, not a repo defect, and it is unrelated to OneDrive (it reproduces outside it). Build the Cloudflare target from **WSL, macOS, Linux, or CI**. The Vercel target (`pnpm build`) works fine on Windows.

## Documentation

| Document | Contents |
|---|---|
| [`PRD_Anneal.md`](PRD_Anneal.md) | Product requirements — vision, modules, business logic, edge cases, metrics |
| [`TRD_Anneal.md`](TRD_Anneal.md) | Technical & security requirements. **Governs on any security-relevant conflict.** |
| [`CLAUDE.md`](CLAUDE.md) / [`AGENTS.md`](AGENTS.md) | Always-loaded agent brief. Kept deliberately lean. |
| [`.claude/docs/`](.claude/docs/) | Architecture, security rules, product rules, deploy, conventions, memory protocol |
| [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) | Workflow, signed commits, verification gate |
| [`SECURITY.md`](SECURITY.md) | Vulnerability reporting and the security model |
| [`docs/design-system/`](docs/design-system/README.md) | Design Requirements Document — tokens, motion, UI/UX, charts, platform parity |

## Security posture

Data classification treats free text as `SENSITIVE` by default — users store health-adjacent content whether or not you ask for it. The design assumes some attackers are authenticated users of the system, so every control must hold against a logged-in adversary.

Deny by default, fail closed, no client-side authorization, no raw database access from route handlers, no unbounded queries, and no user-supplied identifier is ever trusted. Cross-tenant references are made **structurally impossible at the database level** by composite foreign keys, not merely checked in application code.

Details in [`TRD_Anneal.md`](TRD_Anneal.md) and [`.claude/docs/security-rules.md`](.claude/docs/security-rules.md).

## Brand

<img src="assets/brand/mark.svg" width="72" align="right" alt="">

The mark is three ascending bars smoothing into a single trend line, with a node marking "today" at the peak — read it either way: a small chart, since visualization is one of the two things that differentiate this product, or a tempering curve, since **anneal** is the metallurgical process of heating and slowly cooling a material until repeated cycles remove its internal stress and leave it stronger. Both readings are the point.

Original artwork, hand-authored as SVG, no external asset or font dependency. The logo renders adaptively — GitHub's `<picture>` element swaps `logo-light.svg` for `logo-dark.svg` based on the viewer's OS/browser colour scheme, since CSS custom properties don't cross the document boundary when an SVG is loaded as a standalone image. Each file hardcodes colours matched to GitHub's own Primer palette instead, so the wordmark sits flush with GitHub's chrome in either mode.

| Asset | File | Use |
|---|---|---|
| Full lockup, light | [`assets/brand/logo-light.svg`](assets/brand/logo-light.svg) | Light backgrounds, print |
| Full lockup, dark | [`assets/brand/logo-dark.svg`](assets/brand/logo-dark.svg) | Dark backgrounds, dark-mode READMEs |
| Mark only | [`assets/brand/mark.svg`](assets/brand/mark.svg) | Favicon, avatar, square placements |

| Role | Light | Dark |
|---|---|---|
| Gradient start (heat) | `#EA580C` | `#FB923C` |
| Gradient mid (temper) | `#F59E0B` | `#FBBF24` |
| Gradient end (cool/set) | `#0D9488` | `#2DD4BF` |
| Wordmark | `#1F2328` | `#F0F6FC` |
| Tagline | `#59636E` | `#9198A1` |
| Baseline | `#D0D7DE` | `#30363D` |

Usage: keep clear space of at least the mark's own bar-width on every side; never recolour, skew, or add effects to the gradient; never place the light lockup on a dark surface or vice versa — use the matching variant instead. Wordless placements (icon-only) should use `mark.svg`.

## License

Proprietary — all rights reserved. See [`LICENSE`](LICENSE).
