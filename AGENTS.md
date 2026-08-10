# Anneal

Zero-friction personal operating system: **habits + tasks + study retention**, one account, one event log, one chart engine, plus 1:1 accountability partnerships.

## The governing documents — all of these bind every slice

| Document | Binds |
|---|---|
| `PRD_Anneal.md` | Product: features, business logic, data rules, edge cases |
| `TRD_Anneal.md` | Security and technical architecture. **Wins any security-relevant disagreement** |
| `docs/internal-security.md` | How the controls are built, and how security stays frictionless |
| `SECURITY.md` | Public vulnerability-disclosure policy |
| `docs/design-system/` (7 files) + `packages/design/` | The DRD — every visual and motion decision. See the table below |
| **`docs/roadmap.md`** | **The build programme.** What is built, in what order, and when a slice is done |
| `docs/P2.md` | **Study tracking and the card rebuild.** The pain points, the research, the exam-anchored algorithm, the session dial, the three calendars. Normative rules live in `PRD` §7.7.1 (`P2-S-*`, `P2-C-*`); this is the reasoning and the acceptance list |

**Precedence: TRD > PRD > DRD.** Where the DRD disagrees with the PRD or TRD on anything, the DRD is
wrong. Within the space the PRD and TRD leave open, the DRD is the authority on visual identity — it
is Anneal's own design, authored there, not a transcription of anything.

**Read the relevant sections before writing code, every time.** Cite the rule ID (`ZF-3`, `AR-02`,
`FE-09`, `DM-05`) in code comments and commit bodies so intent survives.

### The design surface — these eight, and there are no others

| File | Authority over |
|---|---|
| `docs/design-system/README.md` | The map, reading order, the five governing rules, what is unverified |
| `docs/design-system/design.md` | **Colour tokens, both themes.** Identity thesis, material motif, entity palette, typography, spacing, radii, elevation, signature surfaces, iconography, accessibility conformance, change control |
| `docs/design-system/design-tokens.md` | The implementable artefact — the `packages/design` token module and the `globals.css` generated from it |
| `docs/design-system/motion.md` | Springs, choreography, gesture, sound, haptics, reduced motion, performance |
| `docs/design-system/UI-UX.md` | Screen-by-screen layout, the dock, the Activity Grid, overlays, responsive behaviour, PWA |
| `docs/design-system/data-visualization.md` | Chart selection, chrome, specimens, the builder, statistical honesty |
| `docs/design-system/platform-parity.md` | Web + Android parity; the token / layout / motion / sound bridges |
| `packages/design/` | The runtime source of truth every one of the above compiles down to |

**`design.md` is where colour lives.** Start with `docs/design-system/README.md`.

### The foundation — settled 2026-08-02, permanent

**Anneal is built on top of a complete, working application, not an empty scaffold.** Commit
`ffddcff` copied a shipping product's source into `apps/web` and adapted it to this monorepo;
`167df00` restored the matching visual specification. **The code and the design documents describe
the same system, and that system is Anneal's** — adopted wholesale, by the owner's explicit and
permanent decision. The 2026-07-30 design-identity rewrite is **withdrawn**; so is the
inherited-vs-original budget and the rule that reproducing an inherited value was a defect.

- **Do not re-author colours, springs, radii, spacing or typography.** They exist and they ship.
- **There is no external reference project to read.** Everything is in this repository. Any surviving
  instruction to read another path or pass `--add-dir` is stale — ignore it and say so.
- **The product surface that exists is Anneal's**, and every slice's quality gates apply to all of
  it, not only to what that slice adds.
- **Mobile responsiveness comes first; the deep desktop pass is sequenced after it.** Desktop may
  never regress in the meantime.

## The build programme — `docs/roadmap.md`

Twenty-one vertical slices, S0→S20, each one feature built schema→UI and independently verifiable.
**Work one slice at a time, in its own session.** Every rule ID defined in the PRD and TRD is
assigned to exactly one slice or explicitly deferred, enforced by `pnpm check:roadmap-coverage`.
Open decisions live there as `OD-1`–`OD-4` — most importantly that **`TRD_Anneal.md` ends at §24
while its own contents list 39 sections**; slices needing the missing sections are `BLOCKED-ON-TRD`.

**The manual-verification gate — never skip it.** `pnpm verify` going green does **not** finish a
slice. Before starting the next one, **stop and ask Rohit whether he has manually verified this one
himself** — walked the UI, run the dev server on localhost, tested it end to end. Only an explicit
yes advances the roadmap; silence or a new instruction is not a yes. If he reports a problem it
belongs to the *current* slice — fix it there, never carry it forward. **Claude never marks a slice
`done`.** Claude may set `in progress` and `verify green`; only Rohit's yes sets `done`.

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
pnpm build:rn               # AR-03 — packages/domain compiled for the React Native target
pnpm verify                 # everything above + structural guards. Run before every commit.
                            # Green as of S0 (2026-07-31) on pnpm 11.17.0.
                            # NOTE: this machine runs Node 25; CI and .nvmrc pin Node 22.
                            # A local green is therefore strong evidence, not proof, of a CI green.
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
2. **Mobile is the reference implementation, and mobile wins every trade-off.** Design at 320px, expand to 2560px+. No feature hidden, disabled, or degraded on any viewport. No hover-only affordance. Specifically: **320px with the on-screen keyboard open is a first-class layout**, not an edge case; every `ZF-1` primary action lands in the one-handed thumb arc; **all four** safe-area insets are handled in every orientation (landscape phone puts the non-zero one left or right); horizontal rails never swallow the Android back gesture; and the frame budget is stated for **mid-tier Android**, not a desktop browser, with a written degradation order. Desktop must still be complete.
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
13. **Android ships alongside web.** `apps/mobile` (Expo / React Native) is a first-class target, not a v2 plan — same UI, same placement, same feel. `AR-03` (domain builds and tests for the RN target in CI) is the gate that keeps this true and must never go red. See `platform-parity.md`. **Resolved 2026-07-31:** `NG5` is withdrawn and `AR-11` puts Android in v1 — see `PRD_Anneal.md` §2.3. The `platform-parity.md` §1 conflict is closed; that file's framing is now stale and should be corrected when S18 starts.
14. **`packages/design` is the single source of truth for every design value** — every colour, spring, radius, spacing step, breakpoint and sound preset, as plain TypeScript with zero platform imports. It is **extracted from the values the application already ships**, never authored ahead of them. Web CSS is **generated** from it (`pnpm verify` fails on drift); Expo consumes it directly via NativeWind. **A value written twice — once per platform — is a parity defect.** Never write a hex or a spring constant inline in a component. **Status: not built yet — roadmap slice S1 builds it.** Until then `apps/web/src/app/globals.css` is the truth; after it, never hand-edit the generated stylesheet.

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

## Unstructured prompts — parse to a list before doing anything

Rohit's prompts are often long, voice-transcribed, and out of order. They contain several
distinct requests, sometimes contradicting each other, sometimes self-corrected mid-sentence.
**Answering the parts you noticed and dropping the rest has happened repeatedly and is the single
worst failure mode in this project.** The prompt is the specification; losing a line of it loses a
requirement.

So, every time, before any research, any file read, any edit:

1. **Read the whole prompt to the end first.** A later sentence routinely reverses an earlier one
   ("go ahead and implement" → "do not implement, update the docs"). The last word on a subject
   wins. Where two lines genuinely conflict and neither is a correction, ask — do not pick.
2. **Write out an explicit task list covering every distinct ask**, including the small ones
   buried mid-paragraph (a sound effect, a border, one missing option). Use `TaskCreate`, and show
   the list. If it is not on the list it will be forgotten.
3. **Then do all of it.** Both halves of every item — the backend logic *and* the UI that reaches
   it. A screen with no data layer, or a data layer with no screen, is not a completed item.
4. **Do not come back until the list is finished and verified.** `pnpm verify` green, plus the
   live UI actually walked at 320 px. Report honestly what was built, what was deferred, and why —
   a deferral that is stated is fine, a deferral that is silent is the failure this rule exists to
   stop.

## Working style

- **Read `PRD_Anneal.md` / `TRD_Anneal.md` before implementing a feature.** Cite the rule ID (`ZF-3`, `AR-02`, `FE-09`, `DM-05`) in code comments and commit bodies so intent survives.
- **Read the DRD before writing any UI.** Never invent a colour, spacing value, radius, spring, or sound — every one already exists in the running application and is described in `design.md`. `bg-[#...]` and inline spring literals fail review, without exception. **The whole visual and motion system is adopted and is not to be re-derived** — colours, springs, the z-index ladder, clearances, the grid intensity formula. Re-deriving them is how a tuned product becomes an untuned one. Changing a value is change control (`design.md` §16), not taste.
- **`@shadcn/chart` cannot be installed unmodified** — its `ChartStyle` helper uses `dangerouslySetInnerHTML`, which `FE-03` bans with no exceptions. See `data-visualization.md` §3.1. The shadcn MCP server is configured in `.mcp.json`.
- Prefer editing an existing file over creating a new one. No unrequested README or doc files.
- If a PRD requirement and the zero-friction principle conflict, stop and raise it.
- **The repository is no longer scaffold-only.** `apps/web` holds a working product (see *The foundation* above). Build features into it as the roadmap directs — but still do not add UI or features that no slice or prompt asked for.

## Motion — the names are the ones that exist

Springs come from `@anneal/design`, and **the token set is closed**. It was extracted from what the
application already ships (rule 14), so a spring you cannot find is a spring that does not exist —
adding an alias to `motion.ts` to match a name in a prompt is authoring, which rule 14 forbids. Map
the intent onto the real token instead:

| Intent | Token |
|---|---|
| appearing, arriving | `springs.rise` · `springs.deal` · `springs.card` |
| press / tap feedback | `springs.control` + `pressScale.tap` (0.92) · `tapSoft` (0.94) · `tapCard` (0.97) |
| settling after a gesture | `springs.settle` |
| overlays, sheets, sections | `springs.overlay` |
| panels, disclosure | `springs.panel` |
| drag release | `springs.drag` |
| the destination / nav marker | `springs.navDot` |

- **Stagger caps live in `staggers.*`**, per list kind (`row` is 0.02 step, 0.4 cap). The 200 ms
  `STAGGER_CAP_MS` in `motion.md` §4.2 governs **activity-grid cells only** — it is not a global cap.
- **`{ duration: 0 }` is a token violation** and `check:design-tokens` fails on it. Reduced-motion
  branches use `durations.none`, with `initial={false}` so nothing renders in its "before" state.
- CSS transitions are still correct for **colour and border** (`transition-token-colors`,
  `cssDurations`). "Springs only" applies to transform, opacity and layout — not to a tint crossfade.
- **`Reorder.Item` must be handle-driven** (`dragListener={false}` + `dragControls`). Its default
  listener sets `touch-action: none` across the row and a thumb-drag then reorders instead of
  scrolling, which breaks the list on mobile (rule 2).
- **Deletion is `HoldToDelete`** — 700 ms radial drain, no dialog. The 10-second undo strip (`F-17`)
  is **S11's**, not every slice's; do not build it early.
- **A frozen animation is usually a hidden tab, not a bug.** `requestAnimationFrame` fires zero
  frames when the page is not compositing, so every Motion element sits at its `initial`. Check
  `document.hidden` before diagnosing.
