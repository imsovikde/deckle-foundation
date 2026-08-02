/**
 * Typography — CLAUDE.md rule 14, DRD `design.md`.
 *
 * EXTRACTED, NOT AUTHORED. Two families: Inter carries the interface, Fraunces
 * carries headings and the wordmark. The `var(--font-*)` heads are the handles
 * `next/font` writes at build time; the rest of each stack is the fallback the
 * shipped stylesheet declared.
 */

export const fontStacks = {
  sans: [
    "var(--font-inter)",
    "ui-sans-serif",
    "system-ui",
    "-apple-system",
    '"Segoe UI"',
    "Roboto",
    '"Helvetica Neue"',
    "Arial",
    "sans-serif",
  ],
  serif: ["var(--font-fraunces)", "ui-serif", "Georgia", "serif"],
} as const;

export type FontStackName = keyof typeof fontStacks;

/** Letter-spacing, in em. `eyebrow` is the uppercase section label. */
export const tracking = {
  tight: -0.01,
  normal: 0,
  eyebrow: 0.18,
} as const;
