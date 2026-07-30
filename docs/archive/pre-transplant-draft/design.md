# Design Requirements Document — Token Layer

> **Provenance.** This system's token structure, spring-physics vocabulary, and
> interaction patterns are adapted from a prior local project by the same author;
> the exact tuned constants are reused as a deliberate baseline and cited as
> such. Product content, mechanics, information architecture, colour, typography,
> and the material metaphor are Anneal-original throughout.

`PRD_Anneal.md` §2.2 lists "no visual design specification" as an explicit
non-goal (NG1), deferring it to a DRD. This file, together with `motion.md` and
`UI-UX.md`, **is** that DRD. It has the same standing as the PRD and TRD, and
the same precedence order: **where this file conflicts with the TRD on anything
security-relevant, the TRD wins. Where it conflicts with zero friction
(PRD §1.3, ZF-1–ZF-7), zero friction wins.**

Read order: **`design.md` (this file) → `motion.md` → `UI-UX.md`.** Tokens,
then the physics applied to them, then the screens assembled from both.

---

## 1. Design direction

### 1.1 The one-sentence commitment

**Anneal looks like a well-made instrument that runs warm** — a calm, matte,
low-chroma grey substrate with precise typography and hairline structure, across
which a single expressive channel of *heat* accumulates in proportion to real
work done.

### 1.2 Why this direction and not another

The product's name is its brief. Annealing is a heat treatment: you take a
material that has become hard and brittle from being worked, hold it warm, and
let it cool slowly. The result is not a harder material — it is a **tougher**
one, with the internal stresses relieved and the grain restructured, so it bends
instead of snapping.

That is precisely the behavioural claim in the PRD:

- **P-43** — comeback milestones are the most important gamification decision,
  because "perfection-only reward systems cause abandonment at the first miss."
- **H-41** — a freeze token is consumed automatically on a would-be miss so the
  streak survives without the user doing anything.
- **P-57** — accrued progress is never taken away as punishment.
- **P-56/P-59/P-60** — no shaming, no loss-framed language, no anxiety
  notifications.

A design system for this product must therefore be able to express **warmth that
accumulates** and must be structurally incapable of expressing **punishment**.
Those two constraints do most of the work below. They are why there is a heat
ramp and no red-for-failure; why `MISSED` is rendered as *absence* rather than as
an alarm; why the most saturated colour in the product is reserved for the thing
the user did, not the thing they didn't.

### 1.3 The signature element

**The Activity Grid is the signature element, and heat is its language.**

Everything else in the system is deliberately quiet so that one surface can be
loud. The grid (PRD V-15) is the only place where the full five-step heat ramp
appears at scale; everywhere else heat is a single accent, a rim, or a hairline.
Full specification in `UI-UX.md` §6.

### 1.4 What this system refuses to be

| Refused | Because |
|---|---|
| A dashboard of coloured status pills | Green/amber/red status coding imports a pass/fail moral frame the PRD forbids (P-56). Anneal has seven occurrence states (§5.7), not three, and none of them is a failure. |
| A gamified, badge-encrusted surface | P-58 prohibits artificial scarcity and engagement loops. Milestones are quiet marks in a timeline, not trophies. |
| A skeuomorphic paper product | See §2. |
| A neutral, opinion-free "clean SaaS" grey | The user is being asked to show up daily for years. A surface with no warmth in it has nothing to give back. |

---

## 2. Material metaphor — the decision

**Decision: annealed metal, not paper. A hybrid, weighted heavily toward the
instrument end, with physicality confined to motion and one material property.**

### 2.1 The three options considered

1. **Carry a tactile physical-object metaphor forward in muted form** — paper
   grain, perforated edges, cards that are dragged and tilted like objects,
   procedural mechanical-switch sound on every control. This is the metaphor of
   the prior project this system's engineering is adapted from, where it fitted
   that product's domain exactly.
2. **Replace it with a clean instrument / data-surface metaphor** — flat matte
   surfaces, hairline rules, precise numerals, no simulated material.
3. **Hybrid.**

### 2.2 The choice, and the reasoning

**Option 3, resolved as follows.**

**Rejected: simulated material on surfaces.** No paper grain, no perforated
edges, no drop-shadow-as-physical-thickness, no per-entity generated texture, no
drag-to-reposition objects, no 3-D pointer tilt on content. Four reasons, in
descending order of weight:

- **ZF-1 and ZF-7 are load-bearing and physical metaphors tax them.** An object
  that can be dragged, tilted, and thrown implies a spatial workspace the user
  must arrange. Anneal's primary surface is a list of things to complete in one
  tap. Every gram of implied physics is a gram of implied *arrangement work*,
  and arrangement work is exactly the friction ZF-1 exists to delete.
- **The 320px reference implementation cannot afford it.** Grain overlays,
  masks, per-item canvases and tilt handlers are cost paid on every item, on the
  device where PRD V-ZF-04 demands a five-year chart in under two seconds on
  mid-range mobile.
- **Tone.** Anneal holds free text classified `SENSITIVE` by default
  (TRD §10) — skip reasons, notes, review answers, health-adjacent content the
  product does not ask for but will receive. It also holds real accountability
  relationships between two named people. A product with that content should
  feel like a well-made private instrument, not a craft object.
- **It is the previous project's identity.** Paper-and-postage was the right
  answer to a different question. Reusing it would be inheritance, not design.

**Kept: physicality in time, not in surface.** Everything in `motion.md` is
spring-based, mass-and-damping physics — nothing eases on a bezier where a spring
would read as weight. Press states travel. Sheets have inertia. The hold-to-
confirm ring fills at a real rate you can feel. The interface has *weight*; it
just does not have *texture*.

**Kept: exactly one material property — temperature.** Heat is the single
metaphor-carrying channel in the entire system, and it is spent only on the
accumulation of real work (§4.4). Because it is the only one, it never has to
compete, and it stays legible at every scale from a 10px grid cell to a
full-bleed Insights chart.

**Kept: procedural sound as an architecture, not as a mechanical-keyboard
sound.** The synthesis engine (layered oscillators and filtered noise, a
semantic-name → preset map, a document-level binder, an output compressor patch)
is adopted wholesale in `motion.md` §8. What is *not* adopted is a global
keyboard-switch layer firing on every `pointerdown`. Anneal's PRD F-04 caps sound
at one per 300ms and F-03 forbids sound on anything the user did not just
directly do; a document-level switch layer fights both. Anneal binds sound to
**semantic events only**, never to raw pointer traffic.

### 2.3 The one-line test for future contributors

> If a proposed treatment simulates a substance, cut it. If it simulates
> **mass, inertia, or temperature**, keep it.

---

## 3. Typography

### 3.1 The pairing decision

| Role | Family | Why |
|---|---|---|
| **UI / body** | **Geist Sans** (variable, 400–700) | Drawn specifically for dense product interfaces; larger x-height and tighter sidebearings than the obvious default, so a 13px table row stays legible at 320px. Distinct enough that the product does not read as a template. |
| **Readout / numerals** | **Geist Mono** (variable, 400–600) | Metrically harmonised with Geist Sans, so the two mix inside one line without a baseline fight. Unambiguous `0/O` and `1/l`. |

**One superfamily, two voices.** The decisive factor is not aesthetic: both are
SIL Open Font License and self-hostable, which is a hard requirement under
TRD FE-01 (`font-src 'self'` — no wildcard, no CDN). A pairing that needs a
third-party font host is not deployable on this product. Both are subset and
served from the origin; `font-display: swap`; the variable axis is used so
exactly two files ship.

**Rejected: a serif display face.** A serif would push toward "editorial" —
warm, but the wrong warmth. The instrument metaphor wants its expressive voice in
the *numbers*, not in the headings, because in Anneal the numbers are the
content. Large figures set in Geist Mono read as a gauge; the same figures in a
display serif read as a magazine pull-quote.

### 3.2 The mono is not decorative — it is a semantic assignment

**Geist Mono is used for, and only for, quantities whose digits change and whose
columns must align:**

streak counts · adherence and coverage percentages · Consistency Score (P-37) ·
retention and calibration figures (§7.7) · review-debt and backlog counts · due
counts · token balances (H-40) · date and time stamps · durations · chart axis
ticks and tooltip values · the Activity Grid preview readout · export file sizes
and record counts.

**Geist Sans is used for everything else**, including headings, entity names,
buttons, and all free text.

Rule: **any element rendering a number that can change carries
`font-variant-numeric: tabular-nums`**, in either family. A streak counter that
reflows from 9 to 10 is a defect. `slashed-zero` is additionally enabled in
export filenames, IDs, and the import/export screens.

### 3.3 Scale

Mobile-first. Every size below is the 320px value; §7.3 lists the two sizes that
step up above 768px. Line heights are unitless.

| Token | Size | Line | Weight | Tracking | Used for |
|---|---|---|---|---|---|
| `--text-readout-xl` | 48px | 1.0 | 500 | −0.03em | The single hero figure on Habit detail / Consistency Score |
| `--text-readout-lg` | 32px | 1.05 | 500 | −0.02em | Quick Stats primary figures |
| `--text-readout-md` | 20px | 1.1 | 500 | −0.01em | Inline stat figures, dock streak |
| `--text-title` | 20px | 1.25 | 600 | −0.015em | Screen titles |
| `--text-heading` | 16px | 1.3 | 600 | −0.01em | Section headings, modal titles |
| `--text-body` | 15px | 1.5 | 400 | 0 | Entity names, prose, notes |
| `--text-body-sm` | 13px | 1.45 | 400 | 0 | Secondary rows, metadata |
| `--text-label` | 12px | 1.35 | 500 | 0.01em | Form labels, chips, tab labels |
| `--text-micro` | 11px | 1.3 | 500 | 0.04em | Uppercase eyebrows, axis ticks, kbd hints |

**Floors, non-negotiable.** 11px is the absolute minimum anywhere in the
product, it is never used for anything a user must read to make a decision, and
it is never the only place a fact appears. Body copy never goes below 15px on
mobile — a habit app is used one-handed, at arm's length, often in poor light.

**Long-form measure** is capped at `65ch`. Only Settings copy, consent text
(P-33), confirmation bodies (F-14), and the score explanation (P-39) are
long-form; everything else is list-shaped.

### 3.4 Casing

Sentence case everywhere, including buttons and headings. Uppercase is permitted
only in `--text-micro` eyebrows, and never for anything longer than three words —
uppercase destroys word-shape recognition, which is the thing that makes a dense
list scannable. No all-lowercase styling: it reads as a brand affectation, and
Anneal's content is the user's own words.

---

## 4. Colour

### 4.1 Structure

The semantic layering — `background` / `surface` / `border` / `foreground`,
each tiered by weight, plus one accent family — is adapted from the prior
project. **The values are Anneal's own and every one below has been measured.**

Tokens are declared as CSS custom properties on `:root` and `.dark`, then
exposed to Tailwind v4 through `@theme inline`. No component ever writes a raw
hex value.

### 4.2 Neutrals and text

Every contrast figure below is a computed WCAG 2.1 ratio against `--bg` for that
theme, verified numerically rather than estimated.

**Light**

| Token | Hex | vs `--bg` | Contract |
|---|---|---|---|
| `--bg` | `#F4F4F5` | — | Page canvas |
| `--surface` | `#FFFFFF` | 1.09 | Cards, rows, panels |
| `--surface-raised` | `#FFFFFF` | 1.09 | Dock, popovers, modals — elevation carried by shadow, not fill |
| `--surface-sunken` | `#ECECF1` | 1.13 | Inset wells, progress tracks, empty grid cells |
| `--border` | `#E2E2E6` | 1.14 | **Decorative separators only** |
| `--border-strong` | `#C7C7CE` | 1.54 | Emphasised separators, table rules |
| `--border-interactive` | `#8C8C96` | **3.03** | Any border that is the sole boundary of a control |
| `--fg` | `#18181B` | **16.12** | Primary text (AAA) |
| `--fg-weak` | `#46464E` | **8.50** | Secondary text (AAA) |
| `--fg-faint` | `#63636D` | **5.40** | Tertiary text (AA normal) |
| `--fg-ghost` | `#8C8C96` | **3.03** | Non-text marks only — grid rules, disabled glyphs |

**Dark**

| Token | Hex | vs `--bg` | Contract |
|---|---|---|---|
| `--bg` | `#0E0E10` | — | Page canvas |
| `--surface` | `#161619` | 1.20 | Cards, rows, panels |
| `--surface-raised` | `#1E1E22` | 1.44 | Dock, popovers, modals — dark elevation must lighten |
| `--surface-sunken` | `#202025` | 1.53 | Inset wells, tracks, empty grid cells |
| `--border` | `#2A2A30` | 1.62 | **Decorative separators only** |
| `--border-strong` | `#3C3C44` | 2.13 | Emphasised separators |
| `--border-interactive` | `#62626B` | **3.19** | Sole boundary of a control |
| `--fg` | `#F2F2F4` | **17.25** | Primary text (AAA) |
| `--fg-weak` | `#B4B4BC` | **9.36** | Secondary text (AAA) |
| `--fg-faint` | `#8A8A94` | **5.64** | Tertiary text (AA normal) |
| `--fg-ghost` | `#62626B` | **3.19** | Non-text marks only |

**Two rules that come straight out of these numbers:**

1. **`--border` at ~1.2:1 cannot be the only thing defining a control.** WCAG
   1.4.11 requires 3:1 for the visual boundary of a user-interface component.
   Any control whose edge is its only affordance uses `--border-interactive`.
   Controls that also carry a fill or a ≥4.5:1 label may use `--border`.
2. **The tertiary text tier passes AA at 5.4:1 / 5.6:1.** This is a deliberate
   correction to the pattern being adapted from, where the faint tier sat near
   2.5:1 and failed. Anneal has no failing text tier. `--fg-ghost` exists for the
   cases that genuinely want a lighter mark, and it is **prohibited on text.**

### 4.3 Accent and semantic colour

| Token | Light | vs bg | Dark | vs bg | Meaning |
|---|---|---|---|---|---|
| `--accent` | `#B4531A` | **4.56** | `#E8894A` | **7.45** | Completion, primary action, focus ring |
| `--accent-hover` | `#9C4514` | 5.83 | `#F09A61` | 8.72 | Hover / pressed |
| `--accent-subtle` | `#FBEFE6` | — | `#2A1A0F` | — | Accent-tinted fills |
| `--accent-on` | `#FFFFFF` | **5.01** on accent | `#14100C` | **7.31** on accent | Text on an accent fill |
| `--frost` | `#1F6F84` | **5.21** | `#6FC3D6` | **9.60** | `FROZEN` only (H-41) |
| `--frost-subtle` | `#E6F2F5` | — | `#10262C` | — | Frost-tinted fills |
| `--caution` | `#7A5C0E` | **5.68** | `#D6B15E` | **9.47** | Low confidence (V-31), coarsened granularity (V-ZF-05), imported data (V-33) |
| `--danger` | `#A5342B` | **6.11** | `#E8776A` | **6.68** | Destructive controls only |
| `--danger-subtle` | `#FAECEA` | — | `#2A1512` | — | Destructive fills |

**The single most important colour rule in this document:**

> **`--danger` may only be used on a control that destroys data.** It is never
> applied to a `MISSED` day, a broken streak, a declining trend, an overdue task,
> an unmet target, review debt, or a low retention score. Those are facts about
> the user's week, and PRD P-56, P-59 and P-60 forbid rendering them as alarms.

Red in Anneal means *"this will delete something"* and nothing else. A user who
has seen red exactly twice — once on Empty Trash, once on Delete Account —
correctly reads it as danger. A user who sees red every time they miss a workout
has learned that the app is disappointed in them, and will stop opening it.

**Rejected: green.** There is no positive/success green anywhere in the system.
Adding one would create an implicit green-good / red-bad axis, and Anneal's
seven-state model has no such axis — `SKIPPED` is a legitimate decision (H-32,
H-34), `PARTIAL` is real progress, `FROZEN` is the system protecting the user.
Completion is `--accent`, and the absence of completion is the absence of accent.

### 4.4 The heat ramp

Five steps, used **only** for accumulated activity intensity: the Activity Grid
(V-15, driven by the H-49 daily score), calendar-intensity charts (V-02), and
partner comparison grids (P-52). It is never used as a categorical palette.

**Light** — empty cell `--grid-empty: #ECECF1`

| Step | Hex | Step separation | `--fg` on it |
|---|---|---|---|
| L0 empty | `#ECECF1` | — | 15.44 |
| L1 | `#F3C596` | **1.35** vs L0 | 11.17 |
| L2 | `#E79E5D` | **1.40** vs L1 | 7.97 |
| L3 | `#D0752B` | **1.51** vs L2 | 5.28 |
| L4 | `#A85212` | **1.61** vs L3 | 3.27 |
| L5 | `#763008` | **1.77** vs L4 | 1.85 |

**Dark** — empty cell `--grid-empty: #202025`

| Step | Hex | Step separation | `--fg` on it |
|---|---|---|---|
| L0 empty | `#202025` | — | 11.30 |
| L1 | `#523015` | **1.38** vs L0 | 10.48 |
| L2 | `#78471D` | **1.52** vs L1 | 6.91 |
| L3 | `#A26424` | **1.61** vs L2 | 4.28 |
| L4 | `#CE8632` | **1.61** vs L3 | 2.65 |
| L5 | `#F2AC63` | **1.53** vs L4 | 1.73 |

**Honest statement of the weak link.** The L0→L1 and L1→L2 steps sit at
1.35–1.40:1. That is inherent to fitting five saturated steps between an empty
cell and a hot one, and it is below what a user with low vision can reliably
separate. Three mandatory mitigations follow, and **none of them is optional**:

1. **Colour is never the sole carrier of intensity (V-21).** Every grid cell
   carries a second, geometric channel — see `UI-UX.md` §6.3.
2. **Every cell is inspectable.** Hover, long-press, or keyboard focus yields the
   exact figure and its per-module breakdown (`UI-UX.md` §6.4). Nobody has to
   read a shade to get a number.
3. **Settings → Accessibility → "High-contrast grid"** collapses the ramp to
   three steps (L0, L2, L5) plus distinct pattern fills, raising every adjacent
   separation above 2.5:1. This setting is not buried; it is one of five entries
   on the Accessibility panel.

Additionally: L4 and L5 fall below 4.5:1 against `--fg` in light mode, so **text
is never placed on L4/L5 in light or on L4/L5 in dark.** Cell labels, where
shown, sit outside the cell.

### 4.5 Occurrence-state vocabulary

PRD §5.7 defines seven states and V-32 makes their visual distinction mandatory:
"collapsing them into one 'not done' category is prohibited." This is the hardest
colour problem in the product, and it is not solved with colour alone.

| State | Fill | Geometry | Colour | Never |
|---|---|---|---|---|
| `COMPLETED` | Solid | Full round-rect | `--accent` | — |
| `PARTIAL` | Solid, lower portion only, to the logged fraction | Full round-rect outline, partial fill | `--accent` | Shown as a fraction of a "failure" |
| `SKIPPED` | None | Outline + one horizontal centre bar | `--fg-weak` | A downward mark, a strike-through, or any red |
| `FROZEN` | `--frost-subtle` | Outline + a small centred asterisk mark | `--frost` | Shown as a miss with an excuse |
| `PAUSED` | 45° hairline hatch | Outline | `--fg-ghost` | Interactive |
| `MISSED` | None | **Dashed** outline, no interior mark | `--fg-ghost` | `--danger`. Ever. |
| `NOT_SCHEDULED` | None | No outline — the cell is simply empty | — | Rendered at all |

Four things this table is doing deliberately:

- **`MISSED` is the only dashed outline, and the only state with no interior
  mark.** It reads as *absence*, which is what it is. It is the quietest state in
  the set, not the loudest.
- **`SKIPPED` is level.** A horizontal bar, not a slash, not a cross. This is the
  visual analogue of the sound spec's "neutral, level, not a downward tone"
  (§11.1) and of H-34's requirement that skipping is never framed as cheating.
- **`FROZEN` is the one place cold is good.** `--frost` is the only cool hue in
  the product, reserved for the single mechanic that exists to protect the user
  (H-41). It is a *quench* — the deliberate cooling step that keeps the material
  from cracking. It should feel like relief.
- **`PARTIAL` shares `COMPLETED`'s hue and differs in fill height only.** Same
  family, unresolved — exactly parallel to the sound requirement in §11.1.

Each state additionally carries a `data-state` attribute and an `aria-label`
naming the state in words. **A screen reader user gets the full seven-state
distinction with no colour at all.**

### 4.6 Entity tints

Users assign an optional colour to habits, lists, subjects and tags. This is a
**fixed set of eight named tints**, not a free colour picker and not a
hash-derived value.

`ember` · `clay` · `moss` · `slate` · `frost` · `iris` · `plum` · `sand`

Three reasons the set is fixed and small:

1. **CSP.** Under TRD FE-01 (`style-src 'nonce-…'`, no `unsafe-inline`) a
   server-rendered `style="background:#…"` attribute is blocked. Arbitrary
   per-entity colour therefore cannot be server-rendered at all. A fixed set maps
   to `data-tint="moss"` and resolves in the stylesheet — see §8.1.
2. **Contrast is verifiable.** Eight tints × two themes is a matrix that can be
   checked once and asserted in CI. An open picker cannot be.
3. **Tint is never load-bearing.** It aids recognition; it never encodes state,
   and it is never the only way to tell two entities apart — the name always
   accompanies it (V-21).

Each tint declares three tokens: `--tint-{n}` (mark), `--tint-{n}-subtle`
(fill), `--tint-{n}-on` (text on the mark). Every `-on` pair is required to
clear 4.5:1 and is asserted by the token test in §9.

---

## 5. Space, size, radius, elevation

### 5.1 Spacing scale

4px base. Tokens, not arbitrary values.

| Token | px | Use |
|---|---|---|
| `--space-0` | 0 | — |
| `--space-1` | 2 | Hairline offsets, icon nudges |
| `--space-2` | 4 | Within a chip |
| `--space-3` | 8 | Icon↔label; tight row padding |
| `--space-4` | 12 | Standard row padding at 320px |
| `--space-5` | 16 | Card padding; screen gutter at 320px |
| `--space-6` | 20 | Card padding ≥768px |
| `--space-7` | 24 | Section spacing; screen gutter ≥768px |
| `--space-8` | 32 | Major section spacing |
| `--space-9` | 48 | Screen-level top/bottom rhythm |
| `--space-10` | 64 | Empty-state and landing rhythm |

**Screen gutter** is `--space-5` (16px) below 768px and `--space-7` (24px) at or
above. This is the only spacing value that changes with viewport; everything else
is constant, because a habit list should have the same density on a phone as on a
monitor — density is the point.

### 5.2 Touch targets

| Rule | Value |
|---|---|
| Absolute minimum hit area, any control, any viewport | **44 × 44 px** |
| Minimum spacing between two adjacent independent targets | **8 px** |
| Visual size may be smaller than hit area | Yes — expand with padding or a pseudo-element, never shrink the target |
| Primary log control (ZF-1) on Today | **≥ 48 × 48 px** |

The 44px floor holds at 320px. Where a row cannot fit its controls at 44px each,
the row wraps to two lines — controls are never shrunk and never removed. This is
enforced in the 320px parity test (PRD G7).

### 5.3 Radii

| Token | px | Applied to |
|---|---|---|
| `--radius-cell` | 3 | Activity Grid cells |
| `--radius-sm` | 6 | Chips, tags, kbd hints, inline badges |
| `--radius-md` | 10 | List rows, inputs, buttons |
| `--radius-lg` | 14 | Cards, popovers |
| `--radius-xl` | 18 | Modals, sheets |
| `--radius-pill` | 9999 | Dock, segmented controls, toggles, avatars, the primary orb |

**Rule: pill for controls, `lg`/`xl` for surfaces, `md` for rows, `cell` for
data.** A pill in Anneal means "this is a control you press"; a rounded rectangle
means "this is a surface holding content." The distinction is consistent enough
that it functions as an affordance in its own right on a touch device.

### 5.4 Elevation

Five levels. Shadows are near-neutral and low-opacity — this is a matte system,
and a heavy shadow reads as the plastic depth the material decision rejects.

| Level | Light | Dark |
|---|---|---|
| `--elev-0` | `none` | `none` |
| `--elev-1` | `0 1px 2px rgb(0 0 0 / 0.05)` | `0 1px 2px rgb(0 0 0 / 0.40)` |
| `--elev-2` | `0 2px 6px rgb(0 0 0 / 0.06), 0 1px 2px rgb(0 0 0 / 0.04)` | `0 2px 6px rgb(0 0 0 / 0.45)` |
| `--elev-3` | `0 8px 24px rgb(0 0 0 / 0.08), 0 2px 6px rgb(0 0 0 / 0.04)` | `0 8px 24px rgb(0 0 0 / 0.55)` |
| `--elev-4` | `0 20px 48px rgb(0 0 0 / 0.12), 0 4px 12px rgb(0 0 0 / 0.06)` | `0 20px 48px rgb(0 0 0 / 0.65)` |

Assignment: rows `0` → cards `1` → dock and popovers `3` → modals and sheets `4`.
`--elev-2` is reserved for the hover/press lift in `motion.md` §5.2.

**In dark mode, elevation is carried by `--surface-raised` first and shadow
second.** A shadow on a near-black background is nearly invisible; the lighter
fill is what actually communicates height.

### 5.5 The backdrop-blur adapter

The dock and modal scrims specify `backdrop-filter: blur(20px) saturate(1.4)`.

> **Web adapter — RN equivalent needed later.** `backdrop-filter` has no direct
> React Native equivalent. The RN client substitutes a platform blur view
> (`expo-blur` / `UIVisualEffectView` / `RenderEffect` on Android 12+), and on
> Android below 12 falls back to the opaque path below. See `motion.md` §10.

**Mandatory fallback, on every platform:** `@supports not (backdrop-filter:
blur(1px))` raises the surface to fully opaque `--surface-raised` and darkens the
scrim to `--bg` at 82%. Blur is never the only thing separating a floating
surface from the content behind it — under it there is always a real fill and a
`--border` hairline. This matters because the dock floats over a scrolling list
of the user's own data, and a half-legible dock over half-legible data is worse
than either alone.

---

## 6. Iconography

| Decision | Value |
|---|---|
| Library | **Lucide** |
| Grid / stroke | 24 × 24, 1.75px stroke, round cap and join |
| Rendered sizes | 16 (inline), 18 (row and dock), 20 (nav), 24 (empty states) |
| Colour | `currentColor`, always |
| Semantics | `aria-hidden` by default; an icon-only control carries `aria-label` |

**Adopted:** Lucide as a library — comprehensive, tree-shakeable, geometrically
consistent, actively maintained, and it covers Anneal's full vocabulary without
custom drawing.

**Explicitly not adopted:** the bespoke hand-drawn glyph set and mascot character
from the prior project. Those are that product's identity. Anneal's icon voice is
**geometric and instrument-like**, not illustrative, and Anneal has **no
mascot** — see `motion.md` §7.4 for what replaces the idle-loop technique.

**Stroke width is 1.75, not Lucide's default 2.** At 16px, a 2px stroke on a 24px
grid is visually heavy next to Geist Sans at 400–500 weight; 1.75 sits correctly
against the text without looking thin. Set once via `strokeWidth` on the icon
provider, never per-icon.

**Custom drawing is permitted in exactly one place:** the seven occurrence-state
marks in §4.5. They are not icons — they are a data encoding, they must align to
the grid cell geometry, and no library has them.

---

## 7. Breakpoints

### 7.1 Width breakpoints

Mobile-first, min-width. The named tiers exist because `UI-UX.md` specifies
behaviour at each.

| Name | min-width | The device this is really about |
|---|---|---|
| *(base)* | 320px | **The reference implementation.** |
| `xs` | 375px | Common phone |
| `sm` | 640px | Large phone landscape, small tablet portrait |
| `md` | 768px | Tablet — first tier where a second column is permitted |
| `lg` | 1024px | Laptop |
| `xl` | 1440px | Desktop |
| `2xl` | 1920px | Large desktop |
| `3xl` | 2560px | **Upper bound of the responsive contract (G7)** |

**Above 1440px, layouts stop widening and start adding columns.** Content columns
cap at 720px for reading and 1200px for chart canvases; the remaining width goes
to a second or third column, never to longer line lengths.

### 7.2 Height-driven variants — evaluated and adopted

The prior project defines height-driven Tailwind v4 `@custom-variant`s
(`tall`, `taller`, `fit`). **This is a genuinely good idea for Anneal and is
adopted, renamed to Anneal's semantics, and extended by one.**

The reason it fits: Anneal's densest surfaces are vertically composed. A
full-year Activity Grid is 53 columns × 7 rows plus month labels, weekday labels,
a legend, and a segmented control. Insights stacks a chart canvas, an axis, a
legend, and a series list. Whether those get their tall form is a question about
**height**, and width tells you nothing about it. A 1024 × 600 laptop and a
768 × 1024 tablet want opposite decisions, and a width-only system gets both
wrong.

```css
/* Anneal height variants — adapted from a prior local project's approach. */
@custom-variant short  (@media (max-height: 700px));
@custom-variant tall   (@media (min-height: 860px) and (max-height: 1099.98px));
@custom-variant taller (@media (min-height: 1100px));
@custom-variant roomy  (@media (min-width: 768px) and (min-height: 700px));
```

| Variant | Anneal uses it for |
|---|---|
| `short` | **The addition, and the most important one.** Landscape phone, and any 320px viewport with the on-screen keyboard open. Collapses the Activity Grid to its 12-week form, converts full-height sheets to 90dvh with internal scroll, and drops the dock to its compact composition. This is what makes "fully usable with an on-screen keyboard open at 320px" (PRD §16) an enforceable rule rather than an aspiration. |
| `tall` | Activity Grid expands from 26-week to 53-week; Insights shows the series list below the chart instead of behind a toggle. |
| `taller` | Today shows all three module sections expanded simultaneously; Insights shows chart + data table together (V-21) with no toggle. |
| `roomy` | Gate for anything that needs *both* dimensions — the two-column Habit detail, the side-by-side partner comparison grid (P-52). |

**Rejected from the source pattern:** the `1249.98`-style fractional upper bounds
were needed to avoid a specific overlap; Anneal's ranges are chosen not to
overlap, so `860–1099.98` is the only fractional bound and it exists for the same
reason — to guarantee `tall` and `taller` are mutually exclusive at every
integer and sub-pixel height.

### 7.3 Type steps

Only two tokens change across the whole system, both above `md`:

| Token | <768px | ≥768px |
|---|---|---|
| `--text-readout-xl` | 48px | 60px |
| `--text-title` | 20px | 24px |

Everything else holds its 320px value at 2560px. Body text that grows with the
viewport is a desktop-first habit; a 15px row is correct on both, and holding it
constant is what makes the mobile layout the reference rather than the compromise.

---

## 8. Interactive states

### 8.1 The CSP constraint that shapes all of this

TRD FE-01 mandates `style-src 'nonce-{random}'` with no `unsafe-inline`. Two
consequences that are easy to discover late and expensive to fix:

1. **A server-rendered inline `style` attribute is blocked.** `style-src-attr`
   falls back to `style-src`, and a nonce does not apply to attributes. Any
   markup arriving from the server carrying `style="…"` will not be applied.
2. **Programmatic CSSOM writes are not blocked.** `element.style.setProperty(…)`
   is unaffected, which is how `motion` and React apply styles after hydration.
   Animation is therefore fine; *server-rendered* dynamic styling is not.

**The rules that follow, and they are binding:**

- All static styling is class-based.
- All dynamic values that must exist in server-rendered HTML are expressed as
  **data attributes resolved in the stylesheet** — `data-heat="3"`,
  `data-state="frozen"`, `data-tint="moss"` — never as inline styles. This is why
  §4.4 and §4.6 are closed sets rather than computed values.
- Genuinely continuous values (a chart path, a progress fraction) are applied
  **client-side after hydration** via CSSOM or `motion`, with a server-rendered
  static fallback that is meaningful on its own.

There is a real bonus here: a 365-cell Activity Grid carrying one data attribute
per cell instead of one inline style object per cell is dramatically less DOM
weight and less hydration work, which is exactly what V-ZF-04 needs at 320px.

**Also banned by FE-03:** the `dangerouslySetInnerHTML` theme-flash script that
this pattern is commonly implemented with. Anneal's theme resolves **server-side**
from a non-httpOnly `theme` cookie read in the root layout, which produces the
correct theme in the first byte with no flash and no inline script at all. The
theme toggle writes the cookie and updates the class via CSSOM.

### 8.2 State definitions

| State | Treatment |
|---|---|
| **Rest** | `--surface`, `--border`, `--fg` |
| **Hover** | Fill steps to `--surface-sunken` (light) / `--surface-raised` (dark). Elevation `1`→`2` on cards. **Never the only signal for anything (PRD §16 — hover-only affordances are prohibited).** |
| **Focus-visible** | 2px `--accent` ring, 2px offset, `--radius` + 2. Ring is ≥3:1 against both the control and the page in both themes (measured: 4.56 light, 7.45 dark). Never suppressed. `:focus-visible` only — pointer input does not draw it. |
| **Active / pressed** | `translateY(1px)` plus the press spring in `motion.md` §5.1. Travel is felt, not just seen. |
| **Selected** | `--accent-subtle` fill, `--accent` 1.5px border, `--fg` label. Plus `aria-pressed` / `aria-selected`. |
| **Disabled** | `opacity: 0.45`, `pointer-events: none`, `aria-disabled="true"`. **Always accompanied by a visible reason.** A disabled control with no explanation is a dead end, and dead ends are friction. |
| **Loading** | See §8.3. |
| **Invalid** | `--danger` 1.5px border + `--danger` message below + `aria-invalid`. **Never blocks submission of an optional field (ZF-3).** |
| **Stale** | `--caution` hairline underline on the figure + a "recomputing" chip. Required by H-51: a stale derived value is never shown without indicating a recompute is in flight. |

### 8.3 Loading, and the rule that removes most of it

**ZF-1 means the primary log path has no loading state at all.** The tap
optimistically renders the completed state, writes locally, and reconciles. The
user never waits on the network to record a fact. The failure path is an undo
toast, not a spinner.

Where loading is genuinely unavoidable:

| Duration | Treatment |
|---|---|
| < 150ms | Nothing. Never flash a spinner. |
| 150ms–1s | Skeleton matching the final layout's exact geometry — no reflow on arrival |
| > 1s | Skeleton + a `--fg-faint` line naming what is being computed |
| > 3s | The above + a cancel affordance |

Skeletons animate with a 1.4s opacity pulse between 0.5 and 1.0 — **not** a
translating shimmer gradient, which is expensive to composite and reads as
decoration. Under `prefers-reduced-motion` the pulse holds static at 0.7.

### 8.4 The shadcn / Base UI baseline

Components are built on **shadcn/ui over Base UI** with `class-variance-authority`
for variants, matching the setup proven in the prior project
(`style: base-nova`, `iconLibrary: lucide`, `cssVariables: true`).

Primitives adopted directly: `Button` `Dialog` `Sheet` `Popover` `Tooltip`
`Command` `Tabs` `ToggleGroup` `Switch` `Select` `Progress` `Separator`
`ScrollArea` `Badge` `Skeleton` `Table` `Toast`.

Every one of these is themed from the tokens above and none is used at its
default styling. Three project-specific rules:

- **`Tooltip` is never load-bearing** — it is hover/focus-only and therefore
  cannot carry information a touch user needs. Anything a touch user needs is a
  `Popover` (tap/long-press) or inline text.
- **`Dialog` is always focus-trapped and `Escape`-dismissible** (F-12), and the
  destructive action is never the initial focus target (F-15).
- **The `destructive` button variant is `--danger` on `--danger-subtle`, not a
  solid red fill.** A solid red button is loud enough to be tapped by accident on
  a phone; the subtle fill plus the hold-to-confirm interaction in `UI-UX.md` §7.3
  is the actual safety mechanism.

### 8.5 Button variants

| Variant | Fill | Border | Text | Used for |
|---|---|---|---|---|
| `primary` | `--accent` | none | `--accent-on` | The one primary action per surface |
| `secondary` | `--surface` | `--border-interactive` | `--fg` | Everything else |
| `ghost` | transparent → `--surface-sunken` on hover | none | `--fg-weak` → `--fg` | Icon controls, row actions |
| `destructive` | `--danger-subtle` | `--danger` | `--danger` | Delete, purge, revoke |
| `link` | none | none | `--accent`, underline on hover | Inline navigation |

Sizes: `sm` 32px · `md` 40px · `lg` 48px height, all with hit areas expanded to
44px minimum. **`sm` is permitted only where a `md` sibling in the same cluster
already establishes a 44px row height.**

---

## 9. Enforcement

These are checkable, and each should become a test rather than a convention.

| # | Rule | How it is checked |
|---|---|---|
| D-1 | No raw hex, rgb, or hsl outside the token declaration block | Lint rule over `apps/web` |
| D-2 | Every `--fg*`/`--accent`/state token meets its stated ratio in both themes | Token unit test computing WCAG ratios from the declared values — the numbers in §4 are its fixtures |
| D-3 | Every `-on` pair (accent, danger, frost, eight tints) clears 4.5:1 | Same test |
| D-4 | No server-rendered inline `style` attribute | CI grep of the build output (§8.1) |
| D-5 | No `dangerouslySetInnerHTML` | Already banned by lint (TRD FE-03) |
| D-6 | Every interactive element has a ≥44px hit area at 320px | Playwright box-model assertion in the 320px parity suite (G7) |
| D-7 | Zero horizontal overflow at 320 and 375px on every route | `document.documentElement.scrollWidth <= window.innerWidth` |
| D-8 | Every occurrence-state mark exposes `data-state` and a worded `aria-label` | Component test per state |
| D-9 | No `--danger` token outside the destructive-control allowlist | Lint rule with an explicit file allowlist |
| D-10 | No text rendered on heat L4 or L5 | Component test on the grid |
| D-11 | `--fg-ghost` never applied to a text node | Lint rule |
| D-12 | Fonts self-hosted; no external font origin in the built CSS | CI grep, and it would fail CSP at runtime anyway |

---

## 10. Open questions for the product owner

1. **Entity tint count.** Eight is a judgement call. If real use shows users
   want per-tag colour on large tag sets, the honest options are to raise it to
   twelve (still a closed, contrast-tested set) or to drop entity tint entirely
   in favour of icon + name. It should not become a free picker — that breaks
   §8.1 and D-3 simultaneously.
2. **Heat ramp step count.** Five matches H-49's practical dynamic range, but if
   the activity score turns out to cluster, four steps with wider separation
   would be measurably more legible. Decide after real score distributions exist.
3. **A third theme.** Several tokens here (`--grid-empty`, `--surface-sunken`)
   assume exactly two themes. A true-black OLED theme is cheap to add now and
   expensive later; worth deciding before the first authenticated route ships.
