"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChromeControls, LogoCorner, SearchModal, SunsetAura } from "./Chrome";
import { BottomBar, ToolButton, ToolReadout } from "./BottomBar";
import { useAppNav } from "./AppNav";
import { LibraryCanvas, type LibraryItem } from "./LibraryCanvas";
import { ArrowLeftIcon, MODE_ICONS, MODE_LABELS } from "./icons";
import { Doodle, IconGlyph } from "./primitives";
import { useSound } from "./providers";
import { DemoBanner } from "./DemoBanner";
import { useLibrary } from "@/lib/store";
import { isDue } from "@/lib/schedule";
import { useLayoutMode } from "@/lib/client-state";
import { MODES } from "@/lib/poses";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const pad = (n: number) => String(n).padStart(2, "0");

type Props = {
  /** "/app" or "/demo" — every internal link is built from this. */
  basePath: string;
  demo?: boolean;
  /** Scope the view to one folder's decks; omit for the top-level folder view. */
  folderId?: string;
};

export function LibraryView({ basePath, demo = false, folderId }: Props) {
  const router = useRouter();
  const db = useLibrary(demo);
  const { play } = useSound();
  const [mode, setMode] = useLayoutMode();
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const folder = folderId ? db.folders.find((f) => f.id === folderId) : null;

  /* ---------------- folder scope: show decks ---------------- */

  const deckItems: LibraryItem[] = useMemo(() => {
    if (!folderId) return [];
    return db.decks
      .filter((d) => d.folderId === folderId)
      .map((deck) => {
        const cards = db.cards.filter((c) => c.deckId === deck.id);
        const due = cards.filter((c) => isDue(c, now)).length;
        return {
          id: deck.id,
          title: deck.title,
          icon: deck.icon,
          color: deck.color,
          texture: deck.texture,
          meta: `${plural(cards.length, "card")} · ${due} due`,
          dueCount: due,
        };
      });
  }, [folderId, db.decks, db.cards, now]);

  /* ---------------- root scope: show folders ---------------- */

  const topFolders = useMemo(() => db.folders.filter((f) => f.parentId === null), [db.folders]);

  const folderItems: LibraryItem[] = useMemo(
    () =>
      topFolders.map((f) => {
        const childIds = new Set([
          f.id,
          ...db.folders.filter((x) => x.parentId === f.id).map((x) => x.id),
        ]);
        const decks = db.decks.filter((d) => d.folderId && childIds.has(d.folderId));
        const deckIds = new Set(decks.map((d) => d.id));
        const due = db.cards.filter((c) => deckIds.has(c.deckId) && isDue(c, now)).length;
        return {
          id: f.id,
          title: f.name,
          icon: f.icon,
          color: f.color,
          texture: f.texture,
          meta: `${plural(decks.length, "deck")} · ${due} due`,
          dueCount: due,
        };
      }),
    [topFolders, db.folders, db.decks, db.cards, now],
  );

  const items = folderId ? deckItems : folderItems;

  const scopedDue = folderId
    ? deckItems.reduce((sum, i) => sum + i.dueCount, 0)
    : db.cards.filter((c) => isDue(c, now)).length;

  // The counter only means something where the modes cycle through one card.
  const showCounter = mode === "stack" || mode === "carousel";

  const { destinations, streak, onStreak, calendar } = useAppNav({
    basePath,
    demo,
    dueCountOverride: scopedDue,
  });

  const greeting = folderId
    ? (folder?.name ?? "Folder")
    : db.folders.length === 0
      ? "Start your library"
      : scopedDue > 0
        ? "Rise and review"
        : "All caught up";

  if (folderId && !folder) {
    return (
      <main className="relative flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <SunsetAura />
        <LogoCorner />
        <p className="font-serif text-2xl">That folder is gone.</p>
        <Link
          href={basePath}
          className="text-foreground-weak hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeftIcon size={14} /> Back to library
        </Link>
      </main>
    );
  }

  return (
    <main className="pad-bottom-bar-tools relative min-h-dvh w-full pt-14 2xl:pt-16">
      <SunsetAura />
      <LogoCorner />
      <ChromeControls onSearch={() => setSearchOpen(true)} streak={streak} onStreak={onStreak} />
      {demo && <DemoBanner />}

      {folderId && (
        <div className="mx-auto w-full max-w-5xl px-6">
          <Link
            href={basePath}
            onClick={() => play("back")}
            className="group text-foreground-faint hover:text-foreground inline-flex min-h-11 max-w-[14rem] items-center gap-1.5 text-sm transition-colors"
          >
            <span className="transition-transform group-hover:-translate-x-0.5">
              <ArrowLeftIcon size={13} />
            </span>
            <span className="truncate">Library</span>
          </Link>
        </div>
      )}

      <header className={`mx-auto w-full max-w-5xl px-6 text-center ${folderId ? "mt-4" : ""}`}>
        <h1 className="flex items-center justify-center gap-2 font-serif text-3xl tracking-tight xl:text-4xl 2xl:text-5xl">
          {folder && <IconGlyph value={folder.icon} size={30} />}
          {greeting}
        </h1>
      </header>

      <p className="text-foreground-faint mt-8 text-center text-[11px] tracking-[0.18em] uppercase">
        {folderId ? "Decks" : "Your library"}
      </p>
      <p className="text-foreground-faint mt-1 text-center text-sm">
        {folderId
          ? items.length === 0
            ? "no decks yet"
            : `${plural(items.length, "deck")} · ${scopedDue} due`
          : db.folders.length === 0
            ? "nothing here yet"
            : plural(topFolders.length, "folder")}
      </p>

      <div className="mt-1">
        <LibraryCanvas
          items={items}
          mode={mode}
          activeIndex={Math.min(activeIndex, items.length)}
          onActiveIndex={setActiveIndex}
          onOpen={(id) =>
            router.push(folderId ? `${basePath}/decks/${id}` : `${basePath}/folders/${id}`)
          }
          onReview={(id) =>
            router.push(
              folderId ? `${basePath}/decks/${id}/review` : `${basePath}/folders/${id}/review`,
            )
          }
          onEdit={(id, patch) =>
            folderId
              ? db.updateDeck(id, {
                  title: patch.name,
                  icon: patch.icon,
                  color: patch.color,
                  texture: patch.texture,
                })
              : db.updateFolder(id, {
                  name: patch.name,
                  icon: patch.icon,
                  color: patch.color,
                  texture: patch.texture,
                })
          }
          onDelete={folderId ? db.deleteDeck : db.deleteFolder}
          onCreate={(input) =>
            folderId
              ? db.createDeck({
                  title: input.name,
                  icon: input.icon,
                  color: input.color,
                  texture: input.texture,
                  folderId,
                })
              : db.createFolder(input)
          }
          createLabel={folderId ? "New deck" : "New folder"}
          createDoodle={folderId ? "doc-add" : "folder-add"}
          emptyHint={
            folderId
              ? "Decks hold your cards. Make one to begin."
              : "Folders hold your decks. Make one to begin."
          }
        />
      </div>

      {/*
        Tier 2 — the library's own tools only. The four layout modes, the card
        counter, and the primary action. Review is a DESTINATION and lives in
        tier 1, so it is not duplicated here; sound is a global toggle and lives
        once in the top chrome.
      */}
      <BottomBar
        destinations={destinations}
        tools={
          <>
            {MODES.map((m) => {
              const Icon = MODE_ICONS[m];
              return (
                <ToolButton
                  key={m}
                  label={MODE_LABELS[m]}
                  pressed={mode === m}
                  onSelect={() => setMode(m)}
                >
                  <Icon size={18} />
                </ToolButton>
              );
            })}

            {showCounter && (
              <ToolReadout>
                {pad(Math.min(activeIndex, items.length) + 1)}/{pad(items.length + 1)}
              </ToolReadout>
            )}

            <span className="bg-border mx-0.5 h-5 w-px" aria-hidden />

            <ToolButton
              label={folderId ? "New deck" : "New folder"}
              emphasis="primary"
              onSelect={() => setActiveIndex(items.length)}
            >
              <Doodle slug={folderId ? "doc-add" : "folder-add"} size={20} />
            </ToolButton>
          </>
        }
      />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        demo={demo}
        onGoDeck={(id) => router.push(`${basePath}/decks/${id}`)}
        onGoFolder={(id) => router.push(`${basePath}/folders/${id}`)}
      />
      {calendar}
    </main>
  );
}
