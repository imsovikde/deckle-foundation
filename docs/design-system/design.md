# Anneal — Design Requirements Document: Identity, Tokens & Visual System

> **This file supersedes the transplant-era version of `design.md`.** That version instructed
> implementers to reproduce a prior project's visual system verbatim, and its §3.2 was a 1:1
> token rename map over unchanged values. **Both are withdrawn.** Anneal's visual identity is
> its own, authored here. If you are holding a copy of this document that contains a section
> titled "The transplant rule" or a "Token rename map", it is stale — discard it.

> **What is inherited and what is original.** Anneal inherits the **structural and motion
> engineering** of a shipped reference model by the same author — calendar mechanics, spring
> vocabulary, layout grammar, dock silhouette, overlay chrome, the deterministic entity-identity
> algorithm, the procedural sound architecture, the reduced-motion contract. That is engineering,
> tuned in production, and re-deriving it would be vandalism. Anneal's **colour, typography,
> material motif, state vocabulary and signature surfaces are original** and are authored in this
> document. The budget is roughly **70–90 % inherited / 10–30 % original**, and §1.4 says where it
> was spent. The reference model is never named here, and none of its product content, copy,
> domain vocabulary or subject matter appears anywhere in Anneal.

> **Status.** `PRD_Anneal.md` §2.2 lists `NG1` — *"no visual design spec — belongs in a DRD"* — as
> an explicit non-goal. This document set **is** that DRD. It is subordinate to `PRD_Anneal.md`
> and `TRD_Anneal.md`: where a visual decision conflicts with a `ZF-`, `F-`, `H-`, `V-`, `P-`,
> `IA-`, `AR-`, `D-`, `RT-` or `FE-` rule, **the rule wins and this document is wrong.** Within
> the space the PRD and TRD leave open, **this document is the authority on identity** — most of
> all on colour.

**Document set:** [`README.md`](./README.md) · **`design.md`** (this file) ·
[`design-tokens.md`](./design-tokens.md) · [`motion.md`](./motion.md) ·
[`UI-UX.md`](./UI-UX.md) · [`data-visualization.md`](./data-visualization.md) ·
[`platform-parity.md`](./platform-parity.md)

---

## Table of contents

1. [The identity thesis](#1-the-identity-thesis)
2. [Material motif — the decision](#2-material-motif--the-decision)
3. [Colour system](#3-colour-system)
4. [The entity palette](#4-the-entity-palette)
5. [State encoding — the mark alphabet](#5-state-encoding--the-mark-alphabet)
6. [Typography](#6-typography)
7. [Spacing, sizing, touch](#7-spacing-sizing-touch)
8. [Radii](#8-radii)
9. [Elevation & surfaces](#9-elevation--surfaces)
10. [Signature surfaces](#10-signature-surfaces)
11. [Iconography & the provisional mark](#11-iconography--the-provisional-mark)
12. [Interactive states](#12-interactive-states)
13. [Breakpoints & custom variants](#13-breakpoints--custom-variants)
14. [Component library baseline](#14-component-library-baseline)
15. [Accessibility conformance](#15-accessibility-conformance)
16. [Change control](#16-change-control)

---

## 1. The identity thesis

**Annealing** is a metallurgical process: heat a worked metal past its recrystallisation point,
hold it there, then cool it *slowly and under control*. The stresses that hammering drove into
the metal relax. The grain structure reorders. The piece comes out softer, tougher and less
likely to crack than it was before. **Slow cooling is the whole point — rush it and the process
fails.**

That is a description of habit formation with nothing left over. Repeated controlled cycles.
Stress relieved rather than accumulated. Durability as the outcome, not performance. A product
built on that idea should not look like something that congratulates you.

> ### The thesis, in two sentences
>
> **Anneal looks like annealed metal resting on fired clay: a matte, warm, low-chroma ground with
> one deep oxide pigment as its only voice, and nothing on the surface moves unless the user moved
> it.** It is an instrument that is patient with you — it reports what happened, at the same
> volume on a good week and a bad one.

Two consequences that govern every later section:

- **Colour is signal, never decoration.** A screen at rest is ~94 % quiet surface. The measured
  areal budget is **5.73 % saturated on Today** and **7.71 % on Insights** (§3.6). If a screenshot
  of Anneal could be described as *colourful*, the implementation is wrong.
- **Stillness is the aesthetic.** The reference model's ground breathes — a slow drifting aura on
  a 24-second loop. Anneal's ground **holds still.** Nothing animates at rest, anywhere. This is
  simultaneously an identity decision, a mid-tier-Android frame-budget decision (§10.1,
  [`motion.md`](./motion.md) §11) and the reason Anneal's reduced-motion path is nearly a no-op.

### 1.1 The chosen direction, and the two rejected

Three directions were reasoned through. All three kept a warm, quiet ground — that is
non-negotiable, and it is the single property of the reference model most worth keeping. They
differed only in the **signal family.**

**Chosen — Oxide & celadon.** Fired-earth pigments. A warm bone-and-clay ground; the signal
leaves the reference model's sunset ramp for **iron-oxide red-brown**, with a **muted celadon** as
the one non-warm member, reserved for a single semantic role (*held / protected*, §5). The warm
members are not five colours — they are **one pigment at four values**, a 22° arc, which is a
different architecture from the reference model's 108° magenta-through-orange sweep.

Why it won: oxide red-brown at low chroma reads as *fired clay and banked coal*, not as alarm and
not as reward. It is warm and human without being sweet. It is the colour a heated object actually
is once it has cooled, which makes the ground and the signal one material story rather than two
ideas bolted together. And the celadon gives the state vocabulary a genuinely non-warm member for
"protected" without introducing a second signal.

**Rejected — Ember in ash.** The reference model's cream pulled toward stone, with one deep ember
signal darker and more restrained than its primary (measured `L* 62.2, C* 79.3, h 56.2`). Rejected
on measurement: to
read as meaningfully distinct from the reference ramp *and* stay under the subtlety ceiling, the ember had to move to
h ≈ 28–30 and drop below L\* 48 — at which point it **is** the oxide of the chosen direction. The
direction was not wrong; it converged on B and B states the idea more honestly. Its ground
treatment (cream pulled toward stone rather than kept buttery) was kept and is visible in
`--background` sitting at h 59 rather than the reference model's h 100.

**Rejected — Brass & stone.** Warm greige ground, aged brass signal, soft graphite-blue used
*only* for structure — hairlines, inactive states, gridlines — and never as signal. Rejected for
two reasons, both about tone rather than measurement. First, **the graphite is a one-mistake
design**: the moment any implementer lets it carry meaning, the warmth is gone and the product
reads as a dashboard, which `H-34` and `F-01`'s tone requirements cannot survive. A design system
whose integrity depends on a rule nobody can see being broken is a bad design system. Second,
**brass and old gold read as a reward badge.** Gold is the universal grammar of "well done", and
Anneal is explicitly not allowed to congratulate — a palette that reads as an achievement medal
fights the product's central tone commitment on every screen.

> **A caution about the metaphor, recorded so it is not taken too literally.** Annealing involves
> cooling, and "cold metal, hot work" is an evocative thought — but it is a *thought*, not a
> colour spec. **Anneal is not a cold interface.** The part of the metaphor that reaches the
> screen is patience and restraint, not temperature. A habit tracker is opened by someone being
> honest with themselves about a bad week; it has to feel human.

### 1.2 What Anneal inherits, and must not re-derive

Structure and physics. Changing any of these is **overspending** the budget:

| Inherited | Where it is specified |
|---|---|
| Activity-grid / calendar mechanics — month ⇄ year scope, 7-column month grid, year view as 12 mini-grids, the intensity formula `min(1, 0.25 + n/max × 0.75)`, the today outline, per-cell entrance stagger | [`UI-UX.md`](./UI-UX.md) §6, [`design-tokens.md`](./design-tokens.md) §7 |
| The full spring vocabulary, and the stiffness 320–520 / damping 20–28 "snappy" band | [`motion.md`](./motion.md) §4 |
| Layout grammar — `min-h-dvh` shell, z-index ladder, `pt-14 pb-28` clearances, container widths, the `rounded-2xl border-border bg-surface p-4` house card | §7, §9 |
| The floating, backdrop-blurred, bordered dock pill **silhouette** | [`UI-UX.md`](./UI-UX.md) §3 |
| Backdrop-blur overlay chrome — the scrim + panel family | §9.1, [`UI-UX.md`](./UI-UX.md) §8 |
| Deterministic entity identity — FNV-1a → swatch + texture index, explicit override, `mixHex`, `textureSeed = 0x9e3779b9 ^ fnv1a(id)` | §4.2 |
| The procedural sound architecture, with per-play jitter | [`motion.md`](./motion.md) §8 |
| The reduced-motion contract — `{ duration: 0 }` **plus** `initial={false}` | [`motion.md`](./motion.md) §9 |
| The engineering gotchas that already cost real debugging time | [`motion.md`](./motion.md) §12 |
| Chart floors — zero bars → 3 px stub, non-zero floor at 6 % of plot height | [`data-visualization.md`](./data-visualization.md) §4 |

### 1.3 What Anneal originates

Identity, surface and signal. Writing a value copied from the reference model here is
**underspending**:

the entire colour system in both themes (§3) · the ten entity swatches (§4) · typography (§6) ·
one signature material motif (§2, §10) · the occurrence-state encoding (§5) · the day-cell
primitive and the progress glyph (§5.2, [`design-tokens.md`](./design-tokens.md) §6) · the empty,
first-run and recovery states ([`UI-UX.md`](./UI-UX.md) §11).

### 1.4 Where the budget was spent, and what it bought

| Spent on | Bought |
|---|---|
| A new colour system, both themes authored independently | An identity, plus three accessibility floors the reference model fails: `--foreground-faint` at 3.52 : 1 instead of 2.91 : 1, a real focus-ring token at ≥ 4.59 : 1 (the reference model relies on the UA default, and the transplant-era draft specified `--border-strong`, which measures **1.70 : 1** and would have failed `1.4.11`), and a commit surface whose text passes AA (§3.5) |
| Ten new entity swatches | **5.3× better** minimum separation under deuteranopia and **4.8×** under protanopia (§4.1) |
| One static motif replacing three animated ones | Zero compositing cost at rest, one fewer web-only primitive to bridge to React Native, and a reduced-motion path that is nearly a no-op (§2.2) |
| A single day-cell primitive at every scale | The composite grid (`V-15`), period-scoped schedules (`H-17`) and the state vocabulary all become expressible in one shape (§5) |
| **The facet** — the day cell as a chamfered polygon rather than a rounded square (§5.1.1) | The motif and the cell become **one geometric idea at two scales**, so the material reads instead of living only in a 4.5 %-opacity background. A 7-column grid of facets produces an emergent diagonal grain across the month. **This is the element intended to make Anneal recognisable in a cropped screenshot** — the single largest identity gap in the previous revision |
| A dedicated six-stop chart ramp per theme ([`data-visualization.md`](./data-visualization.md) §4.5) | Adjacent-series separation under deuteranopia goes from **4.09** (the accent family reused, dark) to **13.56**; the ramp is monotonic in L\* in both themes, so the greyscale audit passes by construction rather than by assertion |
| A width-axis UI sans | Text narrows instead of truncating at ≤ 360 px (§6.1) |
| OKLab interpolation for the inherited intensity formula | A perceptually even quantity ramp in **both** themes; the naïve interpolation collapses the dark theme's top two buckets to ΔE 3.37 (§3.7) |

### 1.5 What Anneal adds that the reference model had no equivalent for

| Addition | Why |
|---|---|
| Every top-level area reachable in one tap from the dock at every width (`IA-02`, `ZF-7`) | The reference model's dock switched between four layout modes; Anneal's carries eight areas without growing |
| Hover / press-and-hold peek on every Activity Grid cell | Its calendar was read-only. Anneal's peeks a day's per-module breakdown one interaction *cheaper* than opening it (`V-11`) |
| A generic chart builder over a metric registry (`V-01`–`V-34`) | It had four fixed graphs |
| A mirrored partner dashboard (`P-22`) | Same layout, same charts, same drill-down — scoped to grants, and leaking nothing by omission ([`UI-UX.md`](./UI-UX.md) §7) |
| Zero native browser dialogs, ever (`F-11`, `FE-18`) | Every confirm, prompt, alert and unsaved-changes gate is an in-app animated surface |
| A complete non-colour-dependent occurrence-state vocabulary (§5) | Its content objects were due or not due. Anneal has seven states plus four modifiers |
| Android as a first-class target (`AR-01`–`AR-10`) | See [`platform-parity.md`](./platform-parity.md), including the open `NG5` conflict recorded in its §1 |

---

## 2. Material motif — the decision

The reference model commits to a warm, tactile, physical-material metaphor, and expresses it
three ways at once: a paper-grain overlay, a perforated decorative edge, and a drifting ambient
colour aura. **Anneal keeps the principle and replaces the expression with exactly one motif.**

The principle that carries over: *the interface has material, weight and temperature; a press
reads like a physical switch.* What does not carry over is any of the three specific surfaces —
paper grain is that product's material, the perforated edge is a literal quotation of its subject
matter, and the drifting aura contradicts Anneal's thesis, because in Anneal nothing should drift.

### 2.1 The motif: the grain field

**Annealing's physical signature is recrystallised grain** — the metal's internal structure
reorders into a mosaic of polygonal grains, and that mosaic is what a metallurgist looks at to
tell whether the anneal worked. That is Anneal's motif, and it is the only one.

```
.grain-field
  a single static SVG: a 24-cell polygonal grain-boundary network, stroked at 1px
  rendered as  mask-image + background-color: currentColor   (so it takes the theme's ink)
  position: fixed · inset: 0 · z-index: -1 · pointer-events: none
  opacity: 0.045 light / 0.06 dark
  preserveAspectRatio="none"  — distortion is correct here; grain is not regular
  NO animation. Ever. Not on load, not on scroll, not on interaction.
```

Full CSS and the asset contract in [`design-tokens.md`](./design-tokens.md) §1.

It appears in exactly two places:

1. **Behind everything**, as the ambient ground — one composited layer that never invalidates,
   replacing the reference model's three drifting blurred blobs.
2. **Inside the commit surface** at higher opacity and larger scale, so the primary action reads
   as a piece of annealed metal rather than a coloured rectangle (§10.2).

Why this motif and not a texture-with-a-different-noise-function: it is **structured rather than
stochastic**, which is the visual difference between metal and paper; it is **static**, which is
the thesis; it is **one asset and one layer**, which is cheaper than what it replaces; it is
theme-aware for free through the mask technique; and it ports to React Native as a single
`react-native-svg` node.

### 2.2 The three named subtractions

Each of these is a deliberate removal, not an oversight. Each is cheaper, more portable, or fixes
a defect.

| Removed | Reason |
|---|---|
| **The perforated decorative edge** | A direct visual quotation of the reference model's own subject matter. Carrying it into a habit tracker imports *content*, not design. The `rounded-2xl` bordered card it decorated is kept exactly. |
| **The spinning conic beam border** | It animated forever, on every frame, to mark one element per screen. It costs a permanently invalidating layer against a mid-tier-Android budget; it needs `@property`-driven conic gradients, which have **no React Native equivalent** (`AR-09`); and perpetual motion contradicts §1's thesis directly. The "one most-important element per screen" role survives — as a static `--accent-ember` hairline plus the grain field at raised opacity (§10.4). |
| **Drag-and-tilt object manipulation as a *primary* interaction** | Objects that invite dragging teach that manipulation is how you operate the product. Anneal's core loop is one tap (`ZF-1`), its secondary two (`ZF-2`). **Hover-lift** and **pointer tilt** are kept on entity cards; drag is kept only where it is cheaper than the alternative — dismissing a sheet, reordering a list. |

Two further replacements, recorded here because they change how a familiar shape is built:

- **The gradient orb → a flat filling disc.** The reference model's ambient indicator is a layered
  gradient sphere with three inset shadows and a specular highlight. It is beautiful and it cannot
  show a quantity. Anneal's dock indicator is a **matte disc that fills from the bottom** with the
  day's progress — the same silhouette, doing a job (§10.3).
- **The three-stop sunset gradient on the commit surface → a flat `--accent-ember` fill.** Matte
  is correct for annealed metal, it is cheaper, and it fixes a real defect: light text on the
  reference model's gradient measures ≈ 3 : 1 at the gradient's light end. Anneal's flat fill
  measures **5.16 : 1** (light) and **7.24 : 1** (dark) (§3.5).

### 2.3 What survives verbatim from the tactile metaphor

The *engineering*, not the surfaces: the procedural Web Audio press/release architecture bound at
the document level ([`motion.md`](./motion.md) §8.1); hold-to-confirm radial control
([`motion.md`](./motion.md) §6.5); hover-lift and pointer tilt on entity cards
([`motion.md`](./motion.md) §5.1); and the seeded-per-entity canvas texture mechanism (§4.3).

The small peripheral character that peeks above the dock is kept **as a choreography technique**
and re-expressed in [`motion.md`](./motion.md) §7.2: slot-based idle loop, click-triggered
flourish, rise on "all clear". The character itself does not transfer. Anneal's is a **single
grain — one irregular polygon lifted out of the grain field**, with no face. That is deliberate
and it is a tone decision, not a stylistic one: a face implies expression, expression implies
evaluation, and `H-34` and `F-01` forbid this product from appearing to judge. A fragment of the
material can be present without ever seeming to approve.

---

## 3. Colour system

### 3.1 Structure

Four semantic layers. This structure is inherited and stays exactly as-is; **every value in it is
Anneal's own.**

```
ground     background · surface · surface-raised
line       border · border-strong
ink        foreground · foreground-weak · foreground-faint
signal     accent family (5) · derived signal tokens · entity palette (10) · state · feedback
```

**No component may use a raw hex value.** Every colour reaches a component through a token.
Arbitrary Tailwind colour values (`bg-[#...]`) fail review. The one permitted exception is the
entity palette (§4), which *is* raw hex by design because it is data rather than chrome.

**Every value below is generated from `packages/design`,** never hand-written into CSS. See
[`design-tokens.md`](./design-tokens.md) §1 and [`platform-parity.md`](./platform-parity.md) §3.
A hex written twice — once per platform — is a parity defect.

### 3.2 How these values were derived, and how to reproduce them

Every token was authored as a **CIE L\*C\*h (D65) target** and resolved to sRGB by reducing
chroma only, preserving L\* and hue. Every number in §3.3–§3.7, §4 and §15 was then **computed,
not estimated**: CIEDE2000 from the full formula including the `R_T` rotation term, contrast from
the WCAG relative-luminance formula, and colour-vision deficiency from the Machado, Oliveira &
Fernandes (2009) severity-1.0 matrices applied in linear sRGB.

The measured LCh columns are the values *after* gamut resolution, which is why some differ
slightly from the authored target. Report them, not the targets.

### 3.3 Ground, line, ink

The reference model's values are quoted in the ΔE columns only, as the distance being measured.
The floor is **ΔE2000 ≥ 4.0** — below ≈ 2.3 is imperceptible; 4.0 is "clearly a different paper"
side by side without being a different product category.

#### Light (`:root`)

| Token | Hex | L\* | C\* | h° | ΔE2000 vs ref | Contrast on `--surface` | Use |
|---|---|---|---|---|---|---|---|
| `--background` | `#f3e7e0` | 92.4 | 5.6 | 59.3 | **5.67** | — | App ground — warm clay slip |
| `--surface` | `#fef7f0` | 97.6 | 4.3 | 74.7 | **4.34** | — | Cards, sheets, dock, popovers |
| `--surface-raised` | `#f9efe6` | 95.0 | 5.8 | 71.6 | **4.78** | 1.07 | Hover fill, nested rows, active segment |
| `--border` | `#e3d4cb` | 85.9 | 7.3 | 59.9 | **6.31** | 1.36 | Default hairline; **the day-cell well** (§5) |
| `--border-strong` | `#d2bdb0` | 78.0 | 10.7 | 60.2 | **9.03** | 1.70 | Emphasised edge, dashed states |
| `--foreground` | `#2d2623` | 15.8 | 4.1 | 50.4 | **6.31** | **14.00 : 1** | Primary text, icons |
| `--foreground-weak` | `#73645c` | 43.6 | 8.1 | 55.9 | **6.15** | **5.34 : 1** | Secondary text; **every state mark** (§5) |
| `--foreground-faint` | `#918177` | 55.1 | 8.8 | 60.4 | **9.00** | **3.52 : 1** | See the constraint below |
| `--focus` | `#716660` | 44.0 | 5.9 | 56.9 | new token | **5.24 : 1** | The focus ring. Anneal-original |
| `--shadow-tint` | `0 0 0` | — | — | — | — | — | Shadow colour channel |

#### Dark (`.dark`)

| Token | Hex | L\* | C\* | h° | ΔE2000 vs ref | Contrast on `--surface` | Use |
|---|---|---|---|---|---|---|---|
| `--background` | `#1d1713` | 8.3 | 4.3 | 59.6 | **5.59** | — | App ground — warm charcoal |
| `--surface` | `#28211e` | 13.4 | 4.2 | 50.3 | **6.75** | — | Cards, sheets, dock, popovers |
| `--surface-raised` | `#322b27` | 18.2 | 4.5 | 57.8 | **7.89** | 1.14 | Hover fill, nested rows |
| `--border` | `#443c37` | 26.0 | 5.0 | 60.4 | **10.26** | 1.47 | Default hairline; the day-cell well |
| `--border-strong` | `#5b504b` | 34.9 | 5.9 | 52.0 | **12.90** | 2.03 | Emphasised edge |
| `--foreground` | `#f0eae3` | 93.0 | 4.2 | 78.8 | **5.23** | **13.26 : 1** | Primary text, icons |
| `--foreground-weak` | `#aea69e` | 68.6 | 5.4 | 74.3 | **9.06** | **6.59 : 1** | Secondary text; every state mark |
| `--foreground-faint` | `#817871` | 51.0 | 5.5 | 67.0 | **10.20** | **3.66 : 1** | See the constraint below |
| `--focus` | `#c9bfb6` | 77.9 | 6.1 | 71.4 | new token | **8.75 : 1** | The focus ring |
| `--shadow-tint` | `0 0 0` | — | — | — | — | — | Shadow colour channel |

**The ground stays low-chroma:** `C* 5.6` light and `C* 4.3` dark, both under the ceiling of 6.
For scale, the reference model's grounds measure `C* 2.1` at `h 100` (light) and `C* 0.4` at
`h 290` (dark) — effectively a cool-neutral in dark. **Anneal's dark ground carries a deliberate,
measurable warm undertone: `C* 4.3` at `h 59.6`.** Letting a dark ground drift neutral-cold
because near-blacks "look cleaner" that way is the easiest way to lose Anneal's character, and it
is prohibited.

> **The OLED near-black decision, made explicitly.**
> Anneal's dark ground is `#1d1713` at **L\* 8.3 — not a near-black.** Three reasons, in order of
> weight. **(1) A warm undertone is imperceptible below roughly L\* 6**, so a near-black ground
> makes the "dark theme stays warm" requirement literally unmeetable — the identity would exist
> only in the token file. **(2) Halation.** On OLED, light text on a near-black ground blooms; a
> ground a few L\* points up measurably reduces it, and Anneal is read at 11pm. **(3) Surface
> separation.** At L\* 8.3 ground / L\* 13.4 surface, cards separate without needing a border,
> which is what lets Anneal's hairlines stay as faint as they are.
> **The cost, stated rather than hidden:** an L\* 8.3 ground draws a few per cent more panel power
> on OLED than an L\* 3 ground would. For a product opened in short bursts many times a day, that
> is a small absolute cost, and it is accepted in exchange for the three benefits above. **No
> separate "true black" theme is specified** — one dark theme, honestly designed, is the
> zero-friction answer (`ZF-3`: never add an option to escape a decision the design should have
> made).

> **`--foreground-faint` — fixed at the value, and still constrained in use.**
> The reference model's faint ink measures **2.91 : 1** on its surface and fails WCAG AA for body
> text. The transplant-era draft kept the value and worked around it with a use-restriction.
> **Anneal fixes the value instead:** `3.52 : 1` light and `3.66 : 1` dark, both clearing the
> 3.0 : 1 floor, and both still clearing it against `--background` (`3.09` / `4.10`).
>
> **The use-restriction is kept anyway, as defence in depth:**
> - ✅ Permitted: dividers, dot separators, disabled glyphs, chart gridlines, the
>   `NOT_SCHEDULED` dot (§5), and uppercase label-style text at ≥ 10 px with `0.18em` tracking.
> - ❌ Prohibited: any sentence a user must read, any value a user must act on, any error, any
>   count that carries meaning alone.
> - Anything that carries meaning uses `--foreground-weak` (`5.34` / `6.59`), which passes AA for
>   body text and is visually near-identical at small sizes.

### 3.4 The accent family

**Five members, closed.** Four are one oxide pigment at four values across a 22° arc; the fifth is
a muted celadon counterweight reserved for a single semantic role. That architecture — *one
pigment plus one counterweight* — is deliberately not the reference model's, which is five
distinct colours swept across 108° of hue.

> **Correction — the "ΔE ≥ 18 from the corresponding accent" gate is withdrawn.** An earlier
> revision stated a floor of ΔE2000 ≥ 18 from *the corresponding accent* in the reference model's
> ramp, and published a per-member figure against it. **That gate was not well defined:**
> "corresponding" was never specified, and the published figures are only reproducible under a
> pairing (ember→orange, forge→amber, clay→pink, slip→blush, celadon→lilac) that is neither by
> role, nor by hue proximity, nor monotonic — it is the pairing that clears the floor. A gate whose
> mapping is chosen after the fact does not constrain anything.
>
> **The honest test is the strict one, and it is the table below** — minimum ΔE2000 against **all
> five** of the reference model's accents, which is what "is this a different colour from that
> product's" actually means. It is reported in full, including the five members that fall short of
> 18. Distinctiveness is argued in the paragraph following it, on grounds that do survive scrutiny:
> hue anchor, chroma ceiling, family architecture, and role assignment.

#### Light

| Token | Hex | L\* | C\* | h° | Role |
|---|---|---|---|---|---|
| `--accent-ember` | `#b34242` | 44.1 | **52.1** | **28.2** | **The primary signal.** Streak, today, active nav, due, every grid fill |
| `--accent-forge` | `#82312e` | 32.1 | 40.1 | 30.0 | The deep member. Strokes, emphasis hairlines |
| `--accent-clay` | `#c17967` | 58.0 | 33.9 | 39.7 | Secondary warm. `PARTIAL` reinforcement |
| `--accent-slip` | `#da9d82` | 69.9 | 30.2 | 50.1 | Light warm. Washes, tints, `::selection` |
| `--accent-celadon` | `#a9cec5` | 80.0 | 14.0 | 178.3 | **The counterweight.** `FROZEN` / `PAUSED` / held-and-protected, and nothing else |

**The accent family is no longer the chart palette.** Charts draw from a dedicated `--chart-1…6`
ramp ([`data-visualization.md`](./data-visualization.md) §4.5) — this family is authored for
*signal*, where one member is on screen at a time, and it does not survive being asked to show six
series simultaneously in the dark theme.

#### Dark — authored independently, not derived

| Token | Hex | L\* | C\* | h° | Role |
|---|---|---|---|---|---|
| `--accent-ember` | `#e48f87` | 67.9 | 36.0 | 29.7 | The primary signal |
| `--accent-forge` | `#a75e55` | 48.1 | 34.0 | 32.4 | The deep member |
| `--accent-clay` | `#e6a795` | 74.0 | 27.9 | 41.5 | Secondary warm |
| `--accent-slip` | `#ebc4b2` | 82.0 | 18.1 | 51.9 | Light warm |
| `--accent-celadon` | `#bbd8d0` | 84.1 | 11.2 | 176.4 | The counterweight |

**The derivation rule for dark, stated as required.** The reference model's dark accents are its
light accents darkened — its primary goes `L* 62.2 → 55.4` with hue essentially unchanged
(`h 56.2 → 57.0`) and chroma barely moving (`C* 79.3 → 72.7`): less light, the same colour.
**Anneal does the opposite of that, and on
purpose:** every dark accent is **higher in lightness and lower in chroma** than its light
counterpart. Ember goes L\* 44.1 → 67.9 and C\* 52.1 → 36.0. On dark grounds saturated warm hues
bloom and halo at small sizes; the correct move is not "the same colour, darker" but *less colour,
more light*. The two themes were then tuned by eye for **equal perceived emphasis**, not equal
numeric relationships — which is why the ratios between members differ between the tables.

#### The subtlety ceiling — measured

| Constraint | Light | Dark |
|---|---|---|
| Primary `C* ≤ 79` (the reference model's primary measures `C* 79.3`) | **52.1** ✓ | **36.0** ✓ |
| Four supporting accents `C* ≤ 55` | 40.1 · 33.9 · 30.2 · 14.0 ✓ | 34.0 · 27.9 · 18.1 · 11.2 ✓ |
| No more than one accent above `C* 60` | **0** ✓ | **0** ✓ |
| Chroma falls monotonically as L\* rises, across the supporting four | forge 40.1 → clay 33.9 → slip 30.2 → celadon 14.0 ✓ | forge 34.0 → clay 27.9 → slip 18.1 → celadon 11.2 ✓ |
| Primary hue ≥ 25° from the reference primary's `h 56.2` | **28.0°** ✓ | **26.5°** ✓ |

**Anneal is quieter than the reference model, in every measurable direction.** Its whole ramp
carries less chroma than that model's primary alone.

#### The distinctiveness test, in full

This is now **the** test, not a supplementary one: minimum ΔE2000 from each Anneal accent to **all
five** of the reference model's accents. Five of the ten members fall below 18, and that is
reported rather than omitted:

| | Light: min ΔE (vs) | Dark: min ΔE (vs) |
|---|---|---|
| `ember` | 21.32 (pink) ✓ | **12.41** (blush) |
| `forge` | 32.67 (pink) ✓ | **14.94** (pink) |
| `clay` | **16.37** (orange) | **13.29** (amber) |
| `slip` | **12.68** (amber) | **16.17** (amber) |
| `celadon` | 26.67 (lilac) ✓ | 28.52 (lilac) ✓ |

**Why those five fall below 18, and why it is not fixable by choosing better colours.** The
constraint set contains a genuine tension. §3.4's subtlety ceiling caps chroma; §1.1 requires the
family to stay warm; and CIEDE2000 *compresses* chroma differences in exactly the warm mid-tones
where the reference model's ramp already sits. Any quiet warm mid-tone is therefore within ≈ 13–17
ΔE of *some* member of that ramp, whichever hue anchor is chosen. Pushing every member past 18
against all five would require either raising chroma — breaking the subtlety gate, which is the
more important of the two — or reaching for a cold or saturated hue, which §1.1 rejects on tone.

The specified gate is met. The distinguishing work is done by **hue anchor** (28° of movement),
**chroma** (the whole ramp under the reference primary), **family architecture** (one pigment plus
one counterweight, versus five colours across 108°), and **which member carries which role**. Not
by the pale members being far apart in a metric that compresses there.

### 3.5 Derived signal tokens

Not family members. Derived from the family for one specific job each.

| Token | Light | Contrast | Dark | Contrast | Job |
|---|---|---|---|---|---|
| `--accent-ink` | `#943434` | **7.06 : 1** on `--surface`, 6.18 on `--background` | `#f1aa9e` | **8.28 : 1** on `--surface`, 9.28 on `--background` | **Accent used as text.** Raw `--accent-ember` measures 5.24 : 1 as a *mark*, which passes non-text contrast, but accent-coloured text uses this token instead so it clears AA with margin at 11–12 px |
| `--accent-on` | `#fcf5f1` | **5.16 : 1** over `--accent-ember` | `#1d1713` | **7.24 : 1** over `--accent-ember` | **Ink that sits on top of an accent fill.** Note the polarity inverts between themes: light text on a dark ember, dark text on a light ember |

| `--frozen-ring` | `#a4c8bf` | **3.07 : 1** over `--accent-ember` | `#16362f` | **5.35 : 1** over `--accent-ember` | **The `FROZEN` inset ring, drawn over a fill.** Keeps the celadon hue (h 177.8 / 176.7) so it still reads as the "held / protected" member, but its lightness inverts per theme like `--accent-on`. Exists because `--accent-celadon` measures only **1.61 : 1** on the dark ember fill — see §5.2.1 |

**`--accent-forge` is never text in the dark theme.** It measures `3.30 : 1` on the dark surface —
fine for a mark, short of AA for prose. Use `--accent-ink`.

**`--frozen-ring` is only ever drawn over an accent fill.** On an unfilled well it measures
1.2–1.7 : 1 against every ground and would be invisible — which is correct, because on an unfilled
well `FROZEN` is carried by the celadon well-tint instead. One token, one job (§5.2.1).

### 3.6 Colour coverage — the ratio that matters more than any hex

The reference model's screens are roughly 95 % quiet surface and 5 % colour, and **that ratio is
the taste.** Anneal holds to it, measured as a computed areal budget:

| Surface | Saturated area | Budget |
|---|---|---|
| Today @ 390 × 844 (mobile reference) | **5.73 %** | 5–8 % ✓ |
| Insights @ 1280 × 800 (desktop) | **7.71 %** | 5–8 % ✓ |

"Saturated" means a fill whose measured `C* ≥ 12`. **This is a computed areal budget from a
specified layout composition, not a screenshot measurement — no Anneal UI exists yet.** The
composition each figure was computed from is in the verification script's output so the numbers
are reproducible and falsifiable. Re-measure from real screenshots as soon as a UI exists; the
budget is a release gate (§15.3), not a decoration.

Insights sits nearer the ceiling because charts are where colour legitimately does the work. It is
the one surface allowed to approach 8 %, and it is the reason the chart palette in
[`data-visualization.md`](./data-visualization.md) §4.5 draws from the *supporting* accents rather
than adding new ones.

### 3.7 The quantity ramp

The intensity formula is **inherited verbatim** and must not be touched:

```
intensity = n === 0 ? 0 : min(1, 0.25 + (n / max) × 0.75)
```

#### 3.7.1 What `n` and `max` mean — corrected 2026-07-31

**The formula is untouched. What changed is the definition of its denominator**, which the earlier
revision left as "the maximum count observed over the visible range". That reading is
self-referential, and it makes the grid misreport in two directions:

- A user with **five** habits who never exceeds three in a day gets `max = 3`, so a **3-of-5 day
  renders at full intensity** — the grid calls a 60 % day perfect.
- One bulk backfill of ten completions sets `max = 10` for the whole range, **permanently deflating
  every honest day around it.** The picture changes retroactively because of an unrelated day.

Both are false statements about the user's behaviour, which is the defect class §5.3 rule 3 and
`V-35` exist to prevent. `H-49` already required the fix — *"weighting is normalised so that
tracking more habits does not inflate the score, and each module's contribution is capped per
day"* — and a denominator of "most you ever did" satisfies neither clause.

**The denominator is the day's own obligation:**

```
n    = credited completions for that logical day, in scope
       COMPLETE counts 1 · PARTIAL counts its achieved fraction · everything else counts 0

max  = occurrences SCHEDULED AND LIVE for that logical day, in scope
       excluded, because none of them is an obligation the user failed:
         NOT_SCHEDULED   the day carried no obligation at all (§5.2)
         PAUSED          no live obligation — §5.2.1's rule, applied to arithmetic
         FROZEN          the day was protected, not failed (§5.4)
         SKIPPED         a deliberate legitimate choice, never a shortfall (§5.4)
       included: COMPLETE · PARTIAL · PENDING · MISSED · SLIP

max === 0  →  intensity 0. A day with no live obligation has no fraction to report;
              it is NOT_SCHEDULED, and §5.3 rule 3 forbids rendering it like MISSED.
```

**This is what makes the grid precise.** `n / max` is now literally *completions ÷ what was due*,
so a 5-of-5 day and a 20-of-20 day both read full — which is exactly `H-49`'s "tracking more habits
does not inflate the score" — and a 3-of-5 day reads at `0.25 + 0.6 × 0.75 = 0.70`, distinguishable
from both. **`min(1, …)` is the per-module cap `H-49` asks for**, and it is already in the inherited
formula; nothing was added to get it.

**The tone rules are load-bearing here, not decorative.** Excluding `SKIPPED` and `FROZEN` from the
denominator is the arithmetic consequence of §5.4: if a skip lowered the day's intensity, the grid
would punish a legitimate choice in the one channel the user reads at a glance, and `H-34` / `F-01`
bind hardest exactly there. A frozen day likewise renders as protected, not as a hole in the year.

> **This changes an input, not the formula.** `min(1, 0.25 + (n / max) × 0.75)` is unaltered and
> stays out of scope for design change control (§16). What `n` and `max` are *counted from* is a
> product rule (`H-49`, `V-36`, `V-37`), and it is specified here so that both platforms and every
> chart compute the same number. Composite scope is §5.5; period-scoped habits do not use this
> denominator at all — they use bands ([`UI-UX.md`](./UI-UX.md) §6.4), per `V-36`.

What Anneal changes is the **colour space the interpolation happens in** — a different decision
from the formula, and one the reference model left implicit:

```css
background-color: color-mix(in oklab, var(--accent-ember) calc(var(--i) * 100%), var(--border));
```

**Why OKLab.** Interpolating in `srgb-linear` collapses the dark theme's top two buckets to
ΔE2000 **3.37** and **3.75** — below the perceptibility floor, meaning a 4-of-5 day and a 5-of-5
day would look identical in dark mode. OKLab is the only space tested that keeps the ramp
perceptually even in **both** themes:

| Bucket | Light | ΔE2000 from previous | Dark | ΔE2000 from previous |
|---|---|---|---|---|
| empty (`--border`) | `#e3d4cb` | — | `#443c37` | — |
| 1/5 — `i = 0.40` | `#d49b92` | 18.01 | `#815c56` | 17.84 |
| 2/5 — `i = 0.55` | `#cd867e` | 5.95 | `#996962` | 6.78 |
| 3/5 — `i = 0.70` | `#c5706a` | 6.32 | `#b1756e` | 6.49 |
| 4/5 — `i = 0.85` | `#bc5a56` | 6.56 | `#ca827a` | 6.06 |
| 5/5 — `i = 1.00` | `#b34242` | 6.58 | `#e48f87` | 5.60 |

**The right gate for a graded fill is perceptual distance, not the WCAG ratio.** WCAG 1.4.11
governs *identifying* a graphical object against its background; it does not govern *ordering* a
ramp. A ramp bucket at 1.63 : 1 against the well is not a failure — it is a low value, correctly
rendered as faint. What must hold is that every step is perceptible (ΔE2000 ≥ 4.0, met with
margin above) **and that no state depends on the ramp** — which §5 guarantees.

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** `color-mix()` does not exist in React
> Native. `packages/design` exports the interpolation as a pure function so the same five bucket
> values are computed identically on both platforms. See
> [`platform-parity.md`](./platform-parity.md) §5.

### 3.8 Selection and theme colour

```css
::selection { background: color-mix(in oklab, var(--accent-slip) 55%, transparent); }
```

`--accent-slip` rather than the primary: a selection highlight is not a signal, and using the
primary would make selected text read as "due".

```ts
themeColor: [
  { media: "(prefers-color-scheme: light)", color: "#f3e7e0" },
  { media: "(prefers-color-scheme: dark)",  color: "#1d1713" },
]
```

---

## 4. The entity palette

Every entity — habit, task list, study subject — gets a deterministic colour and texture derived
from a hash of its id, overridable by explicit user choice. **The mechanism is inherited exactly.
The ten colours it selects from are Anneal's, and this is the clearest place where Anneal is
measurably better than its reference model.**

### 4.1 The ten pigments

A muted earth-pigment box: mean `C* 26.3`, and only two of ten above `C* 34`. This is the one
place Anneal allows colour to be identity rather than signal, and it is still quiet.

Each swatch is `{ slug, name, bg, fg, border }` where `border = rgba(fg, 0.28)`.

| Slug | Name | `bg` | L\* | C\* | h° | `fg` | `fg` on `bg` |
|---|---|---|---|---|---|---|---|
| `indigo` | indigo | `#293c5f` | 25.3 | 23.5 | 279.6 | `#fcf8fd` | **10.49 : 1** |
| `umber` | raw umber | `#533a2f` | 26.9 | 14.6 | 50.0 | `#fcf9f3` | **9.92 : 1** |
| `terre` | green earth | `#376b62` | 41.5 | 19.8 | 181.0 | `#f3fbfd` | **5.82 : 1** |
| `sienna` | burnt sienna | `#b6553f` | 48.0 | 49.0 | 39.8 | `#fdf9f4` | **4.59 : 1** |
| `plum` | plum | `#806b91` | 48.4 | 23.8 | 312.0 | `#fff7fa` | **4.50 : 1** |
| `verdigris` | verdigris | `#37947e` | 55.6 | 33.1 | 173.8 | `#141d1b` | **4.67 : 1** |
| `madder` | madder | `#d98ba1` | 66.4 | 32.6 | 1.5 | `#22191b` | **6.67 : 1** |
| `slate` | slate | `#9abbd9` | 74.5 | 19.1 | 257.2 | `#161c22` | **8.57 : 1** |
| `ochre` | yellow ochre | `#e6c37f` | 80.4 | 38.9 | 84.7 | `#1f1b15` | **10.18 : 1** |
| `bone` | bone | `#e8ddcf` | 88.6 | 8.3 | 80.3 | `#1f1b15` | **12.79 : 1** |

Every swatch pairs a `bg` with an `fg` that meets AA against it — **the pairing is the
accessibility guarantee, so `fg` and `bg` must never be mixed across swatches.** That rule is
inherited and it is load-bearing.

#### The colour-vision report

The reference model's palette has a real defect: several of its ten swatches converge under
red-green deficiency, so a user with the most common form of colour blindness cannot reliably tell
some of their entities apart — and entities are what the user identifies at a glance, all day.

Minimum pairwise ΔE2000 between the ten grounds, simulated with the Machado et al. (2009)
severity-1.0 matrices:

| Vision | Anneal | Reference model | Improvement |
|---|---|---|---|
| Normal | **15.47** (terre / verdigris) | 9.12 (its closest pair) | **1.7×** |
| Deuteranopia | **12.99** (terre / plum) | **2.45** | **5.3×** |
| Protanopia | **12.85** (verdigris / madder) | **2.67** | **4.8×** |
| Tritanopia | **13.00** (ochre / bone) | 9.10 | **1.4×** |

The reference model's worst pairs, for the record: two of its swatches measure ΔE **2.45** under
deuteranopia and **2.67** under protanopia — indistinguishable — and another pair drops to 4.49
under protanopia. **Anneal's worst pair under any of the three simulations is 12.85**, which is
comfortably distinguishable.

**How that was achieved, so it survives future edits.** Lightness is the axis every form of
dichromacy preserves, so the ten swatches are spread across `L* 25.3 → 88.6`. Additionally,
**greens are placed at `h ≥ 173`, never at `h 120–140`**: a yellow-green shares its `b*` with the
warm pigments, and *that* sharing is what collapses under protan/deutan simulation. The palette
was found by simulated annealing over per-slot bounds, maximising the minimum pairwise ΔE2000
across all four vision models subject to a chroma budget and an AA-pairing constraint. Two
lightness bands are avoided entirely (`L* 48.5–55.5`) because no ink of either polarity clears AA
against a ground there.

**If a swatch is ever changed, re-run the search.** Changing one value by eye will silently break
the guarantee.

### 4.2 Deterministic derivation — inherited exactly

```ts
// FNV-1a, 32-bit — the seed source for per-entity deterministic looks
export const fnv1a = (input: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

// Explicit choice wins; otherwise derive a stable one from the id.
resolveSwatch(id, slug)       = findSwatch(slug) ?? PALETTE[fnv1a(id) % PALETTE.length];
resolveTextureIndex(id, slug) = findTextureIndex(slug)
                              ?? Math.floor(fnv1a(id) / PALETTE.length) % TEXTURE_SLUGS.length;

mixHex(bg, fg)  // 50/50 blend → the ink every texture draws with
textureSeed(id) = 0x9e3779b9 ^ fnv1a(id)
```

The two derivations deliberately use *different* arithmetic transforms of the same hash, so an
entity's colour and its texture do not correlate. That detail is inherited and worth keeping.

**Why this matters for Anneal.** A user with 30 habits gets 30 stable, distinct, quiet identities
with zero configuration — a direct `ZF-3` win (never block on optional input). They can override
colour and texture later, or never.

### 4.3 Textures

Five procedural canvas renderers, `312 × 192` logical, `devicePixelRatio` capped at 2. Slugs:
`waveform-bars` · `grid-blocks` · `noise-lines` · `fluid-grid` · `halftone-dots`.

Rules, inherited exactly:

- One **shared 30 fps ticker** for all canvases. Never a per-canvas `requestAnimationFrame`.
- The ticker pauses on `document.hidden`.
- Per-canvas gating by `IntersectionObserver` with `rootMargin: "120px"` — except inside
  transformed or filtered subtrees, where IO is unreliable and `content-visibility: auto` with
  `contain-intrinsic-size` is used instead ([`motion.md`](./motion.md) §12).
- Under `prefers-reduced-motion`, draw exactly one static frame at `t = seed % 10`, so entities
  still look different from each other but nothing moves.
- **Third in the degradation order** under frame pressure ([`motion.md`](./motion.md) §11.1) — the
  static-frame path is reused, so degrading costs no extra code.

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** Canvas 2D → `react-native-skia`. See
> [`platform-parity.md`](./platform-parity.md) §5.

---

## 5. State encoding — the mark alphabet

Anneal has an occurrence-state vocabulary its reference model had no equivalent for: a content
object there was due or not due. Here, `V-21` forbids colour as the sole carrier of meaning, and
`V-32` / `H-45` require `SKIPPED`, `FROZEN` and `PAUSED` to be visually distinct from `MISSED`
**everywhere** — including charts and partner views.

**This is Anneal's hardest original design problem, and the answer is one shape with two
independent channels.**

### 5.1 The day cell

One primitive, at every scale: the **well** — a fixed-size **facet** (§5.1.1) — with a fill inside it.

```
well      THE FACET — a chamfered rounded rect, not a plain rounded square (§5.1.1)
          fill: var(--border)      stroke: none
          the well is ALWAYS drawn, so an empty day is a shape, not an absence
fill      grows from the baseline inside the well
          fill: the quantity ramp (§3.7)
sizes     28px  Today row action zone / habit detail
          18px  month grid
          10px  the 14-day micro-strip on a Today row
           8px  year grid (365 cells)
```

#### 5.1.1 The facet — the signature form

**The cell is not a rounded square. It is a grain.**

A rounded square is the most common form in interface design and it carries no identity — a grid
of them is legible, correct, and anonymous. Anneal's motif is **recrystallised grain** (§2.1), and
a grain in annealed metal is a **polygon**. The day cell is therefore the motif at cell scale:

```
The facet: a 6-sided form on the 24×24 viewBox — a square with TWO opposing
corners chamfered, top-left and bottom-right.

  path  M5.5,1.5  L22.5,1.5  L22.5,18.5  L18.5,22.5  L1.5,22.5  L1.5,5.5  Z
        chamfer c = 4 viewBox units      remaining corners: rx 3 (rx 2 below 18px)

        ┌──────────╱          the chamfer runs top-left ↘ bottom-right,
        │          │          which is the SAME diagonal the grain-field's
        │          │          boundary network favours. The cell is a
        ╱──────────┘          fragment of the ground, not a widget on it.
```

**Why this specific form, and why it is not arbitrary:**

- **It is the motif, not a decoration of it.** The grain field (§2.1, §10.1) and the day cell are
  the same geometric idea at two scales. That is what makes the material read as *one* material —
  the single largest gap in the previous revision, where the motif lived only in a 4.5 %-opacity
  background nobody would consciously see.
- **The asymmetry is the recognition.** A symmetric chamfer (all four corners) is an octagon, which
  reads as a generic "stop" or "badge" shape. Two opposing corners give the form a **diagonal
  axis**, and a 7-column grid of them produces a faint diagonal texture across the month — the
  grain structure, emergent from the data rather than drawn on top of it. **This is the element
  intended to make Anneal recognisable in a cropped screenshot.**
- **It costs nothing.** Measured: the chamfer removes **3.6 %** of the well's area at `c = 4`
  (425 of 441 square units), so fill fractions, the quantity ramp and every contrast figure in
  §15.1 are unaffected — the fill is clipped to the facet, and the ramp's measured ΔE values are
  properties of the *colours*, not the outline.
- **It preserves the fill rule.** Computed at every fill fraction: the fill's top edge stays a
  **clean horizontal** at 0.25 / 0.50 / 0.75 / 1.00, because the bottom-right chamfer occupies only
  the lowest 4 units and the fill's leading edge is above it at every meaningful value. `PARTIAL`'s
  silhouette is still a flat line against the well, exactly as §5.2 requires.

**Scaling — measured, because a chamfer that cannot resolve is just a rounded corner:**

| Rendered size | Chamfer at `c = 4` | Behaviour |
|---|---|---|
| 28 px | **4.67 px** | Full facet, `rx 3` |
| 18 px | **3.00 px** | Full facet, `rx 3` |
| 10 px | **1.67 px** | Full facet, `rx 2`. Resolves |
| 8 px | 1.33 px | **Chamfer holds at `c = 4`, `rx` drops to 1.** Below `c = 4` it aliases into the corner radius and is not drawn |

**The `c = 4` chamfer is a floor, not a default** — it is the smallest value that still resolves at
the 8 px year grid, which is the size the whole primitive was designed around (§5.1). Do not
express the chamfer as a percentage; it is a fixed viewBox constant so the form stays *the same
form* at every scale rather than becoming proportionally softer as cells shrink.

> **The progress disc keeps its circle.** `.accent-disc` (§10.3) is the one place the facet does
> not apply — it is a *rate* readout, not a day, and a faceted disc in the dock would read as a
> broken circle. The primitives still agree on fill mechanics; they differ in outline because they
> answer different questions.

Two channels, and **they are never used at the same time**:

| Channel | Encodes | Used where | Why not both |
|---|---|---|---|
| **Fill height** | The achieved fraction of the day's *target* | Per-habit surfaces, where a target exists | A fraction is only meaningful against a target |
| **Fill strength** (the §3.7 ramp) | Volume relative to the range's maximum | Combined / per-module grids, where there is no single target | Volume is only meaningful relative to other days |

Using both would make a pale-but-full cell and a strong-but-partial cell ambiguous. Pick one per
surface and say which in the component's contract.

**Why one primitive at every scale matters.** The reference model's month view uses a built-up
glyph and its year view switches to flat colour-mixed squares — two primitives, so the year view
cannot express anything the month view can. Anneal's single well-and-fill renders at 8 px, which
is what makes the composite grid (§5.5), period-scoped schedules
([`UI-UX.md`](./UI-UX.md) §6.4) and this whole alphabet expressible at every zoom level.

### 5.2 The alphabet

Shape carries the meaning. Colour is redundant reinforcement, always.

| State | Shape — this is what carries it | Colour (redundant) |
|---|---|---|
| `COMPLETE` | **Fill reaches the top of the well.** The full fill *is* the mark | `--accent-ember` |
| `PARTIAL` | **Fill stops short.** The silhouette is the mark — no stroke needed, because the fill/well edge measures 3.85 : 1 (light) and 4.40 : 1 (dark) | `--accent-ember`, or `--accent-clay` where a chart needs a second series |
| `PENDING` | **Empty well, plus a full-strength 1 px ring.** The ring says *this is still live* | `--border-strong` |
| `MISSED` | **Empty well, plus a 1 px rule at the BASELINE.** A closed floor. Factual, never red, never a downward diagonal | `--foreground-weak` |
| `SKIPPED` | **Empty well, plus a 1 px rule at the MID-LINE.** Level — neither floor nor fill | `--foreground-weak` |
| `NOT_SCHEDULED` | **No well at all.** A single 2 px centred dot. The absence of the cell *is* the meaning | `--foreground-faint` |
| `SLIP` (avoidance) | **A notch cut out of the top edge** of an otherwise full fill. Removed material, not added alarm | the well shows through: 3.85 / 4.40 : 1 |

Four modifiers, each composing with any state above:

| Modifier | Shape | Colour | Channel it occupies |
|---|---|---|---|
| `TODAY` | **A 1 px ring OUTSIDE the well**, offset 2 px — a halo, never a bar across the top | `--accent-ember` | Outside the well |
| `FROZEN` (`H-41`) | **A 1 px inset ring**, 2 px in from the well's edge | `--accent-celadon` | Inset ring + well fill |
| `PAUSED` (`H-45`) | **The well's own stroke becomes dashed**, `stroke-dasharray: 2 2` | `--border-strong` | The well's stroke |
| *Imported* (`V-33`) | **A 3 px notch at the top-RIGHT corner** | the well shows through | Top-right corner |

#### 5.2.1 Composition — the four collisions, resolved

The seven states and four modifiers are composable, but **they are not freely composable**: four
pairings put two marks in the same channel, and one is undefined. Left unspecified, each is a place
an implementer must guess. Resolved here, normatively.

| Collision | Why it collides | **Resolution** |
|---|---|---|
| `PENDING` + `PAUSED` | Both write the **well's stroke** — `PENDING` at full strength, `PAUSED` dashed. One silently overwrites the other | **`PAUSED` wins the stroke; `PENDING` is not drawn.** A paused habit has no live obligation, so `PENDING` is semantically vacuous here — the dashed stroke already says "not currently running". No information is lost |
| `FROZEN` + `COMPLETE` / `PARTIAL` / `SLIP` | `FROZEN` tints the **well fill** celadon, but on a filled day the well is covered by the ember fill — the celadon is invisible exactly when the day succeeded | **The inset ring is drawn *over the fill* in a dedicated `--frozen-ring` token (§3.5), the one deliberate exception to §5.3 rule 1.** `--accent-celadon` itself cannot do this job: measured on the ember fill it is **3.26 : 1** light but **1.61 : 1** dark, so it fails `1.4.11` in exactly one theme. `--frozen-ring` measures **3.07 : 1** light and **5.35 : 1** dark, and is separated from the fill by **33.8 / 47.8 L\***, so it also survives greyscale. On *unfilled* states the celadon well-tint still applies and the ring is not needed |
| `NOT_SCHEDULED` + `FROZEN` / `PAUSED` | `NOT_SCHEDULED` has **no well**; both modifiers operate on the well. Undefined | **Neither modifier renders. `NOT_SCHEDULED` absorbs both.** A day that carried no obligation cannot be frozen or paused — there was nothing to protect or suspend. If the data says otherwise, the data is wrong and `NOT_SCHEDULED` is the honest render |
| `SLIP` + *imported* | Both cut the **top edge** — `SLIP` a centred notch, *imported* a top-right corner notch | **Both are drawn; they do not overlap.** `SLIP`'s notch is centred (viewBox x 9→15) and *imported*'s is the corner (x 21→22.5). Verified disjoint. This is why *imported* was specified at the corner rather than as a top-edge mark |

**The rule these four share:** when two marks want one channel, **the modifier that describes the
day's obligation wins over the one that describes its outcome**, because obligation is the
precondition for reading the outcome at all. `PAUSED` beats `PENDING`; `NOT_SCHEDULED` beats
everything.

**At 8 px** ([`design-tokens.md`](./design-tokens.md) §7.1) `FROZEN` degrades to a 1 px inset on the
well's stroke and *imported* is not drawn — so the only surviving collision at year scale is
`PENDING` + `PAUSED`, resolved above. **`NOT_SCHEDULED` is never dropped at any size.**

### 5.3 The three rules that make the alphabet hold

**1. A mark is either a stroke on unfilled ground, or a notch cut out of the fill. Never a stroke
over a fill.** This is not a style preference — it is forced by measurement. `--foreground-weak`
over a full `--accent-ember` fill measures **1.02 : 1**, in *both* themes, by coincidence of
lightness. Any mark drawn over a fill would be invisible. Every mark in §5.2 obeys this: the
baseline, mid-line and inset rules only occur on empty wells; `TODAY` is drawn outside the well;
`SLIP` and *imported* are negative space.

**2. No state ever depends on the quantity ramp.** The ramp is a quantity channel. A faint fill
means *a little*, not *a different state*. This is what makes §3.7's low buckets acceptable and
what makes greyscale audit pass.

**3. `NOT_SCHEDULED` must never render like `MISSED` (`V-35`).** A rest day and a failed day looking the
same is a **lie about the user's behaviour**, and it is where naïve heatmaps fail. `MISSED` has a
well and a baseline rule; `NOT_SCHEDULED` has no well at all. They are not adjacent in the
alphabet, they are different kinds of object.

### 5.4 Tone — the two states that carry moral weight

`H-34` and `F-01` bind hardest here, and this is where a habit tracker earns or loses trust.

- **`SKIPPED` is a legitimate, deliberate choice.** It is neither a lesser `COMPLETE` nor a
  softened `MISSED`. Its mark is a **level line at the mid-height** — deliberately level, because
  a skip is a decision, not a shortfall. It is never a diagonal (a diagonal reads as *crossed out*,
  *cancelled*, *wrong*) and never at the baseline (that is `MISSED`).
- **`MISSED` is visible without being punitive.** An empty well and a baseline rule, in
  `--foreground-weak`. **No red anywhere in the system means anything.** There is no alarm colour
  in Anneal's palette, which is not an accident — a user looking at four missed days should finish
  informed, not scolded. The copy alongside it is equally flat
  ([`UI-UX.md`](./UI-UX.md) §10).
- **`FROZEN` gets the celadon** deliberately: it is the only non-warm member of the family, the
  furthest from the primary, and a frozen day should read as *protected*, not as failed.

### 5.5 Composite cells

In combined mode a cell aggregates habits + tasks + study for one day (`V-15`). `V-37` fixes the
composition rule:

```
per module:   s_m = n_m === 0 ? 0 : min(1, 0.25 + (n_m / max_m) × 0.75)
combined:     Σ s_m / |active|          // active = modules the user actually uses
```

`n_m` and `max_m` carry §3.7.1's definitions, **scoped to that module for that day**: `max_m` is
what module *m* had scheduled and live on that day, not what it once peaked at. A module whose
`max_m` is 0 that day carried no obligation and is **not** in `|active|` — it is excluded from the
divisor rather than averaged in as a zero, which is the same reasoning as excluding an unused
module below.

**Normalise per module, then average with equal weight.** A user with 20 habits and 2 tasks must
not have tasks drowned; a user with no study module must not be penalised for a permanently-zero
third series. `max_m` is scoped to the module and to the day, not to the whole dataset.

At cell sizes ≥ 16 px the cell also **splits into one thin lane per active module**, each filled
to its own `s_m`, so the composite is legible *as* a composite. Below 16 px lanes collapse and only
`combined` is drawn — the peek breaks it apart
([`UI-UX.md`](./UI-UX.md) §6.5).

> **A privacy consequence that is easy to miss (`P-61`).** On a partner's mirrored dashboard (`P-22`),
> `|active|` must be computed over **granted** modules only. If the divisor counted ungranted
> modules, the composite fill would encode their existence — an inference leak through arithmetic.
> See [`UI-UX.md`](./UI-UX.md) §7.2.

### 5.6 Verification

Apply `filter: grayscale(1)` to any Activity Grid, Today list, chart or partner dashboard. **All
seven states and all four modifiers must remain identifiable.** Release gate, §15.3. This is not
belt-and-braces: under `forced-colors: active` the accent family does not exist at all, and the
shapes are the entire specification ([`motion.md`](./motion.md) §9.3).

---

## 6. Typography

### 6.1 The pairing

**Literata** (display serif) + **Archivo** (UI sans). Both loaded through `next/font/google`,
which self-hosts at build time — no runtime request to a font CDN, which is what makes it
compatible with the nonce-based CSP in `FE-01`.

```ts
const archivo  = Archivo({  subsets: ["latin"], variable: "--font-archivo",
                            display: "swap", axes: ["wdth"] });
const literata = Literata({ subsets: ["latin"], variable: "--font-literata",
                            display: "swap", axes: ["opsz"] });
```

```css
--font-sans:  var(--font-archivo),  ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
              "Helvetica Neue", Arial, sans-serif;
--font-serif: var(--font-literata), ui-serif, Georgia, serif;
```

**The structural idea is inherited: a display face for titles and headline statistics, a neutral
sans for everything else, and `tabular-nums` mandatory on every numeral.** The faces are Anneal's.

**Why Literata.** An optical-size axis is a requirement, not a preference — it is what lets one
face read correctly as a 12 px card title and a 48 px screen title, and it is the property most
worth keeping from the reference model's own choice. Beyond that: Literata is **low-contrast and
sturdy**, where the reference model's display face is high-contrast and deliberately wobbly. A
high-contrast serif reads as fashion-editorial; Anneal needs a face that never shouts, because
`H-34` forbids the interface from having opinions. Literata is a reading face, and a reading face
is a patient one.

**Why Archivo.** A humanist grotesque with a **width axis (`wdth` 62–125)** as well as weight, and
proper tabular figures. Geometric sans faces read poorly at the 10–12 px sizes Anneal uses for
dense metadata; a humanist one with a large x-height does not.

> **Anneal's own typographic move — the width axis is a responsive tool.** At **≤ 360 px the UI
> sans narrows via its `wdth` axis rather than truncating text.** Labels that would otherwise
> ellipsis at 320 px stay whole. This is a direct mobile-first win the reference model has no
> equivalent for, and it is why the width axis is a hard requirement on whatever face fills this
> slot.
>
> ```css
> :root { --ui-width: 100; }
> @media (max-width: 360px) { :root { --ui-width: 88; } }
> @media (max-width: 320px) { :root { --ui-width: 82; } }
> body { font-variation-settings: "wdth" var(--ui-width); }
> ```
>
> **Floor: never below `wdth 82`.** Below that legibility degrades faster than the space is worth,
> and the correct answer becomes shorter copy.

> **To verify at implementation, not asserted here:** that `next/font/google` exposes `wdth` for
> Archivo and `opsz` for Literata under the pinned Next.js 16 version, and that both faces'
> `tnum` feature is present in the subsetted build. Both are listed in
> [`README.md`](./README.md) § What has not been verified.

### 6.2 Where each face goes

| Face | Used for |
|---|---|
| **`font-serif` (Literata)** | Screen titles (`text-3xl xl:text-4xl 2xl:text-5xl`), card and section titles (`text-2xl`), modal titles (`text-2xl`), **and every headline statistic on a stat tile** (`text-2xl tabular-nums`) |
| **`font-sans` (Archivo)** | Everything else — body, labels, buttons, list rows, chart axes, inputs |

**The serif-numeral stat tile is kept as a structural signature.** A large serif numeral with
`tabular-nums` above a tiny wide-tracked uppercase label is the most recognisable data element in
the reference model, and the *idea* is right for Anneal: a big serif numeral reads as **engraved on
an instrument** — a gauge face. Anneal's Quick Stats, habit detail, study retention and partner
dashboard all use it, in Literata.

### 6.3 Scale

| Role | Classes | Notes |
|---|---|---|
| Screen title | `font-serif text-3xl tracking-tight xl:text-4xl 2xl:text-5xl` | |
| Card / modal title | `font-serif text-2xl` | |
| Stat value | `font-serif text-2xl tabular-nums` | |
| Running timer (`DURATION`) | `font-serif text-2xl tabular-nums` | Legible across a room — [`UI-UX.md`](./UI-UX.md) §5.2 |
| Section label | `text-foreground-faint text-[11px] tracking-[0.18em] uppercase` | The wide-tracked rule |
| Stat label | `text-foreground-faint text-[10px] tracking-[0.18em] uppercase` | |
| Field label | `text-foreground-weak text-[10px] tracking-wide uppercase` | |
| Body | `text-sm` (14 px) | Default for rows and prose |
| Body small | `text-xs` (12 px) | Metadata, counts |
| Micro | `text-[11px]` / `text-[10px]` | Chips, kbd, chart axes, tooltips |
| Dock / chrome | `text-xs` | |

**Floors:** nothing below 10 px, and 10–11 px is reserved for uppercase wide-tracked labels and
numeric chips — never prose.

**`tabular-nums` is mandatory** on every streak, count, percentage, duration, interval, timer,
chart axis and tooltip value. A counter that reflows as it ticks is a defect.

### 6.4 Tone of voice

Sentence case. Warm and plain, never chirpy. Short. No exclamation marks, no growth-hacky
phrasing, no gamified congratulation.

`H-34` and `F-01` bind hardest here: skip and miss copy is neutral and never framed as cheating.
`F-14` binds too — a confirmation states its concrete consequence with real counts. Copy patterns
are in [`UI-UX.md`](./UI-UX.md) §10.

---

## 7. Spacing, sizing, touch

### 7.1 Scale

Tailwind v4's default `0.25rem` base, unchanged. Legal steps:
`0 · 0.5 · 1 · 1.5 · 2 · 2.5 · 3 · 4 · 5 · 6 · 8 · 10 · 12 · 16 · 20 · 24`

### 7.2 Page shell — inherited

```html
<main class="relative min-h-dvh w-full pt-14 pb-28 2xl:pt-16">
  <div class="mx-auto w-full max-w-5xl px-6">
    …
  </div>
</main>
```

| Surface | Container |
|---|---|
| List / index screens | `max-w-5xl px-6` |
| Detail screens | `max-w-3xl px-6` |
| Focused session screens | `max-w-2xl px-6` |
| Insights canvas | `max-w-7xl px-6` — Anneal addition; charts need the width |

`pt-14` clears the fixed top chrome; `pb-28` clears the fixed dock. **Both are mandatory on every
scrollable surface** — without `pb-28` the last row sits permanently under the dock, which is a
real defect class, not a polish issue.

### 7.3 Rhythm

| Context | Value |
|---|---|
| Between dashboard sections | `gap-8` |
| Between stat tiles | `gap-3` |
| Inside a card | `p-4` (data) / `p-5` (content) |
| Section label → content | `mb-3` |
| Form fields | `gap-3` |
| Icon → label | `gap-1.5` |
| Dock internal | `gap-1`, `p-1.5` |
| Chart bar gaps | `gap-[3px]` (30-day) / `gap-1` (14-day) |
| Day-cell gaps | `gap-[2px]` (year) / `gap-y-1` (month) / `gap-[1px]` (micro-strip) |

### 7.4 Touch targets

Dock buttons are `size-8` (32 px) and `size-9` (36 px) — the inherited visual sizes, below the
44 px guideline. **Anneal keeps the visual sizes and expands the hit areas**, which preserves the
silhouette exactly while fixing the ergonomics:

```css
--tap-min: 44px;
.tap-expand { position: relative; }
.tap-expand::after {
  content: ""; position: absolute; inset: 50%;
  width: var(--tap-min); height: var(--tap-min);
  transform: translate(-50%, -50%);
}
```

This matters more in Anneal than in its reference model: `ZF-1` promises one-tap logging, and a
one-tap log users miss is not a one-tap log. Adjacent independent targets keep ≥ 8 px between hit
areas, verified at 320 px with **no overlap between adjacent expanded areas**
([`UI-UX.md`](./UI-UX.md) §9.7), and **no destructive control is ever adjacent to a frequently used
one.**

---

## 8. Radii

| Token | Value | Use |
|---|---|---|
| `rounded-[2px]` / `rounded-[3px]` | 2–3 px | Day-cell wells, chart bar caps |
| `rounded-md` | 6 px | Small chips, kbd, texture swatches |
| `rounded-lg` | 8 px | Inputs, textareas, list-row hover fill, search results |
| `rounded-xl` | 12 px | Grade buttons, secondary cards |
| `rounded-2xl` | 16 px | **The dominant card radius.** Every card, modal, sheet, stat tile |
| `rounded-full` | 9999 px | Dock, buttons, chips, swatches, avatars, progress rails, the disc |

**`rounded-2xl` + `border-border` + `bg-surface` is the house card.** It appears on stat tiles,
chart cards, settings rows, modals and composers. Use it before inventing anything.

---

## 9. Elevation & surfaces

| Level | Class | Use |
|---|---|---|
| Flat | — | In-flow content |
| Card | `shadow-lg shadow-black/[0.06] dark:shadow-black/40` | Cards, the dock |
| Content card | `shadow-lg shadow-black/[0.08] dark:shadow-black/40` | Coloured entity surfaces |
| Modal | `shadow-2xl` | Dialogs, sheets, the command palette |
| Inline panel | `shadow-xl` | Popovers, in-card panels |

**Shadows are fifth in the degradation order** ([`motion.md`](./motion.md) §11.1) — under frame
pressure they collapse to a single 1 px `--border` edge, which is legible because §3.3's ground
and surface are 5.2 L\* apart by design.

### 9.1 Backdrop blur

The dock and every scrim use it. Inherited exactly:

```
dock:  bg-surface/70  backdrop-blur-xl  border-border/50
scrim: bg-background/60  backdrop-blur-sm
```

Guards Anneal adds:

```css
@supports not (backdrop-filter: blur(1px))    { .chrome-blur { background: var(--surface); } }
@media (prefers-reduced-transparency: reduce) { .chrome-blur { background: var(--surface);
                                                               backdrop-filter: none; } }
```

Never blur more than two simultaneous surfaces — the scrim suppresses the dock's blur while a
modal is open. **No component may depend on blur for legibility**, which is what makes the fallback
above a fallback rather than a different design.

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** `backdrop-filter` → `expo-blur`.

---

## 10. Signature surfaces

Four utilities carry Anneal's visual character. Full CSS in
[`design-tokens.md`](./design-tokens.md) §1.

### 10.1 `.grain-field` — the ambient ground

The motif (§2.1). One masked static SVG layer, `position: fixed`, `z-index: -1`, opacity `0.045`
light / `0.06` dark, **no animation**.

Present on **every** Anneal screen. It is what stops the warm ground from reading as flat, and it
costs **one** composited layer that never invalidates — where the three drifting blobs it replaces
cost three layers that repaint for the life of the session. Under `prefers-reduced-motion` it needs
no branch at all, because it never moved. **First in the degradation order** — dropping its opacity
to 0 is the cheapest frame Anneal can buy, and it removes no information.

### 10.2 `.accent-fill` — the commit surface

```css
.accent-fill {
  background-color: var(--accent-ember);
  color: var(--accent-on);
  /* the grain field, at raised opacity and larger scale, clipped to the surface */
}
```

Flat, matte, no gradient, no blurred glow. Always paired with `rounded-full` and
`ring-1 ring-inset` in `color-mix(in oklab, var(--accent-on) 22%, transparent)`.

This is the "commit" surface: the primary action, the log button, the submit control. Its text
measures **5.16 : 1** (light) and **7.24 : 1** (dark) — the reference model's gradient equivalent
measures roughly 3 : 1 at its light end and fails AA (§2.2).

### 10.3 `.accent-disc` — the dock indicator

A matte disc that **fills from the bottom** with the day's progress: a `--border` well, an
`--accent-ember` fill at the day's completion fraction, one 1 px inset hairline in
`--accent-on` at 20 %, and the grain field showing through. `36 px` in the dock.

It is the day-cell primitive (§5.1) rendered as a circle, which means the streak indicator and
every grid cell agree by construction. It replaces a decorative gradient sphere with something
that reports a number.

### 10.4 `.emphasis` — the one-per-screen marker

A static 1 px `--accent-ember` hairline on the leading edge plus the grain field at `0.09`
opacity. No animation.

**Rationing rule:** at most **one** `.emphasis` element per screen. It marks the single most
important thing on the current surface — the review-due call to action, or a pending partner
request. The moment there are two, it stops meaning "most important".

> **`.grain` (the paper-noise overlay) and `.beam-accent` (the spinning conic border) do not exist
> in Anneal.** If you find them in a component, they came from a stale copy of this document.

---

## 11. Iconography & the provisional mark

### 11.1 Interface icons

Hand-drawn inline SVG components, `currentColor`, round caps and joins, sized
`14 / 16 / 17 / 18 / 20`. Never an image file, never a sprite sheet.

For icons Anneal needs that have no inherited equivalent — chart types, partner states, module
glyphs — use **Lucide React** at 2 px stroke on a 24 px grid, which matches the existing weight.
Lucide also ships `lucide-react-native` with an identical API, which is `AR-09` compliance for
free.

### 11.2 Entity icons

Masked SVGs rendered as `background-color: currentColor` + `mask-image`, so a single asset inherits
any text colour:

```tsx
<span style={{
  width: size, height: size,
  backgroundColor: "currentColor",
  maskImage: `url(/icons/${slug}.svg)`,
  maskRepeat: "no-repeat", maskSize: "contain", maskPosition: "center",
}} />
```

A value that is not a known slug renders as an emoji at `fontSize: size, lineHeight: 1`. This is
the same mechanism `.grain-field` uses, which is why the motif costs no new technique.

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** CSS `mask-image` → `react-native-svg` with a
> `fill={currentColor}` prop, or `MaskedView`.

### 11.3 The wordmark and mark are provisional

**Withdrawn 2026-07-31 — Anneal currently has no mark, and that is the correct state.**
`assets/brand/logo-light.svg`, `logo-dark.svg` and `mark.svg` have been **deleted from the
repository**. They carried baked hexes from an unrelated palette (`#EA580C` → `#0D9488`, a generic
orange-to-teal gradient) that appears nowhere in §3 and contradicted the identity thesis in §1.
Keeping a placeholder that actively fights the colour system is worse than shipping none.

Nothing in this design system encoded their shape, proportions or colours, and nothing may: a
future mark must be an **addition, not a refactor.**

Two rules bind whatever replaces them. **Brand colour resolves through tokens, never through the
SVG** — any component that renders the mark supplies colour via `currentColor` or a token, so it
inherits the theme rather than fighting it, which is precisely what the withdrawn files did. And
**no layout may depend on a mark's aspect ratio** — reserve a square box and centre within it, so
that a mark of any proportion drops in without touching a component.

What a future mark must satisfy: legible at **16 px** (favicon), **24 px** (top chrome), **32 px**
(installed-app icon at 1×) and **512 px** (PWA maskable icon); clear space of **0.25 × the mark's
height** on all four sides; a single-colour form that survives `forced-colors: active`; and a
maskable variant with its safe zone inside the central 80 % circle. No other constraint on the
design is expressed here, deliberately.

---

## 12. Interactive states

Every interactive element defines all seven. A component missing one fails review.

| State | Treatment |
|---|---|
| **Default** | Token-defined resting appearance |
| **Hover** | `--foreground-faint` → `--foreground`, or fill with `--surface-raised`. Icon buttons add `hover:border-border`. Cards lift `y: -8, scale: 1.03`. **Only inside `hover-hover`** (§13.2) |
| **Focus-visible** | `outline: 2px solid var(--focus); outline-offset: 2px`. Never removed. **Anneal-original** — measured at 5.24 : 1 on `--surface` and 4.59 : 1 on `--background` (light), 8.75 / 9.81 (dark), all clearing `1.4.11`'s 3 : 1. This replaces a `--border-strong` ring, which measures **1.70 : 1** and would have failed |
| **Active / pressed** | `whileTap={{ scale: 0.92 }}` for icon buttons, `{ scale: 0.94 }` for discs, `active:translate-y-0 active:scale-[0.97]` for pill buttons |
| **Selected** | Active fill `bg-surface text-foreground shadow-sm`, plus a shared-layout `--accent-ember` dot. Plus `aria-pressed` / `aria-current`. Never colour alone |
| **Disabled** | `disabled:opacity-40`, `pointer-events-none`, `aria-disabled`. **Must always carry a reason** — a title, helper line, or popover. A dead control with no explanation is friction |
| **Loading** | Content-preserving. Never a spinner replacing content that already exists. §12.1 |

### 12.1 Loading

| Situation | Treatment |
|---|---|
| First paint of a list | Skeleton rows at the exact final height — no layout shift |
| Refreshing existing data | Keep the data; a 3 px `--accent-ember` rail under the chrome |
| Chart computing (`V-ZF-04`) | Previous chart at `opacity .55`, axes intact, rail overlay. Never an empty box |
| Derived stats recomputing (`H-51`) | Stale value stays visible with a small `↻` beside it — `H-51` forbids showing a stale value without indicating a recompute is in flight |
| Action in flight | Nothing. Anneal is offline-first (`D-18`); the write is local, the UI updates optimistically, reconciliation is silent |

**No spinner ever blocks a log action** (`ZF-1`, `F-10`).

---

## 13. Breakpoints & custom variants

### 13.1 Width

Tailwind defaults: `sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536`, with **320 px as the reference
implementation** and 2560 px+ verified.

### 13.2 Custom variants

Three height-driven variants are inherited; Anneal adds three more.

```css
@custom-variant tall        (@media (min-height: 1000px) and (max-height: 1249.98px));
@custom-variant taller      (@media (min-height: 1250px));
@custom-variant fit         (@media (min-width: 768px) and (min-height: 600px));
@custom-variant dark        (&:where(.dark, .dark *));

/* Anneal additions */
@custom-variant short       (@media (max-height: 667px));
@custom-variant hover-hover (@media (hover: hover) and (pointer: fine));
@custom-variant coarse      (@media (pointer: coarse));
```

| Variant | What it changes in Anneal |
|---|---|
| `tall` / `taller` | Insights shows 2 / 3 stacked charts; Today shows the inline 14-day micro-strip |
| `fit` | Gates bottom-sheet → centred-dialog. Width alone is wrong — a 900 × 500 window still wants a sheet |
| `short` | Landscape phone, **or portrait with the on-screen keyboard open.** Chart height floors at 140 px, the grid legend collapses, section gaps drop one step. This is what makes "usable at 320 px with a keyboard open" pass ([`UI-UX.md`](./UI-UX.md) §9.1) |
| `hover-hover` | **The enforcement mechanism for "no hover-only affordance".** Every hover enhancement lives inside it, which makes the audit mechanical: a hover style outside `hover-hover` is a review failure, and anything inside it must have a documented touch + keyboard path |
| `coarse` | Bumps hit areas, enables press-and-hold peek ([`UI-UX.md`](./UI-UX.md) §6.5) |

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** RN has no media queries. Components must
> receive breakpoint state as **props or context**, never call `matchMedia` inline. See
> [`platform-parity.md`](./platform-parity.md) §4.

---

## 14. Component library baseline

**shadcn/ui** on Tailwind v4 with CSS-variable theming, `class-variance-authority` for variants,
`clsx` + `tailwind-merge` for composition.

```jsonc
// apps/web/components.json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "rsc": true,
  "tsx": true,
  "tailwind": { "config": "", "css": "src/app/globals.css",
                "baseColor": "neutral", "cssVariables": true },
  "iconLibrary": "lucide",
  "aliases": { "components": "@/components", "ui": "@/components/ui",
               "lib": "@/lib", "hooks": "@/hooks" }
}
```

The shadcn MCP server is configured in `.mcp.json` at the Anneal repo root.

### 14.1 Verified registry primitives

Confirmed present in the live `@shadcn` registry at the time of writing:

`button` · `card` · `sheet` · `drawer` · `dialog` · `popover` · `command` · `calendar` · `chart` ·
`progress` · `toggle-group` · `tabs` · `checkbox` · `switch` · `tooltip` · `sidebar` · `input` ·
`label` · `separator` · `skeleton` · `badge` · `avatar`

### 14.2 ⚠ `@shadcn/chart` conflicts with `FE-03` — and the fix

**A real, verified blocker, not a hypothetical.** Inspecting the registry source for
`@shadcn/chart` shows its `ChartStyle` component injects per-chart CSS colour variables using:

```tsx
<style dangerouslySetInnerHTML={{ __html: … }} />
```

`dangerouslySetInnerHTML` is **banned by lint with no exceptions** (`FE-03`), and `FE-01` forbids
`unsafe-inline` in the style policy. Installing this component unmodified will fail CI.

**Required modification when adding `chart`:** delete `ChartStyle` entirely and declare chart
series colours as static CSS custom properties in `globals.css` keyed to the accent tokens, or
pass entity-resolved swatch colours as inline `style` props (an inline style is not
`dangerouslySetInnerHTML` and is CSP-safe). Anneal's chart colours come from a fixed token set, not
from user input, so no dynamic style injection is needed at all. Record the modification in the
component file header so a future `shadcn` CLI upgrade does not silently reintroduce the violation.
Full treatment in [`data-visualization.md`](./data-visualization.md) §3.1.

`@shadcn/chart` also pins **`recharts@3.8.0`** and depends on `card`.

### 14.3 Where the house style overrides shadcn

| shadcn default | Anneal |
|---|---|
| `rounded-lg` buttons | `rounded-full` for pill actions, `rounded-xl` for grid buttons |
| `bg-primary` solid fill | `.accent-fill` — flat `--accent-ember` + `ring-1 ring-inset` (§10.2) |
| `border-input` | `border-border`, `focus:border-border-strong` |
| Default focus ring | `--focus` (§12) |
| Toast (`sonner`) | Replaced by the Anneal undo strip — 10 s, countdown rail, above the dock, non-blocking (`F-17`) |
| `calendar` (date picker) | **Reference only.** The Activity Grid is a bespoke `role="grid"` composite; a date picker solves a different problem |
| `tooltip` | `hover-hover` only, and never the sole carrier of information |

---

## 15. Accessibility conformance

Target **WCAG 2.2 AA**, verified rather than asserted. Every ratio in §3 and §4 was computed from
the WCAG relative-luminance formula and is reproducible.

Anneal is stricter than its reference model in five places, and **four of them are value fixes
rather than use-restrictions**:

1. `--foreground-faint` **fixed at the value** — 3.52 : 1 / 3.66 : 1 against `--surface`, where
   the reference model measures 2.91 : 1. The use-restriction is kept as defence in depth (§3.3).
2. `--focus` is a **dedicated token at ≥ 4.59 : 1** against both ground and surface. The reference
   model relies on the UA default; a `--border-strong` ring, as the transplant-era draft specified,
   measures 1.70 : 1 and fails `1.4.11` (§12).
3. `--accent-ink` replaces raw accent colour for text (§3.5).
4. The **commit surface's text passes AA** — 5.16 : 1 / 7.24 : 1, against roughly 3 : 1 for the
   gradient it replaces (§10.2).
5. The **entity palette is colour-vision safe** — worst pair 12.85 ΔE under any dichromacy, against
   2.45 (§4.1).

### 15.1 Non-text contrast (`1.4.11`)

Every mark that carries meaning clears 3 : 1 against every surface it can appear on:

| Mark | On `--surface` | On the well (`--border`) |
|---|---|---|
| State marks (`--foreground-weak`) | 5.34 / 6.59 | 3.92 / 4.49 |
| `TODAY` halo, grid fills (`--accent-ember`) | 5.24 / 6.47 | 3.85 / 4.40 |
| `NOT_SCHEDULED` dot (`--foreground-faint`) | 3.52 / 3.66 | — |
| Notch negative space (well through fill) | — | 3.85 / 4.40 |
| Focus ring (`--focus`) | 5.24 / 8.75 | — |

Light value first, dark second. **`--border` at 1.36 : 1 and `--border-strong` at 1.70 : 1 are
decorative structure and carry no meaning alone** — that is why the alphabet in §5.2 never rests a
distinction on a hairline's presence, only on a mark's.

### 15.2 Beyond contrast

| Criterion | How this system satisfies it |
|---|---|
| `1.4.1` Use of colour | §5 — every state is a shape. Greyscale audit is a release gate |
| `1.4.3` / `1.4.6` Contrast | §3.3, §3.5, §4.1 — all computed |
| `1.4.4` / `1.4.10` Reflow | Root `rem` never overridden. **Zero horizontal page overflow at 320 px** — wide content scrolls inside its own container |
| `1.4.11` Non-text contrast | §15.1 |
| `1.4.12` Text spacing | No fixed-height text containers; the `wdth` axis (§6.1) absorbs narrowing instead of clipping |
| `2.1.1` Keyboard | Every action reachable. The Activity Grid is a roving-tabindex `role="grid"` |
| `2.4.7` Focus visible | §12, never removed |
| `2.5.5` Target size | §7.4, 44 px hit areas, verified at 320 px with no overlap |
| `2.5.7` Dragging | Sheet drag also closes via button and `Escape`; list reorder also works by keyboard. **No action is drag-only** |
| `3.3.x` | `ZF-3`: optional fields never error. Tier-2 destructive actions require typed confirmation (`F-11`) |
| `4.1.3` Status messages | Log confirmations, undo availability, freeze notices (`H-42`), offline state announce via `aria-live="polite"`. Nothing steals focus |

### 15.3 Release gates

1. **Greyscale audit** — `filter: grayscale(1)`; all seven states and four modifiers identifiable
   (§5.6).
2. **Overflow** — `document.documentElement.scrollWidth <= window.innerWidth` at 320, 375, 768,
   1024, 1440, 2560 px, including mid-animation.
3. **Keyboard-only pass** — log a habit of each of the five types, open the Activity Grid, peek a
   cell, drill down, edit, return, using no pointer.
4. **Reduced-motion pass** — every state change still perceivable
   ([`motion.md`](./motion.md) §9).
5. **Muted parity** — sound and haptics off; every audio event still produces a visible change
   (`F-09`).
6. **200 % zoom at 320 px with the on-screen keyboard open.**
7. **Colour-coverage re-measure** — screenshot Today and Insights, count pixels at `C* ≥ 12`,
   confirm ≤ 8 % (§3.6). This one **replaces** the computed budget with a real measurement the
   moment a UI exists.
8. **CVD audit** — render the entity picker under simulated deuteranopia, protanopia and
   tritanopia; confirm all ten remain distinguishable (§4.1).
9. **`forced-colors: active` pass** — the accent family disappears entirely; confirm the grid,
   Today list and every chart still read ([`motion.md`](./motion.md) §9.3).

> **Stated honestly:** none of these gates has been run against a built application, because no
> Anneal UI exists yet. They are written so they can be automated. The colour measurements above
> *were* computed and are reproducible; the layout-dependent ones (2, 7) are not yet measurements
> at all. See [`README.md`](./README.md) § What has not been verified.

---

## 16. Change control

- **Every token is authored here and generated from `packages/design`.** Changing a value means
  changing the TS module and regenerating; hand-editing `globals.css` is a parity defect
  ([`platform-parity.md`](./platform-parity.md) §3).
- **A new colour requires** a semantic token, a computed contrast row in §3 or §15.1, and — if it
  is an accent — a ΔE2000 row and a re-check of §3.4's subtlety ceiling.
- **Changing an entity swatch requires re-running the CVD search** (§4.1). Adjusting one by eye
  silently breaks the guarantee.
- **The inherited values in §1.2 are not open for revision** through this process. Changing a
  spring constant, a z-index, a clearance, or the intensity formula is out of scope for a design
  change and needs its own justification.
- **No accessibility floor may be weakened to make a colour work.** Change the colour.
- This document, [`design-tokens.md`](./design-tokens.md), [`motion.md`](./motion.md),
  [`UI-UX.md`](./UI-UX.md), [`data-visualization.md`](./data-visualization.md) and
  [`platform-parity.md`](./platform-parity.md) move together. A token renamed here is renamed in
  all of them, in the same change.

### 16.1 Amendment record

| Date | Change | Files moved together |
|---|---|---|
| **2026-07-31** | **The intensity denominator is the day's own obligation**, not the maximum observed over the visible range (§3.7.1). The inherited formula `min(1, 0.25 + (n / due) × 0.75)` is **unchanged**; only what `n` and `due` are counted from is specified, which is a product rule (`H-49`, `V-36`, `V-37`) rather than a design value. `SKIPPED`, `FROZEN`, `PAUSED` and `NOT_SCHEDULED` are excluded from `due` as the arithmetic consequence of §5.4. `due === 0` returns 0, replacing a `Math.max(1, max)` guard that turned a no-obligation day into a full-intensity one | §3.7.1, §5.5 · `design-tokens.md` §1.2, §8 · `UI-UX.md` §6.1 |
| **2026-07-31** | **A fourth grid scope, Week**, specified as a *matrix* (7 day columns × one row per entity) rather than a shorter month, so it answers *which entity* rather than *which day*. Reuses the existing `28px` cell — the size ladder stays closed at 28/18/10/8. The view control becomes four-way and uses `.rail` below 480 px so every scope stays one tap | `UI-UX.md` §6.1, §6.1.1, §6.6 · `design-tokens.md` §8 · `roadmap.md` S9 |

**Neither amendment touches a colour, a spring, a radius or the intensity formula**, so no contrast,
ΔE2000 or CVD figure in §3, §4 or §15 is affected and none needed re-measuring.
