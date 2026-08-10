/**
 * `emit-css` — generates the web token stylesheet from the token modules.
 *
 * PURE: it returns strings and touches nothing. `emit/write.mjs` does the I/O,
 * which is what lets this package keep its zero-platform-import guarantee while
 * still owning the generated artefact.
 *
 * What it emits, and why each part exists:
 *
 *   - The theme custom properties, light and dark. These are what `globals.css`
 *     already declared; they move here so a colour lives in exactly one place.
 *   - Colour UTILITY CLASSES. TRD FE-01 requires `style-src` with no
 *     `unsafe-inline`, which blocks inline `style` attributes — including the
 *     ones React emits for a `style` prop during SSR. Every colour that was
 *     passed as a style prop becomes a class here.
 *   - Icon size classes and the doodle mask classes, for the same reason. The
 *     doodle primitive set `mask-image` inline; under a real CSP every icon in
 *     the product rendered 0 x 0.
 *
 * Component CSS — `.stamp-edge`, `.beam-sunset`, `.sunset-aura`, the keyframes —
 * deliberately stays in `globals.css`. It is not a token and does not belong in
 * a token package (P1, A1).
 */

import {
  bookColors,
  darkColors,
  lightColors,
  markColors,
  paletteSwatches,
  staticColors,
  swatchBorderAlpha,
  swatchInk,
  untintedBorderAlpha,
  type ThemedColorToken,
} from "../color.js";
import { cssDurations } from "../motion.js";
import { activityIntensitySteps, iconSizes, radii, zIndex } from "../layout.js";

const BANNER = `/* ------------------------------------------------------------------------- *
 * GENERATED FILE — DO NOT EDIT.
 *
 * Written by @anneal/design (packages/design/src/emit/css.ts).
 * Edit the token modules in packages/design/src, then run:
 *
 *     pnpm design:emit
 *
 * \`pnpm verify\` re-emits this file and fails on any difference, so a hand edit
 * here is a build failure, not a silent divergence (CLAUDE.md rule 14).
 * ------------------------------------------------------------------------- */`;

/** `#rrggbb` -> `r, g, b`. Accepts the 3- and 6-digit forms the tokens use. */
const channels = (hex: string): [number, number, number] => {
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

/**
 * Must match `alpha()` in the card palette exactly — the swatch border is the
 * swatch foreground at 28%, and the two must not drift.
 */
const rgba = (hex: string, a: number): string => {
  const [r, g, b] = channels(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

const block = (selector: string, decls: string[]): string =>
  `${selector} {\n${decls.map((d) => `  ${d}`).join("\n")}\n}`;

const themeVars = (colors: Record<string, string>): string[] =>
  Object.entries(colors).map(([name, value]) => `--${name}: ${value};`);

/**
 * The tokens that get colour utility classes. Only themed tokens plus the two
 * static ones that components actually reach for.
 */
const UTILITY_TOKENS: readonly string[] = [
  ...(Object.keys(lightColors) as ThemedColorToken[]),
  "danger",
  "ink-untinted",
];

const colorUtilities = (): string =>
  UTILITY_TOKENS.flatMap((token) => [
    block(`.bg-token-${token}`, [`background-color: var(--${token});`]),
    block(`.text-token-${token}`, [`color: var(--${token});`]),
    block(`.border-token-${token}`, [`border-color: var(--${token});`]),
    block(`.fill-token-${token}`, [`fill: var(--${token});`]),
    block(`.stroke-token-${token}`, [`stroke: var(--${token});`]),
  ]).join("\n\n");

/**
 * Card swatches. Each swatch publishes three custom properties; the consumer
 * classes below read them. This is what replaces the per-card inline
 * `backgroundColor` / `color` / `borderColor` style props on the canvas.
 */
const swatchClasses = (): string => {
  const defs = paletteSwatches.map((s) =>
    block(`.swatch-${s.slug}`, [
      `--sw-bg: ${s.bg};`,
      `--sw-fg: ${s.fg};`,
      `--sw-border: ${rgba(s.fg, swatchBorderAlpha)};`,
      `--sw-ink: ${swatchInk(s)};`,
    ]),
  );
  // The look a card has before it is given a colour of its own.
  defs.push(
    block(".swatch-untinted", [
      `--sw-ink: ${staticColors["ink-untinted"]};`,
      `--sw-border: ${rgba(staticColors["ink-untinted"], untintedBorderAlpha)};`,
    ]),
  );

  /*
   * THE SAME TEN COLOURS, RE-SEATED FOR THE DARK THEME.
   *
   * The swatch backgrounds above are light-theme SURFACES — tangerine #E67728,
   * lemon #EDE489 — and they were being painted at full strength on a #0b0b0c
   * page, with their dark ink still on top. Ten luminous blocks on near-black:
   * the cards fought the page for attention, and the text on them was the least
   * legible thing on screen. That is the "colours are heavy / the detail is not
   * clearly visible in dark mode" report, and it is not a taste question — it is
   * a light-theme value used unchanged where it does not belong.
   *
   * Dark mode INVERTS the relationship rather than dimming it. The hue moves
   * from the fill to the ink: the card becomes the page's own surface carrying a
   * trace of the hue, and the hue itself — lifted toward white — becomes the
   * text. Identity survives (a plum habit still reads plum), contrast stops
   * being an accident.
   *
   * Derived, not authored: every value below is `color-mix` on the ONE hex the
   * palette already defines, so the two themes cannot drift and no eleventh
   * colour is invented (CLAUDE.md rule 14). Measured on the extremes —
   * tangerine 6.6:1, lemon 10.6:1 — both clear WCAG AA for body text.
   */
  const surface = darkColors.surface;
  defs.push(
    ...paletteSwatches.map((s) =>
      block(`.dark .swatch-${s.slug}`, [
        `--sw-bg: color-mix(in srgb, ${s.bg} 14%, ${surface});`,
        `--sw-fg: color-mix(in srgb, ${s.bg} 78%, #ffffff);`,
        `--sw-border: color-mix(in srgb, ${s.bg} 30%, transparent);`,
        `--sw-ink: color-mix(in srgb, ${s.bg} 52%, ${surface});`,
      ]),
    ),
  );
  const consumers = [
    block(".swatch-surface", [
      "background-color: var(--sw-bg);",
      "border-color: var(--sw-border);",
    ]),
    block(".swatch-fill", ["background-color: var(--sw-bg);"]),
    block(".swatch-ink", ["color: var(--sw-fg);"]),
    block(".swatch-border", ["border-color: var(--sw-border);"]),
    block(".swatch-invert", ["background-color: var(--sw-fg);", "color: var(--sw-bg);"]),
    // A texture preview tile: hairline when unselected, inked when chosen.
    block(".texture-swatch", ["border: 1px solid var(--sw-border);"]),
    block(".texture-swatch-active", ["border: 2px solid var(--sw-ink);"]),
    // A chosen colour swatch carries a ring in its own foreground.
    block(".swatch-ring", ["box-shadow: 0 0 0 2px var(--sw-fg);"]),
    // The hold-to-delete hint chip.
    block(".hold-hint", [
      "background-color: color-mix(in srgb, var(--foreground) 6%, transparent);",
    ]),
  ];
  return [...defs, ...consumers].join("\n\n");
};

/**
 * The streak calendar's day cells. One class per whole-percent intensity step —
 * see `activityIntensityPercent` for why this is a ladder and not a style prop.
 */
const activityGridClasses = (): string =>
  [
    block(".day-cell-empty", ["background-color: transparent;"]),
    ...activityIntensitySteps.map((step) =>
      block(
        `.day-cell-${step}`,
        step === 0
          ? ["background-color: var(--border);"]
          : [`background-color: color-mix(in srgb, var(--sunset-orange) ${step}%, transparent);`],
      ),
    ),
    block(".day-cell-today", ["outline: 1px solid var(--foreground-weak);"]),
  ].join("\n\n");

const iconSizeClasses = (): string =>
  iconSizes
    .map((size) =>
      block(`.icon-${size}`, [`width: ${size}px;`, `height: ${size}px;`, `font-size: ${size}px;`]),
    )
    .join("\n\n");

const DOODLE_BASE = block(".doodle", [
  "display: inline-block;",
  "flex-shrink: 0;",
  "vertical-align: middle;",
  "background-color: currentColor;",
  "-webkit-mask-image: var(--doodle-src);",
  "mask-image: var(--doodle-src);",
  "-webkit-mask-repeat: no-repeat;",
  "mask-repeat: no-repeat;",
  "-webkit-mask-size: contain;",
  "mask-size: contain;",
  "-webkit-mask-position: center;",
  "mask-position: center;",
]);

/**
 * One class per doodle asset. The slug list is passed in by the writer, which
 * reads the actual asset directory — so the stylesheet cannot claim a doodle
 * that is not on disk, and cannot miss one that is.
 */
const doodleClasses = (slugs: readonly string[]): string =>
  [
    DOODLE_BASE,
    ...[...slugs]
      .slice()
      .sort()
      .map((slug) => block(`.dd-${slug}`, [`--doodle-src: url("/doodles/${slug}.svg");`])),
  ].join("\n\n");

/**
 * Generated replacements for the remaining non-colour style props that carried
 * a token value. Each one existed as an inline style before this package.
 */
const structuralUtilities = (): string =>
  [
    block(".texture-canvas", ["display: block;", "width: 100%;", "height: 100%;"]),
    // Chart bar fills. The statistics surfaces set these per bar; a style prop
    // carrying a colour is exactly what FE-01 blocks.
    block(".bar-sunset", [
      "background-image: linear-gradient(180deg, var(--sunset-amber), var(--sunset-orange));",
    ]),
    block(".bar-sunset-x", [
      "background-image: linear-gradient(90deg, var(--sunset-amber), var(--sunset-orange));",
    ]),
    // Art panels — fixed ratios, not measured ones.
    block(".aspect-card-art", ["aspect-ratio: 312 / 192;"]),
    block(".aspect-deck-banner", ["aspect-ratio: 312 / 96;"]),
    // Canvas card depth states. Finite set, so classes rather than a style prop.
    block(".card-dimmed", ["opacity: 0.35;"]),
    block(".card-buried", ["opacity: 0;"]),
    block(".z-selected-card", [`z-index: ${zIndex.selectedCard};`]),
    block(".z-scrim", [`z-index: ${zIndex.scrim};`]),
    block(".z-nav-bar", [`z-index: ${zIndex.navBar};`]),
    block(".z-tool-pill", [`z-index: ${zIndex.toolPill};`]),
    block(".z-top-chrome", [`z-index: ${zIndex.topChrome};`]),
    block(".z-overlay", [`z-index: ${zIndex.overlay};`]),
    block(".rounded-card", [`border-radius: ${radii.xl}px;`]),
    block(".transition-token-colors", [
      "transition-property: color, background-color, border-color;",
      `transition-duration: ${cssDurations.colors}ms;`,
    ]),
    block(".transition-token-surface", [
      "transition-property: background-color, border-color;",
      `transition-duration: ${cssDurations.surface}ms;`,
    ]),
    // `<input type="range">` paints its own track and thumb from `accent-color`.
    // A native control is the right control here — keyboard, screen reader and
    // pointer all work without a line of code — but its tint still has to come
    // from a token rather than the browser's default blue.
    block(".accent-sunset", ["accent-color: var(--sunset-orange);"]),

    /*
     * A FIELD THAT LETS ITS CONTAINER CARRY THE FOCUS RING.
     *
     * The global `:focus-visible` rule is deliberately unlayered so it outranks
     * Tailwind's `outline-none` — which is right, and which meant the search
     * field drew its own rounded rectangle INSIDE the panel that already had a
     * border. Two borders, two centimetres apart, and the field autofocuses, so
     * it was there every single time the palette opened.
     *
     * The fix is not to delete the indicator. `.field-shell` takes it on
     * `:focus-within` instead, drawn INSET so it cannot bleed onto a sibling —
     * the same discipline every other text field in the product follows. The
     * ring still fully encloses the focused control, so 2.4.11 is met on the
     * container rather than on the input, and only ONE border is ever drawn.
     *
     * `.field-bare` is only ever valid INSIDE a `.field-shell`. Used alone it
     * removes a focus indicator and nothing replaces it.
     */
    block(".field-bare:focus-visible", ["outline: none;"]),
    block(".field-shell:focus-within", [
      "outline: 2px solid var(--foreground);",
      "outline-offset: -2px;",
    ]),

    /*
     * THE CHART SERIES PALETTE — `data-visualization.md` §3.1, `P2-S-42`.
     *
     * `@shadcn/chart` cannot be installed unmodified: its `ChartStyle` helper
     * injects per-chart custom properties through `dangerouslySetInnerHTML`,
     * which `FE-03` bans outright and which the CSP would block anyway
     * (`FE-01`, no `unsafe-inline` in `style-src`). The route the DRD sets out
     * is to declare the series palette ONCE, statically, and reference the
     * variables on the mark — which is what these are.
     *
     * They are aliases onto colours that already exist, not new values: rule 14
     * forbids authoring a colour here, and a chart series is not a new part of
     * the identity. Six because that is where the shipped sunset ramp plus one
     * neutral runs out; a seventh series should re-use, not invent.
     */
    block(":root", [
      "--chart-1: var(--sunset-orange);",
      "--chart-2: var(--sunset-amber);",
      "--chart-3: var(--sunset-pink);",
      "--chart-4: var(--sunset-lilac);",
      "--chart-5: var(--sunset-blush);",
      "--chart-6: var(--foreground-weak);",
      "--chart-grid: var(--border);",
      "--chart-axis: var(--foreground-faint);",
    ]),
    // Legend swatches. A class rather than a style prop, because FE-01 blocks
    // inline style attributes and a legend dot is pure colour.
    ...[1, 2, 3, 4, 5, 6].map((n) =>
      block(`.chart-swatch-${n}`, [`background-color: var(--chart-${n});`]),
    ),

    /*
     * The loading orb (`P2-C-07`) — a soft blurred sunset sphere.
     *
     * A radial gradient plus a blur, which cannot be a style prop under FE-01.
     * The colours are the shipped sunset tokens; nothing new is authored here.
     */
    block(".orb-sunset", [
      "background-image: radial-gradient(circle at 34% 30%, var(--sunset-amber), var(--sunset-orange) 55%, var(--sunset-pink) 100%);",
      "filter: blur(6px);",
    ]),
  ].join("\n\n");

const section = (title: string, body: string): string =>
  `/* ---------------------------------------------------------------- */\n/* ${title.padEnd(64)} */\n/* ---------------------------------------------------------------- */\n\n${body}`;

/** The full token stylesheet. */
export function emitTokensCss(): string {
  return [
    BANNER,
    section(
      "Theme custom properties",
      [
        block(":root", [
          ...themeVars(lightColors),
          ...themeVars(staticColors),
          ...themeVars(markColors),
          ...themeVars(bookColors),
        ]),
        block(".dark", themeVars(darkColors)),
      ].join("\n\n"),
    ),
    section("Colour utilities (TRD FE-01 — no inline style attributes)", colorUtilities()),
    section("Card swatches", swatchClasses()),
    section("Structural utilities", structuralUtilities()),
    section("Activity grid intensity", activityGridClasses()),
    section("Icon sizes", iconSizeClasses()),
  ].join("\n\n");
}

/**
 * The doodle stylesheet, emitted separately because it is 450-odd asset URLs
 * rather than design values, and mixing them makes the token file unreadable.
 */
export function emitDoodlesCss(slugs: readonly string[]): string {
  return [BANNER, section(`Doodle masks (${slugs.length} assets)`, doodleClasses(slugs))].join(
    "\n\n",
  );
}
