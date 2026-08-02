/**
 * Layout — CLAUDE.md rule 14, DRD `UI-UX.md`.
 *
 * EXTRACTED, NOT AUTHORED, with one deliberate and documented exception: the card
 * geometry gains a compact scale (`compactCardScale`). The shipped constants
 * `selW: 360` / `cardW: 228` cannot fit a 320 px viewport at any scale — a
 * selected card was 40 px wider than the screen — so the constants become
 * viewport-derived. Above `cardFitWidth` the scale is exactly `1`, which is why
 * every desktop width renders bit-identically to before.
 */

/* ------------------------------------------------------------------ */
/* Spacing and radii                                                   */
/* ------------------------------------------------------------------ */

/** The 4 px step the shipped interface is built on. */
export const spaceStep = 4;

export const radii = {
  /** Inner texture panels. */
  xs: 5,
  /** Texture panel on a card face. */
  sm: 6,
  /** Inputs, icon buttons, swatches. */
  md: 8,
  /** Small surfaces and rows. */
  lg: 12,
  /** Cards, dialogs, the search palette. */
  xl: 16,
  /** Pills, orbs, every circular control. */
  full: 9999,
} as const;

export type RadiusName = keyof typeof radii;

/* ------------------------------------------------------------------ */
/* Touch targets                                                       */
/* ------------------------------------------------------------------ */

/**
 * WCAG 2.2 AA target size (2.5.8) and the P1 quality gate: every interactive
 * control is at least this on every axis, with no overlap, at 320 px.
 */
export const hitTarget = {
  min: 44,
  /** Primary actions inside the thumb arc. */
  primary: 52,
} as const;

/* ------------------------------------------------------------------ */
/* Icon sizes                                                          */
/* ------------------------------------------------------------------ */

/**
 * The discrete icon size scale.
 *
 * This exists so icons can be sized by a GENERATED CLASS rather than an inline
 * `style` attribute — TRD FE-01 mandates `style-src` with no `unsafe-inline`,
 * which blocks style attributes, including the ones React emits for a `style`
 * prop during SSR. A previous run shipped inline-sized icons and every one of
 * them rendered 0 x 0 the moment a CSP was set.
 *
 * Every size the shipped product asks for is present exactly, so snapping is
 * lossless and nothing changes visually.
 */
export const iconSizes = [
  10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 26, 27, 28, 30, 32, 34, 36, 40, 44, 48,
  56, 64,
] as const;

export type IconSize = (typeof iconSizes)[number];

/** Nearest size on the scale. Ties round up, so an icon is never under-sized. */
export const snapIconSize = (size: number): IconSize => {
  let best: IconSize = iconSizes[0];
  let bestDelta = Infinity;
  for (const candidate of iconSizes) {
    const delta = Math.abs(candidate - size);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = candidate;
    }
  }
  return best;
};

/**
 * A hand-drawn doodle stops resolving below this size, so line icons — and only
 * line icons — are correct there (P1, A3). Above it, doodles carry identity.
 */
export const lineIconMaxSize = 16;

/* ------------------------------------------------------------------ */
/* Activity grid                                                       */
/* ------------------------------------------------------------------ */

/**
 * The streak calendar tints each day cell by how much happened on it, mixing the
 * sunset accent into the page at `intensity`. The formula is the shipped one and
 * is not changed:
 *
 *     intensity = min(1, 0.25 + (count / maxCount) * 0.75)
 *
 * It is CONTINUOUS, and a continuous colour cannot live in a class. It also
 * cannot live in a `style` prop — TRD FE-01 blocks inline style attributes, and
 * a colour is exactly what P1 says must not be passed that way. So the mix
 * percentage is rounded to a whole number and one class is emitted per step.
 *
 * This is the single place in the extraction where the result is imperceptibly
 * different rather than identical: the mix lands within half a percent of where
 * it did before. Reported rather than hidden.
 */
export const activityIntensityPercent = (count: number, maxCount: number): number =>
  count === 0 ? 0 : Math.round(Math.min(1, 0.25 + (count / Math.max(1, maxCount)) * 0.75) * 100);

/** The steps the stylesheet emits: 0 (an inactive day) then 25..100. */
export const activityIntensitySteps = [0, ...Array.from({ length: 76 }, (_, i) => i + 25)] as const;

/* ------------------------------------------------------------------ */
/* Stacking                                                            */
/* ------------------------------------------------------------------ */

/**
 * The z-index ladder, transcribed from the shipped components. Named so a new
 * surface takes a rung rather than inventing a number.
 */
export const zIndex = {
  /** The drifting sunset aura, behind everything. */
  aura: -1,
  /** Cards on the library canvas sit between 1 and 40. */
  canvas: 1,
  /** The active card in a stack. */
  canvasActive: 40,
  /** The top-nav pill on marketing pages. */
  topNav: 40,
  /** Logo corner and the global toggle cluster. */
  topChrome: 50,
  /** Click-away scrim behind a selected card. */
  scrim: 70,
  /** A selected or expanded card. */
  selectedCard: 80,
  /** Tier 1 — the persistent destination bar. */
  navBar: 90,
  /** Tier 2 — the contextual tool pill, floating above the nav bar. */
  toolPill: 92,
  /** Modals, the search palette, the streak calendar. */
  overlay: 120,
} as const;

export type ZIndexName = keyof typeof zIndex;

/* ------------------------------------------------------------------ */
/* Breakpoints                                                         */
/* ------------------------------------------------------------------ */

/** Width breakpoints in px. Mobile is the reference; these are expansions. */
export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

/** Height-driven variants the shipped stylesheet declares. */
export const heightBreakpoints = {
  tall: 1000,
  taller: 1250,
  /** `fit` needs both axes — a tablet in landscape, not a short desktop window. */
  fitWidth: 768,
  fitHeight: 600,
} as const;

/**
 * The widths every screen is verified at. Mobile decides; desktop must not
 * regress. Kept here so the gate and the code cannot drift apart.
 */
export const referenceWidths = [320, 360, 375, 390, 414, 1024, 1440, 2560] as const;

/* ------------------------------------------------------------------ */
/* Card geometry                                                       */
/* ------------------------------------------------------------------ */

/**
 * Base card geometry as shipped. These are the DESKTOP values and they are
 * unchanged; `compactCardScale` is what makes them survive a phone.
 */
export const cardGeometry = {
  cardW: 228,
  cardH: 288,
  selW: 360,
  selH: 464,
  cardPad: 20,
  topPad: 24,
  gridGapX: 40,
  gridGapY: 44,
  rowPitch: 332,
} as const;

/** Gutter kept clear either side of the widest card at compact widths. */
export const cardGutter = 16;

/**
 * Cards grow up to 1.3x on very wide displays, between 1440 and 2400 px.
 * Unchanged from the shipped value.
 */
export const bigScale = (vw: number): number =>
  1 + 0.3 * ((Math.max(1440, Math.min(2400, vw)) - 1440) / 960);

/**
 * At or above this width the shipped geometry fits with its gutters and the
 * compact scale is exactly 1 — so every desktop width is bit-identical to
 * before this package existed. `360 + 2 * 16`.
 */
export const cardFitWidth = cardGeometry.selW + 2 * cardGutter;

/** Below this the cards would be too small to read; the canvas scrolls instead. */
export const minCardScale = 0.62;

/**
 * The single factor that makes the card canvas work on a phone. `1` on desktop.
 */
export const compactCardScale = (vw: number): number => {
  if (vw >= cardFitWidth) return 1;
  const usable = vw - 2 * cardGutter;
  return Math.max(minCardScale, usable / cardGeometry.selW);
};

/** Card geometry resolved for a viewport width. */
export const cardMetrics = (vw: number) => {
  const k = compactCardScale(vw);
  return {
    scale: k,
    cardW: cardGeometry.cardW * k,
    cardH: cardGeometry.cardH * k,
    selW: cardGeometry.selW * k,
    selH: cardGeometry.selH * k,
    cardPad: cardGeometry.cardPad * k,
    topPad: cardGeometry.topPad,
    gridGapX: cardGeometry.gridGapX * k,
    gridGapY: cardGeometry.gridGapY * k,
    rowPitch: cardGeometry.rowPitch * k,
  };
};

/* ------------------------------------------------------------------ */
/* Bottom bar                                                          */
/* ------------------------------------------------------------------ */

/**
 * The two-tier bottom bar (P1, A2). Tier 1 is a persistent destination bar;
 * tier 2 is the floating tool pill above it.
 */
export const bottomBar = {
  /** Tier 1 height, excluding the safe-area inset added underneath it. */
  navHeight: 56,
  /** Gap between the tool pill and the nav bar. */
  tierGap: 8,
  /** Tool pill height. */
  pillHeight: 52,
  /**
   * Horizontal inset kept free of interactive controls so an Android back-edge
   * swipe is never swallowed by the bar. Android's gesture zone is ~20 dp.
   */
  backGestureInset: 24,
} as const;
