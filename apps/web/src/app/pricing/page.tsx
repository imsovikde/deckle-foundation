"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { LogoCorner, SunsetAura } from "@/components/Chrome";
import { MarketingFooter, TopNav } from "@/components/TopNav";
import { StampCluster } from "@/components/StampCluster";
import { CheckIcon } from "@/components/icons";
import { BRAND } from "@/lib/brand";

const INCLUDED = [
  "Unlimited decks, folders, and cards",
  "Claude and ChatGPT write cards while you read",
  "FSRS spaced repetition on every card",
  "Every review, on every device",
  "Import and export your library as JSON",
  "Light and dark, and a full offline library",
];

export default function PricingPage() {
  const reduce = useReducedMotion() ?? false;

  const rise = (delay: number) =>
    reduce
      ? { initial: false as const, animate: {} }
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { type: "spring" as const, visualDuration: 0.55, bounce: 0.18, delay },
        };

  return (
    <main className="relative flex min-h-dvh w-full flex-col items-center px-6 pt-20 pb-4">
      <SunsetAura />
      <LogoCorner />
      <TopNav />

      <motion.div {...rise(0)} className="text-center">
        <StampCluster className="mb-4" />
        <p className="font-serif text-xl tracking-tight lowercase">{BRAND.name}</p>
      </motion.div>

      <motion.p
        {...rise(0.06)}
        className="text-foreground-faint mt-8 text-center text-[11px] tracking-[0.18em] uppercase"
      >
        One price, no subscriptions
      </motion.p>

      <motion.div
        {...rise(0.12)}
        className="beam-sunset border-border bg-surface mt-5 w-full max-w-md rounded-3xl border p-8 text-center shadow-xl shadow-black/[0.06] dark:shadow-black/40"
      >
        <div className="flex items-baseline justify-center gap-2">
          <span className="font-serif text-5xl tracking-tight">{BRAND.price.inr}</span>
        </div>
        <div className="mt-2 flex items-center justify-center gap-2">
          <span className="text-foreground-faint text-[11px] tracking-[0.18em] uppercase">
            {BRAND.price.label}
          </span>
          <span className="text-foreground-faint/50">·</span>
          <span className="text-foreground-faint text-xs">{BRAND.price.cadence}</span>
        </div>

        <p className="text-foreground-weak mt-5 text-sm leading-relaxed">
          {`Pay once and it's yours for life. ${BRAND.nameTitle} is not a subscription — nothing renews, so there's nothing to cancel.`}
        </p>
        <p className="text-foreground-faint mt-2 text-xs">
          Priced by region — {BRAND.price.inr} in India, {BRAND.price.usd} everywhere else.
        </p>

        <ul className="mt-6 flex flex-col gap-2.5 text-left">
          {INCLUDED.map((item) => (
            <li key={item} className="text-foreground-weak flex items-start gap-2.5 text-sm">
              <span className="mt-0.5 shrink-0" style={{ color: "var(--sunset-orange)" }}>
                <CheckIcon size={15} />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-7 flex flex-col items-stretch gap-3">
          <Link
            href="/app"
            data-tactile="commit"
            className="bg-foreground text-background inline-flex items-center justify-center rounded-full px-5 py-3 text-sm font-medium shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.97]"
          >
            Get lifetime access
          </Link>
          <Link
            href="/demo"
            className="border-border text-foreground-weak hover:text-foreground hover:border-border-strong inline-flex items-center justify-center rounded-full border px-5 py-3 text-sm font-medium transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
          >
            Try Demo
          </Link>
        </div>

        <p className="text-foreground-faint mt-5 text-xs">
          One-time payment · lifetime access · no renewals, ever
        </p>
      </motion.div>

      <motion.p {...rise(0.18)} className="text-foreground-faint mt-6 text-center text-xs">
        This is the launch price — it will increase later.
      </motion.p>

      <MarketingFooter />
    </main>
  );
}
