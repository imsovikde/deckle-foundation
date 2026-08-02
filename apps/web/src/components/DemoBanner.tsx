"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "./icons";
import { useSound } from "./providers";

/**
 * The "you're in the demo" pill.
 *
 * It used to be fixed and centred at every width, which at 320 px put it
 * straight through the mark on the left and the global toggles on the right —
 * three overlapping tap targets in the same 44 px band. Below `sm` it is now
 * part of the flow, so it cannot collide with anything; at `sm` and above it
 * floats exactly as it did, and desktop is unchanged.
 */
export function DemoBanner() {
  const { play } = useSound();

  return (
    <div className="demo-banner pointer-events-none flex justify-center px-4">
      <div className="border-border/50 bg-surface/70 pointer-events-auto flex items-center gap-1 rounded-full border p-1 text-xs shadow-lg shadow-black/[0.06] backdrop-blur-xl">
        <Link
          href="/"
          aria-label="Exit demo"
          onClick={() => play("back")}
          className="group text-foreground-faint hover:text-foreground transition-token-colors inline-flex min-h-11 items-center gap-1.5 rounded-full py-1 pr-3 pl-3.5"
        >
          <span className="transition-transform group-hover:-translate-x-0.5">
            <ArrowLeftIcon size={12} />
          </span>
          Exit demo
        </Link>

        <span className="text-foreground-faint/85 px-1 max-sm:hidden">Nothing saves here</span>

        <Link
          href="/app"
          data-tactile="commit"
          className="sunset-fill inline-flex min-h-11 items-center rounded-full px-4 font-medium shadow-sm ring-1 ring-white/25 ring-inset transition-transform duration-200 ease-out hover:-translate-y-px active:translate-y-0 active:scale-95"
        >
          Start your own
        </Link>
      </div>
    </div>
  );
}
