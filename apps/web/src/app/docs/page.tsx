"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { durations, springs } from "@anneal/design";
import { LogoCorner, SunsetAura } from "@/components/Chrome";
import { MarketingFooter, TopNav } from "@/components/TopNav";
import { StampCluster } from "@/components/StampCluster";
import { ChevronDownIcon } from "@/components/icons";
import { BRAND } from "@/lib/brand";

/**
 * What Anneal does TODAY.
 *
 * This page previously carried the source product's connector setup and its
 * marketing — instructions for a product this one is not. It is rewritten to
 * describe the build as it actually stands (P1, A5).
 *
 * THE RULE FOR THIS FILE: describe only what is built. Where something is not
 * built, say so in those words. A docs page that describes the roadmap as
 * though it were the product is worse than a short docs page.
 */

const SECTIONS = [
  { id: "how-it-works", label: "How it works" },
  { id: "whats-here", label: "What's here" },
  { id: "faq", label: "FAQs" },
  { id: "contact", label: "Contact" },
];

const STEPS = [
  {
    n: 1,
    title: "Open it — there is nothing to sign up for",
    body: `${BRAND.nameTitle} runs entirely in this browser today. There is no account, no server holding your data, and nothing to configure before you start.`,
  },
  {
    n: 2,
    title: "Make a folder, then a deck",
    body: "Folders group decks; decks hold cards. Give each one a name, a hand-drawn icon and a colour — or press “surprise me” and take what you're given.",
  },
  {
    n: 3,
    title: "Add cards",
    body: "A card is a prompt and an answer. Open a deck and add them one at a time; they show up in the list underneath as you go.",
  },
  {
    n: 4,
    title: "Review what's due",
    body: "Review shows one prompt at a time. Try to recall it, reveal, then rate how it went — again, hard, good or easy. The scheduler decides when you see it next, and the rating buttons show you when that will be before you press one.",
  },
];

const FEATURES = [
  {
    title: "A library you arrange",
    body: "Four ways to lay the same cards out — fanned, as a grid, as a stack, or as a carousel. The layout is remembered between visits.",
  },
  {
    title: "Spaced repetition",
    body: "Scheduling uses FSRS, a fitted memory model rather than a fixed interval multiplier. Each card comes back near the point you would otherwise forget it.",
  },
  {
    title: "A streak calendar",
    body: "Every day you review something is recorded. The calendar shows the month or the whole year, and the streak counts days you actually did the work.",
  },
  {
    title: "Your data, exportable",
    body: "Everything lives in this browser. Export the whole library to a JSON file from your profile and import it anywhere else — folders, decks, cards, scheduling and streak history all come across.",
  },
  {
    title: "Light and dark, and sound",
    body: "Both themes are first-class. Every sound is synthesised on the fly rather than loaded, and the whole thing can be muted from the top right.",
  },
  {
    title: "A demo with something in it",
    body: "The demo is the real interface with a seeded library, so you can see how it behaves before putting anything of your own in.",
  },
];

const FAQS = [
  {
    q: `What is ${BRAND.name}?`,
    a: `${BRAND.nameTitle} is being built as a zero-friction personal operating system for the things you repeat — habits, tasks and what you are trying to remember — sharing one log and one set of charts. What is built and usable today is the study half: a library of decks and spaced-repetition review.`,
  },
  {
    q: "Do habits and tasks work yet?",
    a: "No. They are the next thing being built, and nothing on this page or in the application pretends otherwise. When they land, this page changes with them.",
  },
  {
    q: "Where is my data stored?",
    a: "In this browser, and nowhere else. There is no account and no server copy, which also means clearing your browser storage clears your library — export a JSON backup from your profile if that matters to you.",
  },
  {
    q: "Can I move my library between devices?",
    a: "Yes, by hand today: export a JSON file from your profile and import it on the other device. Everything comes across, including scheduling state and streak history.",
  },
  {
    q: "How does it decide what to review?",
    a: "FSRS — a memory model fitted to review data rather than a fixed multiplier. It estimates how long your memory of a card will hold and schedules it near the end of that window. The four rating buttons show the interval each one would produce, so the decision is never hidden from you.",
  },
  {
    q: "Does it work on a phone?",
    a: "Yes, and the phone is the reference: every screen is designed at 320 px first and expanded from there. Nothing is hidden, disabled or moved into a menu on a small screen.",
  },
  {
    q: "Is it free?",
    a: "There is nothing to pay for and nothing to buy. Pricing is not part of the current build.",
  },
];

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion() ?? false;

  return (
    <div className="border-border border-b">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="hover:text-foreground flex min-h-11 w-full items-center justify-between gap-4 py-4 text-left text-sm transition-colors"
      >
        <span>{q}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduce ? { duration: durations.none } : springs.panel}
          className="text-foreground-faint shrink-0"
        >
          <ChevronDownIcon size={16} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduce ? { duration: durations.none } : springs.pop}
            className="overflow-hidden"
          >
            <p className="text-foreground-weak pb-4 text-sm leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DocsPage() {
  return (
    <main className="relative min-h-dvh w-full pt-20 pb-4">
      <SunsetAura />
      <LogoCorner />
      <TopNav />

      <header className="mx-auto w-full max-w-2xl px-6 text-center">
        <StampCluster className="mb-4" />
        <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">Docs</h1>
        <p className="text-foreground-weak mx-auto mt-3 max-w-lg text-base leading-relaxed">
          What {BRAND.name} does today, how to use it, and what is not built yet.
        </p>

        <nav className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="border-border text-foreground-weak hover:text-foreground hover:border-border-strong inline-flex min-h-11 items-center rounded-full border px-4 text-xs transition-colors"
            >
              {s.label}
            </a>
          ))}
        </nav>
      </header>

      {/* ---------------- how it works ---------------- */}
      <section id="how-it-works" className="mx-auto mt-16 w-full max-w-2xl scroll-mt-24 px-6">
        <h2 className="font-serif text-2xl tracking-tight">How it works</h2>
        <p className="text-foreground-weak mt-2 text-sm leading-relaxed">
          Four steps, none of which need an account.
        </p>

        <ol className="mt-8 flex flex-col gap-8">
          {STEPS.map((step) => (
            <li key={step.n} className="flex gap-4">
              <span
                className="border-border text-foreground-weak flex size-7 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums"
                aria-hidden
              >
                {step.n}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-medium">{step.title}</h3>
                <p className="text-foreground-weak mt-1.5 text-sm leading-relaxed">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            href="/app"
            data-tactile="commit"
            className="bg-foreground text-background inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.97]"
          >
            Start your library
          </Link>
          <Link
            href="/demo"
            className="beam-sunset text-foreground-weak hover:text-foreground inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
          >
            Try the demo
          </Link>
        </div>
      </section>

      {/* ---------------- what's here ---------------- */}
      <section id="whats-here" className="mx-auto mt-20 w-full max-w-2xl scroll-mt-24 px-6">
        <h2 className="font-serif text-2xl tracking-tight">What&apos;s here</h2>
        <p className="text-foreground-weak mt-2 text-sm leading-relaxed">
          Everything below is built and working. Habits, tasks and accountability partnerships are
          not — they are what is being built next.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="border-border bg-surface rounded-2xl border p-5">
              <h3 className="text-sm font-medium">{f.title}</h3>
              <p className="text-foreground-weak mt-1.5 text-sm leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- faq ---------------- */}
      <section id="faq" className="mx-auto mt-20 w-full max-w-2xl scroll-mt-24 px-6">
        <h2 className="font-serif text-2xl tracking-tight">FAQs</h2>
        <div className="border-border mt-6 border-t">
          {FAQS.map((f) => (
            <Faq key={f.q} {...f} />
          ))}
        </div>
      </section>

      {/* ---------------- contact ---------------- */}
      <section id="contact" className="mx-auto mt-20 w-full max-w-2xl scroll-mt-24 px-6">
        <h2 className="font-serif text-2xl tracking-tight">Contact</h2>
        <p className="text-foreground-weak mt-2 text-sm leading-relaxed">
          Questions, bugs, or a feature you wish existed? We read every message.
        </p>
        <a
          href={`mailto:${BRAND.supportEmail}`}
          className="sunset-tint border-border text-foreground mt-4 inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-transform duration-200 hover:-translate-y-0.5"
        >
          {BRAND.supportEmail}
        </a>
      </section>

      <MarketingFooter />
    </main>
  );
}
