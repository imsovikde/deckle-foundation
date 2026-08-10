"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChromeControls, LogoCorner, SunsetAura } from "./Chrome";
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
  /** `P2-C-01` — either kind can be made at any level. */
  const [createKind, setCreateKind] = useState<"folder" | "deck">("folder");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const folder = folderId ? db.folders.find((f) => f.id === folderId) : null;

  /*
   * `P2-C-01` — ONE SCOPE FUNCTION FOR EVERY LEVEL.
   *
   * A level shows the folders inside it AND the decks inside it, whether that
   * level is the root or six folders deep. The store always carried `parentId`;
   * the view only ever rendered root folders, and inside a folder rendered its
   * decks alone — so a sub-folder could be created and then never opened again.
   *
   * Descendant counts walk the whole subtree rather than one level, because
   * "12 decks" on a folder that holds folders that hold decks is the number the
   * student means.
   */
  const descendantsOf = useCallback(
    (rootId: string) => {
      const folderIds = new Set<string>([rootId]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const f of db.folders) {
          if (f.parentId && folderIds.has(f.parentId) && !folderIds.has(f.id)) {
            folderIds.add(f.id);
            grew = true;
          }
        }
      }
      const decks = db.decks.filter((d) => d.folderId && folderIds.has(d.folderId));
      const deckIds = new Set(decks.map((d) => d.id));
      return {
        decks,
        due: db.cards.filter((c) => deckIds.has(c.deckId) && isDue(c, now)).length,
      };
    },
    [db.folders, db.decks, db.cards, now],
  );

  const items: LibraryItem[] = useMemo(() => {
    const scope = folderId ?? null;

    const folderRows = db.folders
      .filter((f) => (f.parentId ?? null) === scope)
      .map((f) => {
        const inside = descendantsOf(f.id);
        return {
          id: f.id,
          title: f.name,
          icon: f.icon,
          color: f.color,
          texture: f.texture,
          meta: `${plural(inside.decks.length, "deck")} · ${inside.due} due`,
          dueCount: inside.due,
        };
      });

    const deckRows = db.decks
      .filter((d) => (d.folderId ?? null) === scope)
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

    return [...folderRows, ...deckRows];
  }, [folderId, db.folders, db.decks, db.cards, now, descendantsOf]);

  /** Which ids on this level are folders, so opening one routes correctly. */
  const folderIdsHere = useMemo(() => new Set(db.folders.map((f) => f.id)), [db.folders]);

  const scopedDue = folderId
    ? descendantsOf(folderId).due
    : db.cards.filter((c) => isDue(c, now)).length;

  /** The path back up. At arbitrary depth a single "Library" link is a lie. */
  const trail = useMemo(() => {
    const out: { id: string; name: string }[] = [];
    const byId = new Map(db.folders.map((f) => [f.id, f]));
    let cursorId: string | null = folderId ?? null;
    const seen = new Set<string>();
    while (cursorId !== null && !seen.has(cursorId)) {
      seen.add(cursorId);
      const f = byId.get(cursorId);
      if (!f) break;
      out.unshift({ id: f.id, name: f.name });
      cursorId = f.parentId;
    }
    return out;
  }, [folderId, db.folders]);

  // The counter only means something where the modes cycle through one card.
  const showCounter = mode === "stack" || mode === "carousel";

  const { destinations, streak, onStreak, onSearch, calendar, search } = useAppNav({
    basePath,
    demo,
    dueCountOverride: scopedDue,
  });

  const greeting = folderId
    ? (folder?.name ?? "Folder")
    : db.folders.length === 0 && db.decks.length === 0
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
      <ChromeControls onSearch={onSearch} streak={streak} onStreak={onStreak} />
      {demo && <DemoBanner />}

      {folderId && (
        <nav
          aria-label="Breadcrumb"
          className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-1 px-6"
        >
          <Link
            href={basePath}
            onClick={() => play("back")}
            className="group text-foreground-faint hover:text-foreground inline-flex min-h-11 items-center gap-1.5 text-sm transition-colors"
          >
            <span className="transition-transform group-hover:-translate-x-0.5">
              <ArrowLeftIcon size={13} />
            </span>
            <span>Library</span>
          </Link>
          {trail.map((step, i) => (
            <span key={step.id} className="flex items-center gap-1">
              <span className="text-foreground-faint" aria-hidden>
                /
              </span>
              {i === trail.length - 1 ? (
                <span aria-current="page" className="max-w-[9rem] truncate text-sm">
                  {step.name}
                </span>
              ) : (
                <Link
                  href={`${basePath}/folders/${step.id}`}
                  onClick={() => play("back")}
                  className="text-foreground-faint hover:text-foreground inline-flex min-h-11 max-w-[9rem] items-center truncate text-sm transition-colors"
                >
                  {step.name}
                </Link>
              )}
            </span>
          ))}
        </nav>
      )}

      <header className={`mx-auto w-full max-w-5xl px-6 text-center ${folderId ? "mt-4" : ""}`}>
        <h1 className="flex items-center justify-center gap-2 font-serif text-3xl tracking-tight xl:text-4xl 2xl:text-5xl">
          {folder && <IconGlyph value={folder.icon} size={30} />}
          {greeting}
        </h1>
      </header>

      <p className="text-foreground-faint mt-8 text-center text-[11px] tracking-[0.18em] uppercase">
        {folderId ? "Inside" : "Your library"}
      </p>
      <p className="text-foreground-faint mt-1 text-center text-sm">
        {items.length === 0
          ? "nothing here yet"
          : `${plural(items.length, "item")} · ${scopedDue} due`}
      </p>

      <div className="mt-1">
        <LibraryCanvas
          items={items}
          mode={mode}
          activeIndex={Math.min(activeIndex, items.length)}
          onActiveIndex={setActiveIndex}
          onOpen={(id) =>
            router.push(
              folderIdsHere.has(id) ? `${basePath}/folders/${id}` : `${basePath}/decks/${id}`,
            )
          }
          onReview={(id) =>
            router.push(
              folderIdsHere.has(id)
                ? `${basePath}/folders/${id}/review`
                : `${basePath}/decks/${id}/review`,
            )
          }
          onEdit={(id, patch) =>
            folderIdsHere.has(id)
              ? db.updateFolder(id, {
                  name: patch.name,
                  icon: patch.icon,
                  color: patch.color,
                  texture: patch.texture,
                })
              : db.updateDeck(id, {
                  title: patch.name,
                  icon: patch.icon,
                  color: patch.color,
                  texture: patch.texture,
                })
          }
          onDelete={(id) => (folderIdsHere.has(id) ? db.deleteFolder(id) : db.deleteDeck(id))}
          /*
           * `P2-C-02` — creation is inline and IN THE SHAPE OF THE THING BEING
           * CREATED: the form is a card in the fan, wearing the colour and the
           * texture it will keep. What KIND it makes follows the toggle below,
           * so a folder and a deck can both be made at any level (`P2-C-01`).
           */
          onCreate={(input) =>
            createKind === "folder"
              ? db.createFolder({ ...input, parentId: folderId ?? null })
              : db.createDeck({
                  title: input.name,
                  icon: input.icon,
                  color: input.color,
                  texture: input.texture,
                  folderId: folderId ?? null,
                })
          }
          createLabel={createKind === "folder" ? "New folder" : "New deck"}
          createDoodle={createKind === "folder" ? "folder-add" : "doc-add"}
          emptyHint="Folders hold decks, decks hold cards, and a folder can hold folders."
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

            {/*
             * `P2-C-01` — a folder and a deck can both be made HERE, whatever
             * "here" is. The toggle picks which; the primary action opens the
             * inline creation card in that shape (`P2-C-02`).
             */}
            <ToolButton
              label="Make a folder"
              pressed={createKind === "folder"}
              onSelect={() => setCreateKind("folder")}
            >
              <Doodle slug="folder-add" size={18} />
            </ToolButton>
            <ToolButton
              label="Make a deck"
              pressed={createKind === "deck"}
              onSelect={() => setCreateKind("deck")}
            >
              <Doodle slug="doc-add" size={18} />
            </ToolButton>

            <ToolButton
              label={createKind === "folder" ? "New folder" : "New deck"}
              emphasis="primary"
              onSelect={() => setActiveIndex(items.length)}
            >
              <Doodle slug="plus" size={20} />
            </ToolButton>
          </>
        }
      />

      {calendar}
      {search}
    </main>
  );
}
