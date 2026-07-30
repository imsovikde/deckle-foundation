# Anneal — Raw token reference & complete `globals.css`

> **Why this file exists.** It is the implementable half of [`design.md`](./design.md), split
> out so that document can explain decisions while this one is a flat, copy-pasteable
> reference. **`design.md` is normative**; if the two ever disagree, `design.md` is correct.

> **Provenance.** Every value here is transplanted verbatim from a prior local project by the
> same author, with tokens renamed per `design.md` §3.2. The intent is exact visual continuity.
> Do not "improve" a value — each one is tuned in a shipped product.

---

## 1. `globals.css` — complete and ready to use

```css
@import "tailwindcss";

/* ------------------------------------------------------------------ */
/* Theme bridge — exposes tokens as Tailwind utilities                  */
/* ------------------------------------------------------------------ */

@theme inline {
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, sans-serif;
  --font-serif: var(--font-fraunces), ui-serif, Georgia, serif;

  --color-background: var(--background);
  --color-surface: var(--surface);
  --color-surface-raised: var(--surface-raised);
  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-foreground: var(--foreground);
  --color-foreground-weak: var(--foreground-weak);
  --color-foreground-faint: var(--foreground-faint);
}

/* ------------------------------------------------------------------ */
/* Custom variants                                                     */
/* ------------------------------------------------------------------ */

/* Height-driven — carried from the source. Genuinely useful for Anneal's
   chart-heavy Insights surfaces. */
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
  --background: #f7f6f2;
  --surface: #fff;
  --surface-raised: #fbfaf7;
  --border: #e8e4da;
  --border-strong: #d9d4c7;
  --foreground: #1a1a18;
  --foreground-weak: #6b6863;
  --foreground-faint: #9c978c;
  --shadow-tint: 0 0 0;

  --accent-orange: #f07216;
  --accent-amber: #ffb26b;
  --accent-pink: #ff5e8a;
  --accent-blush: #f9c3d2;
  --accent-lilac: #d6c5db;

  /* Anneal addition — accent used as TEXT. The raw accents fail AA on --surface. */
  --accent-ink: #a8480a;
}

/* ------------------------------------------------------------------ */
/* Dark                                                                */
/* ------------------------------------------------------------------ */

.dark {
  --background: #0b0b0c;
  --surface: #141416;
  --surface-raised: #1b1b1e;
  --border: #26262b;
  --border-strong: #34343b;
  --foreground: #ededf0;
  --foreground-weak: #a1a1aa;
  --foreground-faint: #6b6b73;
  --shadow-tint: 0 0 0;

  --accent-orange: #d4650f;
  --accent-amber: #e0975a;
  --accent-pink: #d94f76;
  --accent-blush: #c994a6;
  --accent-lilac: #a898b3;

  --accent-ink: #f0925a;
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
  }
  ::selection {
    background: color-mix(in srgb, var(--accent-amber) 45%, transparent);
  }
  /* Anneal addition — the source relies on the UA default focus ring. */
  :focus-visible {
    outline: 2px solid var(--border-strong);
    outline-offset: 2px;
  }
}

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

/* ------------------------------------------------------------------ */
/* Animated conic beam border                                          */
/* At most ONE per screen (design.md §10.4).                            */
/* ------------------------------------------------------------------ */

@property --beam-angle {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}

@keyframes beam-spin {
  to {
    --beam-angle: 360deg;
  }
}

.beam-accent {
  isolation: isolate;
  position: relative;
}

.beam-accent::before,
.beam-accent::after {
  content: "";
  border-radius: inherit;
  animation: beam-spin 3.2s linear infinite;
  position: absolute;
}

.beam-accent::before {
  background: conic-gradient(
    from var(--beam-angle),
    #ffa06e4d,
    #ffa06e4d 55%,
    #ffb26b 68%,
    #ff5e8a 79%,
    #ffd27f 89%,
    #ffa06e4d 100%
  );
  padding: 1.5px;
  inset: 0;
  -webkit-mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  -webkit-mask-clip: content-box, border-box;
  -webkit-mask-composite: xor;
  mask-composite: exclude;
}

.beam-accent::after {
  z-index: -1;
  background: conic-gradient(
    from var(--beam-angle),
    transparent,
    transparent 58%,
    #ffb26b 70%,
    #ff5e8a 80%,
    #ffd27f 90%,
    transparent 100%
  );
  filter: blur(8px);
  opacity: 0.1;
  inset: -1px;
  transition: opacity 0.25s;
}

.beam-accent:hover::after {
  opacity: 0.24;
}

/* ------------------------------------------------------------------ */
/* Accent surfaces                                                     */
/* ------------------------------------------------------------------ */

.accent-fill {
  isolation: isolate;
  color: #fff8f0;
  background: linear-gradient(135deg, var(--accent-amber) 0, var(--accent-orange) 55%, var(--accent-pink) 125%);
  position: relative;
}

.accent-fill::after {
  content: "";
  z-index: -1;
  border-radius: inherit;
  background: linear-gradient(135deg, var(--accent-amber), var(--accent-orange) 55%, var(--accent-pink));
  filter: blur(9px);
  opacity: 0.25;
  transition: opacity 0.25s;
  position: absolute;
  inset: -2px;
}

.accent-fill:hover::after {
  opacity: 0.5;
}

.accent-orb {
  background: linear-gradient(140deg, var(--accent-lilac) 0, #ecc2cb 45%, #f7bfa4 100%);
  border-radius: 9999px;
  overflow: clip;
  position: relative;
  box-shadow:
    inset -2px -4px 8px #a76a6033,
    inset 1px 2px 5px #ffffff80,
    0 1px 5px #e4823a40;
}

.accent-orb::before {
  content: "";
  z-index: 1;
  border-radius: inherit;
  background: radial-gradient(46% 38% at 30% 22%, #fffc 0, #fff0 72%);
  position: absolute;
  inset: 0;
}

.accent-orb-core {
  background: radial-gradient(circle, #fb923c 0, #fb923cbf 42%, #fb923c00 72%);
  border-radius: 9999px;
  position: absolute;
}

.accent-tint {
  border-color: color-mix(in srgb, var(--accent-orange) 40%, var(--border));
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent-amber) 24%, transparent),
    color-mix(in srgb, var(--accent-pink) 18%, transparent)
  );
}

/* ------------------------------------------------------------------ */
/* Primary-action orb micro-interactions                               */
/* ------------------------------------------------------------------ */

@keyframes play-jelly {
  0%   { transform: translate(0) scale(1); }
  30%  { transform: translate(1px) scale(1.3, 0.72); }
  55%  { transform: translate(1.5px) scale(0.86, 1.18); }
  75%  { transform: translate(1.5px) scale(1.1, 0.95); }
  to   { transform: translate(1.5px) scale(1.06); }
}

@keyframes play-ping {
  0%  { opacity: 0.55; transform: scale(1); }
  to  { opacity: 0; transform: scale(1.75); }
}

@keyframes stop-jelly {
  0%   { transform: scale(1); }
  30%  { transform: scale(1.25, 0.75); }
  55%  { transform: scale(0.88, 1.15); }
  75%  { transform: scale(1.08, 0.96); }
  to   { transform: scale(1); }
}

.play-ping {
  border-radius: inherit;
  border: 1.5px solid var(--accent-orange);
  opacity: 0;
  pointer-events: none;
  position: absolute;
  inset: 0;
}

.action-orb:hover .play-glyph { animation: play-jelly 0.55s ease-out forwards; }
.action-orb:hover .play-ping,
.stop-orb:hover .play-ping    { animation: play-ping 0.7s ease-out forwards; }
.stop-orb:hover .stop-glyph   { animation: stop-jelly 0.55s ease-out forwards; }

/* ------------------------------------------------------------------ */
/* Ambient drifting aura — present on every screen                     */
/* ------------------------------------------------------------------ */

.accent-aura {
  z-index: -1;
  pointer-events: none;
  position: fixed;
  inset: 0;
  overflow: clip;
}

.accent-aura > i {
  opacity: 0.07;
  will-change: transform;
  border-radius: 9999px;
  width: 55vmax;
  height: 55vmax;
  animation: aura-drift 24s ease-in-out infinite alternate;
  position: absolute;
}

.dark .accent-aura > i { opacity: 0.05; }

.accent-aura > i:nth-child(1) {
  background: radial-gradient(circle, var(--accent-orange) 0, transparent 62%);
  top: -32vmax;
  left: 18vw;
}

.accent-aura > i:nth-child(2) {
  background: radial-gradient(circle, var(--accent-pink) 0, transparent 62%);
  animation-duration: 30s;
  animation-delay: -8s;
  bottom: -28vmax;
  right: -24vmax;
}

.accent-aura > i:nth-child(3) {
  background: radial-gradient(circle, var(--accent-amber) 0, transparent 62%);
  animation-duration: 27s;
  animation-delay: -16s;
  bottom: -30vmax;
  left: -26vmax;
}

@keyframes aura-drift {
  0%  { transform: translate(0) scale(1); }
  to  { transform: translate(4vmax, -3vmax) scale(1.12); }
}

/* ------------------------------------------------------------------ */
/* Paper grain — coloured entity surfaces only, never on --surface      */
/* Requires `img-src data:` in the CSP. Not unsafe-inline.              */
/* ------------------------------------------------------------------ */

.grain { position: relative; }

.grain::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: 0.16;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E");
}

.dark .grain::after {
  mix-blend-mode: soft-light;
  opacity: 0.1;
}

/* ------------------------------------------------------------------ */
/* Misc                                                               */
/* ------------------------------------------------------------------ */

.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { scrollbar-width: none; }

/* Anneal addition — 44px hit area around a visually smaller control */
.tap-expand { position: relative; }
.tap-expand::after {
  content: "";
  position: absolute;
  inset: 50%;
  width: 44px;
  height: 44px;
  transform: translate(-50%, -50%);
}

/* Anneal addition — horizontal rail for the dock nav and scope controls
   at narrow widths. The page must never scroll horizontally; this does. */
.rail {
  overflow-x: auto;
  scroll-snap-type: x proximity;
  overscroll-behavior-x: contain;
}
.rail > * { scroll-snap-align: center; }

/* ------------------------------------------------------------------ */
/* Reduced motion                                                      */
/* ------------------------------------------------------------------ */

@media (prefers-reduced-motion: reduce) {
  .beam-accent::before,
  .beam-accent::after,
  .accent-aura > i,
  .accent-fill::after,
  .action-orb:hover .play-glyph,
  .action-orb:hover .play-ping,
  .stop-orb:hover .play-ping,
  .stop-orb:hover .stop-glyph {
    animation: none;
  }
}

/* Anneal additions */
@supports not (backdrop-filter: blur(1px)) {
  .chrome-blur { background: var(--surface); }
}
@media (prefers-reduced-transparency: reduce) {
  .chrome-blur { background: var(--surface); backdrop-filter: none; }
}
```

---

## 2. `layout.tsx` — fonts, viewport, theme bootstrap

```tsx
import { Fraunces, Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({
  subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["opsz"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)",  color: "#0b0b0c" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",   // required for env(safe-area-inset-*) to be non-zero
};
```

**Theme bootstrap.** `<html class="dark">` is the source of truth; a blocking script sets it
before first paint so there is no flash. The source injects it with
`dangerouslySetInnerHTML`, which **Anneal cannot do** (`FE-03`, banned with no exceptions).

**Anneal's replacement:** serve the same script from a static file with a
nonce, or as an external `/theme.js` with `integrity` — both satisfy the nonce-based CSP
(`FE-01`) and neither uses `dangerouslySetInnerHTML`.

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

`localStorage` here holds a **theme preference only** — never a session token (`FE-09`) and
never user content.

---

## 3. Entity palette — implementable

```ts
export type Swatch = { slug: string; name: string; bg: string; fg: string; border: string };

const alpha = (hex: string, a: number) => { /* → rgba(r, g, b, a) */ };
const swatch = (slug: string, name: string, bg: string, fg: string): Swatch =>
  ({ slug, name, bg, fg, border: alpha(fg, 0.28) });

export const PALETTE: Swatch[] = [
  swatch("burnt-orange", "tangerine",   "#E67728", "#331803"),
  swatch("cream",        "tan",         "#B4996A", "#2B2115"),
  swatch("cobalt",       "cornflower",  "#7887DC", "#FDF6EC"),
  swatch("leaf",         "sage",        "#C7D9C1", "#22301F"),
  swatch("ink",          "putty",       "#C9C9C1", "#242420"),
  swatch("brick",        "signal red",  "#D7241D", "#FDF6EC"),
  swatch("mustard",      "lemon",       "#EDE489", "#2E2A12"),
  swatch("rose",         "punch pink",  "#E39BAA", "#331219"),
  swatch("teal",         "mint",        "#9ECEBB", "#13291F"),
  swatch("plum",         "lilac",       "#BCA8DC", "#241539"),
];

export const TEXTURE_SLUGS = [
  "waveform-bars", "grid-blocks", "noise-lines", "fluid-grid", "halftone-dots",
] as const;

/** FNV-1a, 32-bit. */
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

**Texture canvas constants:** `TEX_W = 312`, `TEX_H = 192`, `devicePixelRatio` capped at `2`,
one shared 30 fps ticker, `IntersectionObserver` `rootMargin: "120px"`.

> ⚠ These functions live in `packages/domain` and must stay pure — no `Date.now()`, no
> `Math.random()` outside the seeded RNG, no DOM (`AR-02`, `AR-04`). `makeRng` is seeded, so it
> is deterministic and permitted.

---

## 4. Motion tokens

Rationale and choreography in [`motion.md`](./motion.md). Values only here.

```ts
/** The source's three house springs, verbatim. */
export const spring = {
  /** entrance / deal */
  enter:   { type: "spring", visualDuration: 0.5,  bounce: 0.3  },
  /** settle */
  settle:  { type: "spring", visualDuration: 0.4,  bounce: 0.15 },

  /** snappy UI band: stiffness 320–520, damping 20–28 */
  press:   { type: "spring", stiffness: 520, damping: 20 },   // Dock buttons
  control: { type: "spring", stiffness: 420, damping: 32 },   // Sliding nav indicator
  picker:  { type: "spring", stiffness: 320, damping: 22 },   // Pickers, chips
  glyph:   { type: "spring", stiffness: 300, damping: 26 },   // Streak glyph, tilt
  drag:    { type: "spring", stiffness: 300, damping: 30 },   // Drag-rotate return
  buddy:   { type: "spring", stiffness: 190, damping: 22 },   // Slot repositioning

  /** overlays */
  modal:   { type: "spring", visualDuration: 0.28, bounce: 0.18 },  // Centred dialog
  palette: { type: "spring", visualDuration: 0.25, bounce: 0.15 },  // Command palette
  panel:   { type: "spring", visualDuration: 0.2,  bounce: 0.1  },  // In-card panel
  exit:    { type: "spring", visualDuration: 0.35, bounce: 0.1  },  // Card exit
} as const;

export const dragTransition = { bounceStiffness: 300, bounceDamping: 24 } as const;

/** Chart bar entrances — from the source's dashboard graphs. */
export const chartSpring = {
  bars:     { type: "spring", visualDuration: 0.5,  bounce: 0.2,  stagger: 0.012 },
  forecast: { type: "spring", visualDuration: 0.5,  bounce: 0.2,  stagger: 0.02, delay: 0.03 },
  stacked:  { type: "spring", visualDuration: 0.55, bounce: 0.15, stagger: 0.06 },
  ranked:   { type: "spring", visualDuration: 0.5,  bounce: 0.18, stagger: 0.05 },
} as const;

/** Activity Grid cell entrance — the source uses delay = 0.004 * i.
 *  Anneal caps the total so a 365-cell year view does not cascade for 1.5s. */
export const CELL_STAGGER = 0.004;
export const STAGGER_CAP_MS = 200;

/** Shuffle cadence for "surprise me" — eases out over 10 steps. */
export const SHUFFLE_DELAYS = [50, 55, 60, 70, 85, 100, 120, 145, 175, 210];
```

---

## 5. Metrics quick reference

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
| Scrim | `bg-background/60 backdrop-blur-sm` |
| Modal panel | `border-border bg-surface w-full max-w-md rounded-2xl border p-5 shadow-2xl` |
| Palette panel | `max-w-lg rounded-2xl border shadow-2xl`, container `pt-[12vh]` |
| Nav active dot | `size-[3px] rounded-full`, `--accent-orange`, `layoutId="nav-dot"` |
| Streak dot | `size-1.5 rounded-full`, `--accent-orange` |
| Hold-to-confirm | 700 ms, `r = 13`, circumference `81.681`, `stroke-width 2` |
| Progress rail | `bg-border h-[3px] w-full overflow-hidden rounded-full` |
| Stacked bar | `bg-border flex h-3 w-full overflow-hidden rounded-full` |
| Ranked bar | `bg-border h-2 w-full overflow-hidden rounded-full` |
| 30-day bars | `flex h-28 items-end gap-[3px]`, bar `min-w-0 flex-1 rounded-t-[3px]` |
| 14-day bars | `flex h-24 items-end gap-1` |
| Zero-value bar | `height: 3px`, `background: var(--border)` |
| Bar gradient | `linear-gradient(180deg, var(--accent-amber), var(--accent-orange))` |
| Grid cell, month | `22px` glyph (`24 × 34` viewBox) |
| Grid cell, year | `aspect-square rounded-[2px]`, `gap-[2px]` |
| Year intensity | `min(1, 0.25 + (n / max) * 0.75)` → `color-mix(in srgb, var(--accent-orange) {i*100}%, transparent)` |
| Texture canvas | `312 × 192` logical, DPR ≤ 2, shared 30 fps ticker |
| Undo strip | 10 000 ms (`F-17`) |
| Sound debounce | 300 ms (`F-04`) |
| Sheet dismiss | offset > 96 px **or** velocity > 500 px/s |
| Peek dwell | 120 ms in / 80 ms out (pointer); 350 ms hold (touch) |

---

## 6. Streak glyph — exact geometry

The signature day marker. `24 × 34` viewBox, rendered at `size` with height `34 * size / 24`.

```
books        = count <= 0 ? 0 : min(9, ceil(sqrt(count)))
book i:  y   = 26 - 3 * i
         x   = 4 + 0.9 * (i % 2 !== 0 ? 1 : 0) - 0.4 * (i % 3 === 0 ? 1 : 0)
         w   = 16, h = 4.5, rx = 1.8
         fill   = ["#fff", "#efe5cf", "#e7d9be"][i % 3]
         stroke = var(--foreground), width 1.1
         entrance: initial { opacity: 0, y: 6 } → spring.glyph, delay + 0.04 * i

empty day    line (5,31) → (19,31), var(--border-strong), width 1.4,
             linecap round, dasharray "0.1 3.4"

today        path `M{x+2} {y} h12` on the topmost book,
             var(--accent-orange), width 1.6, linecap round

frozen       rect (5, 28.2, 14, 4.6), rx 1, var(--accent-blush), opacity 0.85,
             transform rotate(-7 12 30.5)
             entrance: initial { opacity: 0, scale: 0.6 } → spring.glyph

milestone    circle cx 12, cy max(26 - 3 * books - 3, 3), r 1.6, var(--accent-pink)
```

Anneal drives `count` from the daily activity intensity score (`H-49`) rather than a single
module's count, and adds the `SKIPPED` / `PAUSED` / `MISSED` overlays from
[`design.md`](./design.md) §5 on the same geometry.

---

## 7. Calendar grid — exact

```ts
export const MONTH_LABELS   = ["Jan","Feb","Mar","Apr","May","Jun",
                               "Jul","Aug","Sep","Oct","Nov","Dec"];
export const WEEKDAY_LABELS = ["M","T","W","T","F","S","S"];  // Monday-first

/** Monday-first month grid, padded to whole weeks. `null` = blank cell. */
monthGrid(year, month): (string | null)[][]
  lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7
  days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  → cells padded to a multiple of 7, chunked into weeks
```

**Anneal must make week-start configurable** — `Settings → Time` exposes home timezone, day
boundary, and week start (PRD §4). `WEEKDAY_LABELS` rotates accordingly; the grid maths takes
`weekStartsOn` as a parameter rather than hard-coding Monday.

Blank cells render as `····` at `text-foreground-faint/40 text-xs` — carried exactly.
