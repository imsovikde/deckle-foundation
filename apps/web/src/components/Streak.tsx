"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimation, useReducedMotion } from "motion/react";
import { activityIntensityPercent, durations, springs, stagger } from "@anneal/design";
import { cn } from "@/lib/utils";
import { useSound } from "./providers";
import { useMounted } from "./primitives";
import { Mascot } from "./icons";
import {
  MILESTONE_COPY,
  MONTH_LABELS,
  WEEKDAY_LABELS,
  bookCount,
  computeStreak,
  monthGrid,
  monthsOfYear,
  todayIso,
} from "@/lib/schedule";

const SPRING = springs.tilt;
/** Book spines, back to front — generated tokens, never literals (rule 14). */
const BOOK_FILLS = ["var(--book-fill-1)", "var(--book-fill-2)", "var(--book-fill-3)"];

/* ------------------------------------------------------------------ */
/* One day's stack of books                                            */
/* ------------------------------------------------------------------ */

export function DayGlyph({
  count,
  today = false,
  mended = false,
  milestone = false,
  delay = 0,
  size = 22,
}: {
  count: number;
  today?: boolean;
  mended?: boolean;
  milestone?: boolean;
  delay?: number;
  size?: number;
}) {
  const reduce = useReducedMotion() ?? false;
  const books = bookCount(count);

  return (
    <svg width={size} height={(34 * size) / 24} viewBox="0 0 24 34" fill="none" aria-hidden>
      {books === 0 && (
        <line
          x1={5}
          y1={31}
          x2={19}
          y2={31}
          stroke="var(--border-strong)"
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeDasharray="0.1 3.4"
        />
      )}
      {Array.from({ length: books }, (_, i) => {
        const y = 26 - 3 * i;
        const x = 4 + 0.9 * (i % 2 !== 0 ? 1 : 0) - 0.4 * (i % 3 === 0 ? 1 : 0);
        return (
          <motion.g
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduce
                ? { duration: durations.none }
                : { ...SPRING, delay: delay + stagger("day", i) }
            }
          >
            <rect
              x={x}
              y={y}
              width={16}
              height={4.5}
              rx={1.8}
              fill={BOOK_FILLS[i % 3]}
              stroke="var(--foreground)"
              strokeWidth={1.1}
            />
            {i === books - 1 && today && (
              <path
                d={`M${x + 2} ${y} h12`}
                stroke="var(--sunset-orange)"
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            )}
          </motion.g>
        );
      })}
      {mended && (
        <motion.rect
          x={5}
          y={28.2}
          width={14}
          height={4.6}
          rx={1}
          fill="var(--sunset-blush)"
          opacity={0.85}
          transform="rotate(-7 12 30.5)"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 0.85, scale: 1 }}
          transition={reduce ? { duration: durations.none } : { ...SPRING, delay }}
        />
      )}
      {milestone && (
        <circle cx={12} cy={Math.max(26 - 3 * books - 3, 3)} r={1.6} fill="var(--sunset-pink)" />
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Streak mascot                                                       */
/* ------------------------------------------------------------------ */

/**
 * The streak mascot. It used to live in the dock, drifting between three slots
 * and peeking up and down on a random timer. Three things were wrong with that
 * and all three are fixed here rather than carried forward:
 *
 *   - it animated AT REST in the persistent shell, which the quality gate for
 *     this slice forbids outright;
 *   - it was a focusable button inside an `aria-hidden` wrapper, which hides a
 *     control from assistive technology while leaving it in the tab order;
 *   - its hit area was 27 x 27, well under the 44 x 44 minimum.
 *
 * It now lives in the streak calendar, where the streak actually is. It is still
 * to be tapped and it still dances; it simply holds still until asked.
 */
export function StreakBuddy() {
  const reduce = useReducedMotion() ?? false;
  const mounted = useMounted();
  const { play } = useSound();
  const controls = useAnimation();
  const dancing = useRef(false);

  if (!mounted) return null;

  const dance = () => {
    if (reduce) {
      void controls.start({ scale: [1, 0.92, 1], transition: { duration: durations.base } });
      return;
    }
    if (dancing.current) return;
    dancing.current = true;
    play("pop");
    void controls
      .start({
        rotate: [0, -14, 12, -8, 8, -4, 0],
        y: [0, -8, 0, -6, 0, -3, 0],
        scaleY: [1, 0.9, 1.07, 0.95, 1.05, 1, 1],
        transition: {
          duration: durations.pulse,
          ease: "easeInOut",
          times: [0, 0.14, 0.3, 0.48, 0.66, 0.84, 1],
        },
      })
      .then(() => {
        dancing.current = false;
      });
  };

  return (
    <button
      type="button"
      aria-label="Your streak buddy - tap to say hi"
      onClick={dance}
      className="-m-1.5 flex size-11 shrink-0 items-center justify-center rounded-full"
    >
      <motion.span className="mascot-origin block" animate={controls}>
        <Mascot size={28} />
      </motion.span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Streak calendar                                                     */
/* ------------------------------------------------------------------ */

const MODULE_LABEL = {
  habits: "Habits",
  study: "Study",
  cards: "Cards",
} as const;

const EMPTY_COPY = {
  habits: "log a habit to start your skyline",
  study: "log a session to start your skyline",
  cards: "review a card to start your skyline",
} as const;

/**
 * The activity calendar overlay — `P2-S-36`, `P2-S-37`, `P2-S-38`.
 *
 * THREE CALENDARS, NEVER MERGED. `module` names which one this is, and its
 * `activity` map arrives already scoped to that module by `useAppNav`; nothing
 * in here can see another module's days. What IS shared is the grid — the book
 * glyph, the day cell and the intensity formula, none of them re-derived
 * (`P2-S-37`) — because the shape of a productive week should read the same
 * whatever produced it.
 *
 * WEEK, MONTH AND YEAR (`P2-S-38`). Week was the missing one, and it is the
 * scope a student actually looks at: the month answers "how has the term gone",
 * the week answers "am I doing enough right now". It carries the day's own
 * figure under each glyph, which the month has no room for at 320 px.
 */
export function ModuleCalendar({
  open,
  onClose,
  activity,
  module,
  format,
}: {
  open: boolean;
  onClose: () => void;
  activity: Record<string, number>;
  module: keyof typeof MODULE_LABEL;
  format: (value: number) => string;
}) {
  const [scope, setScope] = useState<"week" | "month" | "year">("month");
  const today = useMemo(() => todayIso(), []);
  const [year, month] = useMemo(() => {
    // todayIso() always returns "YYYY-MM-DD", so this parses to two real numbers.
    const [y, m] = today.split("-");
    return [Number(y), Number(m)] as const;
  }, [today]);

  const activeDays = useMemo(
    () =>
      new Set(
        Object.entries(activity)
          .filter(([, n]) => n > 0)
          .map(([d]) => d),
      ),
    [activity],
  );
  const streak = useMemo(() => computeStreak(activeDays, today), [activeDays, today]);
  const mended = useMemo(() => new Set(streak.mendedDays), [streak.mendedDays]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const weeks = monthGrid(year, month);
  const maxCount = Math.max(1, ...Object.values(activity));
  const weekDays = useMemo(() => {
    // 1970-01-01 was a Thursday, so a Monday-first index needs the +3 shift.
    const [y, m, d] = today.split("-").map(Number) as [number, number, number];
    const base = Date.UTC(y, m - 1, d);
    const offset = (((Math.round(base / 86_400_000) + 3) % 7) + 7) % 7;
    return Array.from({ length: 7 }, (_, i) =>
      new Date(base + (i - offset) * 86_400_000).toISOString().slice(0, 10),
    );
  }, [today]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="z-overlay fixed inset-0 flex items-center justify-center px-4"
        >
          <button
            type="button"
            aria-label="Close calendar"
            onClick={onClose}
            className="bg-background/60 absolute inset-0 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-label={`${MODULE_LABEL[module]} activity`}
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={springs.streakPop}
            className="border-border bg-surface relative max-h-[85dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border p-5 shadow-2xl"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="self-center">
                <StreakBuddy />
              </span>
              {scope === "year" ? (
                <h2 className="font-serif text-2xl">{year}</h2>
              ) : (
                <>
                  <h2 className="font-serif text-2xl">{MONTH_LABELS[month - 1]}</h2>
                  <span className="text-foreground-faint text-sm">{year}</span>
                </>
              )}
              <span className="text-foreground-faint text-[11px] tracking-[0.18em] uppercase">
                {MODULE_LABEL[module]}
              </span>
              <span className="text-foreground-weak ml-auto text-sm">
                {streak.current > 0 ? `${streak.current}-day streak` : "no streak yet"}
              </span>
            </div>

            {/*
             * Three scopes, all visible, all one tap (`ZF`). The old control
             * toggled between two, which made a third impossible without making
             * one of them cost two taps.
             */}
            <div
              role="radiogroup"
              aria-label="Calendar scope"
              className="mt-3 flex items-center gap-1"
            >
              {(["week", "month", "year"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={scope === s}
                  onClick={() => setScope(s)}
                  className={cn(
                    "transition-token-colors inline-flex min-h-11 items-center rounded-full px-3 text-xs capitalize",
                    scope === s
                      ? "bg-surface-raised text-foreground shadow-sm"
                      : "text-foreground-faint hover:text-foreground",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>

            {streak.milestone && (
              <p className="text-foreground-weak mt-1 text-sm">
                {MILESTONE_COPY[streak.milestone]} — nice.
              </p>
            )}

            {scope === "week" ? (
              <ul className="mt-4 grid grid-cols-7 gap-1">
                {weekDays.map((iso, i) => (
                  <li key={iso} className="flex flex-col items-center gap-0.5">
                    <span className="text-foreground-faint text-[10px]">{WEEKDAY_LABELS[i]}</span>
                    <DayGlyph
                      count={activity[iso] ?? 0}
                      today={iso === today}
                      mended={mended.has(iso)}
                      delay={0.01 * i}
                      size={24}
                    />
                    <span className="text-foreground-faint text-[10px] tabular-nums">
                      {iso.slice(8)}
                    </span>
                    <span className="w-full truncate text-center text-[10px] tabular-nums">
                      {(activity[iso] ?? 0) > 0 ? format(activity[iso] ?? 0) : "–"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : scope === "month" ? (
              <div className="mt-4">
                <div className="text-foreground-faint mb-1 grid grid-cols-7 text-center text-[11px]">
                  {WEEKDAY_LABELS.map((d, i) => (
                    <span key={i}>{d}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 justify-items-center gap-y-1">
                  {weeks.flat().map((iso, i) =>
                    iso === null ? (
                      <span key={i} className="text-foreground-faint/40 text-xs">
                        ····
                      </span>
                    ) : (
                      <DayGlyph
                        key={iso}
                        count={activity[iso] ?? 0}
                        today={iso === today}
                        mended={mended.has(iso)}
                        milestone={false}
                        delay={0.004 * i}
                        size={22}
                      />
                    ),
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {monthsOfYear(year).map((m) => (
                  <div key={m.month}>
                    <p className="text-foreground-weak mb-1 text-xs">{m.label}</p>
                    <div className="grid grid-cols-7 gap-[2px]">
                      {monthGrid(m.year, m.month)
                        .flat()
                        .map((iso, i) => {
                          const n = iso ? (activity[iso] ?? 0) : 0;
                          const intensity = activityIntensityPercent(n, maxCount);
                          return (
                            <span
                              key={i}
                              className={cn(
                                "aspect-square rounded-[2px]",
                                iso === null ? "day-cell-empty" : `day-cell-${intensity}`,
                                iso === today && "day-cell-today",
                              )}
                            />
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-foreground-faint mt-4 text-center text-xs">
              {activeDays.size === 0 ? EMPTY_COPY[module] : `${activeDays.size} active days`}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
