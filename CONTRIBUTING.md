# Contributing to Anneal

Private repository. Contributions are limited to the owner and invited collaborators.

## Setup

```bash
corepack enable          # pnpm 11
pnpm install
cp .env.example .env.local
cp apps/web/.dev.vars.example apps/web/.dev.vars
pnpm dev
```

Requires Node 22 (`.nvmrc`) and pnpm 11.

## Read before you write code

1. [`CLAUDE.md`](CLAUDE.md) — the twelve non-negotiable rules, in one page.
2. The specific [`PRD_Anneal.md`](PRD_Anneal.md) / [`TRD_Anneal.md`](TRD_Anneal.md) sections your change touches. These are large — grep for the section, then read that range. Do not read either end to end.
3. Whichever of [`.claude/docs/`](.claude/docs/) applies: `architecture.md`, `security-rules.md`, `product-rules.md`, `deploy.md`, `conventions.md`.

**Cite rule IDs** (`ZF-3`, `AR-02`, `FE-09`, `DM-05`) in code comments and commit bodies. That is what makes the reasoning survive past the day it was written.

## The rules most easily broken by accident

- **Zero friction outranks everything.** If a change adds an interaction to a primary flow, justify it or don't ship it. If a PRD requirement genuinely fights zero friction, **stop and raise it** — never resolve it silently in favour of the heavier option.
- **Mobile is the reference implementation.** Design at 320px and expand. Nothing hidden, disabled, or degraded on any viewport. No hover-only affordance.
- **Derived, never stored.** Streaks, adherence, "overdue", and retention are computed from the event log. If you are adding a `currentStreak` column, stop.
- **`packages/domain` stays pure.** No platform APIs, no ambient `Date.now()` or `Math.random()`. Inject a `Clock` and an `IdSource`. This is what keeps the React Native port possible.
- **The API is the only data path.** No business rule or authorization check may exist solely in `apps/web` — a future mobile client would have to reimplement it and would get it wrong.

## Verification gate

```bash
pnpm verify
```

Runs, in order: `CLAUDE.md`/`AGENTS.md` sync → domain boundary → native-dialog ban → format → lint → typecheck → test → build.

**Never weaken a rule to make a check pass.** If a rule genuinely blocks a legitimate change, raise it instead.

If you edit `CLAUDE.md`, run `cp CLAUDE.md AGENTS.md` in the same commit — CI fails on drift.

## Commits

**Every commit is signed and must show Verified.**

```bash
git config --global commit.gpgsign true
git commit -S -m "feat(domain): add FSRS stability update"
```

Conventional Commits. Types: `feat` `fix` `docs` `style` `refactor` `perf` `test` `build` `ci` `chore` `revert`. Scopes: `domain` `contracts` `policy` `sdk` `web` `api` `worker` `deploy` `repo` `docs` `ci`.

Subject in imperative mood, lowercase, no trailing period, ≤ 72 characters. Body explains **why**, not what.

**No AI attribution anywhere** — no `Co-Authored-By: Claude` trailer, no "Generated with Claude Code" line, not in the subject, body, or trailers.

## Branches and pull requests

`main` is protected and always deployable. Branch as `feat/<slug>`, `fix/<slug>`, `chore/<slug>`.

One logical change per PR — if the title needs "and", split it. `pnpm verify` must pass locally before opening. Fill in the template honestly, especially the deploy-parity and mobile-first sections.

If your change touches **authorization, sharing, import/export, username search, or the chart query endpoint**, say so explicitly. Those get closer review.

## Deploy parity

`apps/web` ships to Vercel **and** Cloudflare Workers from the same source. Before merging anything that touches `apps/web` or its dependencies:

```bash
pnpm cf:preview     # runs in the real Workers runtime — next dev does not
```

- Never add `export const runtime = "edge"` — unsupported by the Cloudflare adapter.
- New dependencies must run in `workerd`. Native addons and long-lived sockets will build on Vercel and fail on Cloudflare.
- `vercel.json` and `apps/web/public/_headers` must express the same security posture. Change one, change the other in the same commit.

## Tests

Vitest. `packages/domain` gets the highest coverage — it is pure and deterministic, so inject a fixed `Clock` and a seeded `IdSource` and assert exact values.

Name tests after the rule they defend: `it("does not break a streak on a graced miss (PRD 5.8)")`. Anything touching authorization needs a test proving the **denial** path, not just the allow path.

## Security

Never open a public issue for a vulnerability — see [`SECURITY.md`](SECURITY.md). Never commit `.env`, `.dev.vars`, tokens, or keys. No secret may ever carry a `NEXT_PUBLIC_` prefix.
