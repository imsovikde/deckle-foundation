/**
 * `@anneal/design` — the single source of truth for every Anneal design value
 * (CLAUDE.md rule 14).
 *
 * Zero platform imports: no React, no React Native, no DOM types, no Node
 * built-ins. Web CSS is GENERATED from this module and `pnpm verify` fails on
 * drift; the Expo target consumes the same values through `emit-native`.
 *
 * These values are EXTRACTED from the application that already ships them, not
 * authored ahead of it. Changing one here changes the product — that is change
 * control (`design.md` §16), not taste.
 */

export * from "./color.js";
export * from "./motion.js";
export * from "./layout.js";
export * from "./typography.js";
