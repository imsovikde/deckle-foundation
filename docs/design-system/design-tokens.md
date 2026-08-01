# Anneal — Token source & generated artefacts

> **This file supersedes the transplant-era version of `design-tokens.md`.** That version was a
> hand-written `globals.css` carrying a prior project's values verbatim. **Both the values and the
> authoring direction are withdrawn.** Tokens are now authored in `packages/design` and CSS is
> **generated** from it.

> **Why this file exists.** It is the implementable half of [`design.md`](./design.md), split out
> so that document can explain decisions while this one is flat and copy-pasteable.
> **`design.md` is normative**; if the two ever disagree, `design.md` is correct.

> **The direction of authority runs one way:**
> `packages/design` (TypeScript) → generated `globals.css` → components.
> **Never edit `globals.css` by hand.** A hex written twice — once per platform — is a parity
> defect (`AR-09`, [`platform-parity.md`](./platform-parity.md) §3).

**Document set:** [`README.md`](./README.md) · [`design.md`](./design.md) ·
**`design-tokens.md`** (this file) · [`motion.md`](./motion.md) · [`UI-UX.md`](./UI-UX.md) ·
[`data-visualization.md`](./data-visualization.md) · [`platform-parity.md`](./platform-parity.md)

---

## Table of contents

1. [`packages/design` — the source of truth](#1-packagesdesign--the-source-of-truth)
2. [The generated `globals.css`](#2-the-generated-globalscss)
3. [`layout.tsx` — fonts, viewport, theme bootstrap](#3-layouttsx--fonts-viewport-theme-bootstrap)
4. [Entity palette — implementable](#4-entity-palette--implementable)
5. [Motion tokens](#5-motion-tokens)
6. [Metrics quick reference](#6-metrics-quick-reference)
7. [The day cell — exact geometry](#7-the-day-cell--exact-geometry)
8. [Calendar grid — exact](#8-calendar-grid--exact)

---

## 1. `packages/design` — the source of truth

Plain TypeScript data. **Zero platform imports**: no `react`, no `react-native`, no DOM types, no
Node built-ins. It is consumed by the web build to emit CSS, and directly by Expo via NativeWind
v4 (`AR-09`).

```
packages/design/
  src/
    color.ts        every colour token, both themes, + the entity palette
    motion.ts       springs, durations, staggers, easings
    space.ts        radii, spacing steps, z-index ladder, clearances, breakpoints
    sound.ts        the preset catalogue as plain data (no Web Audio types — see §5.4)
    type.ts         font stacks, the scale, the width-axis ramp
    index.ts        re-exports + the token bundle
  scripts/
    emit-css.ts     → apps/web/src/app/globals.css      (build step, never hand-edited)
    emit-native.ts  → apps/mobile/theme.ts              (NativeWind v4 consumption)
```

### 1.1 `color.ts`

```ts
/** Every value below was authored as a CIE L*C*h (D65) target and resolved to sRGB by
 *  reducing chroma only. Measurements, ΔE2000 distances and contrast ratios: design.md §3.
 *  DO NOT hand-tune a value here. See design.md §16 (change control). */

export type ThemeName = "light" | "dark";

export const color = {
  light: {
    background:         "#f3e7e0",
    surface:            "#fef7f0",
    "surface-raised":   "#f9efe6",
    border:             "#e3d4cb",
    "border-strong":    "#d2bdb0",
    foreground:         "#2d2623",
    "foreground-weak":  "#73645c",
    "foreground-faint": "#918177",
    focus:              "#716660",

    "accent-ember":     "#b34242",   // primary signal
    "accent-forge":     "#82312e",   // deep member
    "accent-clay":      "#c17967",   // secondary warm
    "accent-slip":      "#da9d82",   // light warm
    "accent-celadon":   "#a9cec5",   // cool counterweight — FROZEN / PAUSED only

    "accent-ink":       "#943434",   // derived: accent used as TEXT
    "accent-on":        "#fcf5f1",   // derived: ink that sits ON an accent fill
    "frozen-ring":      "#a4c8bf",   // FROZEN inset ring drawn OVER a fill — design.md §5.2.1

    // Chart series — a DEDICATED ramp, not an alias of the accent family.
    // Monotonic L*, every stop >= 3:1 on --surface, <= 1 cool stop.
    // Rationale + measured CVD separation: data-visualization.md §4.5.
    "chart-1":          "#2b2422",   // L* 14.9
    "chart-2":          "#662405",   // L* 24.0
    "chart-3":          "#674543",   // L* 33.0
    "chart-4":          "#8f5430",   // L* 41.8
    "chart-5":          "#478478",   // L* 50.9  — the single cool stop
    "chart-6":          "#bc8156",   // L* 59.0  — ceiling: above this, 1.4.11 fails on light
  },
  dark: {
    background:         "#1d1713",
    surface:            "#28211e",
    "surface-raised":   "#322b27",
    border:             "#443c37",
    "border-strong":    "#5b504b",
    foreground:         "#f0eae3",
    "foreground-weak":  "#aea69e",
    "foreground-faint": "#817871",
    focus:              "#c9bfb6",

    "accent-ember":     "#e48f87",
    "accent-forge":     "#a75e55",
    "accent-clay":      "#e6a795",
    "accent-slip":      "#ebc4b2",
    "accent-celadon":   "#bbd8d0",

    "accent-ink":       "#f1aa9e",
    "accent-on":        "#1d1713",   // note the polarity inverts: dark ink on a light ember
    "frozen-ring":      "#16362f",   // polarity inverts too: dark ring on a light ember fill

    // Chart series — authored INDEPENDENTLY for dark, not darkened from light.
    // Polarity inverts (mid -> light) exactly as accent-on does.
    "chart-1":          "#a85549",   // L* 46.0
    "chart-2":          "#6b8a82",   // L* 55.0  — the single cool stop
    "chart-3":          "#ca8d6a",   // L* 63.9
    "chart-4":          "#cbaca7",   // L* 72.9
    "chart-5":          "#ffbd95",   // L* 81.7
    "chart-6":          "#f0e3d9",   // L* 91.0
  },
} as const satisfies Record<ThemeName, Record<string, string>>;

export const shadowTint = "0 0 0";
```

### 1.2 The quantity ramp — a function, not a CSS feature

`color-mix()` has no React Native equivalent (`AR-09`). The interpolation therefore lives in
`packages/design` as a **pure function**, so both platforms compute identical bucket values.
Web additionally gets the CSS form for the common case; the two must agree.

```ts
/** The intensity formula is INHERITED VERBATIM (design.md §3.7). Do not change it.
 *  `due` = occurrences SCHEDULED AND LIVE that day (design.md §3.7.1) — NOT the max
 *  observed over the range. NOT_SCHEDULED / PAUSED / FROZEN / SKIPPED are excluded.
 *  due === 0 means the day carried no obligation, so it returns 0 — never 1. The
 *  earlier `Math.max(1, max)` guard silently turned a no-obligation day into a
 *  full-intensity one, which is the §5.3 rule 3 defect stated as arithmetic. */
export const intensity = (n: number, due: number) =>
  due === 0 || n === 0 ? 0 : Math.min(1, 0.25 + (n / due) * 0.75);

/** The interpolation SPACE is Anneal's: OKLab. srgb-linear collapses the dark theme's
 *  top two buckets to ΔE2000 3.37 / 3.75 — below perceptibility. design.md §3.7. */
export const rampColor = (i: number, theme: ThemeName) =>
  mixOklab(color[theme]["accent-ember"], color[theme].border, i);
```

The five resolved buckets, for reference and for test fixtures:

| `i` | Light | Dark |
|---|---|---|
| 0.40 | `#d49b92` | `#815c56` |
| 0.55 | `#cd867e` | `#996962` |
| 0.70 | `#c5706a` | `#b1756e` |
| 0.85 | `#bc5a56` | `#ca827a` |
| 1.00 | `#b34242` | `#e48f87` |

> These are **golden values**. `packages/design` ships a test asserting `rampColor` reproduces
> them exactly, so a refactor of the OKLab maths cannot silently shift the grid.

### 1.3 The emitter

```ts
// scripts/emit-css.ts — run by `pnpm build` before the Next.js build
const block = (sel: string, tokens: Record<string, string>) =>
  `${sel} {\n` + Object.entries(tokens).map(([k, v]) => `  --${k}: ${v};`).join("\n")
  + `\n  --shadow-tint: ${shadowTint};\n}\n`;

emit(HEADER + block(":root", color.light) + block(".dark", color.dark) + STATIC_CSS);
```

`HEADER` is a generated-file warning. **`pnpm verify` fails if `globals.css` differs from the
emitter's output** — that check is what makes "never hand-edit" enforceable rather than
aspirational ([`platform-parity.md`](./platform-parity.md) §12).

---

## 2. The generated `globals.css`

Shown here as the artefact the emitter produces. **Do not paste this into the repo and maintain
it — regenerate it.**

```css
/* GENERATED by packages/design/scripts/emit-css.ts — DO NOT EDIT.
   Edit packages/design/src/color.ts and re-run `pnpm build`. */

@import "tailwindcss";

/* ------------------------------------------------------------------ */
/* Theme bridge — exposes tokens as Tailwind utilities                  */
/* ------------------------------------------------------------------ */

@theme inline {
  --font-sans: var(--font-archivo), ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, sans-serif;
  --font-serif: var(--font-literata), ui-serif, Georgia, serif;

  --color-background: var(--background);
  --color-surface: var(--surface);
  --color-surface-raised: var(--surface-raised);
  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-foreground: var(--foreground);
  --color-foreground-weak: var(--foreground-weak);
  --color-foreground-faint: var(--foreground-faint);
  --color-focus: var(--focus);

  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-chart-6: var(--chart-6);
}

/* ------------------------------------------------------------------ */
/* Custom variants                                                     */
/* ------------------------------------------------------------------ */

/* Height-driven — inherited. Genuinely useful for Anneal's chart-heavy Insights. */
@custom-variant tall   (@media (min-height: 1000px) and (max-height: 1249.98px));
@custom-variant taller (@media (min-height: 1250px));
@custom-variant fit    (@media (min-width: 768px) and (min-height: 600px));
@custom-variant dark   (&:where(.dark, .dark *));

/* Anneal additions */
@custom-variant short       (@media (max-height: 667px));
@custom-variant hover-hover (@media (hover: hover) and (pointer: fine));
@custom-variant coarse      (@media (pointer: coarse));

/* ------------------------------------------------------------------ */
/* Light                                                               */
/* ------------------------------------------------------------------ */

:root {
  --background: #f3e7e0;
  --surface: #fef7f0;
  --surface-raised: #f9efe6;
  --border: #e3d4cb;
  --border-strong: #d2bdb0;
  --foreground: #2d2623;
  --foreground-weak: #73645c;
  --foreground-faint: #918177;
  --focus: #716660;

  --accent-ember: #b34242;
  --accent-forge: #82312e;
  --accent-clay: #c17967;
  --accent-slip: #da9d82;
  --accent-celadon: #a9cec5;

  --accent-ink: #943434;
  --accent-on: #fcf5f1;
  --frozen-ring: #a4c8bf;

  /* Chart series — dedicated ramp. data-visualization.md §4.5 */
  --chart-1: #2b2422;
  --chart-2: #662405;
  --chart-3: #674543;
  --chart-4: #8f5430;
  --chart-5: #478478;
  --chart-6: #bc8156;

  --shadow-tint: 0 0 0;
}

/* ------------------------------------------------------------------ */
/* Dark — authored independently, not derived from light               */
/* ------------------------------------------------------------------ */

.dark {
  --background: #1d1713;
  --surface: #28211e;
  --surface-raised: #322b27;
  --border: #443c37;
  --border-strong: #5b504b;
  --foreground: #f0eae3;
  --foreground-weak: #aea69e;
  --foreground-faint: #817871;
  --focus: #c9bfb6;

  --accent-ember: #e48f87;
  --accent-forge: #a75e55;
  --accent-clay: #e6a795;
  --accent-slip: #ebc4b2;
  --accent-celadon: #bbd8d0;

  --accent-ink: #f1aa9e;
  --accent-on: #1d1713;
  --frozen-ring: #16362f;

  /* Chart series — authored independently for dark. data-visualization.md §4.5 */
  --chart-1: #a85549;
  --chart-2: #6b8a82;
  --chart-3: #ca8d6a;
  --chart-4: #cbaca7;
  --chart-5: #ffbd95;
  --chart-6: #f0e3d9;

  --shadow-tint: 0 0 0;
}

/* ------------------------------------------------------------------ */
/* Base                                                                */
/* ------------------------------------------------------------------ */

@layer base {
  html {
    -webkit-tap-highlight-color: transparent;
  }
  body {
    background: var(--background);
    color: var(--foreground);
    font-variation-settings: "wdth" var(--ui-width);
  }
  ::selection {
    /* --accent-slip, not the primary: a selection is not a signal. design.md §3.8 */
    background: color-mix(in oklab, var(--accent-slip) 55%, transparent);
  }
  :focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
}

/* ------------------------------------------------------------------ */
/* The width-axis ramp — text narrows instead of truncating            */
/* design.md §6.1. Floor is 82; below that, shorten the copy instead.   */
/* ------------------------------------------------------------------ */

:root { --ui-width: 100; }
@media (max-width: 360px) { :root { --ui-width: 88; } }
@media (max-width: 320px) { :root { --ui-width: 82; } }

/* ------------------------------------------------------------------ */
/* Dock                                                                */
/* ------------------------------------------------------------------ */

.dock-bottom {
  bottom: 1.5rem;
}

@media (max-width: 639px) {
  .dock-bottom {
    bottom: calc(env(safe-area-inset-bottom, 0px) + 0.25rem);
  }
}

/* All four insets, every orientation. Landscape phone puts the non-zero
   inset on the left or right. UI-UX.md §9.3 */
.safe-x {
  padding-left: env(safe-area-inset-left, 0px);
  padding-right: env(safe-area-inset-right, 0px);
}
.safe-t { padding-top: env(safe-area-inset-top, 0px); }
.safe-b { padding-bottom: env(safe-area-inset-bottom, 0px); }

/* ------------------------------------------------------------------ */
/* THE MOTIF — the grain field. design.md §2.1, §10.1                  */
/* One static masked layer. No animation, ever.                         */
/* ------------------------------------------------------------------ */

.grain-field {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-color: currentColor;
  color: var(--foreground);
  opacity: 0.045;
  -webkit-mask-image: url("/grain-field.svg");
  mask-image: url("/grain-field.svg");
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

.dark .grain-field { opacity: 0.06; }

/* Scoped variant: the same asset, clipped to a surface, at raised opacity. */
.grain-inset {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background-color: currentColor;
  opacity: 0.09;
  -webkit-mask-image: url("/grain-field.svg");
  mask-image: url("/grain-field.svg");
  -webkit-mask-size: 220% 220%;
  mask-size: 220% 220%;
  -webkit-mask-position: center;
  mask-position: center;
}

/* ------------------------------------------------------------------ */
/* Signature surfaces. design.md §10                                    */
/* ------------------------------------------------------------------ */

/* The commit surface — flat, matte, no gradient, no glow.
   Text measures 5.16:1 light / 7.24:1 dark. design.md §10.2 */
.accent-fill {
  position: relative;
  isolation: isolate;
  background-color: var(--accent-ember);
  color: var(--accent-on);
  box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--accent-on) 22%, transparent);
}

/* The dock indicator — a matte disc that FILLS with the day's progress.
   --fill is set inline, 0..1. design.md §10.3 */
.accent-disc {
  position: relative;
  overflow: clip;
  border-radius: 9999px;
  background: linear-gradient(
    to top,
    var(--accent-ember) 0,
    var(--accent-ember) calc(var(--fill, 0) * 100%),
    var(--border) calc(var(--fill, 0) * 100%),
    var(--border) 100%
  );
  box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--accent-on) 20%, transparent);
}

/* The one-per-screen emphasis marker. Static. design.md §10.4 */
.emphasis {
  position: relative;
  box-shadow: inset 2px 0 0 0 var(--accent-ember);
}

/* A pale wash, derived from the primary rather than a separate token. */
.accent-tint {
  border-color: color-mix(in oklab, var(--accent-ember) 34%, var(--border));
  background: color-mix(in oklab, var(--accent-slip) 18%, transparent);
}

/* ------------------------------------------------------------------ */
/* Misc                                                                */
/* ------------------------------------------------------------------ */

.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { scrollbar-width: none; }

/* 44px hit area around a visually smaller control. design.md §7.4 */
.tap-expand { position: relative; }
.tap-expand::after {
  content: "";
  position: absolute;
  inset: 50%;
  width: 44px;
  height: 44px;
  transform: translate(-50%, -50%);
}

/* Horizontal rail. The PAGE must never scroll horizontally; this does.
   The 24px inline padding keeps an edge-swipe on the page, so the rail
   never fights the Android back gesture. UI-UX.md §9.4 */
.rail {
  overflow-x: auto;
  scroll-snap-type: x proximity;
  overscroll-behavior-x: contain;
  touch-action: pan-x;
}
.rail > * { scroll-snap-align: center; }

@media (max-width: 479px) {
  .rail {
    padding-inline: max(24px, env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px));
  }
}

/* ------------------------------------------------------------------ */
/* Reduced motion                                                      */
/* Note how short this is. Nothing in Anneal animates at rest, so there */
/* is almost nothing to switch off. design.md §1, motion.md §9          */
/* ------------------------------------------------------------------ */

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

/* Transparency + contrast preferences */
@supports not (backdrop-filter: blur(1px)) {
  .chrome-blur { background: var(--surface); }
}
@media (prefers-reduced-transparency: reduce) {
  .chrome-blur { background: var(--surface); backdrop-filter: none; }
}
@media (prefers-contrast: more) {
  :root, .dark {
    --border: var(--border-strong);
    --foreground-faint: var(--foreground-weak);
  }
}
```

### 2.1 The `grain-field.svg` asset contract

Generated once, checked in, never regenerated at runtime.

```
viewBox      0 0 1200 1200
content      a 24-cell polygonal grain-boundary network — straight-line segments only,
             stroke-width 1, stroke #000, fill none, stroke-linejoin miter
generation   a seeded Voronoi over 24 points, seed 0x9e3779b9, boundaries only
constraints  no cell smaller than 60 units across (it disappears under the mask at 4.5% opacity)
             no closed shape may read as a recognisable object
             the file is a MASK — its own colour is irrelevant, only alpha matters
size budget  ≤ 4 KB
```

Because it is applied as a mask with `mask-size: 100% 100%` and
`preserveAspectRatio="none"` behaviour, the network stretches to the viewport. **That distortion is
correct** — real grain is not regular, and a stretched grain reads as worked metal, not as a
tiling error.

> **CSP note (`FE-01`).** `.grain-field` references an **external** `/grain-field.svg`, not a
> `data:` URI. That is deliberate: it keeps the CSS free of embedded payloads, keeps the file
> cacheable, and needs only `img-src 'self'`. No `unsafe-inline` anywhere.

---

## 3. `layout.tsx` — fonts, viewport, theme bootstrap

```tsx
import { Archivo, Literata } from "next/font/google";

const archivo = Archivo({
  subsets: ["latin"], variable: "--font-archivo", display: "swap", axes: ["wdth"],
});
const literata = Literata({
  subsets: ["latin"], variable: "--font-literata", display: "swap", axes: ["opsz"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3e7e0" },
    { media: "(prefers-color-scheme: dark)",  color: "#1d1713" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",   // required for env(safe-area-inset-*) to be non-zero
};
```

**Theme bootstrap.** `<html class="dark">` is the source of truth; a blocking script sets it before
first paint so there is no flash. The obvious implementation injects it with
`dangerouslySetInnerHTML`, which **Anneal cannot do** (`FE-03`, banned with no exceptions).

**Anneal's replacement:** serve the same script from a static file with a nonce — which satisfies
the nonce-based CSP (`FE-01`) and uses no `dangerouslySetInnerHTML`.

```js
// public/theme.js — loaded as <script src="/theme.js" nonce={nonce} />
(function () {
  try {
    var s = localStorage.getItem("anneal-theme");
    var d = s ? s === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    if (d) document.documentElement.classList.add("dark");
  } catch (e) {}
})();
```

`localStorage` here holds a **theme preference only** — never a session token (`FE-09`) and never
user content.

### 3.1 The visual viewport, for "320 px with the keyboard open"

`dvh` does not shrink when the on-screen keyboard opens on Android Chrome. Surfaces that must stay
above the keyboard read `--vvh` instead ([`UI-UX.md`](./UI-UX.md) §9.1):

```js
// rAF-throttled; --vvh falls back to dvh when visualViewport is unavailable.
const sync = () => document.documentElement.style
  .setProperty("--vvh", `${visualViewport.height}px`);
visualViewport?.addEventListener("resize", throttleRaf(sync));
```

> ⚠ **Web-only (`AR-09`).** React Native uses `KeyboardAvoidingView`. See
> [`platform-parity.md`](./platform-parity.md) §5.

---

## 4. Entity palette — implementable

```ts
export type Swatch = { slug: string; name: string; bg: string; fg: string; border: string };

const alpha = (hex: string, a: number) => { /* → rgba(r, g, b, a) */ };
const swatch = (slug: string, name: string, bg: string, fg: string): Swatch =>
  ({ slug, name, bg, fg, border: alpha(fg, 0.28) });

/** Ten muted earth pigments. Mean C* 26.3; only two members above C* 34.
 *  Minimum pairwise ΔE2000 across normal + deuteranopia + protanopia + tritanopia: 12.85.
 *  DO NOT hand-tune one of these — re-run the search. design.md §4.1 */
export const PALETTE: Swatch[] = [
  swatch("indigo",    "indigo",        "#293c5f", "#fcf8fd"),
  swatch("umber",     "raw umber",     "#533a2f", "#fcf9f3"),
  swatch("terre",     "green earth",   "#376b62", "#f3fbfd"),
  swatch("sienna",    "burnt sienna",  "#b6553f", "#fdf9f4"),
  swatch("plum",      "plum",          "#806b91", "#fff7fa"),
  swatch("verdigris", "verdigris",     "#37947e", "#141d1b"),
  swatch("madder",    "madder",        "#d98ba1", "#22191b"),
  swatch("slate",     "slate",         "#9abbd9", "#161c22"),
  swatch("ochre",     "yellow ochre",  "#e6c37f", "#1f1b15"),
  swatch("bone",      "bone",          "#e8ddcf", "#1f1b15"),
];

export const TEXTURE_SLUGS = [
  "waveform-bars", "grid-blocks", "noise-lines", "fluid-grid", "halftone-dots",
] as const;

/** FNV-1a, 32-bit. Inherited exactly. */
export const fnv1a = (input: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

/** 50/50 blend of bg and fg — the ink every texture draws with. */
export const mixHex = (a: string, b: string) => { /* → #rrggbb */ };

export const resolveSwatch = (id: string, slug?: string | null): Swatch =>
  findSwatch(slug) ?? PALETTE[fnv1a(id) % PALETTE.length];

/** A DIFFERENT arithmetic transform of the same hash, so colour and texture
 *  do not correlate. Inherited, and worth keeping. */
export const resolveTextureIndex = (id: string, slug?: string | null): number =>
  findTextureIndex(slug) ?? Math.floor(fnv1a(id) / PALETTE.length) % TEXTURE_SLUGS.length;

export const textureSeed = (id: string) => 0x9e3779b9 ^ fnv1a(id);

/** mulberry32 — the seeded RNG each texture initialises from. */
export const makeRng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
};
```

**Texture canvas constants:** `TEX_W = 312`, `TEX_H = 192`, `devicePixelRatio` capped at `2`, one
shared 30 fps ticker, `IntersectionObserver` `rootMargin: "120px"`.

> ⚠ These functions live in `packages/domain` and must stay pure — no `Date.now()`, no
> `Math.random()` outside the seeded RNG, no DOM (`AR-02`, `AR-04`). `makeRng` is seeded, so it is
> deterministic and permitted.

---

## 5. Motion tokens

Rationale and choreography in [`motion.md`](./motion.md). Values only here.

```ts
/** The inherited house springs. DO NOT WIDEN the stiffness 320–520 / damping 20–28 band. */
export const spring = {
  enter:   { type: "spring", visualDuration: 0.5,  bounce: 0.3  },
  settle:  { type: "spring", visualDuration: 0.4,  bounce: 0.15 },

  press:   { type: "spring", stiffness: 520, damping: 20 },   // Dock buttons
  control: { type: "spring", stiffness: 420, damping: 32 },   // Sliding nav indicator
  picker:  { type: "spring", stiffness: 320, damping: 22 },   // Pickers, chips
  glyph:   { type: "spring", stiffness: 300, damping: 26 },   // Day cells, tilt
  drag:    { type: "spring", stiffness: 300, damping: 30 },   // Drag-rotate return
  companion: { type: "spring", stiffness: 190, damping: 22 }, // Slot repositioning

  modal:   { type: "spring", visualDuration: 0.28, bounce: 0.18 },
  palette: { type: "spring", visualDuration: 0.25, bounce: 0.15 },
  panel:   { type: "spring", visualDuration: 0.2,  bounce: 0.1  },
  exit:    { type: "spring", visualDuration: 0.35, bounce: 0.1  },
} as const;

export const dragTransition = { bounceStiffness: 300, bounceDamping: 24 } as const;

/** Chart bar entrances — inherited. */
export const chartSpring = {
  bars:     { type: "spring", visualDuration: 0.5,  bounce: 0.2,  stagger: 0.012 },
  forecast: { type: "spring", visualDuration: 0.5,  bounce: 0.2,  stagger: 0.02, delay: 0.03 },
  stacked:  { type: "spring", visualDuration: 0.55, bounce: 0.15, stagger: 0.06 },
  ranked:   { type: "spring", visualDuration: 0.5,  bounce: 0.18, stagger: 0.05 },
} as const;

/** Day-cell entrance. The per-item step is inherited; the CAP is Anneal's, so a
 *  365-cell year view resolves in 200ms instead of 1.46s. motion.md §4.3 */
export const CELL_STAGGER = 0.004;
export const STAGGER_CAP_MS = 200;

/** "Surprise me" shuffle — eases out over 10 steps. */
export const SHUFFLE_DELAYS = [50, 55, 60, 70, 85, 100, 120, 145, 175, 210];
```

> **`spring.companion` was named `buddy` in the transplant-era document.** Renamed with the
> character it drives ([`motion.md`](./motion.md) §7.2). The constants are unchanged.

---

## 6. Metrics quick reference

| Thing | Value |
|---|---|
| Page shell | `min-h-dvh w-full pt-14 pb-28 2xl:pt-16` |
| Container (list) | `mx-auto w-full max-w-5xl px-6` |
| Container (detail) | `max-w-3xl px-6` |
| Container (session) | `max-w-2xl px-6` |
| Container (insights) | `max-w-7xl px-6` |
| House card | `border-border bg-surface rounded-2xl border p-4` |
| Dock pill | `border-border/50 bg-surface/70 rounded-full border p-1.5 backdrop-blur-xl shadow-lg shadow-black/[0.06]` |
| Dock offset | `bottom: 1.5rem`; `< 640px`: `calc(env(safe-area-inset-bottom) + 0.25rem)` |
| Dock icon button | `size-8` visual, 44 px hit area |
| Dock action button | `size-9` visual, 44 px hit area |
| Dock progress disc | `size-9` (36 px), `--fill` 0–1 |
| Scrim | `bg-background/60 backdrop-blur-sm` |
| Modal panel | `border-border bg-surface w-full max-w-md rounded-2xl border p-5 shadow-2xl` |
| Palette panel | `max-w-lg rounded-2xl border shadow-2xl`, container `pt-[12vh]` |
| z-index ladder | aura `-1` · chrome `50` · dock `90` · overlays `120` |
| Nav active dot | `size-[3px] rounded-full`, `--accent-ember`, `layoutId="nav-dot"` |
| Hold-to-confirm | 700 ms, `r = 13`, circumference `81.681`, `stroke-width 2` |
| Progress rail | `bg-border h-[3px] w-full overflow-hidden rounded-full` |
| Stacked bar | `bg-border flex h-3 w-full overflow-hidden rounded-full` |
| Ranked bar | `bg-border h-2 w-full overflow-hidden rounded-full` |
| 30-day bars | `flex h-28 items-end gap-[3px]`, bar `min-w-0 flex-1 rounded-t-[3px]` |
| 14-day bars | `flex h-24 items-end gap-1` |
| Zero-value bar | `height: 3px`, `background: var(--border)` |
| Non-zero bar floor | 6 % of plot height |
| Day cell — Today | `28px` |
| Day cell — month grid | `18px`, `gap-y-1` |
| Day cell — micro-strip | `10px`, `gap-[1px]` |
| Day cell — year grid | `8px`, `gap-[2px]` |
| Lane split threshold | cell ≥ `16px` |
| Quantity ramp | `color-mix(in oklab, var(--accent-ember) {i*100}%, var(--border))` |
| Texture canvas | `312 × 192` logical, DPR ≤ 2, shared 30 fps ticker |
| Undo strip | 10 000 ms (`F-17`) |
| Sound debounce | 300 ms (`F-04`) |
| Sheet dismiss | offset > 96 px **or** velocity > 500 px/s |
| Peek dwell | 120 ms in / 80 ms out (pointer); 350 ms hold (touch) |
| Back-gesture guard | `24px` inline padding on `.rail` below 480 px |
| UI width axis | `wdth 100` → `88` (≤ 360 px) → `82` (≤ 320 px), floor 82 |

---

## 7. The day cell — exact geometry

**The single primitive.** One shape at every scale, replacing the transplant-era built-up glyph.
Rationale in [`design.md`](./design.md) §5.1.

```
viewBox            0 0 24 24, rendered at `size`
well               THE FACET — design.md §5.1.1. Chamfered on TWO OPPOSING corners
                   (top-left, bottom-right); the other two keep the corner radius.

                   path M5.5,1.5 L22.5,1.5 L22.5,18.5 L18.5,22.5 L1.5,22.5 L1.5,5.5 Z
                   chamfer c = 4 viewBox units — a FIXED CONSTANT, never a percentage
                   rx = 3 at size >= 18 · 2 at 10px · 1 at 8px
                   fill var(--border)         stroke none

                   Area = 425 of 441 sq units (96.4%). The 3.6% loss does not affect
                   fill fractions or any contrast figure — the fill is CLIPPED to the
                   facet and every ratio in design.md §15.1 is a property of the
                   colours, not the outline.

fill               rect x=1.5 w=21, anchored to the well's BASELINE, clipPath = the facet
                   h  = 21 * fraction         y = 22.5 - h
                   fill: the quantity ramp, or var(--accent-ember) at full
                   entrance: initial { opacity: 0, y: 3 } -> spring.glyph, delay per §5 cap

                   The fill's TOP EDGE stays a clean horizontal at every meaningful
                   fraction — verified at 0.25 / 0.50 / 0.75 / 1.00 — because the
                   bottom-right chamfer occupies only the lowest 4 units. PARTIAL's
                   silhouette is therefore still a flat line (design.md §5.2).
```

### 7.1 The mark alphabet, as geometry

Every mark is a stroke on **unfilled** ground or a **notch cut out of** the fill. Never a stroke
over a fill — `--foreground-weak` over a full ember fill measures **1.02 : 1** in both themes
([`design.md`](./design.md) §5.3).

```
COMPLETE        fill fraction = 1. No additional mark.
PARTIAL         fill fraction < 1. The silhouette IS the mark; the fill/well edge
                measures 3.85:1 light / 4.40:1 dark.
PENDING         no fill. well gets stroke var(--border-strong), width 1.
MISSED          no fill. line (4,21) -> (20,21)          BASELINE rule
                stroke var(--foreground-weak), width 1.25, linecap round
SKIPPED         no fill. line (4,12) -> (20,12)          MID rule — level, deliberate
                stroke var(--foreground-weak), width 1.25, linecap round
NOT_SCHEDULED   NO WELL AT ALL. circle cx=12 cy=12 r=1
                fill var(--foreground-faint)
SLIP            fill fraction = 1, minus a notch:
                path M9,1.5 L12,5.5 L15,1.5 Z  subtracted from the fill
                (the well shows through — negative space, 3.85:1 / 4.40:1)

TODAY           ring OUTSIDE the well: rect x=0 y=0 w=24 h=24 rx=(well.rx + 1.5)
                stroke var(--accent-ember), width 1, fill none
FROZEN          on an UNFILLED well:  well fill becomes var(--accent-celadon)
                on a FILLED well:     inset ring drawn OVER the fill —
                                      rect x=4 y=4 w=16 h=16 rx=1.5
                                      stroke var(--frozen-ring), width 1, fill none
                The ring is the ONE sanctioned exception to "never a stroke over a
                fill": --frozen-ring measures 3.07:1 light / 5.35:1 dark on the ember
                fill, where --accent-celadon measures only 1.61:1 in dark.
                design.md §5.2.1.
PAUSED          the well's own stroke becomes dashed, stroke-dasharray "2 2"
IMPORTED        corner notch: path M21,1.5 L22.5,1.5 L22.5,3 Z removed from the well
```

At `8px` (year grid) the `rx` drops to 2, the `MISSED`/`SKIPPED` rules drop to width 1, the
`FROZEN` inset ring is replaced by a 1 px inset on the well's stroke, and `IMPORTED` is not drawn
— the peek carries it instead. **`NOT_SCHEDULED` is never dropped at any size**; it is the mark
that prevents the grid from lying.

### 7.2 The progress disc

The same primitive as a circle — `.accent-disc` in §2. `--fill` is the day's completion fraction,
`0`–`1`. This is why the dock indicator and every grid cell agree by construction.

---

## 8. Calendar grid — exact

**Inherited, and accurate to the reference implementation.** Do not re-derive.

```ts
export const MONTH_LABELS   = ["Jan","Feb","Mar","Apr","May","Jun",
                               "Jul","Aug","Sep","Oct","Nov","Dec"];

/** Monday-first by default; rotated by the user's weekStartsOn (H-18). */
export const WEEKDAY_LABELS = ["M","T","W","T","F","S","S"];

/** Month grid padded to whole weeks. `null` = blank cell. */
monthGrid(year, month, weekStartsOn = 1): (string | null)[][]
  lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() - weekStartsOn + 7) % 7
  days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  → cells padded to a multiple of 7, chunked into weeks
```

**Week start is a user preference** (`H-18`, default Monday). `Settings → Time` exposes home
timezone, day boundary and week start (PRD §4). `WEEKDAY_LABELS` rotates accordingly, and
`weekStartsOn` is a **parameter**, never a hard-coded `1`. It must flow identically through grid
columns, the period bands in [`UI-UX.md`](./UI-UX.md) §6.4, weekly charts and digests — a grid that
starts on Monday while a chart starts on Sunday is a defect, not a preference.

```ts
/** Week grid — the seven logical days of the week containing `date`, H-18 aligned.
 *  Unlike monthGrid there are NO blank cells: a week is always exactly 7 days. */
weekGrid(date, weekStartsOn = 1): string[]
  start = date - ((date.getUTCDay() - weekStartsOn + 7) % 7) days
  → exactly 7 consecutive ISO dates
```

**Scope structure:**

| Scope | Layout |
|---|---|
| Week | **Matrix.** 7 day columns × one row per entity in scope + a composite summary row. `28px` cells, `gap-1`, weekday header row, leading label column `flex-1 min-w-0 truncate`. See [`UI-UX.md`](./UI-UX.md) §6.1.1 |
| Month | 7-column grid, weekday header row, `18px` cells, `gap-y-1` |
| Year | 12 mini-grids in `grid-cols-4` (`grid-cols-2` below `sm`), each a 7-column month, `8px` cells, `gap-[2px]` |
| Rolling | A single continuous 7-row × N-column strip, columns = weeks |

**Week fits 320 px without a new cell size.** `7 × 28 + 6 × 4 = 220 px` of grid inside a
`320 − 32 = 288 px` shell leaves `68 px` for the label column, which truncates — the behaviour
[`UI-UX.md`](./UI-UX.md) §5.1 already specifies for entity names. **The size ladder stays closed at
28 / 18 / 10 / 8** ([`design.md`](./design.md) §5.1); Week reuses the 28 px Today size rather than
introducing a fifth.

Blank cells render as nothing — **not** as a `NOT_SCHEDULED` dot. A blank is "this date is not in
this month"; a dot is "this date exists and carried no obligation". Conflating them is the same
class of lie as conflating `MISSED` and `NOT_SCHEDULED`.

**Intensity is inherited verbatim** (`min(1, 0.25 + n/due × 0.75)`); only the interpolation space
is Anneal's (§1.2, [`design.md`](./design.md) §3.7). **`due` is the day's own obligation, not the
range's maximum** — [`design.md`](./design.md) §3.7.1. Period-scoped habits do not use this
denominator at all; they render as bands ([`UI-UX.md`](./UI-UX.md) §6.4) per `V-36`.
