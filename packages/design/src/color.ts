/**
 * Colour — CLAUDE.md rule 14, DRD `design.md` §3.
 *
 * EXTRACTED, NOT AUTHORED. Every value below was transcribed from the stylesheet
 * the application already shipped (`apps/web/src/app/globals.css`, `:root` and
 * `.dark`) and from the component literals that accompanied it. The transcription
 * is exact: `pnpm check:design-tokens` re-emits the stylesheet and byte-compares,
 * so a value edited here changes the running product and nothing else can.
 *
 * Where `docs/design-system/design.md` and the shipped stylesheet disagree, the
 * SHIPPED value wins (P1, A1) — discrepancies are reported, never reconciled here.
 */

/** A token that resolves to a different value per theme. */
export type ThemedColorToken =
  | "background"
  | "surface"
  | "surface-raised"
  | "border"
  | "border-strong"
  | "foreground"
  | "foreground-weak"
  | "foreground-faint"
  | "sunset-orange"
  | "sunset-amber"
  | "sunset-pink"
  | "sunset-blush"
  | "sunset-lilac";

export type ThemeColors = Record<ThemedColorToken, string>;

/** `:root` in the shipped stylesheet. */
export const lightColors: ThemeColors = {
  background: "#f7f6f2",
  surface: "#fff",
  "surface-raised": "#fbfaf7",
  border: "#e8e4da",
  "border-strong": "#d9d4c7",
  foreground: "#1a1a18",
  "foreground-weak": "#6b6863",
  "foreground-faint": "#9c978c",
  "sunset-orange": "#f07216",
  "sunset-amber": "#ffb26b",
  "sunset-pink": "#ff5e8a",
  "sunset-blush": "#f9c3d2",
  "sunset-lilac": "#d6c5db",
};

/** `.dark` in the shipped stylesheet. */
export const darkColors: ThemeColors = {
  background: "#0b0b0c",
  surface: "#141416",
  "surface-raised": "#1b1b1e",
  border: "#26262b",
  "border-strong": "#34343b",
  foreground: "#ededf0",
  "foreground-weak": "#a1a1aa",
  "foreground-faint": "#6b6b73",
  "sunset-orange": "#d4650f",
  "sunset-amber": "#e0975a",
  "sunset-pink": "#d94f76",
  "sunset-blush": "#c994a6",
  "sunset-lilac": "#a898b3",
};

/**
 * Theme-independent values. `shadow-tint` is `0 0 0` in both themes in the
 * shipped stylesheet; it is kept as a single token rather than duplicated.
 */
export const staticColors = {
  "shadow-tint": "0 0 0",
  /** Texture ink used before a card has a colour of its own. */
  "ink-untinted": "#8a8578",
  /** Destructive affordance tint — `HoldToDelete`, failed data actions. */
  danger: "#c0442e",
} as const;

/**
 * The provisional card-stack mark. Three warm card faces, back to front.
 * Anneal has no real mark yet (P1, A5): these are the shipped values kept
 * verbatim so replacing the mark stays a file swap, not a re-derivation.
 */
export const markColors = {
  "mark-card-back": "#A2571A",
  "mark-card-mid": "#B96A1F",
  "mark-card-front": "#CE7C26",
} as const;

/** Streak calendar book spines, back to front. */
export const bookColors = {
  "book-fill-1": "#fff",
  "book-fill-2": "#efe5cf",
  "book-fill-3": "#e7d9be",
} as const;

/**
 * Card palette — eighteen hand-picked pairings. `border` is the foreground at
 * 28% alpha, derived rather than stored so the relationship cannot drift.
 *
 * The first TEN are the shipped set and are not to be touched — they are the
 * adopted foundation (CLAUDE.md, "The foundation"), and a card already coloured
 * `plum` must stay `plum` forever.
 *
 * The last EIGHT were added because ten ran out. With one colour per folder a
 * real library collides almost immediately: at ten swatches the chance that two
 * of six folders share a colour is already better than four in five, and a
 * colour that does not distinguish is decoration rather than an index. Eight
 * more roughly halves that.
 *
 * They extend the existing idiom rather than opening a new one — the same
 * chalky, slightly-desaturated, printed-paper family, filling the gaps the
 * shipped ten left: a cool blue between `cobalt` and `teal`, an olive between
 * `leaf` and `mustard`, a deep wine to sit opposite `brick`, and neutrals warm
 * and cool either side of `ink`. Every pairing clears 4.5:1 (WCAG 1.4.3),
 * which is what `check:design-tokens` asserts.
 */
export type PaletteSwatch = {
  slug: string;
  name: string;
  bg: string;
  fg: string;
};

export const paletteSwatches: readonly PaletteSwatch[] = [
  { slug: "burnt-orange", name: "tangerine", bg: "#E67728", fg: "#331803" },
  { slug: "cream", name: "tan", bg: "#B4996A", fg: "#2B2115" },
  { slug: "cobalt", name: "cornflower", bg: "#7887DC", fg: "#FDF6EC" },
  { slug: "leaf", name: "sage", bg: "#C7D9C1", fg: "#22301F" },
  { slug: "ink", name: "putty", bg: "#C9C9C1", fg: "#242420" },
  { slug: "brick", name: "signal red", bg: "#D7241D", fg: "#FDF6EC" },
  { slug: "mustard", name: "lemon", bg: "#EDE489", fg: "#2E2A12" },
  { slug: "rose", name: "punch pink", bg: "#E39BAA", fg: "#331219" },
  { slug: "teal", name: "mint", bg: "#9ECEBB", fg: "#13291F" },
  { slug: "plum", name: "lilac", bg: "#BCA8DC", fg: "#241539" },

  /* — added 2026-08-10, see the note above — */
  { slug: "sky", name: "powder", bg: "#A8CBE0", fg: "#12262F" },
  { slug: "moss", name: "olive", bg: "#A9B478", fg: "#20260E" },
  { slug: "peach", name: "apricot", bg: "#F0B27F", fg: "#3A1E08" },
  { slug: "denim", name: "indigo", bg: "#5B6BA8", fg: "#F4F6FC" },
  { slug: "wine", name: "mulberry", bg: "#8E4A63", fg: "#FBEEF3" },
  { slug: "slate", name: "storm", bg: "#93A0AE", fg: "#10161C" },
  { slug: "sand", name: "oat", bg: "#E4D5B7", fg: "#322816" },
  { slug: "fern", name: "pine", bg: "#4F7A63", fg: "#F1F8F4" },
];

/** Alpha applied to a swatch foreground to get its border. */
export const swatchBorderAlpha = 0.28;

const toRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
};

const toHex = (n: number) => Math.round(n).toString(16).padStart(2, "0");

/**
 * Blend two hex colours 50/50 — how a card's texture ink is derived from its
 * background and foreground. Lives here so the stylesheet emitter and the app
 * compute the same ink; two implementations would be a parity defect.
 */
export const mixHex = (a: string, b: string): string => {
  const [r1, g1, b1] = toRgb(a);
  const [r2, g2, b2] = toRgb(b);
  return `#${toHex(r2 + (r1 - r2) * 0.5)}${toHex(g2 + (g1 - g2) * 0.5)}${toHex(b2 + (b1 - b2) * 0.5)}`;
};

/** The texture ink for a swatch — its background and foreground, halfway. */
export const swatchInk = (s: PaletteSwatch): string => mixHex(s.bg, s.fg);

/** Alpha applied to the untinted ink for an unselected texture swatch border. */
export const untintedBorderAlpha = 0.35;

/**
 * Browser theme-colour meta values. These sit in the document head, before any
 * stylesheet resolves, so they are literals rather than `var()` references.
 */
export const themeColorMeta = {
  light: lightColors.background,
  dark: darkColors.background,
} as const;
