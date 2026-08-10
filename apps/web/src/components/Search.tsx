"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { durations, springs, stagger } from "@anneal/design";
import { useSound } from "./providers";
import { Doodle, IconGlyph } from "./primitives";
import { SearchIcon } from "./icons";
import { cn } from "@/lib/utils";
import { useLibrary } from "@/lib/store";
import { useStudy } from "@/lib/study-client";
import { useHabits } from "@/lib/habits-client";

/**
 * Search — one palette, every destination, everything in the account.
 *
 * WHAT WAS WRONG, AND IT WAS NOT COSMETIC. The search control in the top chrome
 * was wired to `() => {}` on Study, Habits and Review — a button that looked
 * live, took a tap, and did nothing — and on a deck it navigated back to the
 * library instead of searching. Where it did open, it searched folders and decks
 * only, so a student with forty chapters could not find one. A global control
 * that works on two screens out of five is worse than no global control,
 * because it teaches you not to reach for it.
 *
 * So it now searches SUBJECTS, CHAPTERS, DECKS, FOLDERS and HABITS, and it is
 * mounted once in the chrome that every destination already renders.
 *
 * THE DOUBLE BORDER (the thing you see first). The field sat inside a bordered
 * panel and drew its own focus ring — and it autofocuses, so there were always
 * two rounded rectangles nested two centimetres apart. The ring now belongs to
 * the SHELL via `:focus-within` (`.field-shell` / `.field-bare`, generated in
 * `@anneal/design`), drawn inset. One border, still fully enclosing the focused
 * control, so nothing is lost but the second rectangle.
 *
 * MOBILE IS THE REFERENCE (rule 2). The panel is anchored to the TOP on a
 * phone, because the keyboard comes up from the bottom and a centred dialog
 * ends up behind it. Results scroll beneath the field in the space that is
 * left, every row is 44 px, and the safe-area inset is honoured. On `sm` and
 * up it floats.
 */

type Hit = {
  readonly id: string;
  readonly kind: "subject" | "chapter" | "deck" | "folder" | "habit";
  readonly label: string;
  readonly context: string;
  readonly icon: string;
  readonly href: string;
};

const KIND_LABEL: Record<Hit["kind"], string> = {
  subject: "Subject",
  chapter: "Chapter",
  deck: "Deck",
  folder: "Folder",
  habit: "Habit",
};

/** The order groups appear in. Study leads because it has the most rows. */
const KIND_ORDER: readonly Hit["kind"][] = ["subject", "chapter", "deck", "folder", "habit"];

export function SearchPalette({
  open,
  onClose,
  basePath,
  demo = false,
}: {
  open: boolean;
  onClose: () => void;
  basePath: string;
  demo?: boolean;
}) {
  return (
    <AnimatePresence>
      {open && <Palette onClose={onClose} basePath={basePath} demo={demo} />}
    </AnimatePresence>
  );
}

function Palette({
  onClose,
  basePath,
  demo,
}: {
  onClose: () => void;
  basePath: string;
  demo: boolean;
}) {
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const { play } = useSound();
  const db = useLibrary(demo);
  const study = useStudy();
  const habits = useHabits();

  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  /*
   * Everything searchable, built once per keystroke rather than per group, so
   * the ranking below can see the whole set. `deckCards` is precomputed because
   * counting per deck inside the map is quadratic on a real library.
   */
  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (s: string) => q === "" || s.toLowerCase().includes(q);

    const cardsPerDeck = new Map<string, number>();
    for (const c of db.cards) cardsPerDeck.set(c.deckId, (cardsPerDeck.get(c.deckId) ?? 0) + 1);

    const out: Hit[] = [];

    for (const s of study.subjects) {
      if (!match(s.name)) continue;
      out.push({
        id: s.id,
        kind: "subject",
        label: s.name,
        context: `${study.treeFor(s.id).filter((n) => n.planningUnit).length} chapters`,
        icon: s.icon,
        href: `${basePath}/study`,
      });
    }

    for (const n of study.nodes) {
      if (!n.planningUnit || !match(n.name)) continue;
      const subject = study.subjectById(n.subjectId);
      // A subject's own implicit first node duplicates the subject row.
      if (subject && subject.name === n.name) continue;
      out.push({
        id: n.id,
        kind: "chapter",
        label: n.name,
        context: subject?.name ?? "",
        icon: subject?.icon ?? "note",
        href: `${basePath}/study`,
      });
    }

    for (const d of db.decks) {
      if (!match(d.title)) continue;
      out.push({
        id: d.id,
        kind: "deck",
        label: d.title,
        context: `${cardsPerDeck.get(d.id) ?? 0} cards`,
        icon: d.icon,
        href: `${basePath}/decks/${d.id}`,
      });
    }

    for (const f of db.folders) {
      if (!match(f.name)) continue;
      out.push({
        id: f.id,
        kind: "folder",
        label: f.name,
        context: `${db.decks.filter((d) => d.folderId === f.id).length} decks`,
        icon: f.icon,
        href: `${basePath}/folders/${f.id}`,
      });
    }

    for (const h of habits.habits) {
      if (!match(h.name)) continue;
      out.push({
        id: h.id,
        kind: "habit",
        label: h.name,
        context: "Habit",
        icon: h.icon ?? "tick",
        href: `${basePath}/habits`,
      });
    }

    /*
     * A prefix match beats a match in the middle, because that is what someone
     * typing three letters means. Everything else keeps its group order, which
     * is stable and therefore predictable under the keyboard.
     */
    if (q !== "") {
      out.sort((a, b) => {
        const rank = (h: Hit) => (h.label.toLowerCase().startsWith(q) ? 0 : 1);
        return rank(a) - rank(b);
      });
    }
    return out.slice(0, 40);
  }, [query, db.cards, db.decks, db.folders, study, habits.habits, basePath]);

  /** Grouped for display, in a fixed order, from the ranked flat list. */
  const groups = useMemo(
    () =>
      KIND_ORDER.map((kind) => ({ kind, rows: hits.filter((h) => h.kind === kind) })).filter(
        (g) => g.rows.length > 0,
      ),
    [hits],
  );

  /** The flat order the keyboard walks, matching what is rendered. */
  const flat = useMemo(() => groups.flatMap((g) => g.rows), [groups]);

  const go = useCallback(
    (hit: Hit) => {
      play("click");
      onClose();
      router.push(hit.href);
    },
    [onClose, play, router],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => {
          if (flat.length === 0) return 0;
          const next = e.key === "ArrowDown" ? i + 1 : i - 1;
          return (next + flat.length) % flat.length;
        });
        return;
      }
      if (e.key === "Enter") {
        const hit = flat[active];
        if (hit) {
          e.preventDefault();
          go(hit);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flat, active, go, onClose]);

  // Keep the highlighted row in view when the keyboard walks past the fold.
  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);

  let cursor = -1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={reduce ? { duration: durations.none } : { duration: durations.fast }}
      className="z-overlay fixed inset-0 flex items-start justify-center sm:pt-[10vh]"
    >
      <button
        type="button"
        aria-label="Close search"
        onClick={onClose}
        className="bg-background/70 absolute inset-0 backdrop-blur-sm"
      />

      <motion.div
        role="dialog"
        aria-label="Search"
        initial={reduce ? false : { opacity: 0, y: -10, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6, scale: 0.99 }}
        transition={reduce ? { duration: durations.none } : springs.overlay}
        className="border-border bg-surface relative flex max-h-dvh w-full flex-col overflow-hidden border-b shadow-2xl sm:max-h-[70dvh] sm:max-w-xl sm:rounded-2xl sm:border"
      >
        {/*
         * `.field-shell` owns the focus ring; the input inside it draws none.
         * That is the whole of the double-border fix, and it is a generated
         * class rather than an inline style so the CSP cannot block it.
         */}
        <div className="field-shell border-border flex shrink-0 items-center gap-2.5 border-b px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:pt-3">
          <span className="text-foreground-faint shrink-0">
            <SearchIcon size={17} />
          </span>
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              // The highlight resets HERE rather than in an effect on `query`:
              // a synchronous setState inside an effect cascades a second
              // render, and the reset belongs to the event that caused it.
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Chapters, decks, habits…"
            aria-label="Search everything"
            aria-controls="search-results"
            className="field-bare min-w-0 flex-1 bg-transparent py-1 text-base outline-none sm:text-sm"
          />
          {query !== "" && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActive(0);
              }}
              aria-label="Clear"
              className="text-foreground-faint hover:text-foreground -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full"
            >
              <Doodle slug="cross" size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-foreground-faint hover:text-foreground -mr-1 min-h-11 shrink-0 px-1 text-xs sm:hidden"
          >
            Cancel
          </button>
        </div>

        <div
          ref={listRef}
          id="search-results"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        >
          {flat.length === 0 ? (
            <p className="text-foreground-faint px-3 py-10 text-center text-sm">
              {query ? `Nothing matches “${query}”` : "Type to find a chapter, a deck, or a habit."}
            </p>
          ) : (
            groups.map((group) => (
              <section key={group.kind} className="mb-1">
                <p className="text-foreground-faint px-3 pt-2 pb-1 text-[10px] tracking-[0.18em] uppercase">
                  {KIND_LABEL[group.kind]}
                </p>
                <ul>
                  {group.rows.map((hit) => {
                    cursor += 1;
                    const index = cursor;
                    return (
                      <motion.li
                        key={`${hit.kind}-${hit.id}`}
                        initial={reduce ? false : { opacity: 0, y: 3 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={
                          reduce
                            ? { duration: durations.none }
                            : { ...springs.rise, delay: stagger("row", index) }
                        }
                      >
                        <button
                          type="button"
                          data-active={index === active}
                          onPointerEnter={() => setActive(index)}
                          onClick={() => go(hit)}
                          className={cn(
                            "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left",
                            index === active ? "bg-surface-raised" : "hover:bg-surface-raised/60",
                          )}
                        >
                          <IconGlyph value={hit.icon} size={17} />
                          <span className="min-w-0 flex-1 truncate text-sm">{hit.label}</span>
                          <span className="text-foreground-faint shrink-0 text-[11px]">
                            {hit.context}
                          </span>
                        </button>
                      </motion.li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
