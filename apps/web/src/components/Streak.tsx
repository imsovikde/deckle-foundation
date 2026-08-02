"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimation, useReducedMotion } from "motion/react";
import { useSound } from "./providers";
import { useMounted } from "./primitives";
import { ChevronDownIcon, Mascot } from "./icons";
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

const SPRING = { type: "spring", stiffness: 300, damping: 26 } as const;
const BOOK_FILLS = ["#fff", "#efe5cf", "#e7d9be"];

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
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduce ? { duration: 0 } : { ...SPRING, delay: delay + 0.04 * i }}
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
          initial={reduce ? false : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 0.85, scale: 1 }}
          transition={reduce ? { duration: 0 } : { ...SPRING, delay }}
        />
      )}
      {milestone && (
        <circle cx={12} cy={Math.max(26 - 3 * books - 3, 3)} r={1.6} fill="var(--sunset-pink)" />
      )}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Mascot that peeks above the dock                                    */
/* ------------------------------------------------------------------ */

const POSE_Y = { down: 30, peek: 12, up: 4, dance: 1 } as const;
const SLOTS = ["2px", "calc(50% - 14px)", "calc(100% - 29px)"] as const;

export function StreakBuddy({
  hidden = false,
  risen = false,
}: {
  hidden?: boolean;
  risen?: boolean;
}) {
  const reduce = useReducedMotion() ?? false;
  const mounted = useMounted();
  const { play } = useSound();
  const [pose, setPose] = useState<keyof typeof POSE_Y>(reduce ? "peek" : "down");
  const [slot, setSlot] = useState(1);
  const controls = useAnimation();
  const dancing = useRef(false);

  // Random peek-a-boo loop.
  useEffect(() => {
    if (reduce) return;
    let timer: ReturnType<typeof setTimeout>;
    let up = false;

    const cycle = () => {
      if (dancing.current) {
        timer = setTimeout(cycle, 1200);
        return;
      }
      up = !up;
      if (up) {
        setPose("peek");
        timer = setTimeout(cycle, 1800 + 1500 * Math.random());
      } else {
        setPose("down");
        setSlot((prev) => {
          // `others` always has exactly 2 elements (prev is one of 0, 1, 2, filtered out),
          // so the computed index is always in bounds; `?? prev` is an inert fallback.
          const others = [0, 1, 2].filter((s) => s !== prev);
          return others[Math.floor(Math.random() * others.length)] ?? prev;
        });
        timer = setTimeout(cycle, 3600 + 4200 * Math.random());
      }
    };

    timer = setTimeout(cycle, 2600 + 2600 * Math.random());
    return () => clearTimeout(timer);
  }, [reduce]);

  if (!mounted) return null;

  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-[calc(100%+4px)] h-[36px] overflow-hidden"
    >
      <motion.span
        className="absolute bottom-0"
        initial={false}
        animate={{ left: reduce ? "45%" : (SLOTS[slot] ?? SLOTS[0]) }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 190, damping: 22 }}
      >
        <motion.button
          type="button"
          aria-label="Your streak buddy - click to say hi"
          onClick={() => {
            if (reduce) {
              controls.start({ scale: [1, 0.92, 1], transition: { duration: 0.3 } });
              return;
            }
            if (dancing.current) return;
            dancing.current = true;
            play("pop");
            setPose("dance");
            controls
              .start({
                rotate: [0, -14, 12, -8, 8, -4, 0],
                y: [0, -8, 0, -6, 0, -3, 0],
                scaleY: [1, 0.9, 1.07, 0.95, 1.05, 1, 1],
                transition: {
                  duration: 1.15,
                  ease: "easeInOut",
                  times: [0, 0.14, 0.3, 0.48, 0.66, 0.84, 1],
                  delay: 0.12,
                },
              })
              .then(() => {
                dancing.current = false;
                setPose("peek");
              });
          }}
          className="pointer-events-auto block"
          initial={false}
          animate={{
            y: hidden
              ? POSE_Y.down
              : pose === "dance"
                ? POSE_Y.dance
                : risen
                  ? POSE_Y.up
                  : POSE_Y[pose],
          }}
          transition={reduce ? { duration: 0 } : SPRING}
        >
          <motion.span
            className="block"
            style={{ transformOrigin: "bottom center" }}
            animate={controls}
          >
            <Mascot size={27} />
          </motion.span>
        </motion.button>
      </motion.span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Streak calendar                                                     */
/* ------------------------------------------------------------------ */

export function StreakCalendar({
  open,
  onClose,
  activity,
}: {
  open: boolean;
  onClose: () => void;
  activity: Record<string, number>;
}) {
  const [scope, setScope] = useState<"month" | "year">("month");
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center px-4"
        >
          <button
            type="button"
            aria-label="Close calendar"
            onClick={onClose}
            className="bg-background/60 absolute inset-0 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ type: "spring", visualDuration: 0.28, bounce: 0.18 }}
            className="border-border bg-surface relative w-full max-w-md rounded-2xl border p-5 shadow-2xl"
          >
            <div className="flex items-baseline gap-2">
              {scope === "month" ? (
                <>
                  <h2 className="font-serif text-2xl">{MONTH_LABELS[month - 1]}</h2>
                  <span className="text-foreground-faint text-sm">{year}</span>
                </>
              ) : (
                <h2 className="font-serif text-2xl">{year}</h2>
              )}
              <span className="text-foreground-weak ml-auto text-sm">
                {streak.current > 0 ? `${streak.current}-day streak` : "no streak yet"}
              </span>
              <button
                type="button"
                onClick={() => setScope((s) => (s === "month" ? "year" : "month"))}
                className="text-foreground-weak hover:text-foreground inline-flex items-center gap-1 text-sm"
              >
                {scope === "month" ? "whole year" : "this month"}
                <ChevronDownIcon size={14} />
              </button>
            </div>

            {streak.milestone && (
              <p className="text-foreground-weak mt-1 text-sm">
                {MILESTONE_COPY[streak.milestone]} — nice.
              </p>
            )}

            {scope === "month" ? (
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
              <div className="mt-4 grid grid-cols-4 gap-3">
                {monthsOfYear(year).map((m) => (
                  <div key={m.month}>
                    <p className="text-foreground-weak mb-1 text-xs">{m.label}</p>
                    <div className="grid grid-cols-7 gap-[2px]">
                      {monthGrid(m.year, m.month)
                        .flat()
                        .map((iso, i) => {
                          const n = iso ? (activity[iso] ?? 0) : 0;
                          const intensity = n === 0 ? 0 : Math.min(1, 0.25 + (n / maxCount) * 0.75);
                          return (
                            <span
                              key={i}
                              className="aspect-square rounded-[2px]"
                              style={{
                                backgroundColor:
                                  iso === null
                                    ? "transparent"
                                    : n === 0
                                      ? "var(--border)"
                                      : `color-mix(in srgb, var(--sunset-orange) ${intensity * 100}%, transparent)`,
                                outline:
                                  iso === today ? "1px solid var(--foreground-weak)" : undefined,
                              }}
                            />
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-foreground-faint mt-4 text-center text-xs">
              {activeDays.size === 0
                ? "review a card to start your skyline"
                : `${activeDays.size} active days`}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
