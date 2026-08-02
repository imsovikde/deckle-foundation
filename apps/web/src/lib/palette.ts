/** Card colour palette + hashing helpers, ported from bundle modules 60595 / 64201 / 95296. */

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

const toHex = (n: number) => Math.round(n).toString(16).padStart(2, "0");

/** Blend two hex colours 50/50 — used to derive the texture ink from bg + fg. */
export const mixHex = (a: string, b: string) => {
  const [r1, g1, b1] = toRgb(a);
  const [r2, g2, b2] = toRgb(b);
  return `#${toHex(r2 + (r1 - r2) * 0.5)}${toHex(g2 + (g1 - g2) * 0.5)}${toHex(b2 + (b1 - b2) * 0.5)}`;
};

const alpha = (hex: string, a: number) => {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

const swatch = (slug: string, name: string, bg: string, fg: string): Swatch => ({
  slug,
  name,
  bg,
  fg,
  border: alpha(fg, 0.28),
});

export const PALETTE: Swatch[] = [
  swatch("burnt-orange", "tangerine", "#E67728", "#331803"),
  swatch("cream", "tan", "#B4996A", "#2B2115"),
  swatch("cobalt", "cornflower", "#7887DC", "#FDF6EC"),
  swatch("leaf", "sage", "#C7D9C1", "#22301F"),
  swatch("ink", "putty", "#C9C9C1", "#242420"),
  swatch("brick", "signal red", "#D7241D", "#FDF6EC"),
  swatch("mustard", "lemon", "#EDE489", "#2E2A12"),
  swatch("rose", "punch pink", "#E39BAA", "#331219"),
  swatch("teal", "mint", "#9ECEBB", "#13291F"),
  swatch("plum", "lilac", "#BCA8DC", "#241539"),
];

export const COLOR_SLUGS = PALETTE.map((s) => s.slug);

export const TEXTURE_SLUGS = [
  "waveform-bars",
  "grid-blocks",
  "noise-lines",
  "fluid-grid",
  "halftone-dots",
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
