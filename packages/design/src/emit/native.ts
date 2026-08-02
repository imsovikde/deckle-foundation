/**
 * `emit-native` — generates the React Native / NativeWind target.
 *
 * PURE: returns a string; `emit/write.mjs` does the I/O.
 *
 * This is the Android door, and CLAUDE.md rule 13 says it is built now rather
 * than at S18. A value written twice — once per platform — is a parity defect,
 * so the Expo app consumes THIS, generated from the same tokens the web CSS is
 * generated from, and neither platform gets to hand-edit its own copy.
 *
 * The one real translation is springs. Reanimated has no `visualDuration` /
 * `bounce` pair, so the perceptual springs are converted to its
 * `duration` + `dampingRatio` form:
 *
 *     duration     = visualDuration * 1000   (s -> ms)
 *     dampingRatio = 1 - bounce
 *
 * which is the mapping Motion itself uses. Physical springs pass through
 * unchanged — `stiffness` and `damping` mean the same thing in both engines.
 */

import {
  bookColors,
  darkColors,
  lightColors,
  markColors,
  paletteSwatches,
  staticColors,
  swatchBorderAlpha,
} from "../color.js";
import { durations, springs, pressScale, staggers } from "../motion.js";
import {
  breakpoints,
  bottomBar,
  cardGeometry,
  cardGutter,
  hitTarget,
  iconSizes,
  lineIconMaxSize,
  minCardScale,
  radii,
  spaceStep,
  zIndex,
} from "../layout.js";
import { fontStacks, tracking } from "../typography.js";

const BANNER = `/* ------------------------------------------------------------------------- *
 * GENERATED FILE — DO NOT EDIT.
 *
 * Written by @anneal/design (packages/design/src/emit/native.ts).
 * Edit the token modules in packages/design/src, then run:
 *
 *     pnpm design:emit
 *
 * The React Native / NativeWind target. Same values as the web stylesheet, from
 * the same source — CLAUDE.md rule 13 and rule 14.
 * ------------------------------------------------------------------------- */`;

const json = (value: unknown): string => JSON.stringify(value, null, 2);

/** Reanimated spring config for each named spring. */
const nativeSprings = (): Record<string, Record<string, number>> => {
  const out: Record<string, Record<string, number>> = {};
  for (const [name, spring] of Object.entries(springs)) {
    out[name] =
      "stiffness" in spring
        ? { stiffness: spring.stiffness, damping: spring.damping }
        : {
            duration: Math.round(spring.visualDuration * 1000),
            dampingRatio: Number((1 - spring.bounce).toFixed(4)),
          };
  }
  return out;
};

/** Durations in ms — React Native counts animations in milliseconds. */
const nativeDurations = (): Record<string, number> =>
  Object.fromEntries(Object.entries(durations).map(([k, v]) => [k, Math.round(v * 1000)]));

const nativeSwatches = () =>
  paletteSwatches.map((s) => ({
    slug: s.slug,
    name: s.name,
    bg: s.bg,
    fg: s.fg,
    borderAlpha: swatchBorderAlpha,
  }));

export function emitNativeTokens(): string {
  return `${BANNER}

export const colors = {
  light: ${json({ ...lightColors, ...staticColors, ...markColors, ...bookColors })},
  dark: ${json({ ...darkColors, ...staticColors, ...markColors, ...bookColors })},
} as const;

export const paletteSwatches = ${json(nativeSwatches())} as const;

/** Reanimated \`withSpring\` configs. See the module header for the conversion. */
export const springs = ${json(nativeSprings())} as const;

/** Milliseconds. */
export const durations = ${json(nativeDurations())} as const;

export const staggers = ${json(staggers)} as const;

export const pressScale = ${json(pressScale)} as const;

export const spaceStep = ${spaceStep};

export const radii = ${json(radii)} as const;

export const hitTarget = ${json(hitTarget)} as const;

export const iconSizes = ${json(iconSizes)} as const;

export const lineIconMaxSize = ${lineIconMaxSize};

export const zIndex = ${json(zIndex)} as const;

export const breakpoints = ${json(breakpoints)} as const;

export const cardGeometry = ${json(cardGeometry)} as const;

export const cardGutter = ${cardGutter};

export const minCardScale = ${minCardScale};

export const bottomBar = ${json(bottomBar)} as const;

export const fontStacks = ${json(fontStacks)} as const;

export const tracking = ${json(tracking)} as const;
`;
}
