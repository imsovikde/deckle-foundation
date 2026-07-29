---
description: Run the full local verification gate and report what failed
---

Run `pnpm verify` and report results.

If anything fails, fix it, then re-run until clean. Do not report success on a
partial pass — the gate is all-or-nothing.

Order of checks and what each means:

1. `check:agents-sync` — `CLAUDE.md` and `AGENTS.md` drifted. Fix: `cp CLAUDE.md AGENTS.md`.
2. `check:domain-boundary` — `packages/domain` touched a platform API or an ambient clock. This breaks the React Native promise (PRD AR-02/AR-04). Inject the dependency instead of importing it.
3. `check:no-native-dialogs` — `alert`/`confirm`/`prompt` appeared. Prohibited by PRD F-11 and TRD FE-18. Build an in-app affordance.
4. `format:check` → `pnpm format`
5. `lint`, `typecheck`, `test`, `build`

Do not weaken a rule to make a check pass. If a rule genuinely blocks a
legitimate change, stop and raise it.
