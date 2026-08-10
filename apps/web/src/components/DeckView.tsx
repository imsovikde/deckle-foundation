"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { springs } from "@anneal/design";
import { cn } from "@/lib/utils";
import { ChromeControls, LogoCorner, SunsetAura } from "./Chrome";
import { DemoBanner } from "./DemoBanner";
import { HoldToDelete } from "./pickers";
import { BottomBar, ToolButton, ToolLink } from "./BottomBar";
import { useAppNav } from "./AppNav";
import { ArrowLeftIcon, PlusIcon } from "./icons";
import { Doodle, IconGlyph, TextureCanvas, textureSeed } from "./primitives";
import { useSound } from "./providers";
import { useLibrary } from "@/lib/store";
import { isDue } from "@/lib/schedule";
import { mixHex, resolveSwatch, resolveTextureIndex, swatchClass } from "@/lib/palette";

export function DeckView({
  deckId,
  basePath,
  demo = false,
}: {
  deckId: string;
  basePath: string;
  demo?: boolean;
}) {
  const router = useRouter();
  const db = useLibrary(demo);
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [adding, setAdding] = useState(false);
  const { destinations, streak, onStreak, onSearch, calendar, search } = useAppNav({
    basePath,
    demo,
  });

  const deck = db.decks.find((d) => d.id === deckId);
  const cards = db.cards.filter((c) => c.deckId === deckId);
  const due = cards.filter((c) => isDue(c)).length;

  if (!deck) {
    return (
      <main className="relative flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <SunsetAura />
        <LogoCorner />
        <p className="font-serif text-2xl">That deck is gone.</p>
        <Link
          href={basePath}
          className="text-foreground-weak hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeftIcon size={14} /> Back to library
        </Link>
      </main>
    );
  }

  const swatch = resolveSwatch(deck.id, deck.color);
  const texture = resolveTextureIndex(deck.id, deck.texture);
  const ink = mixHex(swatch.bg, swatch.fg);
  const backHref = deck.folderId ? `${basePath}/folders/${deck.folderId}` : basePath;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    play("success");
    db.createCard(deckId, front, back);
    setFront("");
    setBack("");
  };

  return (
    <main className="pad-bottom-bar-tools relative min-h-dvh w-full pt-14">
      <SunsetAura />
      <LogoCorner />
      <ChromeControls onSearch={onSearch} streak={streak} onStreak={onStreak} />
      {demo && <DemoBanner />}

      <div className="mx-auto w-full max-w-3xl px-6">
        <Link
          href={backHref}
          onClick={() => play("back")}
          className="group text-foreground-faint hover:text-foreground inline-flex min-h-11 items-center gap-1.5 text-sm transition-colors"
        >
          <span className="transition-transform group-hover:-translate-x-0.5">
            <ArrowLeftIcon size={13} />
          </span>
          <span className="truncate">Back</span>
        </Link>

        <div
          className={cn(
            "grain swatch-surface swatch-ink mt-6 overflow-hidden rounded-2xl border shadow-lg shadow-black/[0.08] dark:shadow-black/40",
            swatchClass(deck.id, deck.color),
          )}
        >
          <div className="aspect-deck-banner w-full">
            <TextureCanvas textureIndex={texture} ink={ink} seed={textureSeed(deck.id)} />
          </div>
          <div className="flex flex-wrap items-center gap-3 p-5">
            <h1 className="flex min-w-0 items-center gap-2 font-serif text-2xl">
              <IconGlyph value={deck.icon} size={24} />
              <span className="truncate">{deck.title}</span>
            </h1>
            <span className="text-sm opacity-70">
              {cards.length} card{cards.length === 1 ? "" : "s"} · {due} due
            </span>
          </div>
        </div>

        {/* add card */}
        <div className="border-border bg-surface mt-6 rounded-2xl border p-4">
          {adding ? (
            <form onSubmit={submit} className="flex flex-col gap-3">
              <textarea
                autoFocus
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="Front — the prompt"
                aria-label="Card front"
                rows={2}
                className="border-border focus:border-border-strong resize-y rounded-lg border bg-transparent px-3 py-2 text-sm outline-none"
              />
              <textarea
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="Back — the answer"
                aria-label="Card back"
                rows={2}
                className="border-border focus:border-border-strong resize-y rounded-lg border bg-transparent px-3 py-2 text-sm outline-none"
              />
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="text-foreground-faint hover:text-foreground text-sm"
                >
                  Done
                </button>
                <button
                  type="submit"
                  disabled={!front.trim() || !back.trim()}
                  className="sunset-fill rounded-full px-4 py-2 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
                >
                  Add card
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="text-foreground-weak hover:text-foreground flex w-full items-center justify-center gap-2 py-3 text-sm"
            >
              <PlusIcon size={16} /> Add a card
            </button>
          )}
        </div>

        <ul className="mt-4 flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {cards.map((card) => (
              <motion.li
                key={card.id}
                layout={!reduce}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, filter: "blur(2px)" }}
                transition={springs.reveal}
                className="border-border bg-surface flex items-start gap-3 rounded-xl border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{card.front}</p>
                  <p className="text-foreground-weak mt-1 text-sm">{card.back}</p>
                </div>
                <span className="text-foreground-faint shrink-0 text-[11px]">
                  {isDue(card) ? "due" : new Date(card.due).toLocaleDateString()}
                </span>
                <HoldToDelete
                  onDelete={() => db.deleteCard(card.id)}
                  label="Delete card"
                  hint="hold to delete"
                  size={28}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {cards.length === 0 && !adding && (
          <p className="text-foreground-faint mt-8 text-center text-sm">
            No cards yet. Add one above and it&apos;ll show up here.
          </p>
        )}
      </div>

      {/*
        Tier 2 — this DECK's tools. Reviewing this deck is deck-specific, so it
        belongs here; reviewing everything due is a destination and lives in
        tier 1. Both were previously one button that meant different things.
      */}
      <BottomBar
        destinations={destinations}
        tools={
          <>
            <ToolLink
              label={`Back to ${deck.folderId ? "folder" : "library"}`}
              href={backHref as Route}
            >
              {/* An arrow is one of the forms a hand-drawn glyph cannot improve
                  on at chrome size, so it stays a line icon (P1, A3). */}
              <ArrowLeftIcon size={16} />
            </ToolLink>
            <span className="bg-border mx-0.5 h-5 w-px" aria-hidden />
            <ToolButton label="Add a card" onSelect={() => setAdding(true)} pressed={adding}>
              <Doodle slug="doc-add" size={20} />
            </ToolButton>
            <ToolButton
              label={due > 0 ? `Review ${due} due in this deck` : "Nothing due in this deck"}
              emphasis="primary"
              disabled={due === 0}
              onSelect={() => router.push(`${basePath}/decks/${deckId}/review`)}
            >
              <Doodle slug="play" size={18} />
            </ToolButton>
          </>
        }
      />
      {calendar}
      {search}
    </main>
  );
}
