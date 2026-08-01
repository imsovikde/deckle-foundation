# Anneal — S1 build prompt for Claude Code

> **Paste the section marked `=== PROMPT ===` into Claude Code, running in
> `C:\Users\imsov\OneDrive\Desktop\Anneal`.** Everything before it is context for you, Rohit —
> it is not part of the prompt.

---

## Why this prompt is shaped the way it is

A design audit on 2026-07-31 recomputed every number in the DRD from scratch. The colour science
held: all 18 ground/ink LCh triples, every contrast ratio, the entity palette's colour-vision
report and the whole quantity ramp reproduced **exactly**. Seven defects were found and have now
been fixed in the design documents. Three of them would have made S1 unbuildable or wrong:

| Defect | Why it mattered for S1 |
|---|---|
| `--chart-1…6` used throughout `data-visualization.md` but **emitted nowhere** | S1's gate says "no inline hex anywhere". The engineer had to either invent six colours or hardcode them later. Now emitted in both themes |
| The chart ramp aliased the accent family, and only the **light** ladder was published | The dark ladder was non-monotonic and collapsed to **ΔE 4.09** under deuteranopia. Now a dedicated ramp, worst case **8.82** |
| 7 of 28 state/modifier combinations collided or were undefined | The day-cell component is built in S9 but its **tokens** are S1. `--frozen-ring` exists now because `--accent-celadon` measures 1.61 : 1 on the dark ember fill |

**The single most important instruction in the prompt below is the ember density test.** It runs
*before* any token code, it depends on nothing, and it is the one cheap chance to move the primary
signal colour while moving it is still free. If you skip it, you inherit that risk through twenty
slices.

## What to do with the result

Claude Code will stop twice and ask you to look at something. **Both stops are real gates, not
progress reports.** The manual-verification rule in `CLAUDE.md` applies: only your explicit yes
advances the slice, and Claude never marks S1 `done`.

---

=== PROMPT ===

Read `CLAUDE.md` first and follow it exactly — especially the commit rules (signed, authored by
Rohit alone, no AI attribution of any kind) and the manual-verification gate. Do not mark any
roadmap slice `done`; that is Rohit's call alone.

You are building **slice S1** from `docs/roadmap.md`: `packages/design`, the token source of
truth. Nothing visual may be built before it. Work only within S1's scope — if you find yourself
writing a React component, you have left the slice.

## Before you write any code — read these, in this order

1. `docs/roadmap.md` → S1 in full, including the **three new gates** and the pre-S1 note.
2. `docs/design-system/README.md` → the whole file. Pay attention to
   **§ What has not been verified**, and especially the box titled *"The highest-risk unverified
   decision"*.
3. `docs/design-system/design.md` → §3 (colour), §5.1.1 (the facet), §5.2.1 (the four collisions),
   §7, §8, §13, §16.
4. `docs/design-system/design-tokens.md` → §1–§7. This is your implementation target.
5. `docs/design-system/data-visualization.md` → §4.5 only — the `--chart-*` ramp is a **token**
   concern and therefore S1's, not S12's.
6. `docs/design-system/platform-parity.md` → §3 (the token bridge).

The DRD is subordinate to `PRD_Anneal.md` and `TRD_Anneal.md`. If you find a conflict, stop and
raise it rather than choosing.

## Task 0 — the ember density test. Do this FIRST, before `packages/design` exists.

`--accent-ember` is the primary signal and appears on every filled Activity Grid cell. **No one has
ever seen it at density.** Measured, it sits ΔE2000 7.62 from Bootstrap's danger red; in dark mode
it becomes `#e48f87`, ΔE 6.12 from a generic dusty pink.

Write a standalone throwaway script (`scripts/tmp-ember-test.mjs`, deleted afterwards — do not
commit it) that emits three **static SVG files** to a scratch directory, using only literal hex
values from `design.md` §3.3/§3.4. No React, no framework, no `packages/design` — this must run
before the token module exists.

1. `year-light.svg` — a 365-cell year grid, 12 mini-grids of 8 px facet cells at `gap-[2px]`,
   ~80 % of days filled at varying quantity-ramp buckets, on `--background` `#f3e7e0`.
2. `year-dark.svg` — the same grid on `#1d1713` using the dark ramp.
3. `today-light.svg` — a Today screen approximation at 390 × 844: eight habit rows with 28 px
   facet cells, seven filled, plus the dock pill silhouette with the ember progress disc.

Use the **facet** outline from `design.md` §5.1.1 (`M5.5,1.5 L22.5,1.5 L22.5,18.5 L18.5,22.5
L1.5,22.5 L1.5,5.5 Z` on a 24×24 viewBox, chamfer 4) and the five ramp buckets from §3.7 —
light `#d49b92 #cd867e #c5706a #bc5a56 #b34242`, dark `#815c56 #996962 #b1756e #ca827a #e48f87`.

**Then stop.** Present the three files to Rohit and ask him directly:

> Does the dark year grid read as accomplishment, or as a wall of pink? Does the light one read as
> a page full of errors? Does the facet read as a deliberate form, or as a rounded square with a
> rendering bug?

**Do not proceed to Task 1 until he answers.** If he wants ember moved, it moves now — changing a
hex before the token module exists costs nothing; changing it afterwards touches every file.

## Task 1 — `packages/design`

Build exactly the structure in `design-tokens.md` §1: `color.ts`, `motion.ts`, `space.ts`,
`sound.ts`, `type.ts`, `index.ts`, plus `scripts/emit-css.ts` and `scripts/emit-native.ts`.

**Hard constraints, all enforced by `CLAUDE.md` rule 14 and TRD `AR-09`:**

- **Zero platform imports.** No `react`, no `react-native`, no DOM types, no Node built-ins in
  `src/`. The emitter scripts may use Node; the token module may not.
- **Every value transcribed from the DRD, none invented.** If a value you need is not in the
  documents, stop and say so — do not choose one. This is the rule the previous revision broke by
  referencing `--chart-*` without defining it.
- **Both themes emit**, including `--chart-1…6` and `--frozen-ring`, which are new.
- The quantity ramp is a **pure function** (`design-tokens.md` §1.2), because `color-mix()` has no
  React Native equivalent. Web gets the CSS form as well and the two must produce identical values.
- The intensity formula is **inherited verbatim** and must not be touched:
  `n === 0 ? 0 : Math.min(1, 0.25 + (n / max) * 0.75)`. The interpolation *space* is OKLab and that
  part is Anneal's.

## Task 2 — the verification script. This is a new S1 gate and the most valuable thing you will build.

Write `scripts/check-design-tokens.mjs`, wired into `pnpm verify`. It must **recompute from the
emitted tokens** — never from hardcoded expectations — and fail CI on any drift:

- **WCAG contrast** from the relative-luminance formula, for every pair in `design.md` §3.3, §3.5,
  §15.1 and `data-visualization.md` §4.5.
- **CIEDE2000** including the `R_T` rotation term, for the quantity ramp steps (§3.7) and the
  entity palette (§4.1).
- **CVD simulation** using the Machado, Oliveira & Fernandes (2009) severity-1.0 matrices applied
  in **linear sRGB**, for the entity palette and both chart ramps.
- **The chart ramp's own gates:** monotonic L\* in both themes, every stop ≥ 3 : 1 against its
  theme's `--surface`, at most one cool stop (hue 160–200), and adjacent-series ΔE2000 ≥ 8 under
  deuteranopia and protanopia.
- **The subtlety ceiling** (§3.4): primary C\* ≤ 79, supporting ≤ 55, no more than one accent
  above C\* 60; grounds under C\* 6.

Sanity-check your implementation before trusting it: black-on-white must be exactly **21.00**, and
`#b34242` must resolve to **L\* 44.1, C\* 52.1, h 28.2**. If either is off, your colour maths is
wrong and every number it produces is worthless.

These figures are currently correct — they were verified independently — but only by hand. This
script makes them **permanently** falsifiable, which is the difference between a document that
claims rigour and one that has it.

## Task 3 — `/grain-field.svg`

Produce the asset per `design-tokens.md` §2.1 and `design.md` §2.1: a single static SVG, a 24-cell
polygonal grain-boundary network stroked at 1 px, `preserveAspectRatio="none"`, consumed as
`mask-image` + `background-color: currentColor` so it takes the theme's ink. **No animation, ever.**

Make the polygon network share the facet's diagonal bias (top-left ↘ bottom-right) so the ground
and the day cells read as one material — that relationship is the point of §5.1.1, and an
uncorrelated network throws it away.

## Definition of done — S1

Report each explicitly; do not summarise them as "verified":

- [ ] Emitter output is **byte-identical** to `globals.css`; `pnpm verify` fails on drift.
- [ ] No inline hex, spring or radius anywhere in the repo.
- [ ] Both themes emit, including all six `--chart-*` tokens and `--frozen-ring`.
- [ ] `design.md` §15 contrast figures reproduce **from the emitted tokens**.
- [ ] `check-design-tokens.mjs` passes and is wired into `pnpm verify`.
- [ ] `packages/design` builds for the React Native target (`AR-03`) and imports nothing platform-specific.
- [ ] `/grain-field.svg` exists and matches its asset contract.

Then **stop and ask Rohit whether he has manually verified this slice himself** — run the emitter,
diff the CSS, look at the grain field on a real screen. Per `CLAUDE.md`, only his explicit yes
advances the roadmap, and **you never mark a slice `done`**. You may set `verify green`.

## Things that will go wrong, and what to do

- **A DRD value looks wrong.** Say so and stop. Do not fix it silently — `design.md` §16 is change
  control and the token values are load-bearing across seven documents.
- **`pnpm verify` needs pnpm 11 and this machine has 9.15.9.** That is S0's job. If S0 is not done,
  stop and say so rather than working around it.
- **You want to write a component to "test" the tokens.** Don't. S1 has no UI; that is S2. A
  colour is verified by measurement, not by rendering a div.
- **The `.claude/docs/` files** hold the detail that `CLAUDE.md` summarises — read them when a task
  needs them, not by default.

=== END PROMPT ===
