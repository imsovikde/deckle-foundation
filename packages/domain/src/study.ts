/**
 * Study sessions — pure logic. `docs/P2.md` §5, `PRD` §7.7.1.
 *
 * WHAT LIVES HERE: the arithmetic of a logged session (elapsed, focused, the
 * midnight wrap), the study-only activity record, and the evidence tier a
 * session earns. All of it derived on read, never stored (non-negotiable rule 3,
 * `P2-S-47`).
 *
 * WHAT DOES NOT LIVE HERE, YET: the planner. No FSRS, no retention estimate, no
 * priority score. Those are `P2-S-10`/`P2-S-44` and they are deliberately absent
 * rather than stubbed — a scheduler that returns a placeholder number is worse
 * than one that is honestly missing, because the UI cannot tell the difference.
 *
 * PURITY (AR-02 / AR-04). No clock, no randomness, no I/O. `today` is passed in,
 * so the same log gives the same answer to every caller on every platform.
 */

import { effectiveEvents, streakFromDays, type LoggedEvent, type Streak } from "./event-log.js";

export const MINUTES_PER_DAY = 1440;

/** The snap step of the dial (`P2-S-27`). Finer is false precision. */
export const SNAP_MINUTES = 5;

/**
 * How the time was spent. Ordered by the evidence it produces, not
 * alphabetically — §2.1 rates retrieval and practice high, and rereading low,
 * and `P2-S-11` turns that into the strength of the signal a session carries.
 */
export const STUDY_TECHNIQUES = ["recall", "practice", "notes", "reading", "lecture"] as const;

export type StudyTechnique = (typeof STUDY_TECHNIQUES)[number];

/** The same four grades the cards use (`P2-S-30`). Absent means skipped. */
export type StudyRating = 1 | 2 | 3 | 4;

/**
 * One logged session.
 *
 * Times are MINUTES FROM MIDNIGHT in the actor's own zone, not instants. That
 * is what the dial produces and it is what the student is reporting — "I worked
 * from about seven to half nine" is a statement about their day, not about UTC.
 * The instant is still captured: the event carries `occurredAt` and `zone`, and
 * `attributedDay` is frozen at write (`DM-05`).
 */
export type StudyPayload = {
  readonly type: "study";
  /** 0..1439. */
  readonly startMinute: number;
  /** 0..1439. Less than `startMinute` means the session crossed midnight. */
  readonly endMinute: number;
  /** Total minutes of break inside the arc, subtracted to give focused time. */
  readonly breakMinutes: number;
  readonly rating?: StudyRating;
  readonly technique?: StudyTechnique;
  readonly note?: string;
  /*
   * `P2-S-31` — the rest of the optional field set. Every one of these is
   * optional and stays optional: `P2-S-54` fixes the minimum viable record at a
   * node and a duration, and a rich REQUIRED schema is a chore that produces an
   * incomplete log (`P-4`). They are offered after the save, never before it.
   */
  /** How it felt to concentrate. 1 scattered … 5 absorbed. */
  readonly focus?: 1 | 2 | 3 | 4 | 5;
  /** How many times something pulled the student away. */
  readonly distractions?: number;
  /** Free text — "library", "the 7.40 train". Never a controlled vocabulary. */
  readonly location?: string;
};

export type StudySession = LoggedEvent & { readonly payload: StudyPayload };

export const isStudySession = (e: LoggedEvent): e is StudySession =>
  e.kind === "STUDY_LOGGED" && e.payload.type === "study";

/* ------------------------------------------------------------------ */
/* Practice tests and mistakes — P2-S-51, P2-S-52                      */
/* ------------------------------------------------------------------ */

/**
 * `P2-S-51` — a practice test is its own evidence type, not a session with a
 * flag on it.
 *
 * The field that earns it that status is `lost`: WHICH NODES THE DROPPED MARKS
 * CAME FROM. A tracker that records only "mock paper, 68/100" has thrown away
 * the one piece of information that could change what the student does
 * tomorrow. It is the strongest evidence in `P2-S-11`'s table because retrieval
 * under exam conditions is the closest available proxy for the thing being
 * predicted.
 *
 * `subjectId` on the event carries the SUBJECT here rather than a node, because
 * a paper spans many. Per-node results live in `lost`.
 */
export type TestPayload = {
  readonly type: "test";
  readonly name: string;
  /** Marks scored, and the marks available. */
  readonly score: number;
  readonly maxScore: number;
  readonly durationMinutes: number;
  /** Per-node marks dropped, out of the marks that node was worth. */
  readonly lost: readonly {
    readonly nodeId: string;
    readonly lostMarks: number;
    readonly ofMarks: number;
  }[];
  readonly note?: string;
};

export type PracticeTest = LoggedEvent & { readonly payload: TestPayload };

export const isPracticeTest = (e: LoggedEvent): e is PracticeTest =>
  e.kind === "STUDY_TEST_LOGGED" && e.payload.type === "test";

/**
 * `P2-S-52` — a mistake, attached to a node.
 *
 * RETIRED BY LATER EVIDENCE, NEVER DELETED. `retiredMistakes` below computes
 * that on read rather than storing a flag: what a mistake means is "this was
 * wrong on this day", which is a fact and does not change. Whether it still
 * matters is a question about what happened since, and that is a derived answer
 * (`P2-S-47`). Keeping the history is what separates "never learned it" from
 * "learned it after getting it wrong four times" — two states that deserve
 * different plans and look identical once the record is deleted.
 */
export type MistakePayload = {
  readonly type: "mistake";
  readonly what: string;
  /** Where it came from, so a test mistake outranks a passing thought. */
  readonly source: "test" | "card" | "self";
};

export type Mistake = LoggedEvent & { readonly payload: MistakePayload };

export const isMistake = (e: LoggedEvent): e is Mistake =>
  e.kind === "STUDY_MISTAKE_LOGGED" && e.payload.type === "mistake";

/* ------------------------------------------------------------------ */
/* The arithmetic                                                      */
/* ------------------------------------------------------------------ */

const clampMinute = (m: number) =>
  Number.isFinite(m) ? Math.min(MINUTES_PER_DAY - 1, Math.max(0, Math.round(m))) : 0;

/**
 * Wall-clock length of the arc.
 *
 * A negative span wrapped past midnight and gets a day added — the 22:00 → 01:00
 * session is three hours, not minus twenty-one. A span of exactly zero is zero,
 * NOT twenty-four hours: nobody drags a full circle on purpose, and reading it
 * as a whole day would put a fictitious 1440 minutes into every total downstream.
 */
export function elapsedMinutes(p: StudyPayload): number {
  const span = clampMinute(p.endMinute) - clampMinute(p.startMinute);
  return span === 0 ? 0 : span > 0 ? span : span + MINUTES_PER_DAY;
}

/**
 * Time actually spent studying (`P2-S-28`, pain point `P-5`).
 *
 * THIS is the number the product reports. Three hours at a desk with a phone is
 * not three hours of study, and a headline figure that says it is has lied to a
 * student about their own preparation. Breaks are clamped to the arc so a bad
 * stored value can never produce a negative total.
 */
export function focusedMinutes(p: StudyPayload): number {
  const elapsed = elapsedMinutes(p);
  const breaks = Math.min(elapsed, Math.max(0, Math.round(p.breakMinutes || 0)));
  return elapsed - breaks;
}

/**
 * The evidence tier a session earns (`P2-S-11`).
 *
 * A session is never strong evidence — the strong tiers are practice tests and
 * graded cards, and neither is a session. What this separates is the three
 * weaker ones, and the separation matters: an hour of self-testing and an hour
 * of rereading are not the same input, and §2.1 is unambiguous that rereading
 * is low utility. The planner must not treat them alike, so the distinction is
 * computed here rather than left to the caller to remember.
 */
export function sessionEvidence(p: StudyPayload): "rated" | "retrieval" | "passive" {
  if (p.rating !== undefined) return "rated";
  if (p.technique === "recall" || p.technique === "practice") return "retrieval";
  return "passive";
}

/* ------------------------------------------------------------------ */
/* Reading the log                                                     */
/* ------------------------------------------------------------------ */

/** Sessions that still stand — newest of each correction chain, no tombstones. */
export function studySessions(log: readonly LoggedEvent[]): readonly StudySession[] {
  return effectiveEvents(log).filter(isStudySession);
}

/** Every session attributed to one node, newest first. */
export function sessionsForNode(
  log: readonly LoggedEvent[],
  nodeId: string,
): readonly StudySession[] {
  return studySessions(log)
    .filter((e) => e.subjectId === nodeId)
    .slice()
    .reverse();
}

/** Focused minutes per `YYYY-MM-DD`. The study calendar's intensity metric. */
export function focusedByDay(log: readonly LoggedEvent[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of studySessions(log)) {
    out[e.attributedDay] = (out[e.attributedDay] ?? 0) + focusedMinutes(e.payload);
  }
  return out;
}

/**
 * The days study happened — study only.
 *
 * A day with a session logged and every minute of it marked as break is NOT an
 * active day. Zero focused minutes is zero work, whatever the arc said.
 */
export function studyActiveDays(log: readonly LoggedEvent[]): ReadonlySet<string> {
  const days = new Set<string>();
  for (const [day, minutes] of Object.entries(focusedByDay(log))) {
    if (minutes > 0) days.add(day);
  }
  return days;
}

/**
 * The study streak — the same mechanic as the habit streak, over a different set
 * of days (`P2-S-36`).
 *
 * The owner's requirement, stated twice: the streak must work for study as it
 * does for habits, and the two must stay distinct from one another. Sharing
 * `streakFromDays` is what makes them behave identically; not sharing the day
 * set is what keeps them separate. Merging the counts would produce a number
 * that means nothing — a habit completion and an hour of physics are not
 * addends.
 */
export function studyStreak(log: readonly LoggedEvent[], today: string): Streak {
  return streakFromDays(studyActiveDays(log), today);
}

export type StudyTotals = {
  readonly focusedMinutes: number;
  readonly elapsedMinutes: number;
  readonly breakMinutes: number;
  readonly sessions: number;
};

/** Totals over a set of days. Focused is the headline; the rest are the audit. */
export function studyTotals(log: readonly LoggedEvent[], days: readonly string[]): StudyTotals {
  const want = new Set(days);
  let focused = 0;
  let elapsed = 0;
  let sessions = 0;
  for (const e of studySessions(log)) {
    if (!want.has(e.attributedDay)) continue;
    sessions += 1;
    focused += focusedMinutes(e.payload);
    elapsed += elapsedMinutes(e.payload);
  }
  return {
    focusedMinutes: focused,
    elapsedMinutes: elapsed,
    breakMinutes: elapsed - focused,
    sessions,
  };
}

/* ------------------------------------------------------------------ */
/* Reading the evidence types                                          */
/* ------------------------------------------------------------------ */

/** Practice tests that still stand, oldest first. */
export function practiceTests(log: readonly LoggedEvent[]): readonly PracticeTest[] {
  return effectiveEvents(log).filter(isPracticeTest);
}

/** Mistakes that still stand, oldest first. Retirement is computed, not stored. */
export function mistakes(log: readonly LoggedEvent[]): readonly Mistake[] {
  return effectiveEvents(log).filter(isMistake);
}

/**
 * Which of a node's mistakes are still LIVE (`P2-S-52`).
 *
 * A mistake is retired by later evidence on the same node — a session rated
 * `Good` or `Easy`, or a test after it that dropped no marks there. Everything
 * before that stays in the log and stays readable; what changes is only whether
 * it still counts against the node today.
 *
 * Computed here rather than stored, because a past-day correction (`P2-S-40`)
 * can insert evidence BEFORE a mistake that has already been "retired", and a
 * stored flag would then be wrong with nothing to notice it (`P2-S-47`).
 */
export function liveMistakes(log: readonly LoggedEvent[], nodeId: string): readonly Mistake[] {
  const mine = mistakes(log).filter((m) => m.subjectId === nodeId);
  if (mine.length === 0) return mine;

  const clearedFrom: string[] = [];
  for (const s of studySessions(log)) {
    if (s.subjectId === nodeId && (s.payload.rating === 3 || s.payload.rating === 4)) {
      clearedFrom.push(s.attributedDay);
    }
  }
  for (const t of practiceTests(log)) {
    const entry = t.payload.lost.find((l) => l.nodeId === nodeId);
    if (entry && entry.lostMarks === 0) clearedFrom.push(t.attributedDay);
  }

  return mine.filter((m) => !clearedFrom.some((day) => day > m.attributedDay));
}

/**
 * The student's typical session, used to default the dial (`P2-S-54` — infer
 * rather than ask).
 *
 * MEDIAN, not mean: one accidental nine-hour arc from a mis-drag would drag a
 * mean far enough to make the default useless, and the whole point of the
 * default is that the commonest case needs no drag at all.
 */
export function medianSessionMinutes(log: readonly LoggedEvent[], fallback = 60): number {
  const lengths = studySessions(log)
    .map((e) => focusedMinutes(e.payload))
    .filter((m) => m > 0)
    .sort((a, b) => a - b);
  if (lengths.length === 0) return fallback;
  const mid = lengths.length >> 1;
  const median =
    lengths.length % 2 === 1 ? lengths[mid]! : Math.round((lengths[mid - 1]! + lengths[mid]!) / 2);
  return Math.max(SNAP_MINUTES, Math.round(median / SNAP_MINUTES) * SNAP_MINUTES);
}
