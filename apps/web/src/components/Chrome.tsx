"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { springs } from "@anneal/design";
import { useSound, useTheme } from "./providers";
import { Doodle, IconGlyph } from "./primitives";
import { LogoMark, MoonIcon, SearchIcon, SoundOffIcon, SoundOnIcon, SunIcon } from "./icons";
import { useLibrary } from "@/lib/store";
import { BRAND } from "@/lib/brand";

/**
 * Fixed mark, top-left. The 44 x 44 target is the tap area; the mark inside it
 * stays 34px, so nothing looks different but the control is reachable.
 */
export function LogoCorner() {
  return (
    <div className="chrome-corner-left z-top-chrome fixed">
      <Link
        href="/"
        aria-label={`${BRAND.name} — home`}
        className="flex size-11 items-center justify-center rounded-full transition-transform active:scale-95"
      >
        <LogoMark size={34} />
      </Link>
    </div>
  );
}

const chipBase =
  "flex h-11 items-center justify-center rounded-full border backdrop-blur transition-token-colors border-transparent bg-transparent text-foreground-faint hover:border-border hover:bg-surface/80 hover:text-foreground";

const chipClass = `${chipBase} w-11`;

/** The streak chip carries a count, so it grows sideways but keeps the 44px height. */
const chipWideClass = `${chipBase} min-w-11 px-2.5`;

/**
 * The GLOBAL toggles — search, sound, theme — top-right and nowhere else.
 *
 * These live here exactly once (P1, A2). The bottom bar carried a duplicate
 * sound toggle before this slice; a control that exists in two places is a
 * control the user has to think about.
 */
/**
 * @param streak Current streak. Renders the streak chip when supplied — it moved
 *   here out of the bottom bar, which is for DESTINATIONS, and a control that
 *   opens an overlay over the current screen is not one. This is where the other
 *   global readouts and toggles already live.
 */
export function ChromeControls({
  onSearch,
  streak,
  onStreak,
}: {
  onSearch: () => void;
  streak?: number;
  onStreak?: () => void;
}) {
  const { muted, toggleMuted, mounted } = useSound();
  const { theme, toggle, mounted: themeMounted } = useTheme();

  return (
    <div className="chrome-corner-right z-top-chrome fixed flex items-center gap-1">
      {onStreak && (
        <button
          type="button"
          // A streak of zero is still a fact and still says the calendar is
          // here, so the count is always spoken rather than hidden at 0.
          aria-label={`Streak, ${streak ?? 0} days. Open the calendar`}
          onClick={onStreak}
          className={chipWideClass}
        >
          <Doodle slug="fire" size={16} />
          <span className="ml-1 text-xs tabular-nums">{streak ?? 0}</span>
        </button>
      )}
      <button type="button" aria-label="Search decks (⌘K)" onClick={onSearch} className={chipClass}>
        <SearchIcon size={16} />
      </button>
      <button
        type="button"
        aria-label={muted ? "Unmute sounds" : "Mute sounds"}
        onClick={toggleMuted}
        className={chipClass}
      >
        {mounted && muted ? <SoundOffIcon size={16} /> : <SoundOnIcon size={16} />}
      </button>
      <button
        type="button"
        aria-label="Toggle light and dark"
        onClick={toggle}
        className={chipClass}
      >
        {themeMounted && theme === "dark" ? <MoonIcon size={16} /> : <SunIcon size={16} />}
      </button>
    </div>
  );
}

/** The drifting background blobs. */
export const SunsetAura = () => (
  <div aria-hidden className="sunset-aura">
    <i />
    <i />
    <i />
  </div>
);

/* ------------------------------------------------------------------ */
/* Search palette                                                      */
/* ------------------------------------------------------------------ */

export function SearchModal({
  open,
  onClose,
  onGoDeck,
  onGoFolder,
  demo = false,
}: {
  open: boolean;
  onClose: () => void;
  onGoDeck: (id: string) => void;
  onGoFolder: (id: string) => void;
  demo?: boolean;
}) {
  // The panel only exists while open, so its query state resets on each launch.
  return (
    <AnimatePresence>
      {open && (
        <SearchPanel onClose={onClose} onGoDeck={onGoDeck} onGoFolder={onGoFolder} demo={demo} />
      )}
    </AnimatePresence>
  );
}

function SearchPanel({
  onClose,
  onGoDeck,
  onGoFolder,
  demo,
}: {
  onClose: () => void;
  onGoDeck: (id: string) => void;
  onGoFolder: (id: string) => void;
  demo: boolean;
}) {
  const { play } = useSound();
  const { folders, decks, cards } = useLibrary(demo);
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const folderHits = folders
      .filter((f) => !q || f.name.toLowerCase().includes(q))
      .map((f) => ({
        kind: "folder" as const,
        id: f.id,
        label: f.name,
        icon: f.icon,
        sub: "Folder",
      }));
    const deckHits = decks
      .filter((d) => !q || d.title.toLowerCase().includes(q))
      .map((d) => ({
        kind: "deck" as const,
        id: d.id,
        label: d.title,
        icon: d.icon,
        sub: `Deck · ${cards.filter((c) => c.deckId === d.id).length} cards`,
      }));
    return [...folderHits, ...deckHits].slice(0, 24);
  }, [query, folders, decks, cards]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] flex items-start justify-center px-4 pt-[12vh]"
    >
      <button
        type="button"
        aria-label="Close search"
        onClick={onClose}
        className="bg-background/60 absolute inset-0 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, y: -12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.98 }}
        transition={springs.overlay}
        className="border-border bg-surface relative w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl"
      >
        <div className="border-border flex items-center gap-2 border-b px-4 py-3">
          <SearchIcon size={16} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search folders and decks…"
            aria-label="Search"
            /*
             * The field is transparent and borderless by design — the panel's
             * whole header IS the search affordance. That left the focus ring
             * with no shape to follow, so it drew a bare rectangle across the
             * middle of the row and clipped against the divider below.
             *
             * `rounded-lg` plus a little padding gives the (now inset) ring a
             * silhouette that matches every other field in the product, and the
             * negative inline margin keeps the TEXT optically where it was so
             * the row's rhythm is unchanged.
             */
            className="-mx-1.5 min-w-0 flex-1 rounded-lg bg-transparent px-1.5 py-1 text-sm outline-none"
          />
          <kbd className="text-foreground-faint border-border rounded border px-1.5 py-0.5 text-[10px]">
            esc
          </kbd>
        </div>
        <div className="no-scrollbar max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="text-foreground-faint px-3 py-6 text-center text-sm">
              {query
                ? `Nothing matches “${query}”`
                : "Your library is empty — make a folder to begin."}
            </p>
          ) : (
            results.map((r) => (
              <button
                key={`${r.kind}-${r.id}`}
                type="button"
                onClick={() => {
                  play("click");
                  onClose();
                  if (r.kind === "deck") onGoDeck(r.id);
                  else onGoFolder(r.id);
                }}
                className="hover:bg-surface-raised flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left"
              >
                <IconGlyph value={r.icon} size={18} />
                <span className="min-w-0 flex-1 truncate text-sm">{r.label}</span>
                <span className="text-foreground-faint shrink-0 text-xs">{r.sub}</span>
              </button>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
