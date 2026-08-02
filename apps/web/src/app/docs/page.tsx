"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LogoCorner, SunsetAura } from "@/components/Chrome";
import { MarketingFooter, TopNav } from "@/components/TopNav";
import { StampCluster } from "@/components/StampCluster";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import { useSound } from "@/components/providers";
import { BRAND } from "@/lib/brand";

const SECTIONS = [
  { id: "how-to-use", label: "How to use" },
  { id: "faq", label: "FAQs" },
  { id: "contact", label: "Contact" },
  { id: "changelog", label: "Changelog" },
];

const STEPS = [
  {
    n: 1,
    title: "Make your library",
    body: `Your library lives in this browser — no account, nothing to sign up for. Open ${BRAND.nameTitle} and start a folder.`,
  },
  {
    n: 2,
    title: `Add ${BRAND.nameTitle}'s connector`,
    body: "In your MCP client, open Settings → Connectors and choose “Add custom connector”. Name it deckle, paste the URL below, and you're linked once, for good.",
    code: BRAND.mcpUrl,
    note: "On your phone, use the browser — the mobile apps' connectors are still in beta.",
  },
  {
    n: 3,
    title: "Ask for flashcards",
    body: "Share a PDF, an article, your notes — or just name a topic. Then ask.",
    prompts: [
      "“Using the attachments I shared, make me flashcards in deckle.”",
      "“Turn my Notion notes on system design into a deckle deck.”",
      "“Make me a deckle deck on the causes of the First World War.”",
      "“Create flashcards in deckle on the fundamentals of macroeconomics.”",
    ],
  },
  {
    n: 4,
    title: "Review daily",
    body: `${BRAND.nameTitle} schedules every card with FSRS spaced repetition — come back each day, grade what surfaces, and keep your streak alive.`,
  },
];

const FAQS = [
  {
    q: `What is ${BRAND.name}?`,
    a: `${BRAND.nameTitle} turns what you read into flashcards. Connect it to Claude, ChatGPT, or any MCP client, ask for cards while you read, and review them with spaced repetition so they actually stick.`,
  },
  {
    q: `Is ${BRAND.name} a subscription?`,
    a: `No — ${BRAND.name} is a one-time payment for lifetime access. Nothing renews, so there's nothing to cancel. See pricing for the current price.`,
  },
  {
    q: `Which AI apps work with ${BRAND.name}?`,
    a: "Claude and ChatGPT (in developer mode) today, plus any MCP client that speaks streamable HTTP and OAuth. See how to use for the setup steps.",
  },
  {
    q: "Does it work on my phone?",
    a: "Reviewing works anywhere in the browser, and the whole interface is built for a phone first. To add the connector, use a desktop browser — mobile app connectors are still in beta.",
  },
  {
    q: `How does ${BRAND.name} decide what to review?`,
    a: `${BRAND.nameTitle} uses FSRS spaced repetition — each card comes back right as you're about to forget it, so you review less and remember more.`,
  },
  {
    q: "Is my library private?",
    a: "Completely. Your library is stored in your own browser, not on a server. Export it to JSON whenever you like, and import it on any other device.",
  },
  {
    q: "Can I move my library between devices?",
    a: "Yes — open your profile, export a JSON file, and import it wherever you want. Everything comes across: folders, decks, cards, scheduling and your streak history.",
  },
];

const CHANGELOG = [
  {
    date: "July 15, 2026",
    title: "Docs, demo search, and a smoother landing",
    items: [
      "A proper docs page — how to use, FAQs, a way to reach us, and this changelog.",
      "Search your library right inside the demo (or press ⌘K).",
      "The landing page eases in on load, and the hero renders the real product.",
    ],
  },
  {
    date: "July 14, 2026",
    title: `${BRAND.nameTitle} is live`,
    items: [
      `${BRAND.nameTitle} launched — open it and start building, no account needed.`,
      "Ask for cards and your AI files them into the right folder for you.",
      "Import and export your whole library as JSON, from the profile page.",
    ],
  },
  {
    date: "July 10, 2026",
    title: "A library that feels alive",
    items: [
      "A fanned, textured card spread, with colour and doodle-icon pickers for every deck.",
      "Edit cards in place, jump anywhere with ⌘K search, and hold to delete.",
      "Mechanical-switch sounds and micro-interactions throughout, plus a corner nav and mascot.",
    ],
  },
  {
    date: "July 7, 2026",
    title: `Hello, ${BRAND.name}`,
    items: [
      "Connect Claude, ChatGPT, or any MCP client and turn what you read into flashcards.",
      "Review with FSRS spaced repetition, organised into decks and folders.",
      "Light and dark themes — and a full demo to try before you commit.",
    ],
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
        className="hover:text-foreground flex w-full items-center justify-between gap-4 py-4 text-left text-sm transition-colors"
      >
        <span>{q}</span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 28 }}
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
            transition={
              reduce ? { duration: 0 } : { type: "spring", visualDuration: 0.3, bounce: 0.1 }
            }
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
  const { play } = useSound();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(BRAND.mcpUrl);
      play("success");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the URL is selectable on screen anyway */
    }
  };

  return (
    <main className="relative min-h-dvh w-full pt-20 pb-4">
      <SunsetAura />
      <LogoCorner />
      <TopNav />

      <header className="mx-auto w-full max-w-2xl px-6 text-center">
        <StampCluster className="mb-4" />
        <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">Docs</h1>
        <p className="text-foreground-weak mx-auto mt-3 max-w-lg text-base leading-relaxed">
          Everything you need to connect {BRAND.name} and turn what you read into flashcards you
          actually review.
        </p>

        <nav className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="border-border text-foreground-weak hover:text-foreground hover:border-border-strong rounded-full border px-3 py-1.5 text-xs transition-colors"
            >
              {s.label}
            </a>
          ))}
        </nav>
      </header>

      {/* ---------------- how to use ---------------- */}
      <section id="how-to-use" className="mx-auto mt-16 w-full max-w-2xl scroll-mt-24 px-6">
        <h2 className="font-serif text-2xl tracking-tight">How to use {BRAND.name}</h2>
        <p className="text-foreground-weak mt-2 text-sm leading-relaxed">
          Connect once, then every chat you have can file flashcards to your library.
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

                {step.code && (
                  <div className="border-border bg-surface mt-3 flex items-center gap-2 overflow-hidden rounded-xl border p-1 pl-3">
                    <code className="text-foreground-weak min-w-0 flex-1 truncate font-mono text-xs">
                      {step.code}
                    </code>
                    <button
                      type="button"
                      onClick={copy}
                      className="border-border hover:bg-surface-raised inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors"
                    >
                      {copied ? <CheckIcon size={13} /> : null}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                )}

                {step.note && (
                  <p className="text-foreground-faint mt-2 text-xs leading-relaxed">{step.note}</p>
                )}

                {step.prompts && (
                  <div className="mt-3">
                    <p className="text-foreground-faint text-[11px] tracking-[0.18em] uppercase">
                      Try asking
                    </p>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {step.prompts.map((p) => (
                        <li
                          key={p}
                          className="border-border bg-surface text-foreground-weak rounded-lg border px-3 py-2 text-sm"
                        >
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/app"
            data-tactile="commit"
            className="bg-foreground text-background inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.97]"
          >
            Start your library
          </Link>
          <Link
            href="/demo"
            className="beam-sunset text-foreground-weak hover:text-foreground inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
          >
            Try Demo
          </Link>
        </div>
      </section>

      {/* ---------------- faqs ---------------- */}
      <section id="faq" className="mx-auto mt-20 w-full max-w-2xl scroll-mt-24 px-6">
        <h2 className="font-serif text-2xl tracking-tight">FAQs</h2>
        <div className="border-border mt-5 border-t">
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
          className="sunset-tint border-border text-foreground mt-4 inline-flex items-center rounded-full border px-4 py-2 text-sm transition-transform duration-200 hover:-translate-y-0.5"
        >
          {BRAND.supportEmail}
        </a>
      </section>

      {/* ---------------- changelog ---------------- */}
      <section id="changelog" className="mx-auto mt-20 w-full max-w-2xl scroll-mt-24 px-6">
        <h2 className="font-serif text-2xl tracking-tight">Changelog</h2>
        <div className="relative mt-6 pl-6">
          <span className="bg-border absolute inset-y-0 left-0 w-px" aria-hidden />
          <span className="changelog-flow absolute inset-y-0 left-0 w-px" aria-hidden />

          <div className="flex flex-col gap-10">
            {CHANGELOG.map((entry) => (
              <article key={entry.date}>
                <span
                  className="absolute -left-[3px] size-[7px] rounded-full"
                  style={{ backgroundColor: "var(--sunset-orange)" }}
                  aria-hidden
                />
                <p className="text-foreground-faint text-[11px] tracking-[0.18em] uppercase">
                  {entry.date}
                </p>
                <h3 className="mt-1.5 font-serif text-lg">{entry.title}</h3>
                <ul className="text-foreground-weak mt-2 flex flex-col gap-1.5 text-sm leading-relaxed">
                  {entry.items.map((it) => (
                    <li key={it} className="flex gap-2">
                      <span
                        className="text-foreground-faint mt-[7px] size-1 shrink-0 rounded-full bg-current"
                        aria-hidden
                      />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <MarketingFooter />
    </main>
  );
}
