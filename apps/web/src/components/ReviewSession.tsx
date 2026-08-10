"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { durations, pressScale, springs } from "@anneal/design";
import { ChromeControls, LogoCorner, SunsetAura } from "./Chrome";
import { BottomBar } from "./BottomBar";
import { useAppNav } from "./AppNav";
import { ArrowLeftIcon } from "./icons";
import { useSound } from "./providers";
import { LoadingOrb } from "./LoadingOrb";
import { useLibrary, type Card } from "@/lib/store";
import {
  GRADES,
  gradeCard,
  isDue,
  previewIntervals,
  todayIso,
  type GradeKey,
} from "@/lib/schedule";

const SPRING = springs.review;

const GRADE_KEYS: Record<string, GradeKey> = {
  "1": "again",
  "2": "hard",
  "3": "good",
  "4": "easy",
};

export function ReviewSession({
  title,
  backHref,
  filter,
  demo = false,
}: {
  title: string;
  backHref: string;
  filter: (c: Card) => boolean;
  demo?: boolean;
}) {
  const db = useLibrary(demo);
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  // The application has exactly two roots, and a review always belongs to one.
  const { destinations, streak, onStreak, onSearch, calendar, search } = useAppNav({
    basePath: demo ? "/demo" : "/app",
    demo,
  });

  // Cards already graded this session, so a re-scheduled card can't come back around.
  const [reviewed, setReviewed] = useState<ReadonlySet<string>>(() => new Set());
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(0);

  const queue = useMemo(
    () => db.cards.filter((c) => filter(c) && isDue(c) && !reviewed.has(c.id)),
    [db.cards, reviewed, filter],
  );

  const card = queue[0] ?? null;

  const intervals = useMemo(
    () => (card && revealed ? previewIntervals(card) : null),
    [card, revealed],
  );

  const grade = useCallback(
    (key: GradeKey) => {
      if (!card) return;
      play("grade");
      const { card: next } = gradeCard(card, key);
      db.recordReview(next, todayIso());
      setReviewed((prev) => new Set(prev).add(card.id));
      setDone((n) => n + 1);
      setRevealed(false);
    },
    [card, db, play],
  );

  const reveal = useCallback(() => {
    if (revealed) return;
    play("flip");
    setRevealed(true);
  }, [revealed, play]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        reveal();
        return;
      }
      const gradeKey = GRADE_KEYS[e.key];
      if (revealed && gradeKey) {
        e.preventDefault();
        grade(gradeKey);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reveal, grade, revealed]);

  // Total stays stable across the session: each grade moves one card from queue to done.
  const total = done + queue.length;
  const index = done;
  const finished = total > 0 && queue.length === 0;

  return (
    <main className="pad-bottom-bar-tools relative flex min-h-dvh w-full flex-col pt-14">
      <SunsetAura />
      <LogoCorner />
      <ChromeControls onSearch={onSearch} streak={streak} onStreak={onStreak} />

      <div className="mx-auto w-full max-w-2xl px-6">
        <Link
          href={backHref}
          onClick={() => play("back")}
          className="group text-foreground-faint hover:text-foreground inline-flex min-h-11 items-center gap-1.5 text-sm transition-colors"
        >
          <span className="transition-transform group-hover:-translate-x-0.5">
            <ArrowLeftIcon size={13} />
          </span>
          <span className="truncate">{title}</span>
        </Link>
      </div>

      {/* progress rail */}
      {total > 0 && !finished && (
        <div className="mx-auto mt-6 w-full max-w-2xl px-6">
          <div className="bg-border h-[3px] w-full overflow-hidden rounded-full">
            <motion.div
              className="bar-sunset-x h-full rounded-full"
              initial={false}
              animate={{ width: `${(index / total) * 100}%` }}
              transition={reduce ? { duration: durations.none } : SPRING}
            />
          </div>
          <p className="text-foreground-faint mt-2 text-center text-[11px] tracking-[0.18em] uppercase">
            {index + 1} of {total}
          </p>
        </div>
      )}

      <div className="flex flex-1 items-center justify-center px-6 py-8">
        {finished || total === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING}
            className="text-center"
          >
            <h1 className="font-serif text-3xl">{total === 0 ? "Nothing due" : "Done for now"}</h1>
            <p className="text-foreground-weak mt-2 text-sm">
              {total === 0
                ? "Add some cards, or come back when something is scheduled."
                : `${done} card${done === 1 ? "" : "s"} reviewed. Your skyline just grew.`}
            </p>
            <Link
              href={backHref}
              onClick={() => play("back")}
              className="sunset-fill mt-6 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset"
            >
              Back to {title.toLowerCase()}
            </Link>
          </motion.div>
        ) : card ? (
          <div className="w-full max-w-xl">
            {/* Keyed on the card only — revealing the answer expands in place
                rather than swapping the whole card out. */}
            <AnimatePresence mode="wait">
              <motion.button
                key={card.id}
                type="button"
                onClick={reveal}
                initial={{ opacity: 0, y: 18, rotateX: -6 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -14, filter: "blur(3px)" }}
                transition={SPRING}
                style={{ transformPerspective: 1000 }}
                /*
                 * `P2-C-06` — A 600-CHARACTER ANSWER MUST NOT BREAK THIS.
                 *
                 * The card is capped at the viewport minus its chrome
                 * (`max-h-[60dvh]`) and the CONTENT scrolls inside it, so a long
                 * answer never grows the card, never pushes the grading row off
                 * the bottom, and never moves the dock. `dvh` rather than `vh`
                 * because the mobile URL bar changes the viewport and `vh` does
                 * not notice. `overscroll-contain` stops a flick at the end of
                 * the answer from scrolling the page behind it.
                 */
                className="border-border bg-surface flex max-h-[60dvh] min-h-[16rem] w-full cursor-pointer flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border p-6 text-center shadow-lg shadow-black/[0.06] sm:p-8 dark:shadow-black/40"
              >
                <p className="w-full shrink-0 font-serif text-2xl leading-snug break-words hyphens-auto">
                  {card.front}
                </p>
                {revealed ? (
                  <motion.span
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={SPRING}
                    className="flex min-h-0 w-full flex-1 flex-col items-center gap-4"
                  >
                    <span className="bg-border h-px w-16 shrink-0" />
                    <span className="no-scrollbar text-foreground-weak block w-full min-h-0 flex-1 overflow-y-auto overscroll-contain text-lg leading-snug break-words hyphens-auto">
                      {card.back}
                    </span>
                  </motion.span>
                ) : (
                  <span className="text-foreground-faint mt-2 text-[11px] tracking-[0.18em] uppercase">
                    tap or press space
                  </span>
                )}
              </motion.button>
            </AnimatePresence>
          </div>
        ) : (
          <LoadingOrb />
        )}
      </div>

      {/*
        Tier 2 — the review's own tools: reveal, then rate. These were laid out
        in the page flow below the card, which on a phone puts the four things
        you actually press wherever the card happens to end. Anchoring them here
        keeps every rating inside the one-handed thumb arc at 320 px, and keeps
        the interval preview, which is the reason to prefer a chip over an icon.
      */}
      <BottomBar
        destinations={destinations}
        {...(card && !finished
          ? {
              tools: revealed ? (
                <div className="grid w-full grid-cols-4 gap-1">
                  {GRADES.map((g, i) => (
                    <motion.button
                      key={g.key}
                      type="button"
                      onClick={() => grade(g.key)}
                      {...(reduce ? {} : { whileHover: { y: -3 } })}
                      whileTap={{ scale: 0.95 }}
                      transition={springs.chip}
                      className="hover:bg-surface-raised flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5"
                    >
                      <span className="text-xs leading-none font-medium">{g.label}</span>
                      <span className="text-foreground-faint text-[10px] leading-none tabular-nums">
                        {intervals?.[g.key] ?? "—"}
                      </span>
                      <span className="text-foreground-faint/70 text-[9px] leading-none">
                        {i + 1}
                      </span>
                    </motion.button>
                  ))}
                </div>
              ) : (
                <motion.button
                  type="button"
                  onClick={reveal}
                  whileTap={{ scale: pressScale.tapSoft }}
                  transition={springs.control}
                  className="sunset-fill flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset"
                >
                  Reveal
                </motion.button>
              ),
            }
          : {})}
      />
      {calendar}
      {search}
    </main>
  );
}
