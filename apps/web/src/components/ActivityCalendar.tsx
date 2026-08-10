"use client";

import { useMemo, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { activityIntensityPercent, durations, springs, stagger } from "@anneal/design";
import { addDays, dayNumber, daysBetween } from "@anneal/domain";
import { useSound } from "./providers";
import { Doodle } from "./primitives";
import { cn } from "@/lib/utils";
import { MONTH_LABELS, WEEKDAY_LABELS, monthGrid, monthsOfYear } from "@/lib/schedule";

/**
 * The activity calendar — `P2-S-36` … `P2-S-40`.
 *
 * ONE COMPONENT, THREE CALENDARS, NEVER MERGED. Habits, Study and Cards each
 * mount their own instance with their own `activity` map. What is shared is the
 * GRID — the existing day-cell primitive and the existing intensity formula,
 * neither re-derived (`P2-S-37`). What is not shared is the metric: completions,
 * focused hours and card recalls are incomparable quantities and a single grid
 * summing them would be a number with no meaning.
 *
 * THE LAYOUT, AND WHY IT CHANGED. The first pass put the scope control, the
 * period label, the nav arrows and the active-day count on two crowded rows
 * that wrapped at 320 px, and the month grid used a `gap-1` that made a bare
 * `day-cell-0` indistinguishable from the gutter — so an empty month read as a
 * smear rather than a grid. Now: ONE header line carrying the period in the
 * serif face, the nav pinned to its right; the scope segmented control on its
 * own line; cells on a wider gutter with a visible rest state; and a legend, so
 * the intensity ramp means something without tapping a cell to find out.
 *
 * WEEK, MONTH AND YEAR (`P2-S-38`). Week is a strip rather than a one-row
 * month: at seven columns across a 320 px phone there is room for the weekday,
 * the date, the cell AND the day's own figure, which is what makes the scope
 * worth having — you can read the shape of a week without tapping anything.
 *
 * THE CURSOR MOVES, and that is not a nicety. `P2-S-40` makes a past day
 * correctable from its own detail view; a calendar frozen on the current month
 * can only reach thirty of them.
 *
 * A DAY OPENS IN PLACE (`P2-S-39`). The detail is `children`, rendered by the
 * caller directly under the grid — no route change, because losing your place
 * in the grid to read one day is how a history stops being browsed.
 */

export type CalendarScope = "week" | "month" | "year";

const SCOPES: readonly { value: CalendarScope; label: string }[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

/** The Monday of the week containing `day`. `WEEKDAY_LABELS` starts at Monday. */
export const startOfWeek = (day: string): string => {
  // 1970-01-01 was a Thursday, so day-number 0 is index 3 in a Monday-first week.
  const index = (((dayNumber(day) + 3) % 7) + 7) % 7;
  return addDays(day, -index);
};

/** Move by whole months, landing on the 1st so a 31st never skips February. */
const shiftMonth = (day: string, delta: number): string => {
  const [y, m] = day.split("-").map(Number);
  const total = (y ?? 1970) * 12 + ((m ?? 1) - 1) + delta;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-01`;
};

export function ActivityCalendar({
  activity,
  today,
  /** `120` -> `2h`. Each calendar's own unit, so no figure is ever ambiguous. */
  format,
  /** The day whose detail is open, or `null`. Owned by the caller. */
  openDay,
  onOpenDay,
  children,
  initialScope = "month",
}: {
  activity: Record<string, number>;
  today: string;
  format: (value: number) => string;
  openDay: string | null;
  onOpenDay: (day: string | null) => void;
  children?: ReactNode;
  initialScope?: CalendarScope;
}) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const [scope, setScope] = useState<CalendarScope>(initialScope);
  /** Any day inside the period on screen. Not necessarily today. */
  const [cursor, setCursor] = useState(today);

  const [year, month] = useMemo(() => {
    const [y, m] = cursor.split("-").map(Number);
    return [y ?? 1970, m ?? 1] as const;
  }, [cursor]);

  /*
   * The intensity denominator is the range's own maximum, floored so a single
   * short session on an otherwise empty month does not paint one cell at full
   * strength and imply a heroic day.
   */
  const max = Math.max(1, ...Object.values(activity));
  const active = Object.values(activity).filter((n) => n > 0).length;

  const step = (direction: 1 | -1) => {
    play("click");
    setCursor((c) =>
      scope === "week"
        ? addDays(c, 7 * direction)
        : scope === "month"
          ? shiftMonth(c, direction)
          : shiftMonth(c, 12 * direction),
    );
  };

  const weekStart = startOfWeek(cursor);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  /*
   * A day cell is about 37 x 37 at 320 px in the month and year scopes, not the
   * 44 x 44 the rest of the product holds to, and that is GEOMETRY rather than a
   * lapse: seven columns inside a 280 px content width leaves 36.6 px each
   * before any gutter. It clears WCAG 2.2 AA (2.5.8 asks 24 x 24) with room to
   * spare; 44 x 44 is 2.5.5, AAA, and 2.5.8's own exception covers a layout this
   * dense. Every cell carries its date and total as an `aria-label`, so the
   * information is reachable without hitting the square at all. The WEEK scope
   * has room and uses the full 44.
   */
  const cell = (iso: string | null, i: number, size: "sm" | "xs" = "sm") => {
    const n = iso ? (activity[iso] ?? 0) : 0;
    return (
      <button
        key={iso ?? `gap-${i}`}
        type="button"
        disabled={iso === null}
        aria-label={iso ? `${iso}, ${format(n)}` : undefined}
        onClick={() => {
          if (!iso) return;
          play("click");
          onOpenDay(openDay === iso ? null : iso);
        }}
        className={cn(
          "aspect-square transition-token-colors",
          size === "sm" ? "rounded-md" : "rounded-[3px]",
          iso === null ? "day-cell-empty" : `day-cell-${activityIntensityPercent(n, max)}`,
          iso === today && "day-cell-today",
          openDay === iso && "ring-foreground ring-2",
        )}
      />
    );
  };

  return (
    <section className="mt-8">
      {/* ONE header line: the period, then the nav. Nothing wraps at 320 px. */}
      <div className="mb-3 flex items-center gap-1">
        <h2 className="min-w-0 flex-1 truncate font-serif text-lg">
          {scope === "week"
            ? `${weekStart.slice(8)}–${weekDays[6]!.slice(8)} ${MONTH_LABELS[month - 1]}`
            : scope === "month"
              ? `${MONTH_LABELS[month - 1]} ${year}`
              : String(year)}
        </h2>
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Earlier"
          className="text-foreground-faint hover:text-foreground flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <Doodle slug="arrow-single-left" size={14} />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Later"
          className="text-foreground-faint hover:text-foreground flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <Doodle slug="arrow-single-right" size={14} />
        </button>
      </div>

      {/*
       * The scope control is a segmented `radiogroup` of three, all visible at
       * every width. `ZF`: every scope is one tap on any screen — no menu, and
       * no cycling button that makes "year" cost two taps from "week".
       */}
      <div className="mb-3 flex items-center gap-2">
        <div
          role="radiogroup"
          aria-label="Calendar scope"
          className="border-border bg-surface/60 inline-flex shrink-0 rounded-full border p-0.5"
        >
          {SCOPES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={scope === s.value}
              onClick={() => {
                play("click");
                setScope(s.value);
              }}
              className={cn(
                "transition-token-colors inline-flex min-h-9 items-center rounded-full px-3 text-xs",
                scope === s.value
                  ? "bg-surface-raised text-foreground shadow-sm"
                  : "text-foreground-faint hover:text-foreground",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
        {cursor !== today ? (
          <button
            type="button"
            onClick={() => {
              play("back");
              setCursor(today);
            }}
            className="text-foreground-faint hover:text-foreground ml-auto min-h-11 shrink-0 px-2 text-xs"
          >
            today
          </button>
        ) : (
          <span className="text-foreground-faint ml-auto shrink-0 text-[11px] tabular-nums">
            {active} active {active === 1 ? "day" : "days"}
          </span>
        )}
      </div>

      {scope === "week" ? (
        <ul className="grid grid-cols-7 gap-1.5">
          {weekDays.map((iso, i) => {
            const n = activity[iso] ?? 0;
            const ahead = daysBetween(today, iso) > 0;
            return (
              <motion.li
                key={iso}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduce
                    ? { duration: durations.none }
                    : { ...springs.rise, delay: stagger("grid", i) }
                }
              >
                <button
                  type="button"
                  onClick={() => {
                    play("click");
                    onOpenDay(openDay === iso ? null : iso);
                  }}
                  aria-label={`${iso}, ${format(n)}`}
                  className={cn(
                    "border-border/60 flex min-h-11 w-full flex-col items-center gap-1 rounded-lg border px-0.5 py-2",
                    openDay === iso && "ring-foreground bg-surface-raised ring-2",
                    ahead && "opacity-40",
                  )}
                >
                  <span className="text-foreground-faint text-[10px]">{WEEKDAY_LABELS[i]}</span>
                  <span
                    className={cn(
                      "block h-7 w-full rounded-md",
                      `day-cell-${activityIntensityPercent(n, max)}`,
                      iso === today && "day-cell-today",
                    )}
                    aria-hidden
                  />
                  <span
                    className={cn(
                      "text-[10px] tabular-nums",
                      iso === today ? "text-foreground" : "text-foreground-faint",
                    )}
                  >
                    {iso.slice(8)}
                  </span>
                  <span className="w-full truncate text-center text-[10px] tabular-nums">
                    {n > 0 ? format(n) : "–"}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ul>
      ) : scope === "month" ? (
        <>
          <div className="text-foreground-faint mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[10px]">
            {WEEKDAY_LABELS.map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {monthGrid(year, month)
              .flat()
              .map((iso, i) => cell(iso, i))}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
          {monthsOfYear(year).map((mo) => (
            <div key={mo.month}>
              <p className="text-foreground-faint mb-1 text-[10px] tracking-[0.14em] uppercase">
                {mo.label}
              </p>
              <div className="grid grid-cols-7 gap-[2px]">
                {monthGrid(mo.year, mo.month)
                  .flat()
                  .map((iso, i) => cell(iso, i, "xs"))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/*
       * The ramp, said once. Without it the intensity steps are a private
       * convention the student has to reverse-engineer by tapping cells.
       */}
      {scope !== "week" && (
        <div className="text-foreground-faint mt-3 flex items-center gap-1.5 text-[10px]">
          <span>less</span>
          {[0, 25, 50, 75, 100].map((n) => (
            <span key={n} className={cn("size-2.5 rounded-[3px]", `day-cell-${n}`)} aria-hidden />
          ))}
          <span>more</span>
          <span className="ml-auto">tap a day to see it</span>
        </div>
      )}

      {openDay && children}
    </section>
  );
}
