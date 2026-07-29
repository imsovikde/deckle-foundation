# Conventions

## Commits

**Every commit is signed and must show Verified on GitHub.**

```bash
git commit -S -m "feat(domain): add FSRS stability update"
```

If `commit.gpgsign = true` is set locally, `-S` is implied — set it and forget it:

```bash
git config --global commit.gpgsign true
git config --global tag.gpgsign true
```

**Authorship is Rohit alone.** Never add:

- `Co-Authored-By: Claude <noreply@anthropic.com>`
- `🤖 Generated with Claude Code`
- Any other AI attribution, in the subject, body, or trailer.

`.claude/settings.json` sets `includeCoAuthoredBy: false`. Do not override it.

### Format

Conventional Commits.

```
<type>(<scope>): <subject>

<body — why, not what. Cite PRD/TRD rule IDs.>
```

**Types:** `feat` `fix` `docs` `style` `refactor` `perf` `test` `build` `ci` `chore` `revert`

**Scopes:** `domain` `contracts` `policy` `sdk` `web` `api` `worker` `deploy` `repo` `docs` `ci`

Subject: imperative mood, lowercase, no trailing period, ≤ 72 chars.

Body: explain *why*. Cite the rule the change serves — `ZF-3`, `AR-02`, `FE-09`, `DM-05`. That is what makes the reasoning survive.

```
fix(web): stop persisting partner data to IndexedDB

Cached partner data survives revocation, which defeats the instant-
revocation guarantee (TRD FE-11, AT-9). Partner reads now go straight
to the API and are held in memory only.
```

## Branches

`main` is protected and always deployable.

```
feat/<short-slug>
fix/<short-slug>
chore/<short-slug>
```

## Pull requests

- One logical change. Split anything that needs "and" in the title.
- `pnpm verify` passes locally before opening.
- Body states which PRD/TRD rules the change serves and which it might strain.
- If it touches sharing, authorization, export, or search — say so explicitly in the description; those need closer review.

## Before every commit

```bash
pnpm verify
```

Runs, in order: `CLAUDE.md`/`AGENTS.md` sync · domain boundary · native-dialog ban · format check · lint · typecheck · test · build.

## Naming

- Files: `kebab-case.ts`. React components: `PascalCase.tsx`.
- Types and interfaces: `PascalCase`. No `I` prefix.
- Constants: `SCREAMING_SNAKE_CASE`.
- Booleans read as assertions: `isArchived`, `hasGrant`, `canEdit`.
- Time fields say what they are: `occurredAt` (client-reported), `recordedAt` (server), `attributedDay` (frozen local day). Never a bare `date`.

## TypeScript

- `strict` plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` — both on, both intentional.
- `any` is banned by lint. Use `unknown` and narrow.
- `import type` for type-only imports (`verbatimModuleSyntax` is on).
- Validation lives in `packages/contracts` as Zod schemas, and types are **inferred** from them. Never hand-write a type that duplicates a schema.

## Tests

- Vitest everywhere.
- `packages/domain` is pure and deterministic, so it gets the highest coverage — inject a fixed `Clock` and a seeded `IdSource` and assert exact values.
- Test the rule, and name the test after it: `it("does not break a streak on a graced miss (PRD 5.8)")`.
- Anything touching authorization gets a test proving the **denial** path, not just the allow path.

## Documentation

- Do not create README or doc files that were not asked for.
- Deep reference belongs in `.claude/docs/`; `CLAUDE.md` stays lean.
- Editing `CLAUDE.md` means running `cp CLAUDE.md AGENTS.md` in the same commit — CI fails otherwise.
