# Anneal — Design Requirements Document

This folder is the **Design Requirements Document (DRD)** for Anneal: a zero-friction personal
operating system for habits, tasks and study retention, with 1:1 accountability partnerships.

`PRD_Anneal.md` §2.2 lists `NG1` — *"no visual design spec — belongs in a DRD"* — as an explicit
non-goal, and `TRD_Anneal.md` covers security and architecture. **These documents are the missing
third pillar.** Together with the PRD and TRD they are intended to be sufficient to build Anneal's
interface without further design decisions.

> **All seven files in this folder supersede their transplant-era versions.** An earlier revision
> instructed implementers to reproduce a prior project's visual system verbatim — same palette,
> same type pairing, same entity swatches, with a 1:1 token rename map documenting the copy. **That
> instruction is withdrawn.** If you are reading a copy of any of these documents that contains a
> section titled *"The transplant rule"*, a *"Token rename map"*, or the phrase *"visual and
> interactive continuity, not reinterpretation"*, it is stale — discard it.

---

## What is inherited, and what is Anneal's own

Anneal has a **reference model**: a shipped Next.js 16 / React 19 / Tailwind v4 / `motion`
application by the same author. It is finished; Anneal is the active project. It exists here to be
learned from, not reproduced. **It is never named in these documents, and none of its product
content, copy, domain vocabulary, branding or subject matter appears anywhere in Anneal.**

The split is roughly **70–90 % inherited / 10–30 % original**, and it is a real budget:

| | |
|---|---|
| **Inherited — structure, mechanics, physics.** This is engineering, tuned in production, and re-deriving it would be vandalism. | Activity-grid and calendar mechanics · the full spring vocabulary and its stiffness/damping band · layout grammar, the z-index ladder and clearances · the dock's floating pill silhouette · backdrop-blur overlay chrome · the FNV-1a deterministic entity-identity algorithm · the procedural sound architecture · the reduced-motion contract · the engineering failure modes · chart floors · the grid intensity formula |
| **Original — identity, surface, signal.** Writing a value copied from the reference model here is a defect. | The entire colour system, both themes · the ten entity swatches · typography · one signature material motif · the occurrence-state vocabulary · the day-cell primitive and progress glyph · empty, first-run and recovery states |

**The line:** changing a spring constant, a z-index, a clearance or the intensity formula is
overspending. Writing an inherited hex value is underspending.

**`design.md` is where colour lives.** Every colour token in Anneal is original, authored there
against measured floors, and reformed for a habit tracker — not inherited, not renamed from
anywhere.

---

## Read in this order

| # | Document | What it holds |
|---|---|---|
| 1 | **[`design.md`](./design.md)** | **The identity.** The thesis, the chosen direction and the two rejected. Colour system with exact values, measured LCh, computed ΔE2000 distances and contrast ratios. The ten-swatch entity palette with its colour-vision report. The mark alphabet for occurrence state. Typography, spacing, radii, elevation, signature surfaces, iconography, accessibility conformance, change control |
| 2 | **[`design-tokens.md`](./design-tokens.md)** | **The implementable artefact.** The `packages/design` TypeScript module that is the source of truth, and the `globals.css` generated from it. Fonts and viewport, the entity-palette algorithm, motion token tables, a metrics quick reference, day-cell and calendar-grid geometry |
| 3 | **[`motion.md`](./motion.md)** | **The physics.** The motion intent map, the full spring vocabulary, choreography per component class, gesture, the reward budget, the procedural sound and haptic catalogue, the reduced-motion contract, anti-patterns, the mid-tier-Android frame budget and degradation order, and the engineering failure modes that already cost real debugging time |
| 4 | **[`UI-UX.md`](./UI-UX.md)** | **The synthesis.** Screen-by-screen layout with exact placement — dock, top chrome, Today, Habits, Tasks, Study, Insights, Partners, Trash, Settings. The five habit-row archetypes. The Activity Grid, including composite intensity and period-scoped schedules. The overlay system that replaces every native dialog. Responsive behaviour at 320 → 2560 px. Copy patterns. PWA |
| 5 | **[`data-visualization.md`](./data-visualization.md)** | **The chart engine.** Chart-type selection per metric shape, the three-tier compatibility model, the `FE-03` conflict and its fix, chart specimens, the chart builder, statistical-honesty rules, drill-down, dashboards, partner-scoped charts |
| 6 | **[`platform-parity.md`](./platform-parity.md)** | **Web + Android.** The open `NG5` conflict, stated first. Repository shape, the token / layout / motion / sound bridges, the web-only primitive inventory with React Native equivalents, component mapping, verification gates |

---

## The five rules that govern everything here

1. **`PRD_Anneal.md` and `TRD_Anneal.md` outrank this document set.** Where a design decision
   conflicts with a `ZF-`, `F-`, `H-`, `T-`, `S-`, `V-`, `P-`, `IA-`, `AR-`, `D-`, `RT-` or `FE-`
   rule, **the rule wins and the design document is wrong.** Within the space they leave open,
   **this set is the authority on identity** — most of all on colour.

2. **Zero friction outranks visual sophistication** (PRD §1.3). One-tap primary log, two-tap
   secondary, never block on optional input, never confirm a reversible action, never lose
   in-progress work, every area within three interactions. If a design fights this, it is the
   design that changes.

3. **Mobile is the reference implementation, not a breakpoint.** Everything is designed at 320 px
   first — **including at 320 px with the on-screen keyboard open** — and verified to 2560 px+. No
   feature is hidden, disabled or degraded at any viewport. Every `ZF-1` primary action lands in
   the one-handed thumb arc. All four safe-area insets are handled, in every orientation. No
   hover-only affordance exists, enforced mechanically by the `hover-hover` variant.

4. **No native browser dialogs, anywhere** (`F-11`, `FE-18`). `alert`, `confirm` and `prompt` are
   banned including in error handling and edge cases, enforced by lint and CI. Every confirmation,
   warning, error, prompt and transient notification is a custom animated in-app surface. On
   Android, `Alert.alert()` is banned on the same grounds.

5. **Tokens are authored in `packages/design` and changed only through change control**
   ([`design.md`](./design.md) §16). Every colour, spring, radius, spacing step and sound preset
   has exactly one definition; web CSS is **generated** from it. A value written twice — once per
   platform — is a parity defect. Inline hex values (`bg-[#...]`) fail review, without exception.

---

## How the numbers in these documents were produced

Every measurement in [`design.md`](./design.md) §3, §4 and §15 was **computed, not estimated**:

- **Colour** was authored as CIE L\*C\*h (D65) targets and resolved to sRGB by reducing chroma
  only, preserving lightness and hue.
- **ΔE2000** from the full CIEDE2000 formula, including the `R_T` rotation term.
- **Contrast** from the WCAG relative-luminance formula.
- **Colour-vision deficiency** from the Machado, Oliveira & Fernandes (2009) severity-1.0 matrices,
  applied in linear sRGB.
- **The entity palette** was found by simulated annealing over per-slot bounds, maximising the
  minimum pairwise ΔE2000 across normal vision and all three dichromacies, subject to a chroma
  budget and an AA-pairing constraint.

Where a value in these documents is a *judgement* rather than a measurement, it says so.

---

## Where Anneal is measurably better than its reference model

Not louder — **better**. Each of these is a defect in the reference model that Anneal fixes, with
the number attached:

| | Reference model | Anneal |
|---|---|---|
| Faint ink contrast | 2.91 : 1 — fails AA | **3.52 : 1** light / **3.66 : 1** dark |
| Focus ring | UA default; a `--border-strong` ring measures 1.70 : 1 and fails `1.4.11` | A dedicated `--focus` token at **≥ 4.59 : 1** against both ground and surface |
| Commit-surface text | ≈ 3 : 1 on the gradient's light end — fails AA | **5.16 : 1** light / **7.24 : 1** dark on a flat fill |
| Entity palette under deuteranopia | worst pair **2.45** ΔE — indistinguishable | worst pair **12.99** ΔE — **5.3× better** |
| Entity palette under protanopia | worst pair **2.67** ΔE | worst pair **12.85** ΔE — **4.8× better** |
| Occurrence state | no equivalent — objects were due or not due | seven states + four modifiers, every one carried by shape, greyscale-auditable |
| Rest-day vs failed-day | no distinction to make | `NOT_SCHEDULED` has no cell at all; `MISSED` has a well and a baseline rule |
| Ambient cost at rest | three permanently animating blurred layers, plus a spinning conic border | **one static masked layer, zero animation at rest** |
| Year-view entrance | uncapped stagger — a 365-cell grid cascades for 1.46 s | capped at **200 ms** total |
| Narrow-viewport text | truncation | the UI sans **narrows via its width axis** to `wdth 82` |

---

## Superseded material

An earlier, pre-transplant draft of this DRD (an original palette and typography, rejecting the
reference model's tactile metaphor outright) is archived at
`docs/archive/pre-transplant-draft/`. It was rejected for going too far, not for being wrong in
principle. **It is not current and must not be restored** — parts of its reasoning were mined for
this revision, but everything here was written fresh.

## Related documents in the Anneal repository

| Document | Location |
|---|---|
| Product requirements | `PRD_Anneal.md` |
| Technical / security requirements | `TRD_Anneal.md` |
| Token source of truth | `packages/design/` |
| Security implementation & frictionless-security UX | `docs/internal-security.md` |
| Vulnerability disclosure policy | `SECURITY.md` |
| Agent working contract | `CLAUDE.md` / `AGENTS.md` |
| Condensed rule summaries | `.claude/docs/` |

---

## What has not been verified

Stated plainly, because these documents will be used to build real software.

**Not built yet — specified, not shipped:**

- **`packages/design` does not exist in the repository yet.** It is specified in
  [`design-tokens.md`](./design-tokens.md) §1 and mandated by `CLAUDE.md` rule 14, and every token
  value in these documents is written to live there — but the package, its emitters and the
  `globals.css`-drift check in `pnpm verify` are all still to be built. Until they are, "the CSS is
  generated" is a design decision, not a fact about the repo.
- **`/grain-field.svg` does not exist yet.** Its asset contract is in
  [`design-tokens.md`](./design-tokens.md) §2.1; the file has not been generated.

**Not verified — no UI exists:**

- **No Anneal UI exists yet**, so none of the release gates in [`design.md`](./design.md) §15.3,
  [`motion.md`](./motion.md) §13 or [`platform-parity.md`](./platform-parity.md) §12 has been run
  against a built application. They are written so they can be automated.
- **The colour-coverage figures (5.73 % Today, 7.71 % Insights) are a computed areal budget from a
  specified layout composition, not a screenshot measurement.** The composition each was computed
  from is recorded so the numbers are reproducible and falsifiable. Re-measure from real
  screenshots the moment a UI exists — [`design.md`](./design.md) §15.3 gate 7 replaces the budget
  with the measurement.
- **The mid-tier-Android frame budget and the degradation order**
  ([`motion.md`](./motion.md) §11.1) are a design decision made in advance, not a profiling result.
  The ranking is deliberate so that degradation is a choice rather than a panic; it still needs a
  real trace on a real device.
- **Thumb-zone reachability** ([`UI-UX.md`](./UI-UX.md) §9.2) is derived from published reach
  models, not from user testing on Anneal's own layout.

> ### ⚠ The highest-risk unverified decision — read this before S1
>
> **`--accent-ember` at density, in dark mode.** Ember is the primary signal: streak, today, active
> nav, due state, the commit surface, and **every filled cell in the Activity Grid**. A year view at
> high adherence is ~365 ember fills. **No one has ever seen that.**
>
> Two specific risks, both judgment rather than measurement, both stated so they can be disagreed
> with:
>
> 1. **Light theme — does a wall of red-brown read as accomplishment or as errors?** Measured,
>    `#b34242` sits ΔE2000 **7.62** from Bootstrap's danger red and **7.71** from Material's error
>    red — closer to canonical error red than this document set's own "clearly different" threshold
>    (4.0) is wide. Its defence is chroma: C\* 52.1 against Material's 68.2, a ratio of 0.76. That
>    defence is real for **one chip** and untested for **365**.
> 2. **Dark theme — does the signal survive the theme switch with its meaning intact?** Dark ember
>    `#e48f87` is L\* 67.9 / C\* 36.0 — ΔE **6.12** from a generic dusty pink and ΔE **22.93** from
>    its own light-theme counterpart. The "less colour, more light" derivation rule
>    ([`design.md`](./design.md) §3.4) is sound optics, but the consequence is that the primary
>    signal is a deep oxide in one theme and a dusty pink in the other. §3.4 says the two themes
>    were "tuned by eye for equal perceived emphasis" — **that tuning cannot have happened, because
>    no screen exists.** Treat that sentence as an intention, not a record.
>
> **The cheap test, to run before `packages/design` is built on top of these values:** render three
> static images using only the tokens — a 365-cell year grid at ~80 % adherence in light, the same
> in dark, and a Today screen with 8 of 9 complete. No app, no framework; a script that emits SVG
> is sufficient. It either settles the highest-risk decision in the system or moves ember while
> moving it is still free. **Do the dark one first.**

**Not verified — needs checking at implementation:**

- **That `next/font/google` exposes the `wdth` axis for Archivo and the `opsz` axis for Literata**
  under the pinned Next.js 16 version, and that both faces' `tnum` feature survives subsetting.
  The width-axis behaviour in [`design.md`](./design.md) §6.1 depends on the first;
  `tabular-nums` everywhere depends on the second. If either fails, the face changes — not the
  requirement.
- **The React Native spring values** in [`platform-parity.md`](./platform-parity.md) §6 for
  `visualDuration`/`bounce` springs must be **fitted and verified by recording both platforms**,
  not converted by formula and assumed.
- **Pre-rendering the sound catalogue** ([`motion.md`](./motion.md) §8.6) is a recorded plan, not a
  built pipeline. Every preset in §8.3 was designed to be pre-renderable, but that has not been
  demonstrated end to end.

**Verified:**

- **Every colour measurement** in [`design.md`](./design.md) §3, §4 and §15 — computed as described
  above, reproducible, and reported including the places where the distinctiveness test does not
  clear 18 ([`design.md`](./design.md) §3.4).
- **The chart ramps** in [`data-visualization.md`](./data-visualization.md) §4.5 — both themes,
  found by constrained search and verified for monotonic L\*, the 3 : 1 non-text floor, the
  subtlety ceiling, and adjacent-series separation under all three dichromacies.
- **The day cell's facet geometry** ([`design.md`](./design.md) §5.1.1) — area loss, chamfer
  resolution at all four rendered sizes, and the fill's top-edge behaviour at every fraction.
- **The four state/modifier collisions** ([`design.md`](./design.md) §5.2.1), including the
  `--frozen-ring` token that resolves the `FROZEN`-over-fill case in both themes.

**Corrected in this revision — recorded so the changes are auditable:**

| Was | Now |
|---|---|
| `--chart-1…6` aliased the accent family; only the light L\* ladder published | A **dedicated ramp per theme**. The dark aliases were non-monotonic and collapsed to ΔE **4.09** under deuteranopia; the new worst case is **8.82** ([`data-visualization.md`](./data-visualization.md) §4.5) |
| `--chart-*` used everywhere but **emitted nowhere** — an S1 blocker | Emitted in `color.ts`, the generated CSS, and the `@theme` bridge ([`design-tokens.md`](./design-tokens.md) §1.1, §2) |
| The day cell was a plain rounded square | **The facet** — the grain motif at cell scale ([`design.md`](./design.md) §5.1.1) |
| 7 of 28 state/modifier combinations collided or were undefined | All resolved normatively ([`design.md`](./design.md) §5.2.1) |
| `--surface-raised` contrast published as 1.10 / 1.24 | Corrected to the measured **1.07 / 1.14** ([`design.md`](./design.md) §3.3) |
| A "ΔE ≥ 18 vs the corresponding accent" gate with no definition of *corresponding* | **Withdrawn.** The all-five minimum table is now the test ([`design.md`](./design.md) §3.4) |
| "Nothing animates at rest" readable as "nothing needs to feel alive" | The **liveness contract** ([`motion.md`](./motion.md) §1.1) |
| Grid intensity divided by **the maximum count observed over the visible range** — so a 3-of-5 day read as perfect, and one bulk backfill permanently deflated the year | Divided by **the day's own obligation** ([`design.md`](./design.md) §3.7.1). The inherited formula is untouched; only the denominator's definition changed. `H-49` required this and the old reading satisfied neither of its clauses |
| Three grid scopes — Month, Year, Rolling | **Four.** A **Week** scope, specified as a matrix of 7 day columns × one row per entity, answering *which habit* rather than *which day* ([`UI-UX.md`](./UI-UX.md) §6.1.1) |
- **The `@shadcn/chart` / `FE-03` conflict** — confirmed by inspecting the live registry source,
  not assumed. The required modification is in
  [`data-visualization.md`](./data-visualization.md) §3.1.

**Open, and not resolvable here:**

- **The wordmark and mark are provisional** and will be replaced. Nothing in this design system
  encodes their shape, proportions or colours — see [`design.md`](./design.md) §11.3 for the
  constraints a future mark must satisfy.
- **The mobile security delta is still unwritten** ([`platform-parity.md`](./platform-parity.md)
  §1.2): keystore-backed bearer tokens, the encrypted native store, the partner-data cache denylist,
  and extending `F-11` to `Alert.alert()`. `TRD_Anneal.md` §35 is one of the sections missing from
  the truncated TRD — see [`../roadmap.md`](../roadmap.md) `OD-1`. Slice **S18** is marked
  `BLOCKED-ON-TRD §35`.

**Resolved since first publication:**

- **The `NG5` conflict is closed (2026-07-31).** `NG5` is withdrawn and `AR-11` makes `apps/mobile`
  a v1 target — `PRD_Anneal.md` §2.3. [`platform-parity.md`](./platform-parity.md) §1 is kept as the
  decision record. Build order is [`../roadmap.md`](../roadmap.md); Android is slice **S18**.
