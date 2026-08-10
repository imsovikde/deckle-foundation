"use client";

import { motion, useReducedMotion } from "motion/react";
import { durations } from "@anneal/design";

/**
 * The loading state — `P2-C-07`.
 *
 * A soft blurred sunset-gradient sphere, centred, AND NOTHING ELSE. No spinner,
 * no skeleton rows, no "Loading…". It already matches this product's material
 * language, and a skeleton that guesses the shape of content it has not loaded
 * yet is a small lie told a hundred times a day.
 *
 * It breathes rather than spins, because a spinner measures nothing and this is
 * usually gone within a frame or two. Under reduced motion it simply sits there
 * — `durations.none`, never `{ duration: 0 }`, which the token check rejects.
 *
 * The gradient is `.orb-sunset`, generated from `@anneal/design`: a background
 * image cannot be a style prop under the CSP (`FE-01`).
 */
export function LoadingOrb({ label = "Loading" }: { label?: string }) {
  const reduce = useReducedMotion() ?? false;

  return (
    <div role="status" aria-live="polite" className="flex items-center justify-center py-10">
      <motion.span
        aria-hidden
        className="orb-sunset block size-16 rounded-full"
        initial={reduce ? false : { opacity: 0.55, scale: 0.94 }}
        animate={
          reduce
            ? { opacity: 0.8, scale: 1 }
            : { opacity: [0.55, 0.9, 0.55], scale: [0.94, 1.02, 0.94] }
        }
        transition={
          reduce
            ? { duration: durations.none }
            : { duration: durations.pulse * 2, repeat: Infinity, ease: "easeInOut" }
        }
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
