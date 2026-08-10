/**
 * Card scheduling — `P2-C-10`, `P2-S-10`.
 *
 * ONE FSRS IMPLEMENTATION, AND IT LIVES IN `packages/domain`. This module used
 * to call `ts-fsrs` directly while the planner used the domain's own FSRS-6, so
 * the product carried TWO schedulers: same algorithm, two code paths, and
 * nothing keeping them in step as parameters change. `P2-C-10` says cards use
 * "the same implementation as `P2-S-10`", and this is what makes that true
 * rather than aspirational. `ts-fsrs` remains a dependency for ONE purpose — the
 * parity test that proves the domain's implementation is faithful.
 *
 * WHAT THE DOMAIN OWNS: the memory model. Stability, difficulty, the forgetting
 * curve, and the interval inversion — pure, replayable, and shared with the
 * planner's tier 2.
 *
 * WHAT THIS FILE OWNS: the STEP POLICY. How long a card in learning waits
 * before its next look is a product decision, not a memory-model one, and it
 * needs a wall clock that `packages/domain` is forbidden from touching (rule 7).
 * Keeping the two apart is what lets the scheduler stay pure.
 */

import {
  DEFAULT_FSRS_PARAMETERS,
  nextIntervalDays,
  reviewCard,
  type Grade,
  type Memory,
} from "@anneal/domain";
import type { Card } from "./store";

/** `P2-S-14`'s default. Cards are not exam-anchored; nodes are. */
const REQUEST_RETENTION = 0.9;

export const GRADES = [
  { key: "again", label: "Again", grade: 1 },
  { key: "hard", label: "Hard", grade: 2 },
  { key: "good", label: "Good", grade: 3 },
  { key: "easy", label: "Easy", grade: 4 },
] as const;

export type GradeKey = (typeof GRADES)[number]["key"];

const MINUTE = 60_000;
// `DAY` is declared with the streak helpers further down and shared.

/** New / learning / review / relearning, as the store already records them. */
const NEW = 0;
const LEARNING = 1;
const REVIEW = 2;
const RELEARNING = 3;

/**
 * The learning ladder, in minutes.
 *
 * Short steps exist because a card you have just met needs to come back inside
 * the same sitting, and a day-scale interval on a brand-new item throws away the
 * one cheap chance to consolidate it. `Easy` skips the ladder entirely.
 */
const AGAIN_MINUTES = 1;
const HARD_MINUTES = 6;
const GOOD_MINUTES = 10;

const memoryOf = (card: Card): Memory | null =>
  card.stability > 0 && card.difficulty > 0
    ? { stability: card.stability, difficulty: card.difficulty }
    : null;

/** Whole days since the last review — the unit the memory model works in. */
const elapsedDays = (card: Card, now: number): number =>
  card.lastReview === null ? 0 : Math.max(0, Math.floor((now - card.lastReview) / DAY));

/** What the next state and due date are, without writing anything. */
function schedule(card: Card, grade: Grade, now: number) {
  const memory = reviewCard(memoryOf(card), elapsedDays(card, now), grade, DEFAULT_FSRS_PARAMETERS);
  const interval = nextIntervalDays(REQUEST_RETENTION, memory.stability, DEFAULT_FSRS_PARAMETERS);

  let state: Card["state"];
  let due: number;

  if (card.state === REVIEW && grade === 1) {
    // A lapse drops back into relearning rather than straight to a long interval.
    state = RELEARNING;
    due = now + GOOD_MINUTES * MINUTE;
  } else if (card.state === NEW || card.state === LEARNING || card.state === RELEARNING) {
    if (grade === 1) {
      state = card.state === RELEARNING ? RELEARNING : LEARNING;
      due = now + AGAIN_MINUTES * MINUTE;
    } else if (grade === 2) {
      state = card.state === RELEARNING ? RELEARNING : LEARNING;
      due = now + HARD_MINUTES * MINUTE;
    } else if (grade === 3 && card.state === NEW) {
      state = LEARNING;
      due = now + GOOD_MINUTES * MINUTE;
    } else {
      state = REVIEW;
      due = now + interval * DAY;
    }
  } else {
    state = REVIEW;
    due = now + interval * DAY;
  }

  return { memory, state, due };
}

/** Apply a grade and return the updated card plus the human-readable interval. */
export function gradeCard(card: Card, grade: GradeKey, now = new Date()) {
  const entry = GRADES.find((g) => g.key === grade);
  const value = (entry?.grade ?? 3) as Grade;
  const at = now.getTime();
  const next = schedule(card, value, at);

  const updated: Card = {
    ...card,
    due: next.due,
    stability: next.memory.stability,
    difficulty: next.memory.difficulty,
    reps: card.reps + 1,
    lapses: card.lapses + (value === 1 && card.state === REVIEW ? 1 : 0),
    lastReview: at,
    state: next.state,
  };

  return { card: updated, interval: describeInterval(next.due - at) };
}

/** Preview each grade's resulting interval without committing. */
export function previewIntervals(card: Card, now = new Date()) {
  const out = {} as Record<GradeKey, string>;
  const at = now.getTime();
  for (const g of GRADES) {
    out[g.key] = describeInterval(schedule(card, g.grade as Grade, at).due - at);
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
