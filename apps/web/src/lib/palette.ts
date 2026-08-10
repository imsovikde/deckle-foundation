/**
 * Card colour hashing helpers.
 *
 * The palette itself lives in `@anneal/design` (CLAUDE.md rule 14) — one array
 * of swatches generates the `.swatch-*` CSS classes and the React Native
 * target, so a colour cannot be written twice. Nothing here may assume how many
 * there are; the count grew from ten to eighteen on 2026-08-10.
 */

import { mixHex, paletteSwatches, swatchBorderAlpha } from "@anneal/design";

export type Swatch = {
  slug: string;
  name: string;
  bg: string;
  fg: string;
  border: string;
};

const toRgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

/**
 * Re-exported so components keep one import for palette concerns. The
 * implementation lives in @anneal/design because the stylesheet emitter needs
 * the same blend to derive each swatch's `--sw-ink`.
 */
export { mixHex };

const alpha = (hex: string, a: number) => {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

/**
 * The border is the foreground at 28%, derived rather than stored — the CSS
 * emitter derives `--sw-border` the same way from the same constant, so the two
 * cannot drift.
 */
export const PALETTE: Swatch[] = paletteSwatches.map((s) => ({
  slug: s.slug,
  name: s.name,
  bg: s.bg,
  fg: s.fg,
  border: alpha(s.fg, swatchBorderAlpha),
}));

export const COLOR_SLUGS = PALETTE.map((s) => s.slug);

/**
 * `P2-C-09`. INDEX ORDER MATCHES `TEXTURES` in `lib/textures.ts` and the two
 * must never drift — `resolveTextureIndex` maps a slug to a position in that
 * array, so a slug inserted in the middle silently re-textures every existing
 * card. Append only.
 */
export const TEXTURE_SLUGS = [
  "waveform-bars",
  "grid-blocks",
  "noise-lines",
  "fluid-grid",
  "halftone-dots",
  "concentric-rings",
  "hatch-weave",
  "stipple-drift",
  "contour-bands",
] as const;

export type TextureSlug = (typeof TEXTURE_SLUGS)[number];

/** FNV-1a — the seed source for per-item deterministic looks. */
export const fnv1a = (input: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

const bySlug = new Map(PALETTE.map((s) => [s.slug, s]));

export const findSwatch = (slug?: string | null) => (slug ? (bySlug.get(slug) ?? null) : null);

export const findTextureIndex = (slug?: string | null) => {
  if (!slug) return null;
  const i = (TEXTURE_SLUGS as readonly string[]).indexOf(slug);
  return i === -1 ? null : i;
};

/** Explicit colour wins; otherwise derive a stable one from the id. */
export const resolveSwatch = (id: string, slug?: string | null): Swatch =>
  // `% PALETTE.length` against a non-empty, fixed-size array is always in bounds.
  findSwatch(slug) ?? PALETTE[fnv1a(id) % PALETTE.length]!;

/** Explicit texture wins; otherwise derive a stable one from the id. */
export const resolveTextureIndex = (id: string, slug?: string | null): number =>
  findTextureIndex(slug) ?? Math.floor(fnv1a(id) / PALETTE.length) % TEXTURE_SLUGS.length;

/**
 * The generated class that publishes this swatch's `--sw-bg` / `--sw-fg` /
 * `--sw-border`. Pair it with a consumer class — `swatch-surface`, `swatch-fill`,
 * `swatch-ink`, `swatch-border` or `swatch-invert`.
 *
 * This is what replaces passing a swatch colour through a `style` prop, which
 * TRD FE-01 blocks (`style-src` with no `unsafe-inline`).
 */
export const swatchClass = (id: string, slug?: string | null): string =>
  `swatch-${resolveSwatch(id, slug).slug}`;
