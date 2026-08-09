"use client";

import { motion, useReducedMotion } from "motion/react";
import { durations, springs } from "@anneal/design";

/**
 * The transition between bottom-bar destinations.
 *
 * Rendered from a `template.tsx` — not a `layout.tsx` — because Next remounts a
 * template on every navigation and reuses a layout. The remount is the whole
 * mechanism: it is what gives the arriving screen a mount to animate from. It
 * costs nothing extra, because moving between two destinations already swaps
 * the page component.
 *
 * It lives here, in one component, because the destinations do not share one
 * route segment: Profile sits at `/profile`, a SIBLING of `/app`, so it needs
 * its own template file. Two template files, one behaviour — a transition that
 * differed depending on which destination you picked would be the same class of
 * inconsistency as a navigation bar that changes between screens.
 *
 * ENTER ONLY, and deliberately. Holding the LEAVING tree across an App Router
 * navigation means freezing the router context and rendering a stale segment
 * against a router that has already moved on — a real source of hydration and
 * scroll-restoration bugs, bought here for the second half of a cross-fade
 * nobody would name. The screen arriving is the one being watched.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * NO TRANSFORM HERE. NOT A STYLE CHOICE — A CORRECTNESS ONE.
 *
 * This used to animate `y: 8 -> 0`, and that one property broke every fixed
 * element on every screen.
 *
 * A transformed element becomes the CONTAINING BLOCK for its `position: fixed`
 * descendants: they stop resolving against the viewport and start resolving
 * against it. Every screen renders its fixed chrome INSIDE this wrapper — the
 * dock (`.bottom-bar`), the top chrome (`.chrome-corner-*`) and the ambient
 * background (`.sunset-aura`) — so all three were dragged along by the page
 * transition instead of staying pinned.
 *
 * Measured at 375 x 812 while the transform was live: the dock's bottom edge
 * sat at y=820, eight pixels BELOW the bottom of the screen; the aura's top at
 * y=8 instead of 0; the chrome at 16 instead of 8. On every navigation the
 * footer dropped off-screen and the header slid, and a full-viewport blurred
 * background jumping 8px reads as the whole page flashing.
 *
 * `will-change: transform`, which Motion sets while a transform animates, forms
 * the same containing block — so this cannot be fixed by animating to a
 * transform of zero. The transform has to not exist.
 *
 * Opacity is safe: it creates a stacking context, which is only about paint
 * ORDER, and never a containing block. The fixed chrome stays pinned to the
 * viewport and fades with the page, which is what it should have done.
 *
 * The movement in a section change is therefore carried by the CONTENT, where
 * it belongs and where it is already implemented — habit rows arrive on
 * `springs.rise` with a `staggers.row` cadence, cards on their own. Those live
 * inside the scrolling region and can translate freely, because nothing fixed
 * is beneath them.
 *
 * If a page-level slide is ever wanted back, the fixed chrome has to be hoisted
 * out of the page and into a layout FIRST. There is no CSS escape from a
 * containing block.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * `springs.overlay` is the spring the sheets and the search palette already use.
 * A destination arriving is the same kind of event as a surface arriving, so it
 * is not given a spring of its own.
 */
export default function PageTransition({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion() ?? false;

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduce ? { duration: durations.none } : springs.overlay}
    >
      {children}
    </motion.div>
  );
}
