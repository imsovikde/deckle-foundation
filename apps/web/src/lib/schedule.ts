/** FSRS scheduling + streak maths (bundle modules 88857 / 48186 / 34983). */

import { createEmptyCard, fsrs, generatorParameters, Rating, type Card as FsrsCard } from "ts-fsrs";
import type { Card } from "./store";

const scheduler = fsrs(generatorParameters({ request_retention: 0.9 }));

export const GRADES = [
  { key: "again", label: "Again", rating: Rating.Again },
  { key: "hard", label: "Hard", rating: Rating.Hard },
  { key: "good", label: "Good", rating: Rating.Good },
  { key: "easy", label: "Easy", rating: Rating.Easy },
] as const;

export type GradeKey = (typeof GRADES)[number]["key"];

const toFsrs = (card: Card): FsrsCard => {
  const empty = createEmptyCard(new Date(card.lastReview ?? Date.now()));
  return {
    ...empty,
    due: new Date(card.due),
    stability: card.stability || empty.stability,
    difficulty: card.difficulty || empty.difficulty,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    // ts-fsrs's `last_review` is optional but, under exactOptionalPropertyTypes, must
    // never be explicitly `undefined` — omit the key entirely when there's no review yet.
    ...(card.lastReview ? { last_review: new Date(card.lastReview) } : {}),
  };
};

/** Apply a grade and return the updated card plus the human-readable interval. */
export function gradeCard(card: Card, grade: GradeKey, now = new Date()) {
  const rating = GRADES.find((g) => g.key === grade)!.rating;
  const result = scheduler.next(toFsrs(card), now, rating);
  const next = result.card;

  const updated: Card = {
    ...card,
    due: next.due.getTime(),
    stability: next.stability,
    difficulty: next.difficulty,
    reps: next.reps,
    lapses: next.lapses,
    lastReview: now.getTime(),
    state: next.state as Card["state"],
  };

  return { card: updated, interval: describeInterval(next.due.getTime() - now.getTime()) };
}

/** Preview each grade's resulting interval without committing. */
export function previewIntervals(card: Card, now = new Date()) {
  const out = {} as Record<GradeKey, string>;
  for (const g of GRADES) {
    const result = scheduler.next(toFsrs(card), now, g.rating);
    out[g.key] = describeInterval(result.card.due.getTime() - now.getTime());
  }
  return out;
}

function describeInterval(ms: number) {
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo`;
  return `${Math.round(months / 12)}y`;
}

export const isDue = (card: Card, now = Date.now()) => card.due <= now;

/* ------------------------------------------------------------------ */
/* Calendar / streak                                                   */
/* ------------------------------------------------------------------ */

const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day as yyyy-mm-dd. */
export const todayIso = (tz?: string, at: Date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);

const isoToUtc = (iso: string) => {
  // iso is always a well-formed "YYYY-MM-DD" string (see todayIso / monthGrid).
  const [y, m, d] = iso.split("-");
  return Date.UTC(Number(y), Number(m) - 1, Number(d));
};

const utcToIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const prevDay = (iso: string) => utcToIso(isoToUtc(iso) - DAY);

const weekStart = (iso: string) => {
  const ms = isoToUtc(iso);
  const dow = new Date(ms).getUTCDay();
  return utcToIso(ms - ((dow + 6) % 7) * DAY);
};

export const MILESTONES = [100, 30, 7];

export const MILESTONE_COPY: Record<number, string> = {
  7: "a whole week",
  30: "a whole month",
  100: "one hundred days",
};

/**
 * Walk backwards from today. A single missed day is forgiven ("mended") once per
 * calendar week, so an accidental skip doesn't nuke a long streak.
 */
export function computeStreak(activeDays: Set<string>, today: string) {
  const activeToday = activeDays.has(today);
  let cursor = activeToday ? today : prevDay(today);
  let current = 0;
  const mendedDays: string[] = [];
  const mendedWeeks = new Set<string>();

  for (;;) {
    if (activeDays.has(cursor)) {
      current += 1;
    } else {
      const week = weekStart(cursor);
      if (mendedWeeks.has(week) || !activeDays.has(prevDay(cursor))) break;
      mendedWeeks.add(week);
      mendedDays.push(cursor);
      current += 1;
    }
    cursor = prevDay(cursor);
  }

  return {
    current,
    activeToday,
    mendedDays: mendedDays.reverse(),
    milestone: activeToday && MILESTONES.includes(current) ? current : null,
  };
}

export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
export const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

/** Monday-first month grid, padded to whole weeks. `null` = blank cell. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: days }, (_, i) => `${year}-${pad(month)}-${pad(i + 1)}`),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export const monthsOfYear = (year: number) =>
  MONTH_LABELS.map((label, i) => ({ year, month: i + 1, label }));

/** Books in a day's stack — the streak "skyline" glyph. */
export const bookCount = (reviews: number) =>
  reviews <= 0 ? 0 : Math.min(9, Math.ceil(Math.sqrt(reviews)));
