"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { durations, springs } from "@anneal/design";
import { LogoCorner, SunsetAura } from "@/components/Chrome";
import { StampCluster } from "@/components/StampCluster";
import { TopNav } from "@/components/TopNav";
import { ToolStrip } from "@/components/ToolStrip";
import { HeroPreview } from "@/components/HeroPreview";
import { BRAND } from "@/lib/brand";

/**
 * `initial` is DETERMINISTIC and only the transition depends on reduced motion.
 *
 * Branching `initial` on `useReducedMotion()` is a hydration mismatch: the
 * server does not know the preference and renders the animated start, the
 * client's first render does know and renders something else. Anyone with
 * reduced motion enabled hit it on every SSR'd surface. Gating the TRANSITION
 * instead gives them the same result — the element lands on its final state
 * with no perceptible motion — from markup both sides agree on.
 */
const rise = (delay: number, reduce: boolean) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: reduce ? { duration: durations.none } : { ...springs.rise, delay },
});

export default function LandingPage() {
  const reduce = useReducedMotion() ?? false;

  return (
    <main className="fit:h-dvh fit:overflow-hidden fit:pt-14 fit:pb-2 tall:gap-7 taller:max-w-5xl taller:gap-9 relative mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center gap-3 px-6 pt-16 pb-6 text-center max-sm:justify-start max-sm:gap-1.5 max-sm:pb-1">
      <SunsetAura />
      <LogoCorner />
      <TopNav />

      <div className="flex flex-col items-center gap-[clamp(0.3rem,1.25vh,0.875rem)] max-sm:gap-[0.3rem]">
        <motion.p
          {...rise(0, reduce)}
          className="tall:text-2xl taller:text-3xl font-serif text-xl tracking-tight lowercase"
        >
          {BRAND.name}
        </motion.p>

        <div className="relative max-sm:-mt-1">
          <StampCluster />
        </div>

        <motion.h1
          {...rise(0.08, reduce)}
          className="tall:text-5xl taller:text-6xl font-serif text-[clamp(1.45rem,6.4vw,2.25rem)] leading-[1.05] tracking-tight"
        >
          <span className="font-serif sm:whitespace-nowrap">{BRAND.tagline}</span>
          <br />
          {BRAND.taglineAccent}
        </motion.h1>

        <motion.p
          {...rise(0.14, reduce)}
          className="text-foreground-weak taller:text-lg max-w-lg text-base leading-relaxed"
        >
          {BRAND.description}
        </motion.p>

        <motion.div {...rise(0.2, reduce)} className="mt-1">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app"
              data-tactile="commit"
              className="bg-foreground text-background inline-flex min-h-11 items-center gap-2.5 rounded-full px-5 text-sm font-medium shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.97]"
            >
              Start your library
            </Link>
            <Link
              href="/demo"
              className="beam-sunset text-foreground-weak hover:text-foreground inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
            >
              Try Demo
            </Link>
          </div>
        </motion.div>
      </div>

      <motion.div
        {...rise(0.26, reduce)}
        className="border-border tall:max-w-3xl taller:max-w-4xl relative w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl shadow-black/10 dark:shadow-black/40"
      >
        <div className="bg-surface-raised absolute inset-0" />
        <HeroPreview />
      </motion.div>

      <motion.div {...rise(0.32, reduce)} className="w-full">
        <ToolStrip />
      </motion.div>
    </main>
  );
}
