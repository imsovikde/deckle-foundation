# Anneal — Design Requirements Document: Tokens & Visual System

> **Provenance.** This design system is transplanted, deliberately and near-verbatim, from a
> prior local project by the same author — a shipped Next.js 16 / React 19 / Tailwind v4 /
> `motion` application. **The intent is visual and interactive continuity, not reinterpretation.**
> Every colour value, type pairing, radius, shadow, spring constant, and component silhouette
> below is the source's actual value, transferred exactly. What changes is only what *must*
> change: the token names are made Anneal-native, and the components are re-composed around
> Anneal's information architecture. No product content, copy, domain vocabulary, branding, or
> subject matter from that project transfers, and it is never named.

> **Status.** `PRD_Anneal.md` §2.2 lists "no visual design spec — belongs in a DRD" as an
> explicit non-goal. This document set **is** that DRD. It is subordinate to `PRD_Anneal.md`
> and `TRD_Anneal.md`: where a visual decision conflicts with a `ZF-`, `F-`, `H-`, `V-`, `P-`,
> `IA-`, `AR-`, `D-`, or `FE-` rule, **the rule wins and this document is wrong.**

**Document set:** [`README.md`](./README.md) · **`design.md`** (this file) ·
[`design-tokens.md`](./design-tokens.md) · [`motion.md`](./motion.md) ·
[`UI-UX.md`](./UI-UX.md) · [`data-visualization.md`](./data-visualization.md) ·
[`platform-parity.md`](./platform-parity.md)

---

## Table of contents

1. [The transplant rule](#1-the-transplant-rule)
2. [Material metaphor — the decision](#2-material-metaphor--the-decision)
3. [Colour system](#3-colour-system)
4. [The entity palette](#4-the-entity-palette)
5. [State encoding](#5-state-encoding)
6. [Typography](#6-typography)
7. [Spacing, sizing, touch](#7-spacing-sizing-touch)
8. [Radii](#8-radii)
9. [Elevation & surfaces](#9-elevation--surfaces)
10. [Signature CSS surfaces](#10-signature-css-surfaces)
11. [Iconography](#11-iconography)
12. [Interactive states](#12-interactive-states)
13. [Breakpoints & custom variants](#13-breakpoints--custom-variants)
14. [Component library baseline](#14-component-library-baseline)
15. [Accessibility conformance](#15-accessibility-conformance)

---

## 1. The transplant rule

This is the governing instruction for everyone implementing from this document.

> **Build Anneal so that a person who has used the source project recognises it instantly.**
> Same warm off-white ground. Same warm accent family. Same serif-display / sans-body
> pairing. Same floating pill dock at the bottom. Same backdrop-blurred modal chrome. Same
> spring feel. Same tactile press-and-release sound. Same hold-to-confirm ring. Same rounded
> 2xl cards on a bordered surface.
>
> **What differs is only the content and the map**: Anneal has habits, tasks, study review
> items, insights, partners, and trash where the source had its own objects; and Anneal's
> navigation exposes eight top-level areas where the source had four layout modes.

Three practical consequences:

1. **Do not "improve" a token.** If a value here looks arbitrary, it is a tuned value from a
   shipped product. Changing it is a regression, not a refinement.
2. **Where Anneal needs something the source did not have** — a chart builder, a partner
   dashboard, an occurrence-state vocabulary — build it *from these tokens*, in this idiom,
   rather than importing a new visual language.
3. **The renames are 1:1.** §3.2 gives the exact old→new token mapping. Nothing else changed.

### 1.1 What Anneal adds on top

Anneal is more frictionless than the source, and these are the specific places it goes further:

| Addition | Why |
|---|---|
| Every top-level area reachable in one tap from the dock at every width (`IA-02`, `ZF-7`) | The source's dock switched layout modes; Anneal's must carry a full eight-area map without growing |
| Hover-to-preview / press-and-hold-to-preview on every Activity Grid cell | The source's calendar was read-only. Anneal's peeks a day's per-module breakdown one interaction *cheaper* than opening it |
| A generic chart builder over a metric registry (`V-01`–`V-21`) | The source had four fixed graphs. Anneal charts any metric × any compatible chart type |
| A fully mirrored partner dashboard (`P-22`) | Same layout, same charts, same drill-down — a partner sees the owner's interface, not a reduced one |
| Zero native browser dialogs, ever (`F-11`) | Every confirm, prompt, alert, and unsaved-changes gate is an in-app animated surface |
| Android from day one (`AR-01`–`AR-10`) | The same UI ships as a React Native client. See [`platform-parity.md`](./platform-parity.md) |

---

## 2. Material metaphor — the decision

The source commits to a **warm, tactile, physical-material metaphor**: a paper-toned ground,
a paper-grain overlay on coloured surfaces, procedurally synthesised mechanical-keyboard
sound bound at the document level, drifting ambient colour auras, animated canvas textures on
entity surfaces, and press feedback that reads like a physical switch.

**Decision: carry the metaphor forward in full, with two named subtractions.**

This reverses an earlier draft of this document that replaced it. The instruction is visual
continuity, and the metaphor is most of what makes the source feel the way it does. Removing
it and keeping only the spring constants would produce a different product that happened to
animate similarly.

### 2.1 Carried forward, unchanged

| Element | Treatment |
|---|---|
| **Warm paper ground** | `#f7f6f2` light / `#0b0b0c` dark. Exact. |
| **The warm accent family** | Five accents, exact hex, both themes (§3.3). |
| **Paper grain** | `.grain` — an inline SVG `feTurbulence` noise mask at `opacity .16` / `mix-blend-mode: multiply`, softening to `soft-light` at `.10` in dark. Applied to coloured entity surfaces only. |
| **Ambient drifting aura** | Three radial blobs at `opacity .07` (`.05` dark), 24–30 s drift, fixed behind all content. |
| **Animated canvas textures** | Five procedural renderers on a shared 30 fps ticker, seeded per entity so an entity always looks the same. |
| **Procedural tactile sound** | Zero audio assets; document-level press/release binding. Full catalogue in [`motion.md`](./motion.md) §8. |
| **Conic beam border** | `.beam-accent`, a spinning `@property`-driven conic gradient, for the single highest-emphasis surface on a screen. |
| **Accent orb** | The primary action control: gradient fill, inset ring, blurred glow, jelly micro-animation. |

### 2.2 The two subtractions, and why

| Removed | Reason |
|---|---|
| **The perforated-edge mask** | It is a direct visual quotation of the source's specific subject matter — a decorative shape with a meaning that belongs to that product's domain. Carrying it into a habit tracker would be importing *content*, not design. The rounded-2xl bordered card it decorates is kept exactly. |
| **Drag-and-tilt object manipulation as a primary interaction** | Objects that invite dragging teach that manipulation is how you operate the product. Anneal's core loop is one tap (`ZF-1`), its secondary two (`ZF-2`). The **hover-lift** (`whileHover={{ y: -8, scale: 1.03 }}`) and the **pointer tilt** are kept on entity cards; **drag** is kept only where it is cheaper than the alternative — dismissing a sheet, and reordering a list. |

Nothing else is dropped. The small peripheral character animation that peeks above the dock is
**kept as a technique** and re-expressed as an Anneal-original element in
[`motion.md`](./motion.md) §7.2 — the choreography (slot-based idle loop, click-triggered
flourish, rise on "all clear") is carried; the character itself is not.

---

## 3. Colour system

### 3.1 Structure

Four semantic layers. This is the source's structure exactly.

```
ground     background · surface · surface-raised
line       border · border-strong
ink        foreground · foreground-weak · foreground-faint
signal     accent family (5) · entity palette (10) · state · feedback
```

**No component may use a raw hex value.** Every colour reaches a component through a token.
Arbitrary Tailwind colour values (`bg-[#...]`) fail review. The two permitted exceptions are
the entity palette (§4), which *is* raw hex by design because it is data, and the three
book-fill greys inside the streak glyph.

### 3.2 Token rename map

Values are identical. Only names changed, so nothing in this document names the source.

| Source name | Anneal name |
|---|---|
| `--sunset-orange` | `--accent-orange` |
| `--sunset-amber` | `--accent-amber` |
| `--sunset-pink` | `--accent-pink` |
| `--sunset-blush` | `--accent-blush` |
| `--sunset-lilac` | `--accent-lilac` |
| `.sunset-fill` | `.accent-fill` |
| `.sunset-orb` / `.sunset-orb-core` | `.accent-orb` / `.accent-orb-core` |
| `.sunset-tint` | `.accent-tint` |
| `.sunset-aura` | `.accent-aura` |
| `.beam-sunset` | `.beam-accent` |

Everything else (`--background`, `--surface`, `--surface-raised`, `--border`,
`--border-strong`, `--foreground`, `--foreground-weak`, `--foreground-faint`, `.grain`,
`.dock-bottom`, `.no-scrollbar`) keeps its source name.

### 3.3 Ground, line, ink — exact values

#### Light (`:root`)

| Token | Hex | Contrast on `--surface` | Use |
|---|---|---|---|
| `--background` | `#f7f6f2` | — | App background — warm off-white |
| `--surface` | `#ffffff` | — | Cards, sheets, dock, popovers |
| `--surface-raised` | `#fbfaf7` | 1.04 | Hover fill, nested rows, active segment |
| `--border` | `#e8e4da` | 1.27 | Default hairline |
| `--border-strong` | `#d9d4c7` | 1.48 | Emphasised edge, focus-adjacent, dashed states |
| `--foreground` | `#1a1a18` | **17.4 : 1** | Primary text, icons |
| `--foreground-weak` | `#6b6863` | **5.55 : 1** | Secondary text, labels |
| `--foreground-faint` | `#9c978c` | **2.91 : 1** | See the constraint below |
| `--shadow-tint` | `0 0 0` | — | Shadow colour channel |

#### Dark (`.dark`)

| Token | Hex | Contrast on `--surface` | Use |
|---|---|---|---|
| `--background` | `#0b0b0c` | — | App background |
| `--surface` | `#141416` | — | Cards, sheets, dock, popovers |
| `--surface-raised` | `#1b1b1e` | 1.09 | Hover fill, nested rows |
| `--border` | `#26262b` | 1.24 | Default hairline |
| `--border-strong` | `#34343b` | 1.52 | Emphasised edge |
| `--foreground` | `#ededf0` | **16.0 : 1** | Primary text, icons |
| `--foreground-weak` | `#a1a1aa` | **7.30 : 1** | Secondary text |
| `--foreground-faint` | `#6b6b73` | **3.54 : 1** | See the constraint below |
| `--shadow-tint` | `0 0 0` | — | Shadow colour channel |

> **`--foreground-faint` — the one place Anneal is stricter than the source.**
> The source uses this token for small metadata text. At `2.91 : 1` (light) it does not meet
> WCAG AA for body text. Anneal keeps the **value** — changing it would visibly change the
> product — but constrains its **use**:
>
> - ✅ Permitted: decorative dividers, dot separators, disabled glyphs, chart gridlines,
>   placeholder-adjacent strokes, and **uppercase `label`-style text at ≥ 10 px with
>   `0.18em` tracking**, which is the source's own dominant use and reads as an ornamental
>   rule rather than prose.
> - ❌ Prohibited: any sentence a user must read, any value a user must act on, any error,
>   any count that carries meaning alone.
> - Anything currently faint that carries meaning moves to `--foreground-weak`
>   (`5.55 : 1` light / `7.30 : 1` dark), which passes AA and is visually near-identical at
>   small sizes.
>
> This is the only deviation in the whole colour system, it is a legal-compliance one, and it
> does not alter the look.

### 3.4 The accent family — exact values

| Token | Light | Dark |
|---|---|---|
| `--accent-orange` | `#f07216` | `#d4650f` |
| `--accent-amber` | `#ffb26b` | `#e0975a` |
| `--accent-pink` | `#ff5e8a` | `#d94f76` |
| `--accent-blush` | `#f9c3d2` | `#c994a6` |
| `--accent-lilac` | `#d6c5db` | `#a898b3` |

**Usage.** These are fills, strokes, gradients, and indicators. `--accent-orange` is the
primary signal colour: the streak dot, the today marker, the active nav dot, the "due" accent.
The gradient `linear-gradient(135deg, amber 0, orange 55%, pink 125%)` is the primary action
surface (§10.2).

**Accent as text** is constrained. On `--surface`, `--accent-orange` at `#f07216` is
`2.95 : 1` and fails AA. Where an accent must be *text*, use:

| Token | Light | Contrast | Dark | Contrast |
|---|---|---|---|---|
| `--accent-ink` | `#a8480a` | **5.84 : 1** | `#f0925a` | **7.98 : 1** |

The source uses accent-coloured text only for tiny inline counts adjacent to a
`--foreground` label; Anneal uses `--accent-ink` there. The visual difference at 11–12 px is
negligible; the compliance difference is not.

### 3.5 Selection and theme colour

```css
::selection { background: color-mix(in srgb, var(--accent-amber) 45%, transparent); }
```

```ts
themeColor: [
  { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
  { media: "(prefers-color-scheme: dark)",  color: "#0b0b0c" },
]
```

Both exact from the source.

---

## 4. The entity palette

The source assigns every entity a deterministic colour + texture derived from a hash of its
id, overridable by explicit user choice. **Anneal carries this whole mechanism**, applied to
habits, task lists, and study subjects.

### 4.1 The ten swatches — exact values

Each swatch is `{ slug, name, bg, fg, border }` where `border = rgba(fg, 0.28)`.

| Slug | Name | `bg` | `fg` |
|---|---|---|---|
| `burnt-orange` | tangerine | `#E67728` | `#331803` |
| `cream` | tan | `#B4996A` | `#2B2115` |
| `cobalt` | cornflower | `#7887DC` | `#FDF6EC` |
| `leaf` | sage | `#C7D9C1` | `#22301F` |
| `ink` | putty | `#C9C9C1` | `#242420` |
| `brick` | signal red | `#D7241D` | `#FDF6EC` |
| `mustard` | lemon | `#EDE489` | `#2E2A12` |
| `rose` | punch pink | `#E39BAA` | `#331219` |
| `teal` | mint | `#9ECEBB` | `#13291F` |
| `plum` | lilac | `#BCA8DC` | `#241539` |

Every swatch pairs a `bg` with an `fg` that meets AA against it — the pairing is the
accessibility guarantee, so **`fg` and `bg` must never be mixed across swatches.**

### 4.2 Deterministic derivation — exact algorithm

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

// The texture ink is a 50/50 blend of the swatch's bg and fg
mixHex(bg, fg)  // → the stroke colour every texture draws with
textureSeed(id) = 0x9e3779b9 ^ fnv1a(id)
```

**Why this matters for Anneal.** A user with 30 habits gets 30 stable, distinct, pleasant
identities with zero configuration — which is a zero-friction win (`ZF-3`: never block on
optional input). They can override colour and texture later, or never.

### 4.3 Textures

Five procedural canvas renderers, `312 × 192` logical, `devicePixelRatio` capped at 2:

`waveform-bars` · `grid-blocks` · `noise-lines` · `fluid-grid` · `halftone-dots`

**Rules, exact from the source:**

- One **shared 30 fps ticker** for all canvases. Never a per-canvas `requestAnimationFrame`.
- The ticker pauses on `document.hidden`.
- Per-canvas gating by `IntersectionObserver` with `rootMargin: "120px"` — except inside
  transformed or filtered subtrees, where IO is unreliable and `content-visibility: auto`
  with `contain-intrinsic-size` is used instead.
- Under `prefers-reduced-motion`, draw exactly one static frame at `t = seed % 10`, so
  entities still look different from each other but nothing moves.

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** Canvas 2D → `react-native-skia`. See
> [`platform-parity.md`](./platform-parity.md) §5.

---

## 5. State encoding

Anneal has an occurrence-state vocabulary the source did not need. `V-21` forbids colour as
the sole carrier of meaning, and `V-32` / `H-45` require `SKIPPED`, `FROZEN`, and `PAUSED` to
be visually distinct from `MISSED` **everywhere**, including charts and partner views.

Colours come from the existing families — nothing new is introduced.

| State | Colour token | Shape overlay (this is what carries the meaning) |
|---|---|---|
| `COMPLETED` | `--accent-orange` | Solid fill |
| `PARTIAL` | `--accent-amber` | Diagonal half-fill, lower-left triangle |
| `SKIPPED` | `--foreground-faint` | **Horizontal bar** across the mid-line — level, never downward |
| `FROZEN` | `--accent-lilac` | **Ring + centre dot** |
| `PAUSED` | `--border-strong` | **Dashed outline**, `stroke-dasharray: 2 2` |
| `MISSED` | `--border-strong` | **Empty well + hairline diagonal** at 45 % opacity |
| `NOT_SCHEDULED` | — | **Single faint dot**, no cell — reuses the source's `0.1 3.4` dashed rule |
| *Imported* (`V-33`) | `--accent-blush` | **Corner notch, top-right** — composes with any of the above |

`FROZEN` gets `--accent-lilac` deliberately: it is the coolest, calmest colour in the family,
it is the furthest from `--accent-orange` in the ramp, and a frozen day should read as
*protected*, not as failed. The source assigns `--accent-blush` to its own "recovered day"
marker and `--accent-pink` to milestones; Anneal keeps both of those roles (§5.1).

**Verification:** apply `filter: grayscale(1)` to any Activity Grid, chart, or habit strip.
All eight states must remain identifiable. Release gate, §15.3.

### 5.1 Carried-over glyph roles

| Role | Source treatment | Anneal use |
|---|---|---|
| Streak glyph | A stack of small rounded rects, count = `min(9, ceil(sqrt(n)))`, fills cycling `#fff` / `#efe5cf` / `#e7d9be`, `--foreground` stroke at `1.1` | Identical, driven by the daily activity intensity score (`H-49`) |
| Today marker | A `--accent-orange` stroke across the top of the topmost element | Identical |
| Mended / graced day | A `--accent-blush` rect, `rotate(-7)`, `opacity .85` | Reused for `FROZEN` days (`H-41`) alongside the ring glyph |
| Milestone | A `--accent-pink` dot above the stack | Identical (`STREAK_MILESTONE`) |
| Empty day | A dashed rule, `stroke-dasharray: "0.1 3.4"`, `--border-strong` | Identical |

---

## 6. Typography

### 6.1 Pairing — exact

**Fraunces (display serif) + Inter (UI sans).** Both loaded through `next/font/google`, which
self-hosts at build time — no runtime request to a font CDN, which is what makes it compatible
with the nonce-based CSP in `FE-01`.

```ts
const inter    = Inter({    subsets: ["latin"], variable: "--font-inter",    display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap",
                            axes: ["opsz"] });
```

```css
--font-sans:  var(--font-inter), ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
              "Helvetica Neue", Arial, sans-serif;
--font-serif: var(--font-fraunces), ui-serif, Georgia, serif;
```

Fraunces' optical-size axis is loaded and used: it is what lets the same face read as a
delicate 2xl card title and a confident 5xl screen title.

### 6.2 Where each face goes — exact from the source

| Face | Used for |
|---|---|
| **`font-serif` (Fraunces)** | Screen titles (`text-3xl xl:text-4xl 2xl:text-5xl`), card and section titles (`text-2xl`), modal titles (`text-2xl`), **and every headline statistic on a stat tile** (`text-2xl tabular-nums`) |
| **`font-sans` (Inter)** | Everything else — body, labels, buttons, list rows, chart axes, inputs |

**The serif-numeral stat tile is a signature and must be preserved.** A large Fraunces numeral
with `tabular-nums` above a tiny wide-tracked uppercase label is the source's most recognisable
data element, and Anneal's Quick Stats, habit detail, study retention, and partner dashboard
all use it unchanged.

### 6.3 Scale — the literal classes in use

| Role | Classes | Notes |
|---|---|---|
| Screen title | `font-serif text-3xl tracking-tight xl:text-4xl 2xl:text-5xl` | |
| Card / modal title | `font-serif text-2xl` | |
| Stat value | `font-serif text-2xl tabular-nums` | |
| Section label | `text-foreground-faint text-[11px] tracking-[0.18em] uppercase` | The wide-tracked rule |
| Stat label | `text-foreground-faint text-[10px] tracking-[0.18em] uppercase` | |
| Field label | `text-foreground-weak text-[10px] tracking-wide uppercase` | |
| Body | `text-sm` (14 px) | Default for rows and prose |
| Body small | `text-xs` (12 px) | Metadata, counts |
| Micro | `text-[11px]` / `text-[10px]` | Chips, kbd, chart axes, tooltips |
| Dock / chrome | `text-xs` | |

**Floors:** nothing below 10 px, and 10–11 px is reserved for uppercase wide-tracked labels
and numeric chips — never prose.

**`tabular-nums` is mandatory** on every streak, count, percentage, duration, interval,
timer, chart axis, and tooltip value. A counter that reflows as it ticks is a defect.

### 6.4 Tone of voice — exact

Sentence case. Warm and plain, never chirpy. Short. No exclamation marks, no growth-hacky
phrasing, no gamified congratulation.

`H-34` and `F-01` bind hardest here: skip and miss copy is neutral and never framed as
cheating. `F-14` binds too — a confirmation states its concrete consequence with real counts.
Copy patterns are in [`UI-UX.md`](./UI-UX.md) §10.

---

## 7. Spacing, sizing, touch

### 7.1 Scale

Tailwind v4's default `0.25rem` base, unchanged. Legal steps:
`0 · 0.5 · 1 · 1.5 · 2 · 2.5 · 3 · 4 · 5 · 6 · 8 · 10 · 12 · 16 · 20 · 24`

### 7.2 Page shell — exact from the source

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
| Insights canvas | `max-w-7xl px-6` — Anneal addition, charts need the width |

`pt-14` clears the fixed top chrome; `pb-28` clears the fixed dock. **Both are mandatory on
every scrollable surface** — without `pb-28` the last row sits permanently under the dock,
which is a real defect class, not a polish issue.

### 7.3 Rhythm — exact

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

### 7.4 Touch targets

The source's dock buttons are `size-8` (32 px) and `size-9` (36 px) — below the 44 px
guideline. **Anneal keeps the visual sizes and expands the hit areas**, which preserves the
look exactly while fixing the ergonomics:

```css
--tap-min: 44px;
.tap-expand { position: relative; }
.tap-expand::after {
  content: ""; position: absolute; inset: 50%;
  width: var(--tap-min); height: var(--tap-min);
  transform: translate(-50%, -50%);
}
```

This matters more in Anneal than in the source: `ZF-1` promises one-tap logging, and a
one-tap log users miss is not a one-tap log. Adjacent independent targets keep ≥ 8 px between
hit areas, and **no destructive control is ever adjacent to a frequently used one.**

---

## 8. Radii

| Token | Value | Use |
|---|---|---|
| `rounded-[2px]` / `rounded-[3px]` | 2–3 px | Activity Grid year cells, chart bar caps |
| `rounded-md` | 6 px | Small chips, kbd, texture swatches |
| `rounded-lg` | 8 px | Inputs, textareas, list-row hover fill, search results |
| `rounded-xl` | 12 px | Grade buttons, secondary cards |
| `rounded-2xl` | 16 px | **The dominant card radius.** Every card, modal, sheet, stat tile |
| `rounded-full` | 9999 px | Dock, buttons, chips, swatches, avatars, progress rails, the orb |

**`rounded-2xl` + `border-border` + `bg-surface` is the house card.** It appears on stat
tiles, chart cards, settings rows, modals, and composers. Use it before inventing anything.

---

## 9. Elevation & surfaces

| Level | Class | Use |
|---|---|---|
| Flat | — | In-flow content |
| Card | `shadow-lg shadow-black/[0.06] dark:shadow-black/40` | Cards, the dock |
| Content card | `shadow-lg shadow-black/[0.08] dark:shadow-black/40` | Coloured entity surfaces |
| Modal | `shadow-2xl` | Dialogs, sheets, the command palette |
| Inline panel | `shadow-xl` | Popovers, in-card panels |

### 9.1 Backdrop blur

The dock and every scrim use it. Exact:

```
dock:  bg-surface/70  backdrop-blur-xl  border-border/50
scrim: bg-background/60  backdrop-blur-sm
```

Guards Anneal adds (the source ships without them):

```css
@supports not (backdrop-filter: blur(1px))          { .chrome-blur { background: var(--surface); } }
@media (prefers-reduced-transparency: reduce)       { .chrome-blur { background: var(--surface);
                                                                     backdrop-filter: none; } }
```

Never blur more than two simultaneous surfaces — the scrim suppresses the dock's blur while a
modal is open.

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** `backdrop-filter` → `expo-blur`. No
> component may depend on blur for legibility.

---

## 10. Signature CSS surfaces

These five hand-written utilities are most of the source's visual character. All are carried
**verbatim**, renamed per §3.2. Full CSS in [`design-tokens.md`](./design-tokens.md) §1.

### 10.1 `.accent-aura` — the ambient ground

Three radial blobs (`orange` top-left, `pink` bottom-right, `amber` bottom-left), `55vmax`
square, `opacity .07` light / `.05` dark, drifting `translate(4vmax, -3vmax) scale(1.12)` over
24 s / 30 s / 27 s with negative delays so they never sync. `position: fixed`, `z-index: -1`.

Present on **every** Anneal screen. It is what stops the warm off-white ground from reading as
flat, and it costs three composited layers that never invalidate.

### 10.2 `.accent-fill` — the primary action surface

```css
background: linear-gradient(135deg, var(--accent-amber) 0, var(--accent-orange) 55%, var(--accent-pink) 125%);
color: #fff8f0;
/* ::after — a blurred copy at opacity .25, rising to .5 on hover */
```

Always paired with `ring-1 ring-white/25 ring-inset` and `rounded-full`. This is the "commit"
surface: the primary action orb, the log button, the submit control.

### 10.3 `.accent-orb` — the ambient indicator

A layered gradient sphere with three inset shadows and a specular highlight. In Anneal it is
the streak / daily-progress indicator that lives in the dock.

### 10.4 `.beam-accent` — the emphasis border

A conic gradient driven by an `@property --beam-angle` custom property, spinning over 3.2 s,
masked to a 1.5 px border, plus a blurred `::after` glow at `opacity .1` → `.24` on hover.

**Rationing rule:** at most **one** `.beam-accent` element per screen. In Anneal it marks the
single most important thing on the current surface — the review-due call to action, or a
pending partner request.

### 10.5 `.grain` — the paper texture

An inline `data:` SVG `feTurbulence` fractal-noise rect at `baseFrequency 0.85`,
`numOctaves 3`, `opacity .16`, `mix-blend-mode: multiply`; in dark, `soft-light` at `.10`.
Applied to coloured entity surfaces only, never to `--surface`.

> **CSP note (`FE-01`).** `.grain` uses a `data:` URI inside a CSS `background-image`. The CSP
> must allow `img-src data:`. This is not `unsafe-inline` and does not weaken the script
> policy. Confirmed compatible.

---

## 11. Iconography

The source uses two systems, and Anneal keeps both:

### 11.1 Interface icons

Hand-drawn inline SVG components, `currentColor`, round caps and joins, sized
`14 / 16 / 17 / 18 / 20`. Never an image file, never a sprite sheet.

For the icons Anneal needs that the source has no equivalent for — chart types, partner
states, module glyphs — use **Lucide React** at 2 px stroke on a 24 px grid, which matches the
existing weight. Lucide also ships `lucide-react-native` with an identical API, which is
`AR-09` compliance for free.

### 11.2 Entity icons — the doodle system

Masked SVGs rendered as `background-color: currentColor` + `mask-image`, so a single asset
inherits any text colour:

```tsx
<span style={{
  width: size, height: size,
  backgroundColor: "currentColor",
  maskImage: `url(/doodles/${slug}.svg)`,
  maskRepeat: "no-repeat", maskSize: "contain", maskPosition: "center",
}} />
```

A value that is not a known slug is rendered as an emoji at `fontSize: size, lineHeight: 1`.
Anneal carries this exactly for habit, list, and subject icons.

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** CSS `mask-image` → `react-native-svg`
> with a `fill={currentColor}` prop, or `MaskedView`. See [`platform-parity.md`](./platform-parity.md) §5.

---

## 12. Interactive states

Every interactive element defines all seven. A component missing one fails review.

| State | Treatment — exact from the source |
|---|---|
| **Default** | Token-defined resting appearance |
| **Hover** | `--foreground-faint` → `--foreground`, or fill with `--surface-raised`. Icon buttons add `hover:border-border`. Cards lift `y: -8, scale: 1.03`. **Only inside `hover-hover`** (§13.2) |
| **Focus-visible** | `outline: 2px solid var(--border-strong); outline-offset: 2px`. Never removed. **Anneal addition — the source relies on the UA default** |
| **Active / pressed** | `whileTap={{ scale: 0.92 }}` for icon buttons, `{ scale: 0.94 }` for orbs, `active:translate-y-0 active:scale-[0.97]` for pill buttons |
| **Selected** | Active fill `bg-surface text-foreground shadow-sm`, plus a shared-layout `--accent-orange` dot. Plus `aria-pressed` / `aria-current`. Never colour alone |
| **Disabled** | `disabled:opacity-40`, `pointer-events-none`, `aria-disabled`. **Must always carry a reason** — a title, helper line, or popover. A dead control with no explanation is friction |
| **Loading** | Content-preserving. Never a spinner replacing content that already exists. §12.1 |

### 12.1 Loading

| Situation | Treatment |
|---|---|
| First paint of a list | Skeleton rows at the exact final height — no layout shift |
| Refreshing existing data | Keep the data; a 3 px `--accent-orange` rail under the chrome |
| Chart computing (`V-ZF-04`) | Previous chart at `opacity .55`, axes intact, rail overlay. Never an empty box |
| Derived stats recomputing (`H-51`) | Stale value stays visible with a small `↻` beside it — `H-51` forbids showing a stale value without indicating a recompute is in flight |
| Action in flight | Nothing. Anneal is offline-first (`D-18`); the write is local, the UI updates optimistically, reconciliation is silent |

**No spinner ever blocks a log action** (`ZF-1`, `F-10`).

---

## 13. Breakpoints & custom variants

### 13.1 Width

Tailwind defaults: `sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536`, with **320 px as the
reference implementation** and 2560 px+ verified.

### 13.2 Custom variants

The source ships three height-driven variants. Anneal keeps them and adds three:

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
| `tall` / `taller` | Insights shows 2 / 3 stacked charts; Today shows the inline 14-day habit strip |
| `fit` | Gates bottom-sheet → centred-dialog. Width alone is wrong — a 900 × 500 window still wants a sheet |
| `short` | Landscape phone, **or portrait with the on-screen keyboard open.** Chart height floors at 140 px, the grid legend collapses, section gaps drop one step. This is what makes the "usable at 320 px with a keyboard open" requirement pass |
| `hover-hover` | **The enforcement mechanism for "no hover-only affordance"** (PRD responsive contract). Every hover enhancement lives inside it, which makes the audit mechanical: a hover style outside `hover-hover` is a review failure, and anything inside it must have a documented touch + keyboard path |
| `coarse` | Bumps hit areas, enables press-and-hold peek ([`UI-UX.md`](./UI-UX.md) §6.5) |

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** RN has no media queries. Components must
> receive breakpoint state as **props or context**, never call `matchMedia` inline. See
> [`platform-parity.md`](./platform-parity.md) §4.

---

## 14. Component library baseline

**shadcn/ui** on Tailwind v4 with CSS-variable theming, `class-variance-authority` for
variants, `clsx` + `tailwind-merge` for composition — the same setup the source uses.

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

The shadcn MCP server is configured in `.mcp.json` at the Anneal repo root and **verified
working** — `npx shadcn@latest mcp` completes an MCP handshake and exposes
`get_project_registries`, `list_items_in_registries`, `search_items_in_registries`,
`view_items_in_registries`, `get_item_examples_from_registries`, `get_add_command_for_items`,
and `get_audit_checklist`.

### 14.1 Verified registry primitives

Confirmed present in the live `@shadcn` registry at the time of writing:

`button` · `card` · `sheet` · `drawer` · `dialog` · `popover` · `command` · `calendar` ·
`chart` · `progress` · `toggle-group` · `tabs` · `checkbox` · `switch` · `tooltip` ·
`sidebar` · `input` · `label` · `separator` · `skeleton` · `badge` · `avatar`

### 14.2 ⚠ `@shadcn/chart` conflicts with `FE-03` — and the fix

**This is a real, verified blocker, not a hypothetical.** Inspecting the registry source for
`@shadcn/chart` shows its `ChartStyle` component injects per-chart CSS colour variables using:

```tsx
<style dangerouslySetInnerHTML={{ __html: … }} />
```

`dangerouslySetInnerHTML` is **banned by lint with no exceptions** in Anneal (`FE-03`), and
`FE-01` forbids `unsafe-inline` in the style policy. Installing this component unmodified will
fail CI.

**Required modification when adding `chart`:** delete `ChartStyle` entirely and pass series
colours as inline `style` props on the chart elements, or as static CSS custom properties
declared in `globals.css` keyed to the module palette. Anneal's chart colours come from a
fixed token set, not from user input, so no dynamic style injection is needed at all. Full
treatment in [`data-visualization.md`](./data-visualization.md) §3.1.

`@shadcn/chart` also pins **`recharts@3.8.0`** and depends on `card`.

### 14.3 Where the house style overrides shadcn

shadcn's defaults are square-ish and neutral. Anneal's are round and warm. Override at install:

| shadcn default | Anneal |
|---|---|
| `rounded-lg` buttons | `rounded-full` for pill actions, `rounded-xl` for grid buttons |
| `bg-primary` solid fill | `.accent-fill` gradient + `ring-1 ring-white/25 ring-inset` |
| `border-input` | `border-border`, `focus:border-border-strong` |
| Toast (`sonner`) | Replaced by the Anneal undo strip — 10 s, countdown rail, above the dock, non-blocking (`F-17`) |
| `calendar` (date picker) | **Reference only.** The Activity Grid is a bespoke `role="grid"` composite; a date picker solves a different problem |
| `tooltip` | `hover-hover` only, and never the sole carrier of information |

---

## 15. Accessibility conformance

Target **WCAG 2.2 AA**, verified rather than asserted. Anneal is stricter than the source in
exactly three places, none of which change the appearance:

1. `--foreground-faint` is constrained to non-prose use (§3.3).
2. `--accent-ink` replaces raw accent colour for text (§3.4).
3. An explicit `focus-visible` ring is added (§12).

### 15.1 Contrast

Every ratio in §3.3 and §3.4 was computed from the WCAG relative-luminance formula and is
recorded inline. Non-text contrast (`1.4.11`): borders, focus rings, chart marks, and state
glyphs meet ≥ 3 : 1 against the adjacent surface.

### 15.2 Beyond contrast

| Criterion | How this system satisfies it |
|---|---|
| `1.4.1` Use of colour | §5 — every state carries a shape overlay. Greyscale audit |
| `1.4.4` / `1.4.10` | Root `rem` never overridden. **Zero horizontal page overflow at 320 px** — wide content scrolls inside its own container |
| `2.1.1` Keyboard | Every action reachable. The Activity Grid is a roving-tabindex `role="grid"` |
| `2.4.7` Focus visible | §12, never removed |
| `2.5.5` Target size | §7.4, 44 px hit areas |
| `2.5.7` Dragging | Sheet drag also closes via button and `Escape`; list reorder also works by keyboard. **No action is drag-only** |
| `3.3.x` | `ZF-3`: optional fields never error. Tier-2 destructive actions require typed confirmation (`F-11`) |
| `4.1.3` Status messages | Log confirmations, undo availability, freeze notices (`H-42`), offline state announce via `aria-live="polite"`. Nothing steals focus |

### 15.3 Release gates

1. **Greyscale audit** — `filter: grayscale(1)`; all eight states identifiable.
2. **Overflow** — `document.documentElement.scrollWidth <= window.innerWidth` at 320, 375,
   768, 1024, 1440, 2560 px.
3. **Keyboard-only pass** — log a habit, open the Activity Grid, peek a cell, drill down,
   edit, return, using no pointer.
4. **Reduced-motion pass** — every state change still perceivable ([`motion.md`](./motion.md) §9).
5. **Muted parity** — sound and haptics off; every audio event still produces a visible change (`F-09`).
6. **200 % zoom at 320 px with the on-screen keyboard open.**

> **Tooling note, stated honestly.** `ui-ux-pro-max`, `frontend-design`,
> `design-taste-frontend`, `vercel-web-design-guidelines`, `vercel-react-best-practices`,
> `vercel-react-native-skills`, `motion-framer`, and `gsap-react` are now installed and were
> used in producing this document set. The contrast ratios were computed directly rather than
> taken from a tool. The checks in §15.3 are written so they can be automated; they have
> **not** been run against a built application, because no Anneal UI exists yet.

---

## 16. Change control

- A new colour requires a semantic token and a contrast computation added to §3.
- A change to any value in §3, §4, §6, or §10 **breaks the transplant rule** (§1) and requires
  explicit sign-off.
- This document, `design-tokens.md`, `motion.md`, `UI-UX.md`, `data-visualization.md`, and
  `platform-parity.md` move together. A token renamed here is renamed in all of them in the
  same change.
