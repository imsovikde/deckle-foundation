/**
 * The event log — PRD "the log is sacred", TRD §11.
 *
 * THE LOG IS APPEND-ONLY. There is no update and no delete, at any level:
 * `authorize()` refuses both for `EVENT` regardless of scope or assurance, and
 * this module offers no function that could perform one. A correction appends a
 * new event carrying `supersedesId`; a removal appends a tombstone. History is
 * a record of what was believed and when, and rewriting it destroys the only
 * thing that makes derived numbers trustworthy.
 *
 * NOTHING DERIVED IS EVER STORED. Streaks, adherence, "overdue" and retention
 * are computed on read from the log, every time. A stored streak is a number
 * that can disagree with the events that produced it, and when it does there is
 * no way to tell which one is lying.
 *
 * PURITY (PRD AR-02 / AR-04). No clock, no randomness, no I/O. The caller
 * supplies `Clock` and `IdSource`, which is what makes the replay test below
 * possible: the same log always produces the same statistics, on any platform,
 * at any wall-clock time.
 */

import type { Clock, IdSource } from "./index.js";
import type { MistakePayload, StudyPayload, TestPayload } from "./study.js";

/* ------------------------------------------------------------------ */
/* Events                                                             */
/* ------------------------------------------------------------------ */

export type EventKind =
  /** A habit was completed, skipped, or recorded with a quantity. */
  | "HABIT_LOGGED"
  /** A habit's definition changed. */
  | "HABIT_DEFINED"
  /** A habit was retired. Retirement is an event, not a deletion. */
  | "HABIT_ARCHIVED"
  /**
   * A study session was logged against a planning node (P2-S-32).
   *
   * It shares this log, and therefore shares append-only correction, tombstoning
   * and replay, because those properties are the log's and not the habit's. It
   * does NOT share the streak: `activeDays` below counts habits only, and study
   * has its own in `study.ts`. The two are deliberately separate systems
   * (P2-S-36) — one log, two independent records of effort.
   */
  | "STUDY_LOGGED"
  /**
   * A practice test, and a mistake attached to a node (`P2-S-51`, `P2-S-52`).
   *
   * Separate KINDS rather than flags on a session, because they answer a
   * different question and carry different weight: a mock paper is retrieval
   * under exam conditions and is the strongest evidence the model has, while an
   * hour of reading is the weakest. A tracker that cannot tell them apart is
   * throwing away its best data.
   */
  | "STUDY_TEST_LOGGED"
  | "STUDY_MISTAKE_LOGGED";

/**
 * One immutable fact.
 *
 * `attributedDay` is FROZEN AT WRITE (PRD DM-05). It is the day the user
 * considers the event to belong to, decided once, in their zone, at the moment
 * it happened. Recomputing it later from `occurredAt` would silently move
 * history every time someone travels or the zone database updates.
 */
export type LoggedEvent = {
  /** UUID v7, client-generated. Unguessability is never treated as access control. */
  readonly id: string;
  readonly ownerId: string;
  readonly kind: EventKind;
  /** The subject — a habit id for every kind currently defined. */
  readonly subjectId: string;
  /** UTC ISO-8601, with the zone captured separately rather than baked in. */
  readonly occurredAt: string;
  /** The IANA zone the actor was in. Captured, never inferred later. */
  readonly zone: string;
  /** `YYYY-MM-DD` in the actor's zone, frozen at write. */
  readonly attributedDay: string;
  /** The event this one corrects. The superseded event stays in the log. */
  readonly supersedesId?: string;
  /** A tombstone records that something was withdrawn, without removing it. */
  readonly tombstone?: true;
  readonly payload: EventPayload;
};

export type EventPayload =
  | { readonly type: "completed" }
  | { readonly type: "skipped"; readonly note?: string }
  | { readonly type: "quantity"; readonly value: number; readonly unit: string }
  | { readonly type: "duration"; readonly seconds: number }
  | { readonly type: "checklist"; readonly done: readonly string[]; readonly total: number }
  | { readonly type: "avoided" }
  | { readonly type: "lapsed" }
  | { readonly type: "defined"; readonly name: string }
  | { readonly type: "archived" }
  | StudyPayload
  | TestPayload
  | MistakePayload;

/* ------------------------------------------------------------------ */
/* Appending                                                          */
/* ------------------------------------------------------------------ */

export type AppendInput = {
  readonly ownerId: string;
  readonly kind: EventKind;
  readonly subjectId: string;
  readonly zone: string;
  readonly attributedDay: string;
  readonly supersedesId?: string;
  readonly tombstone?: true;
  readonly payload: EventPayload;
};

/**
 * Build one event. The ONLY way to add to the log.
 *
 * Time and identity come from the injected sources, so a test can produce the
 * exact same event twice and a replay can be compared byte for byte.
 */
export function appendEvent(
  input: AppendInput,
  deps: { readonly clock: Clock; readonly ids: IdSource },
): LoggedEvent {
  return {
    id: deps.ids.nextId(),
    ownerId: input.ownerId,
    kind: input.kind,
    subjectId: input.subjectId,
    occurredAt: new Date(deps.clock.now()).toISOString(),
    zone: input.zone,
    attributedDay: input.attributedDay,
    ...(input.supersedesId !== undefined ? { supersedesId: input.supersedesId } : {}),
    ...(input.tombstone !== undefined ? { tombstone: input.tombstone } : {}),
    payload: input.payload,
  };
}

/* ------------------------------------------------------------------ */
/* Reading                                                            */
/* ------------------------------------------------------------------ */

/**
 * The events that still stand: the newest version of each chain, minus anything
 * tombstoned.
 *
 * Superseding is transitive — B supersedes A, C supersedes B — so the whole
 * chain collapses to C, and every link stays in the log where it can be
 * audited. Order is by `id`, which is UUID v7 and therefore time-ordered, so
 * this is stable regardless of the order the caller happens to hold them in.
 */
export function effectiveEvents(log: readonly LoggedEvent[]): readonly LoggedEvent[] {
  const superseded = new Set<string>();
  for (const e of log) if (e.supersedesId) superseded.add(e.supersedesId);

  return log
    .filter((e) => !superseded.has(e.id) && e.tombstone !== true)
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * Habit completions per `YYYY-MM-DD` — the habits calendar's intensity metric
 * (`P2-S-37`).
 *
 * HABITS ONLY. `P2-S-36` keeps the three calendars separate because they count
 * incomparable things: a habit completion, an hour of physics and a card recall
 * are not addends, and a grid summing them would be a number with no meaning.
 * Study has `focusedByDay` and the library has its own; none of the three reads
 * another's events.
 */
export function habitCompletionsByDay(log: readonly LoggedEvent[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of effectiveEvents(log)) {
    if (e.kind !== "HABIT_LOGGED" || !countsTowardStreak(e.payload)) continue;
    out[e.attributedDay] = (out[e.attributedDay] ?? 0) + 1;
  }
  return out;
}

/** The days an owner did something, derived — never stored. */
export function activeDays(log: readonly LoggedEvent[]): ReadonlySet<string> {
  const days = new Set<string>();
  for (const e of effectiveEvents(log)) {
    if (e.kind === "HABIT_LOGGED" && countsTowardStreak(e.payload)) days.add(e.attributedDay);
  }
  return days;
}

/**
 * A skip is a deliberate, honest "not today" and does not break a streak;
 * a lapse on an avoidance habit does. Neither is stored — both are read from
 * the payload every time.
 */
const countsTowardStreak = (p: EventPayload): boolean =>
  p.type !== "lapsed" && p.type !== "defined" && p.type !== "archived";

/** Inclusive day-count between two `YYYY-MM-DD` strings. */
export const previousDay = (day: string): string => {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const t = Date.UTC(y, m - 1, d) - 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
};

export type Streak = { readonly current: number; readonly longest: number };

/**
 * Streaks, DERIVED ON READ (PRD "streaks are derived, never stored").
 *
 * `today` is passed in rather than read from a clock — the same log must give
 * the same answer whoever asks and wherever they are.
 */
export function computeStreak(log: readonly LoggedEvent[], today: string): Streak {
  return streakFromDays(activeDays(log), today);
}

/**
 * The streak walk itself, over a bare set of active days.
 *
 * Split out from `computeStreak` so study can have its own streak (`P2-S-36`)
 * without the two sharing a day set. What is shared is the DEFINITION of a
 * streak — a run of consecutive days, current run allowed to end yesterday
 * because today is not over — and that definition should exist once. What is
 * NOT shared is which days count, which is exactly the distinction the owner
 * asked for: the same mechanic, two independent records.
 */
export function streakFromDays(days: ReadonlySet<string>, today: string): Streak {
  if (days.size === 0) return { current: 0, longest: 0 };

  let current = 0;
  // A streak may legitimately end yesterday: today is not over yet.
  let cursor = days.has(today) ? today : previousDay(today);
  while (days.has(cursor)) {
    current += 1;
    cursor = previousDay(cursor);
  }

  let longest = 0;
  for (const day of days) {
    if (days.has(previousDay(day))) continue; // not the start of a run
    let run = 0;
    let walk = day;
    while (days.has(walk)) {
      run += 1;
      const [y, m, d] = walk.split("-").map(Number) as [number, number, number];
      walk = new Date(Date.UTC(y, m - 1, d) + 86_400_000).toISOString().slice(0, 10);
    }
    if (run > longest) longest = run;
  }

  return { current, longest };
}

/** How many of the days in a given range were active. Derived, never stored. */
export function adherence(
  log: readonly LoggedEvent[],
  days: readonly string[],
): { readonly hit: number; readonly of: number; readonly ratio: number } {
  const active = activeDays(log);
  const hit = days.filter((d) => active.has(d)).length;
  return { hit, of: days.length, ratio: days.length === 0 ? 0 : hit / days.length };
}

/**
 * A habit is overdue when its schedule wanted a log on a day at or before
 * `today` and no effective event supplied one. Computed, never stored, because
 * "overdue" changes with the passage of time and a stored flag would be wrong
 * from the moment it was written.
 */
export function isOverdue(
  log: readonly LoggedEvent[],
  subjectId: string,
  expectedDays: readonly string[],
  today: string,
): boolean {
  const logged = new Set(
    effectiveEvents(log)
      .filter((e) => e.subjectId === subjectId && e.kind === "HABIT_LOGGED")
      .map((e) => e.attributedDay),
  );
  return expectedDays.some((d) => d <= today && !logged.has(d));
}

/**
 * Every derived statistic, from one pass.
 *
 * This is what the replay test compares: an identical log must produce an
 * identical object (PRD H-37).
 */
export function statistics(log: readonly LoggedEvent[], today: string, range: readonly string[]) {
  return {
    effective: effectiveEvents(log).map((e) => e.id),
    activeDays: [...activeDays(log)].sort(),
    streak: computeStreak(log, today),
    adherence: adherence(log, range),
  };
}
