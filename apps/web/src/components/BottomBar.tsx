"use client";

import Link from "next/link";
import type { Route } from "next";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { durations, pressScale, springs } from "@anneal/design";
import { Doodle } from "./primitives";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";

/**
 * The two-tier bottom bar. The product owner's decision, 2026-08-02: do not put
 * everything into one bar.
 *
 *   TIER 1  A persistent bar of DESTINATIONS. Present on every application
 *           screen, identical between them, so the application's shape is always
 *           legible and never has to be rediscovered.
 *   TIER 2  A floating pill of the CURRENT SCREEN'S TOOLS — layout modes on the
 *           library, deck tools on a deck, ratings inside a review. It changes
 *           per screen and is absent where a screen has no tools.
 *
 * Global toggles — sound, theme, search — live once in the top chrome and are
 * deliberately NOT repeated here.
 *
 * Nothing is hidden behind an overflow menu and nothing sits outside the
 * one-handed thumb arc: every control that exists is visible and reachable at
 * 320 px. Hit areas are at least 44 x 44 (WCAG 2.2 AA 2.5.8) and the horizontal
 * gutter keeps Android's back-gesture edge clear — see `.bottom-bar` in
 * globals.css for the inset handling.
 */

export type Destination = {
  key: string;
  label: string;
  /** A doodle slug — navigation carries hand-drawn identity (P1, A3). */
  doodle: string;
  /** A route, or a handler for a destination that opens an overlay. */
  href?: Route;
  onSelect?: () => void;
  active?: boolean;
  /** A count shown on the destination — due cards, a streak. */
  badge?: number;
  /** Show the badge even when it is zero (a streak of 0 is still a fact). */
  alwaysShowBadge?: boolean;
};

function NavItem({ destination }: { destination: Destination }) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const { label, doodle, href, onSelect, active, badge, alwaysShowBadge } = destination;

  const showBadge = badge !== undefined && (alwaysShowBadge || badge > 0);

  const body = (
    <>
      <span className="relative flex items-center justify-center">
        <Doodle slug={doodle} size={22} />
        {showBadge && (
          <span
            className="bg-token-sunset-orange absolute -top-1 -right-2 min-w-[16px] rounded-full px-1 text-[10px] leading-4 font-medium text-white tabular-nums"
            // The count is announced through the link's own label, so the chip
            // itself is decorative and must not be read twice.
            aria-hidden
          >
            {badge}
          </span>
        )}
      </span>
      <span className="text-[10px] leading-none">{label}</span>
    </>
  );

  const className = cn(
    /*
     * `px-3`, not `px-1`. The island is shrink-to-fit, so an item's width is
     * its own content — at `px-1` a 10px "Profile" had 36px to live in and the
     * label sat hard against the edge of its own tap target. The horizontal
     * padding is what gives the pill its proportions now that the bar no longer
     * spans the viewport.
     */
    "nav-item flex min-h-[52px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 rounded-full px-3 py-1.5",
    "transition-token-colors",
    active ? "text-foreground" : "text-foreground-faint hover:text-foreground",
  );

  /*
   * The marker SLIDES between destinations rather than blinking out of one and
   * into the next (UI-UX §3). One `layoutId` shared by every item is what makes
   * the two markers the same object to Motion, so the change of active item is
   * one movement.
   *
   * `springs.navDot` is the spring the top nav's dot already uses. The two
   * markers are the same idea in two places and must not be two different
   * feels.
   */
  const marker = active ? (
    <motion.span
      layoutId="nav-dot"
      className="nav-marker"
      transition={reduce ? { duration: durations.none } : springs.navDot}
      aria-hidden
    />
  ) : null;

  const label_ = showBadge ? `${label}, ${badge}` : label;
  const shared = {
    className,
    "aria-label": label_,
    ...(active ? { "aria-current": "page" as const } : {}),
  };

  if (href) {
    return (
      <Link {...shared} href={href} onClick={() => play("click")}>
        {marker}
        {body}
      </Link>
    );
  }

  return (
    <motion.button
      {...shared}
      type="button"
      whileTap={{ scale: pressScale.tapSoft }}
      transition={springs.control}
      {...(reduce ? {} : { whileHover: { scale: pressScale.hoverSoft } })}
      onClick={() => {
        play("click");
        onSelect?.();
      }}
    >
      {marker}
      {body}
    </motion.button>
  );
}

/**
 * @param tools Tier 2's contents. Omit on a screen that has no tools and the
 *   pill is not rendered at all — an empty pill is chrome pretending to be
 *   an affordance.
 */
export function BottomBar({
  destinations,
  tools,
}: {
  destinations: Destination[];
  tools?: ReactNode;
}) {
  return (
    <div className="bottom-bar">
      {tools ? (
        <div className="tool-pill border-border/50 bg-surface/70 flex items-center gap-1 rounded-full border p-1.5 shadow-lg shadow-black/[0.06] backdrop-blur-xl">
          {tools}
        </div>
      ) : null}

      <nav className="nav-bar" aria-label="Primary">
        <div className="nav-bar-inner">
          {destinations.map((d) => (
            <NavItem key={d.key} destination={d} />
          ))}
        </div>
      </nav>
    </div>
  );
}

/**
 * A control inside the tool pill. 44 x 44 minimum with no overlap at 320 px,
 * which is why the pill holds icons and the nav bar holds the labels.
 */
export function ToolButton({
  label,
  onSelect,
  pressed,
  disabled,
  emphasis = "normal",
  children,
}: {
  label: string;
  onSelect: () => void;
  pressed?: boolean;
  disabled?: boolean;
  /** `primary` is the screen's main action — the sunset fill. */
  emphasis?: "normal" | "primary";
  children: ReactNode;
}) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;

  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      {...(pressed !== undefined ? { "aria-pressed": pressed } : {})}
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        play("click");
        onSelect();
      }}
      {...(reduce ? {} : { whileHover: { scale: pressScale.hoverSoft } })}
      whileTap={{ scale: pressScale.tapSoft }}
      transition={springs.control}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full",
        "transition-token-colors disabled:opacity-40",
        emphasis === "primary"
          ? "review-orb sunset-fill shadow-sm ring-1 ring-white/25 ring-inset"
          : pressed
            ? "bg-surface text-foreground shadow-sm"
            : "text-foreground-faint hover:text-foreground",
      )}
    >
      {children}
    </motion.button>
  );
}

/** A tool-pill control that navigates. Same silhouette as `ToolButton`. */
export function ToolLink({
  label,
  href,
  children,
}: {
  label: string;
  href: Route;
  children: ReactNode;
}) {
  const { play } = useSound();
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      onClick={() => play("click")}
      className="text-foreground-faint hover:text-foreground transition-token-colors flex size-11 shrink-0 items-center justify-center rounded-full"
    >
      {children}
    </Link>
  );
}

/** A read-only readout inside the pill — the card counter, a progress figure. */
export function ToolReadout({ children }: { children: ReactNode }) {
  return <span className="text-foreground-faint px-2 text-xs tabular-nums">{children}</span>;
}
