# Anneal — Implementation Roadmap

**Created:** 2026-07-31 · **Status:** active · **Owner:** Souvik Dey

The ordered sequence of vertical slices that takes Anneal from scaffold to the whole PRD shipped.
**This file is the plan. It is not a second copy of the requirements** — every slice points at rule
IDs in `PRD_Anneal.md` and `TRD_Anneal.md`, which stay the only copy. Amend those, not this.

**Authority:** `TRD > PRD > DRD`. Security implementation: `docs/internal-security.md`.
Vulnerability disclosure: `SECURITY.md`.

### The foundation — settled 2026-08-02, and it governs every slice below

**Anneal is built on top of a working application, not on an empty scaffold.** Commit `ffddcff`
copied a complete, shipping product's source into `apps/web` and adapted it to this monorepo;
commit `167df00` restored the matching visual specification into `docs/design-system/`. The code
and the design documents now describe **the same system**, and that system is the foundation.

This supersedes the design-identity rewrite of 2026-07-30 and everything that followed from it.
The earlier doctrine — that the visual system was Anneal-original and that reproducing an inherited
value was a defect — **is withdrawn.** The inherited-vs-original budget is gone. There is one
design, it already runs on localhost, and every slice extends it.

- **The design is adopted, not re-derived.** Do not re-author colours, springs, radii or spacing.
  `docs/design-system/design.md` §3 and `apps/web/src/app/globals.css` agree; where a value exists
  in both, that value is correct and stays.
- **`packages/design` is generated *from* the shipped values, not invented ahead of them**
  (`CLAUDE.md` rule 14). S1 extracts what already runs, byte-for-byte, and makes `pnpm verify` fail
  on drift thereafter. After S1, never hand-edit a token; before S1, `globals.css` is the truth.
- **The product surface that exists is in scope.** Every screen already in `apps/web` is Anneal's,
  and every slice's quality gates apply to it — not only to what that slice adds.
- **Mobile is the reference implementation and it comes first.** 320 px with the on-screen keyboard
  open is a first-class layout, not an edge case. Desktop must never regress — no horizontal
  overflow at 1024/1440/2560 px — but the deep desktop pass is deliberately sequenced *after* the
  mobile one (product owner, 2026-08-02).
- **Android is a door held open at every slice, not a later port.** `pnpm build:rn` stays green,
  `packages/design` emits a native target from S1, and no web-only assumption enters shared code.

The `DRD:` line on each slice names the sections that govern *that* slice; it is a pointer, not a
licence to ignore the rest. Start at [`design-system/README.md`](./design-system/README.md).

## How to work a slice

One slice, one Claude Code session, in this order. Never two slices in flight.

1. `/brief` → read the slice's rule IDs and DRD sections **in the source documents**, not from memory.
2. Plan Mode → propose the plan → Rohit approves it before any edit.
3. Build mobile-first: 320 px with the keyboard open, then expand to 2560 px.
4. `/verify` → `pnpm verify` whole (includes `check:roadmap-coverage`).
5. `/commit` → signed, Conventional Commits, body citing the rule IDs, no AI attribution.
6. **The manual-verification gate below.** Then tick the status, `/save-context`, `/clear`.

A slice is done only when `pnpm verify` passes **entirely**. Never weaken a check to make it pass.

### The manual-verification gate — mandatory between every slice

**Automated green is necessary and not sufficient.** `pnpm verify` cannot see a misaligned dock, a
janky spring, an unreachable thumb target or a colour that is technically in-token and visually
wrong. Before starting slice *N+1*, Claude **must stop and ask Rohit, in these terms**:

> Slice *N* is code-complete and `pnpm verify` is green. Before I start slice *N+1* — have you
> manually verified it yourself? Specifically: walked the UI, run the dev server on localhost, and
> tested the behaviour end to end. Reply yes only if you actually did.

- **Only an explicit yes advances the roadmap.** Not silence, not "looks fine", not a new instruction
  that happens to arrive next.
- **If Rohit reports a problem, it belongs to slice *N*.** Fix it inside that slice and re-run both
  gates. Never carry a known defect forward as "we'll clean it up later".
- **Claude never marks a slice `done` on its own.** The status column moves only after the yes.
- This gate exists because the roadmap is a *building programme*, not a checklist: each slice's
  status is a claim about working software, and only the person who ran it can make that claim.

## Coverage

Every rule ID defined in the PRD and TRD is assigned to exactly one slice, or listed under
**Deferred** with a reason. Enforced by `scripts/check-roadmap-coverage.mjs`, which fails the build
on any unassigned, duplicated, or non-existent citation. IDs are namespaced (`PRD:T-01` is a task
requirement; `TRD:T-01` is a threat) because the two documents collide. `A..B` is an inclusive range.

---

## Open decisions — carry these, do not let them go quiet

| # | Decision | Blocks | State |
|---|---|---|---|
| **OD-1** | **`TRD_Anneal.md` ends at §24. Its own table of contents lists 39 sections.** §25 Secrets · §26 Encryption · §27 Session & token · §28 Rate limiting · §29 Error handling · §30 Supply chain · §31 Env separation · §32 Incident response · §33 Backup & DR · §34 Compliance · §35 Mobile · §36 Scalability · §37 Deferred · §38 Open risks · §39 **Engineering checklist / acceptance criteria** are absent. 18 surviving cross-references point into them | S3, S17, S19, S20 carry a **`BLOCKED-ON-TRD`** marker | **Open.** Author or recover §25–39 before those slices close |
| **OD-2** | `docs/internal-security.md` §4 and §9 say export requires step-up. `TRD:AU-15` and `TRD:EX-02` say it does not, except on elevated risk. Its §3.2 says verification gates export; `PRD:A-03`, `TRD:AU-02`, `TRD:EX-12` say it never does. The file's own header says the TRD governs | S12 | **Open.** One-paragraph correction to `internal-security.md` |
| **OD-3** | The hosted PostgreSQL (Supabase) adapter lands at **S17**, after the modules are built and tested against a local adapter. Until then `TRD:DM-18`–`DM-22` (RLS) and `TRD:DB-01`–`DB-13` cannot be exercised | S17 | **Accepted risk**, product owner's call, 2026-07-31. Mitigation: every repository method requires `ActorContext` from S4, so S17 is an adapter swap, not a rewrite |
| **OD-4** | `PRD:OQ-1`–`OQ-7` — freeze-token scope, study-module timing, coach/coachee, intensity weights, partner comments, monetisation, partner cap | Nothing today | **Open**, product owner |

**Settled 2026-07-31:** database is Supabase-hosted PostgreSQL 15+ (real Postgres — `TRD:C-5`, §20
and `DM-18` hold unchanged, no TRD edit). `NG2`, `NG4`, `NG5` withdrawn — see `PRD_Anneal.md` §2.3.
Real-time propagation is in scope as `PRD:D-19`. Android is in scope as `PRD:AR-11`. Monetisation
stays out (`NG7` reaffirmed).

**Settled 2026-08-02 — the foundation decisions. Do not re-open any of these:**

| Decision | Consequence |
|---|---|
| **The shipped application is the foundation.** Its UI, its features and its visual system are Anneal's, adopted wholesale | The design-identity rewrite of 2026-07-30 is **withdrawn**. The inherited-vs-original budget no longer exists. `S1` extracts; it does not author |
| **Mobile responsiveness comes first; desktop follows in its own pass** | Every slice is judged at phone widths. Desktop may not regress, but is not redesigned until its own slice |
| **Two-tier bottom bar** — destinations below, contextual tools above | Owned by `S2`. Nothing in an overflow menu; nothing outside the thumb arc |
| **Doodle iconography** for navigation, entity identity and primary actions | Owned by `S2`, rendered through `S1`'s generated classes. Line icons survive only below 16 px |
| **The study/flashcard surface is kept working, and redesigned later** | `S2` makes it responsive. `S8` owns its redesign. **No other slice may treat its interaction model as a template** — habits and tasks get their own |
| **`P1` carries `S1`, `S2`, `S4`-lite, `S5` and `S6`**, in two phases with a gate between them | `docs/prompts/P1.md`. Phase A (`S1`+`S2`) must be verified before Phase B (`S4`-lite+`S5`+`S6`) begins, so no feature is built into an unrepaired shell |

---

## Slices

### S0 — Toolchain and the verification floor
**Outcome:** `pnpm verify` runs green on a clean checkout, so every later slice has a real gate.
Fixes pnpm 9.15.9 vs the required `>=11` (`packageManager: pnpm@11.17.0`, corepack absent). Wires
`check-roadmap-coverage` into `pnpm verify`.
**Rules:** `PRD:AR-01` · `PRD:NG4` · `TRD:C-1..C-10`
**DRD:** —
**Depends on:** —
**Done when:** `pnpm verify` exits 0; all four structural guards run; coverage script wired.

**Built 2026-07-31.** `pnpm verify` **exits 0**, and it does so with **0 cache hits** — 29 turbo
tasks force-executed, not replayed. All four guards run and pass. What the slice actually found and
fixed, beyond the pnpm bump:

| Found | Fix |
|---|---|
| **`build:rn` was broken** — `tsc -b --outDir dist-rn` fails with `TS5094`. CI's `build-react-native-target` job runs exactly that command, so **the `AR-03` gate was red from day one**, which `CLAUDE.md` rule 13 says must never happen | A dedicated `packages/domain/tsconfig.rn.json`. It sets **`"types": []`**, so the RN target now compiles with **no ambient `@types/*` at all** — verified to bite by temporarily adding `process.env` and watching it fail. `AR-03` is now a real portability gate rather than a second copy of `build` |
| `turbo.json` declared `test` outputs as `coverage/**`, which nothing produces — 7 warnings on every run | Key removed. Restore it in **S5**, when tests and coverage actually exist |
| `build:rn` existed only in CI, so a developer could be green locally and red on push | Wired into `pnpm verify`, after `typecheck` so a portability break fails early |

**Risk carried forward, deliberately:** this machine runs **Node 25.7.0**; CI and `.nvmrc` pin
**Node 22**. `engines` (`>=22.11.0`) permits it, so nothing fails — but local and CI runtimes differ,
and a local green is strong evidence rather than proof of a CI green. Node 25 is not an LTS line.
Product owner's call, 2026-07-31. Revisit if CI and local ever disagree.

**Still CI-only, not reachable from `pnpm verify`:** the `dangerouslySetInnerHTML` grep, the
client-bundle secret scan (`TRD:FE-12`), and `cf:build`. The first two belong to **S2**, which owns
`TRD:FE-01..FE-20`; the Cloudflare build needs a Workers toolchain run. Recorded so the gap is
known rather than discovered later.

**Status:** verify green — awaiting Rohit's manual verification

### S1 — `packages/design` — extracting the token source of truth
**Outcome:** every colour, spring, radius, spacing step and sound preset that **already ships** is
lifted out of the application into one platform-free TypeScript module; the CSS custom properties
are **generated** from it and `pnpm verify` fails on drift; a native target emits for Android.
**Rules:** `PRD:G7`
**DRD:** `design.md` §3–§13, §16 · `design-tokens.md` §1–§6 · `platform-parity.md` §3 ·
`data-visualization.md` §4.5 (the `--chart-*` ramp is a token, not a chart concern)
**Depends on:** S0
**Done when:** the emitter reproduces the shipped token block byte-for-byte; the drift check is
wired into `pnpm verify`; no inline hex or spring literal remains in `apps/web/src`; both themes
emit; the native emitter produces a consumable module and `pnpm build:rn` stays green.

**Rewritten 2026-08-02 — this slice extracts, it does not author.** Its previous form told the
implementer to write a token module from the design documents *before* anything visual existed.
Something visual now exists and runs, so the direction reverses:

- **Zero value changes.** Every hex, spring constant, radius and spacing step is transcribed from
  what `apps/web` renders today. `localhost` must look **identical** before and after this slice —
  that is the acceptance test. If a token in `design.md` disagrees with the shipped value, the
  shipped value wins and the discrepancy is reported, not silently reconciled.
- **The emitter owns tokens only.** `globals.css` also holds component CSS (`.stamp-edge`,
  `.beam-sunset`, `.sunset-aura`, the dock rules). Generating the whole file would drag component
  styling into the token package. The emitter writes a **separate token stylesheet** that
  `globals.css` imports; the drift check compares that file alone.
- **The inline-style hazard is closed here, not discovered later.** `apps/web/src` currently carries
  **54 inline `style` attributes and 66 inline spring literals**, and the doodle icon primitive
  renders through an inline `style` attribute. `TRD:FE-01` requires a `style-src` with no
  `unsafe-inline`, which blocks inline style *attributes* outright — including the ones React emits
  for a `style` prop during SSR. No CSP is set in either deploy target yet, so this works today and
  breaks the moment S2 lands. **The mechanism moves into generated CSS classes as part of this
  slice**, while the emitter is being written and every icon is being touched anyway.
- **The native emitter is the Android door**, and it is built here rather than at S18. It emits the
  same values for the React Native / NativeWind target so that a mobile client is a delta, not a
  port (`PRD:AR-11`, `platform-parity.md` §3).

**Status:** verify green — awaiting Rohit's manual verification

### S2 — The shell, the bottom bar, and the mobile responsive pass
**Outcome:** the shell that ships today becomes **navigable, correctly placed and completely usable
on a phone** — a two-tier bottom bar, every control reachable, doodle iconography, deny-by-default
routing, PWA, no native dialogs — and it stops carrying another product's identity.
**Rules:** `PRD:IA-01..IA-07` · `PRD:F-11..F-20` · `PRD:AR-09` · `TRD:RT-01..RT-15` ·
`TRD:FE-01..FE-20` · `TRD:T-09` · `TRD:T-10` · `TRD:T-11`
**DRD:** `UI-UX.md` §1–§4, §8, §9, §10, §11, §12 · `motion.md` §5.3, §9 · `design.md` §14
**Depends on:** S1
**Done when:** route manifest exists and the build fails on an undeclared route (`TRD:RT-02`);
nonce CSP + Trusted Types live; `alert`/`confirm`/`prompt` and `dangerouslySetInnerHTML` fail CI;
**zero horizontal overflow at 320 / 360 / 375 / 390 / 414 px, and at 320 px with the on-screen
keyboard open**; all four safe-area insets handled in both orientations; no desktop regression at
1024 / 1440 / 2560 px.

**Rewritten 2026-08-02 — the shell exists, so this slice repairs it rather than creating it.**
What this slice now owns, beyond the routing and CSP work it always owned:

- **The two-tier bottom bar** (product owner's decision, 2026-08-02). Tier 1 is a persistent
  navigation bar of destinations. Tier 2 is the existing floating pill, carrying **only the current
  screen's tools** — layout modes on the library, ratings in a review, and so on. Global toggles
  (sound, theme, search) live in the top chrome and are **not** duplicated in the dock, as they are
  today. **Nothing is hidden behind an overflow menu**, and nothing is placed outside the one-handed
  thumb arc. The dock today is a single pill holding ten controls; it cannot fit 320 px.
- **The layout physics that make small phones impossible.** `poses.ts` sets `CARD_W 228` and
  `SEL_W 360`; a 360 px card cannot fit a 320 px viewport at all. The canvas geometry must become
  viewport-derived. Its *mechanics* — the fan/grid/stack/carousel model, the spring choreography —
  are kept; only the constants become responsive.
- **Doodle iconography** (product owner's decision, 2026-08-02). Navigation destinations, entity
  identity and primary actions render from the 452 doodle assets already in `public/doodles/`, via
  the generated CSS classes from S1. Sub-16 px controls keep line icons, because a hand-drawn form
  does not resolve at that size.
- **The identity purge.** The foundation still carries the source product's name in code, in copy
  and **in the served DOM** (`Chrome.tsx` ships it as an `aria-label`), plus its logo, icon and
  imagery. The name comes out everywhere and a repository guard keeps it out. The card-stack mark
  stays as Anneal's provisional mark — nothing encodes its shape, so replacing it is a file swap.
  Marketing surfaces describing the source product's pricing and connector are rewritten to Anneal's
  actual state or blanked; monetisation stays out of scope (`NG7`).
- **Android back-gesture safety.** Horizontal rails and the nav bar must keep the screen-edge swipe
  zones clear (`platform-parity.md`).

**Status:** verify green — awaiting Rohit's manual verification

### S3 — Identity, session, and step-up
**Outcome:** sign-up, sign-in, email verification, session management and step-up authentication.
Verification gates the **social** surface only — never data entry, charting or export.
**Rules:** `PRD:A-31` · `TRD:AU-01..AU-24` · `TRD:T-07` · `TRD:T-08`
**DRD:** `UI-UX.md` §12.2 · `internal-security.md` §3, §4
**Depends on:** S2
**Done when:** Argon2id per `TRD:AU-01`; uniform responses on register/reset (no enumeration
oracle); ≤5 concurrent sessions; step-up covers exactly the `TRD:§7.6` list; unverified account is
fully usable privately. **`BLOCKED-ON-TRD` §27 (session & token management) — see OD-1.**
**Status:** not started

### S4 — Authorization choke point, repositories, and the data model
**Outcome:** the single `authorize(actor, action, resource)` choke point, `ActorContext`-requiring
repositories, output DTOs, the versioned API contract, and the storage-adapter boundary that lets
S17 swap the backend without touching business logic.
**Rules:** `PRD:D-18` · `PRD:D-20` · `PRD:AR-05..AR-08` · `PRD:AR-10` · `TRD:SO-1..SO-9` ·
`TRD:AS-1..AS-13` · `TRD:TB-1..TB-10` · `TRD:AZ-01..AZ-10` · `TRD:DC-01..DC-04` ·
`TRD:DM-01..DM-22` · `TRD:API-01..API-21` · `TRD:T-01` · `TRD:T-02` · `TRD:T-03` · `TRD:T-21`
**DRD:** `platform-parity.md` §2
**Depends on:** S3
**Done when:** a repository method callable without `ActorContext` does not compile
(`TRD:AZ-03`); deny returns 404 not 403; the policy matrix has no unspecified cell
(`TRD:AZ-09`); serialising an entity directly fails lint. RLS gates (`TRD:DM-18..DM-22`) defer to
S17 — **OD-3**.
**Status:** verify green (S4-lite: authorize() + repositories + ActorContext; authentication deferred) — awaiting Rohit's manual verification

### S5 — The event log and the derived engines (`packages/domain`)
**Outcome:** the append-only log, and streaks / occurrence state / recurrence / adherence derived
from it — pure, deterministic, time and randomness injected, unit-tested with no server or browser.
The cheapest place in the system to find a logic error.
**Rules:** `PRD:V-22..V-29` · `PRD:D-01..D-16` · `PRD:H-51` · `PRD:IE-30..IE-36` · `PRD:AR-02..AR-04`
**DRD:** `design.md` §5 (mark alphabet) · `design-tokens.md` §7
**Depends on:** S4
**Done when:** `check-domain-boundary` green; no ambient `Date.now()`/`Math.random()`; identical
log ⇒ identical statistics (`PRD:H-37`); occurrence state derived on read, never written
(`PRD:V-24`); `AR-03` React-Native target green in CI.
**Status:** verify green — awaiting Rohit's manual verification

### S6 — Habits, end to end
**Outcome:** the first complete vertical — schema → repository → contract → API → SDK → UI. A habit
is created, logged in **one tap** from Today, edited retroactively, skipped, frozen and archived.
Establishes the zero-friction harness and the sound engine every later slice reuses.
**Rules:** `PRD:G0` · `PRD:G1` · `PRD:ZF-1..ZF-7` · `PRD:H-01..H-48` · `PRD:H-50` · `PRD:D-17` ·
`PRD:F-01..F-10`
**DRD:** `UI-UX.md` §5.1, §5.2 (five row archetypes) · `motion.md` §5.1, §5.2, §7, §8 ·
`design.md` §5, §10.2
**Depends on:** S5
**Done when:** interaction-count tests pass at 320 px (1 tap complete, ≤2 skip); optimistic paint
≤100 ms; timer survives refresh, sleep and backgrounding; freeze tokens auto-apply and are
declinable; no confirmation on any reversible action.

**Amended 2026-08-02 — two conditions that come from how the previous attempt failed:**
- **Habits are built into a shell that has already been repaired and verified.** `S2` completes and
  passes its own gates first. The previous attempt built this slice on an unrepaired shell and the
  result was rejected on exactly that ground.
- **The study/flashcard interaction is not a template for habits.** It ships in the foundation, it
  is scheduled for redesign at `S8`, and copying its card/deck/review model into habit logging would
  propagate an interaction the product owner has already rejected. Habits use `UI-UX.md` §5.1–§5.2's
  row archetypes and the zero-friction rules, inside the adopted visual language.
**Status:** verify green — awaiting Rohit's manual verification

### S7 — Tasks, end to end
**Outcome:** lists, tasks, subtasks, priorities, recurrence (both modes), carry-over tracking.
Repeats S6's proven pattern.
**Rules:** `PRD:G2` · `PRD:T-01..T-29`
**DRD:** `UI-UX.md` §5.3 · `motion.md` §5.1
**Depends on:** S6
**Done when:** one-tap complete from Today and any list; recurrence generates lazily within the
60-day bound; carry-over events recorded; un-complete restores exact prior subtask state.
**Status:** not started

### S8 — Study, active recall, and FSRS
**Outcome:** subjects, topics, review items, the session runner, and the FSRS-6 scheduler as a pure
function with client-side per-user parameter optimisation. The most novel logic in the product —
review it line by line.
**Rules:** `PRD:G3` · `PRD:S-01..S-39` · `TRD:CQ-14` · `TRD:CQ-15`
**DRD:** `UI-UX.md` §5.4 · `motion.md` §5.1
**Depends on:** S7
**Done when:** two taps per item (reveal, rate); FSRS is pure and replayable (`PRD:S-34`); fuzz is
deterministic per item; lapses never reset to `NEW`; the weight vector is schema-validated
server-side; **shared scope never includes FSRS parameters or per-item memory state**
(`TRD:CQ-15`).

**Amended 2026-08-02 — this slice inherits a working implementation and owns its redesign.** The
foundation already ships a study surface: a library, decks, cards, a review session and `ts-fsrs`
as a dependency. Two consequences:
- **It is kept working from day one.** `S2` makes it responsive without redesigning it. It is never
  stubbed out, hidden or deleted in the meantime.
- **The product owner has judged the current review experience inadequate and this slice owns
  replacing it** (2026-08-02) — reconciling it with `PRD:S-01..S-39`, migrating the client-side
  library to the repository boundary from `S4`, and moving scheduling into `packages/domain` as a
  pure function. Until then no other slice may build on its interaction model.

**Amended 2026-08-10 — S8 is split, and its scope grows.** The owner has specified **complete study
tracking**: boards, subjects, books, chapters, exam-anchored planning, dial-based session logging
with breaks, three separate activity calendars and a charts surface. `PRD:S-01..S-39` describe
subjects, topics and spaced review; they do **not** describe any of that. The gap is closed by
`PRD` §7.7.1 (`P2-S-*`, `P2-C-*`) and specified in full in [`P2.md`](./P2.md).

That is more than one slice can hold, so S8 becomes three. Each is its own sub-slice below with its
own `**Rules:**` block, which is what the coverage gate reads.

The card rebuild (`P2-C-*`, `P2.md` §9) is restoration of the adopted reference design and rides
with S8c, since it shares the FSRS implementation.

> **The coverage gap is closed — 2026-08-10.** `check:roadmap-coverage` matched rule IDs against
> `[A-Z]{1,3}-[0-9]{1,3}`, which `P2-S-01` cannot satisfy, so every `P2-*` rule was invisible to
> `pnpm verify`: undefined, uncitable, unenforced. The checker now carries a `P2-[SC]-nn` alternation
> ahead of the general one and its range parser splits on the FINAL hyphen, so `PRD:P2-S-01..P2-S-08`
> expands the way `PRD:H-01..H-15` always did. The twenty `P2` rules that existed only in `P2.md`
> were added to `PRD` §7.7.1 at the same time, because a rule the PRD does not define is a rule this
> gate cannot see. All 64 are now assigned below.

**Status:** superseded by S8a / S8b / S8c

### S8a — Study structure: boards, nodes, exams
**Outcome:** board presets as **data**, the recursive subject → node tree with a planning-unit flag,
and exam events carrying a date, a weight, a syllabus scope that may be a subset of nodes, and a
stored goal.
**Rules:** `PRD:P2-S-01..P2-S-08` · `PRD:P2-S-33..P2-S-35` · `PRD:P2-S-48..P2-S-50`
**DRD:** `UI-UX.md` §5.4 · `motion.md` §5.1
**Depends on:** S8
**Done when:** seeding *CBSE · Class 12 · Science* produces ordinary editable nodes and half of them
can be deleted without breaking anything; IB DP's assessed core (TOK/EE/CAS) is expressible in the
same model; an exam's scope can name a subset of chapters; no countdown uses alarm colour or
escalating language (`P2-S-35`).
**Status:** verify green

### S8b — Sessions, the record, and the evidence types
**Outcome:** week view on all three calendars, past-day correction through the append-only path,
multi-node sessions by splitting the arc, the remaining optional session fields, and practice tests
and mistakes as their own evidence types.
**Rules:** `PRD:P2-S-25..P2-S-32` · `PRD:P2-S-36..P2-S-40` · `PRD:P2-S-51` · `PRD:P2-S-52` ·
`PRD:P2-S-54`
**DRD:** `UI-UX.md` §6, §6.1.1 · `design.md` §3.7.1
**Depends on:** S8a
**Done when:** every calendar offers year/month/week; a past day is correctable from its own detail
view and the correction appends rather than mutates; a practice test records which nodes lost marks;
a mistake is retired by later evidence rather than deleted.
**Status:** verify green

### S8c — FSRS, the exam-anchored planner, charts, and the card rebuild
**Outcome:** FSRS-6 as one pure implementation for cards; a **separate** tier-2 retention estimate
for planning nodes that consumes it and is never labelled FSRS; exam-anchored target retention; the
ranked, reasoned, explainable daily plan; the charts surface; and the card system restored to the
adopted reference design. **The most novel logic in the product — review it line by line.**
**Rules:** `PRD:P2-S-10..P2-S-24` · `PRD:P2-S-41..P2-S-47` · `PRD:P2-S-53` ·
`PRD:P2-C-01..P2-C-10`
**DRD:** `data-visualization.md` §3.1, §7 · `UI-UX.md` §5.4 · `motion.md` §5.1
**Depends on:** S8b
**Done when:** an uncovered node reports `unknown` and never a low score; a node with linked cards
reports `measured` while the same node with sessions only reports `estimated`/`assumed` and the
difference is visible; setting an exam date visibly moves the plan; every plan entry's reason is the
name of its own highest-contributing score term; no derived value is written to storage; charts
render with zero `dangerouslySetInnerHTML` and zero CSP violations; a 600-character answer scrolls
inside the card at 320 px without moving the chrome.
**Status:** verify green


### S9 — The Activity Grid and the metric registry
**Outcome:** the day-cell primitive at every scale, the intensity score, and the server-side metric
registry that makes "any metric" possible. **Four scopes — Week, Month, Year, Rolling.**
`NOT_SCHEDULED` never renders as `MISSED`.
**Rules:** `PRD:H-49` · `PRD:V-15` · `PRD:V-35..V-37`
**DRD:** `UI-UX.md` §6, **§6.1.1** · `design.md` §5.5, §3.7, **§3.7.1** · `design-tokens.md` §7, §8 ·
`data-visualization.md` §4.5
**Depends on:** S8
**Done when:** period-scoped habits render at period granularity, never as daily failures
(`PRD:V-36`); composite mode normalises per module before combining (`PRD:V-37`); the grid is
greyscale-auditable; year view entrance stagger capped at 200 ms.

**Amended 2026-07-31 — two additions, both binding:**
- **Intensity divides by the day's own obligation**, never by the range's maximum
  (`design.md` §3.7.1). A test must assert that a 3-of-5 day and a 5-of-5 day differ, that one bulk
  backfill does not change any other day's rendering, and that a `SKIPPED` or `FROZEN` day never
  darkens a cell. The inherited formula itself stays byte-for-byte unchanged.
- **The Week scope is a matrix, not a short month** (`UI-UX.md` §6.1.1): 7 day columns × one row per
  entity, `28px` cells, composite summary row with lanes always visible. The view control is
  four-way and uses `.rail` below 480 px so every scope stays **one tap at every width**.
**Status:** not started

### S10 — The chart builder and Insights
**Outcome:** any metric × any compatible chart type, saved views, dashboards, drill-down to the raw
event. Server-compiled queries from an allowlisted registry — the highest-risk subsystem, built as
a query engine, not a chart page.
**Rules:** `PRD:G4` · `PRD:V-01..V-14` · `PRD:V-16..V-21` · `PRD:V-30..V-34` · `TRD:QB-01..QB-16`
**DRD:** `data-visualization.md` (all) · `UI-UX.md` §5.5
**Depends on:** S9
**Done when:** the client never sends SQL or a column name; every compiled query carries the policy
`rowFilter` structurally; `@shadcn/chart` is installed **modified** per `data-visualization.md`
§3.1; 5-year daily chart renders <2 s on mid-range mobile; every chart has a data-table equivalent
and is legible at 320 px.
**Status:** not started

### S11 — Trash, restore, purge, and account deletion
**Outcome:** soft delete with `deletionBatchId`, the 10-second undo strip, a browsable 30-day Trash,
a verifiable purge worker, and the 30-day account-deletion grace.
**Rules:** `PRD:A-15..A-25` · `PRD:F-21..F-28` · `TRD:HD-01..HD-12`
**DRD:** `UI-UX.md` §5.6, §8.5, §8.6
**Depends on:** S14
**Done when:** restore clears exactly the batch and nothing else (`PRD:F-23`); purge is verifiable
with per-table counts and a reconciliation assertion; purge coverage extends to every derived store;
outgoing grants revoke at deletion **request** time, not at purge.

**Amended 2026-08-01 — dependency corrected from S10 to S14.** Four of this slice's own rules are
entirely about partnerships: `A-19` (deletion cancels pending requests and ends partnerships),
`A-20` (a partner's own data is untouched and their streak freezes as a historical record), `A-21`
(comparative statistics recompute excluding the departed partner, who renders as "[deleted user]"),
and `A-22` (a recovered account does **not** auto-restore revoked grants). Built before S14 these
are unimplementable and untestable — the slice would have to stub them and S14 would then have to
retrofit account-deletion semantics into the sharing model. That retrofit is how a consent bug
ships. **Build order is now S10 → S13 → S14 → S11 → S12.**
**Status:** not started

### S12 — Import and export
**Outcome:** lossless full-history JSON export and a hardened, dry-run-first, atomic import.
Export is the highest-value artefact in the system; import is its highest-risk endpoint.
**Rules:** `PRD:G6` · `PRD:IE-01..IE-29` · `TRD:EX-01..EX-12` · `TRD:IM-01..IM-28` ·
`TRD:OS-01..OS-08` · `TRD:T-12` · `TRD:T-13` · `TRD:T-22` · `TRD:T-23`
**DRD:** `UI-UX.md` §5.7
**Depends on:** S11 (and therefore S14 — see S11's 2026-08-01 amendment). `IE-01` requires the
export to contain **the user's own sharing configurations**, so sharing must exist before the
export envelope can be complete or the "never partner data" exclusion can be tested at all.
**Done when:** round-trip into an empty account reproduces an identical dataset (`PRD:IE-04`);
streaming parser with the `TRD:IM-04` limits; `__proto__`/`constructor`/`prototype` reject the whole
file; **all ownership fields discarded and rewritten from the session** (`TRD:IM-18`); dangling
references reject before commit; export never gated by payment, verification or account age.
**Resolve OD-2 before closing.**
**Status:** not started

### S13 — Username, search, and discoverability
**Outcome:** skeleton-unique usernames, exact/prefix-3 search capped at 5 results, hold periods, and
the discoverability switch. Optimised for "I know their handle" and actively hostile to enumeration.
**Rules:** `PRD:A-01..A-14` · `PRD:P-01..P-04` · `TRD:UN-01..UN-08` · `TRD:SR-01..SR-12` ·
`TRD:IX-01..IX-03` · `TRD:T-04`
**DRD:** `UI-UX.md` §7.6
**Depends on:** S10, plus working authentication. **Amended 2026-08-01:** was S12. Usernames are
claimed at sign-up, so this slice's identity half belongs with authentication, not after
import/export — building sign-up without a username forces a user-table migration later.
**Done when:** uniqueness is on the confusable-folded skeleton; a blocked user returns *nothing*,
indistinguishable from non-existent; 200 ms response-time floor; search queries logged **hashed**
with a rotating salt; no endpoint lists or counts users.
**Status:** not started

### S14 — Partnerships and granular sharing
**Outcome:** the relationship state machine, per-entity/per-tier/per-range grants, the mirrored
partner dashboard, and immediate revocation. Accepting a partnership shares **zero** data.
**Rules:** `PRD:G5` · `PRD:P-05..P-36` · `PRD:P-61` · `TRD:SH-01..SH-33` · `TRD:T-15`
**DRD:** `UI-UX.md` §7 · `data-visualization.md` §11 · `internal-security.md` §7
**Depends on:** S13
**Done when:** partner reads use the **same** repository and policy path as owner reads, with no
duplicated query logic (`TRD:SH-21`); field mask applies **per row**; revocation propagates within
30 s including caches and queued jobs; partner data is never persisted offline; no partner export
control exists anywhere; derived values on partner surfaces compute from permitted rows alone
(`PRD:P-61`).
**Status:** not started

### S15 — Consistency score, milestones, and partner mechanics
**Outcome:** the 0–100 consistency score, milestones including **comeback** recognition, cooperative
partner streaks, preset nudges. The anti-pattern guardrails are as binding as the features.
**Rules:** `PRD:P-37..P-60`
**DRD:** `motion.md` §7 (the reward budget, the companion glyph) · `UI-UX.md` §10
**Depends on:** S14
**Done when:** the score is normalised for routine size and its composition is always explainable;
partner streak breaks only if **both** miss; imported history excluded from every comparative
feature; no shaming, no loss-framed streak copy, no engagement loops, no stranger leaderboards.
**Status:** not started

### S16 — Real-time propagation
**Outcome:** a write on one client appears on that account's other connected clients with no
refresh, within ~2 s. Implements `PRD:D-19`, which replaced `NG2`.
**Rules:** `PRD:NG2` · `PRD:D-19`
**DRD:** `motion.md` §5.1 (arriving rows animate in, never snap)
**Depends on:** S15
**Done when:** propagation carries only rows the receiving session is already authorized to read,
evaluated server-side; **tombstones propagate** (a deletion must not resurrect on a stale client);
**partner-shared data is never pushed to a partner's client**; the channel is not a bulk-read bypass
of the authorization model; reconnection reconciles without duplicate rows.
**Status:** not started

### S17 — The hosted PostgreSQL adapter and the production data tier
**Outcome:** swap the local adapter for Supabase-hosted PostgreSQL 15+ behind the unchanged
repository interface. Roles, grants, RLS, cache and queue land here. **This is where OD-3's deferred
security gates finally run.**
**Rules:** `TRD:DB-01..DB-13` · `TRD:CQ-01..CQ-13`
**DRD:** —
**Depends on:** S16
**Done when:** RLS **enabled and forced** on every user-owned table; the CI isolation test proves
user B's session reads **zero** of user A's rows (`TRD:DM-22`); six distinct least-privilege roles
exist and no single credential can both read broadly and delete; `sslmode=verify-full`; no
production data in any non-production environment; every cache key carries `ownerId` and, for shared
data, `grantVersion`. **`BLOCKED-ON-TRD` §26, §31 — see OD-1.**
**Status:** not started

### S18 — Android parity (`apps/mobile`)
**Outcome:** the Expo / React Native client, consuming `domain`, `contracts`, `policy`, `sdk` and
`packages/design` unchanged. Implements `PRD:AR-11`, which replaced `NG5`.
**Rules:** `PRD:G8` · `PRD:NG5` · `PRD:AR-11`
**DRD:** `platform-parity.md` (all) · `motion.md` §8.6 (sound pre-rendering)
**Depends on:** S17
**Done when:** no design or logic value is written twice (`AR-11` parity defect rule); springs are
**fitted by recording both platforms**, never converted by formula; bearer token in the OS keystore;
`Alert.alert()` banned on the same grounds as `F-11`; partner data never cached; no state change
from a deep link. **`BLOCKED-ON-TRD` §35 and the mobile device class — see OD-1 and
`internal-security.md` §10.**
**Status:** not started

### S19 — Abuse prevention, logging, and audit
**Outcome:** progressive anti-automation that starts at zero friction, the append-only hash-chained
audit log, and the redaction layer that keeps SENSITIVE content out of every log path.
**Rules:** `PRD:A-26..A-30` · `PRD:A-32..A-38` · `TRD:AB-01..AB-32` · `TRD:LG-01..LG-09` ·
`TRD:AN-01..AN-05` · `TRD:T-05` · `TRD:T-06` · `TRD:T-18`
**DRD:** `UI-UX.md` §12.5
**Depends on:** S18
**Done when:** a CI test pushes SENSITIVE markers through **every** logging path and asserts they
never appear; audit rows are insert-only and hash-chained; no automated permanent bans and every
restriction has an appeal path; a user can view their own security history; blocking propagates
synchronously to every subsystem. **`BLOCKED-ON-TRD` §28 (rate limiting) — see OD-1.**
**Status:** not started

### S20 — Production hardening and launch gates
**Outcome:** runtime containment, the adversarial test harness, and the release gates that decide
whether Anneal ships.
**Rules:** `TRD:AT-1..AT-10` · `TRD:BE-01..BE-15` · `TRD:T-14` · `TRD:T-16` · `TRD:T-17` ·
`TRD:T-19` · `TRD:T-20`
**DRD:** `design.md` §15.3 · `motion.md` §13 · `platform-parity.md` §12
**Depends on:** S19
**Done when:** egress allowlist enforced and any non-allowlisted egress pages as P1; nightly
cross-user fuzz enumerates A's IDs and replays every route as B with **any 2xx a P1**; the
authorization harness covers every route as seven actor classes and an undeclared route fails the
build; colour coverage re-measured from **real screenshots** replacing the computed budget; frame
budget traced on a **real mid-tier Android device**. **`BLOCKED-ON-TRD` §29, §30, §32, §33, §38,
§39 — see OD-1.**
**Status:** not started

---

## Deferred — assigned nowhere, and why

> **Notation:** a prefixed `PRD:X` / `TRD:X` is a *citation* and is what the coverage script counts.
> A bare `X` in prose is a cross-reference and counts for nothing.

**Binding constraints, no build work.** These shape what may not be built. Reviewed 2026-07-31 and
deliberately kept (`PRD_Anneal.md` §2.3):
`PRD:NG1` `PRD:NG3` — delegations to the DRD and TRD ·
`PRD:NG6` — pairwise only; every `P-` rule assumes it ·
`PRD:NG7` — monetisation paused, reaffirmed; cited by H-46, IE-10 ·
`PRD:NG8` — cited by TRD DC-04 as a control on SENSITIVE free text ·
`PRD:NG10` — cited by TRD FE-04, IM-14, OS-07; relaxing it needs a threat model that
does not exist · `PRD:NG9` `PRD:NG11` — integrations and i18n; nothing in the roadmap needs them.

**Documentation of decisions already made, not work.**
`PRD:RC-1..RC-25` — the resolved-conflict register · `PRD:AS-1..AS-7` — recorded assumptions.

**Needs the product owner, not an engineer.** `PRD:OQ-1..OQ-7` — see **OD-4**.

**Outcome metrics, measurable only with real users.** `PRD:G9` — the partnership consistency-lift
hypothesis (§15.7). If it does not hold on a reasonable sample, the accountability system should be
re-examined rather than expanded.

---

## Status board

Status values: `not started` → `in progress` → `verify green` → **`done`**. A slice reaches
`verify green` when `pnpm verify` passes; it reaches `done` **only** after Rohit confirms manual
verification. Claude may set the first three. Only Rohit's explicit yes sets `done`.

| Slice | Name | Status |
|---|---|---|
| S0 | Toolchain and the verification floor | **verify green** |
| S1 | `packages/design` — token source of truth | verify green |
| S2 | App shell, routing, overlay system | verify green |
| S3 | Identity, session, step-up | not started |
| S4 | Authorization, repositories, data model | verify green (S4-lite; auth deferred) |
| S5 | Event log and derived engines | verify green |
| S6 | Habits, end to end | verify green |
| S7 | Tasks, end to end | not started |
| S8a | Study structure — boards, subjects, books, chapters, exams | verify green |
| S8b | Study sessions — the dial, breaks, the three calendars | verify green |
| S8c | FSRS, the exam-anchored planner, charts, card rebuild | verify green |
| S9 | Activity Grid and metric registry | not started |
| S10 | Chart builder and Insights | not started |
| S11 | Trash, restore, purge, deletion | not started |
| S12 | Import and export | not started |
| S13 | Username, search, discoverability | not started |
| S14 | Partnerships and granular sharing | not started |
| S15 | Score, milestones, partner mechanics | not started |
| S16 | Real-time propagation | not started |
| S17 | PostgreSQL adapter, production data tier | not started |
| S18 | Android parity (`apps/mobile`) | not started |
| S19 | Abuse prevention, logging, audit | not started |
| S20 | Production hardening and launch gates | not started |
