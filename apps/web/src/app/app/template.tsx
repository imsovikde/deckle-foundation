"use client";

import { motion, useReducedMotion } from "motion/react";
import { durations, springs } from "@anneal/design";

/**
 * The transition between bottom-bar destinations.
 *
 * A `template` — not a `layout` — because Next remounts a template on every
 * navigation and reuses a layout. The remount is the whole mechanism: it is what
 * gives the arriving screen a mount to animate from.
 *
 * ENTER ONLY, and deliberately. Holding the LEAVING tree across an App Router
 * navigation means freezing the router context and rendering a stale segment
 * against a router that has already moved on — a real source of hydration and
 * scroll-restoration bugs, bought here for the second half of a cross-fade
 * nobody would name. The screen arriving is the one being watched.
 *
 * `springs.overlay` is the spring the sheets and the search palette already use.
 * A destination arriving is the same kind of event as a surface arriving, so it
 * is not given a spring of its own.
 */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion() ?? false;

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? { duration: durations.none } : springs.overlay}
    >
      {children}
    </motion.div>
  );
}
