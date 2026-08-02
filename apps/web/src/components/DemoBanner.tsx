"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "./icons";
import { useSound } from "./providers";

/** The "you're in the demo" pill that floats at the top of demo routes. */
export function DemoBanner() {
  const { play } = useSound();

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-40 flex justify-center px-4">
      <div className="border-border/50 bg-surface/70 pointer-events-auto flex items-center gap-1 rounded-full border p-1 text-xs shadow-lg shadow-black/[0.06] backdrop-blur-xl">
        <Link
          href="/"
          aria-label="Exit demo"
          onClick={() => play("back")}
          className="group text-foreground-faint hover:text-foreground inline-flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-3 transition-colors max-sm:pr-2 max-sm:pl-2"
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
          className="sunset-fill inline-flex items-center rounded-full px-3 py-1.5 font-medium shadow-sm ring-1 ring-white/25 ring-inset transition-transform duration-200 ease-out hover:-translate-y-px active:translate-y-0 active:scale-95"
        >
          Start your own
        </Link>
      </div>
    </div>
  );
}
