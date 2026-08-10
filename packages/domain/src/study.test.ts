/**
 * The study arithmetic, proved.
 *
 * Three of these guard mistakes that would silently corrupt every headline
 * figure in the product rather than throw: the midnight wrap, the zero-length
 * arc, and breaks exceeding the arc. A wrong number here does not crash — it
 * just quietly tells a student they are better prepared than they are.
 */

import { describe, expect, it } from "vitest";
import type { LoggedEvent } from "./event-log.js";
import { habitCompletionsByDay } from "./event-log.js";
import {
  MINUTES_PER_DAY,
  liveMistakes,
  mistakes,
  elapsedMinutes,
  focusedByDay,
  focusedMinutes,
  isStudySession,
  medianSessionMinutes,
  sessionEvidence,
  sessionsForNode,
  studyActiveDays,
  studySessions,
  studyStreak,
  studyTotals,
  type StudyPayload,
} from "./study.js";

const payload = (p: Partial<StudyPayload> = {}): StudyPayload => ({
  type: "study",
  startMinute: 9 * 60,
  endMinute: 11 * 60,
  breakMinutes: 0,
  ...p,
});

let seq = 0;
const session = (
  day: string,
  p: Partial<StudyPayload> = {},
  extra: Partial<LoggedEvent> = {},
): LoggedEvent => {
  seq += 1;
  return {
    id: `0190-${String(seq).padStart(6, "0")}`,
    ownerId: "owner-1",
    kind: "STUDY_LOGGED",
    subjectId: "node-1",
    occurredAt: `${day}T12:00:00.000Z`,
    zone: "Asia/Kolkata",
    attributedDay: day,
    payload: payload(p),
    ...extra,
  };
};

/* ------------------------------------------------------------------ */

describe("elapsedMinutes", () => {
  it("measures a plain arc", () => {
    expect(elapsedMinutes(payload({ startMinute: 540, endMinute: 660 }))).toBe(120);
  });

  it("adds a day when the session crossed midnight", () => {
    // 22:00 -> 01:00 is three hours, not minus twenty-one.
    expect(elapsedMinutes(payload({ startMinute: 22 * 60, endMinute: 60 }))).toBe(180);
  });

  it("treats a zero-length arc as zero, never as a whole day", () => {
    // Reading this as 1440 would inject a fictitious 24 hours into every total.
    expect(elapsedMinutes(payload({ startMinute: 600, endMinute: 600 }))).toBe(0);
  });

  it("clamps out-of-range minutes rather than propagating them", () => {
    expect(elapsedMinutes(payload({ startMinute: -50, endMinute: 9999 }))).toBe(
      MINUTES_PER_DAY - 1,
    );
  });
});

describe("focusedMinutes", () => {
  it("subtracts breaks", () => {
    expect(focusedMinutes(payload({ breakMinutes: 25 }))).toBe(95);
  });

  it("never goes negative when breaks exceed the arc", () => {
    expect(focusedMinutes(payload({ breakMinutes: 9999 }))).toBe(0);
  });

  it("ignores a missing or malformed break count", () => {
    expect(focusedMinutes(payload({ breakMinutes: NaN }))).toBe(120);
  });
});

describe("sessionEvidence", () => {
  it("ranks a rated session highest", () => {
    expect(sessionEvidence(payload({ rating: 3, technique: "reading" }))).toBe("rated");
  });

  it("separates retrieval from rereading", () => {
    expect(sessionEvidence(payload({ technique: "recall" }))).toBe("retrieval");
    expect(sessionEvidence(payload({ technique: "practice" }))).toBe("retrieval");
    expect(sessionEvidence(payload({ technique: "reading" }))).toBe("passive");
    expect(sessionEvidence(payload())).toBe("passive");
  });
});

describe("reading the log", () => {
  it("ignores habit events entirely", () => {
    const log: LoggedEvent[] = [
      session("2026-08-10"),
      {
        id: "0190-999999",
        ownerId: "owner-1",
        kind: "HABIT_LOGGED",
        subjectId: "habit-1",
        occurredAt: "2026-08-10T12:00:00.000Z",
        zone: "Asia/Kolkata",
        attributedDay: "2026-08-10",
        payload: { type: "completed" },
      },
    ];
    expect(studySessions(log)).toHaveLength(1);
    expect(log.filter(isStudySession)).toHaveLength(1);
  });

  it("collapses a correction chain to the newest version", () => {
    const first = session("2026-08-10", { endMinute: 11 * 60 });
    const fix = session("2026-08-10", { endMinute: 13 * 60 }, { supersedesId: first.id });
    const standing = studySessions([first, fix]);
    expect(standing).toHaveLength(1);
    expect(elapsedMinutes(standing[0]!.payload)).toBe(240);
  });

  it("drops a tombstoned session but keeps it in the log", () => {
    const first = session("2026-08-10");
    const gone = session("2026-08-10", {}, { supersedesId: first.id, tombstone: true });
    const log = [first, gone];
    expect(studySessions(log)).toHaveLength(0);
    expect(log).toHaveLength(2);
  });

  it("groups focused minutes by attributed day", () => {
    const log = [
      session("2026-08-09", { startMinute: 540, endMinute: 660 }),
      session("2026-08-10", { startMinute: 540, endMinute: 660, breakMinutes: 20 }),
      session("2026-08-10", { startMinute: 900, endMinute: 960 }),
    ];
    expect(focusedByDay(log)).toEqual({ "2026-08-09": 120, "2026-08-10": 160 });
  });

  it("returns a node's sessions newest first", () => {
    const log = [
      session("2026-08-09", {}, { subjectId: "node-a" }),
      session("2026-08-10", {}, { subjectId: "node-b" }),
      session("2026-08-11", {}, { subjectId: "node-a" }),
    ];
    const forA = sessionsForNode(log, "node-a");
    expect(forA).toHaveLength(2);
    expect(forA[0]!.attributedDay).toBe("2026-08-11");
  });
});

describe("studyActiveDays", () => {
  it("excludes a day whose every minute was a break", () => {
    // The arc was drawn, so a naive "has a session" check would count it.
    const log = [session("2026-08-10", { startMinute: 540, endMinute: 660, breakMinutes: 120 })];
    expect(focusedByDay(log)["2026-08-10"]).toBe(0);
    expect(studyActiveDays(log).has("2026-08-10")).toBe(false);
  });
});

describe("studyStreak", () => {
  it("counts consecutive days up to today", () => {
    const log = [session("2026-08-08"), session("2026-08-09"), session("2026-08-10")];
    expect(studyStreak(log, "2026-08-10")).toEqual({ current: 3, longest: 3 });
  });

  it("survives today not being logged yet", () => {
    // Today is not over; a run that ended yesterday is still running.
    const log = [session("2026-08-08"), session("2026-08-09")];
    expect(studyStreak(log, "2026-08-10").current).toBe(2);
  });

  it("breaks on a gap and keeps the longest run", () => {
    const log = [
      session("2026-08-01"),
      session("2026-08-02"),
      session("2026-08-03"),
      session("2026-08-09"),
      session("2026-08-10"),
    ];
    expect(studyStreak(log, "2026-08-10")).toEqual({ current: 2, longest: 3 });
  });

  it("is empty for a log with no study in it", () => {
    expect(studyStreak([], "2026-08-10")).toEqual({ current: 0, longest: 0 });
  });
});

describe("studyTotals", () => {
  it("reports focused, elapsed and the break difference", () => {
    const log = [
      session("2026-08-10", { startMinute: 540, endMinute: 660, breakMinutes: 15 }),
      session("2026-08-10", { startMinute: 900, endMinute: 1020, breakMinutes: 5 }),
      session("2026-08-01", { startMinute: 540, endMinute: 660 }),
    ];
    expect(studyTotals(log, ["2026-08-10"])).toEqual({
      focusedMinutes: 220,
      elapsedMinutes: 240,
      breakMinutes: 20,
      sessions: 2,
    });
  });
});

describe("medianSessionMinutes", () => {
  it("falls back when there is no history", () => {
    expect(medianSessionMinutes([], 45)).toBe(45);
  });

  it("resists a single mis-dragged outlier", () => {
    // The mean of these is 156; the median is what the default should follow.
    const log = [
      session("2026-08-01", { startMinute: 540, endMinute: 600 }), // 60
      session("2026-08-02", { startMinute: 540, endMinute: 615 }), // 75
      session("2026-08-03", { startMinute: 0, endMinute: 9 * 60 }), // 540, a mis-drag
    ];
    expect(medianSessionMinutes(log)).toBe(75);
  });

  it("snaps to the dial's step", () => {
    const log = [session("2026-08-01", { startMinute: 540, endMinute: 540 + 63 })];
    expect(medianSessionMinutes(log) % 5).toBe(0);
  });
});

/* ------------------------------------------------------------------ */
/* S8b — practice tests and mistakes                                   */
/* ------------------------------------------------------------------ */

describe("mistakes (P2-S-52)", () => {
  const base = {
    ownerId: "me",
    occurredAt: "2026-08-10T00:00:00.000Z",
    zone: "Asia/Kolkata",
  };
  const mistake = (id: string, day: string, nodeId = "ch1"): LoggedEvent => ({
    ...base,
    id,
    kind: "STUDY_MISTAKE_LOGGED",
    subjectId: nodeId,
    attributedDay: day,
    payload: { type: "mistake", what: "signs", source: "self" },
  });
  const rated = (id: string, day: string, rating: 1 | 2 | 3 | 4, nodeId = "ch1"): LoggedEvent => ({
    ...base,
    id,
    kind: "STUDY_LOGGED",
    subjectId: nodeId,
    attributedDay: day,
    payload: { type: "study", startMinute: 540, endMinute: 600, breakMinutes: 0, rating },
  });
  const test = (id: string, day: string, lostMarks: number, nodeId = "ch1"): LoggedEvent => ({
    ...base,
    id,
    kind: "STUDY_TEST_LOGGED",
    subjectId: "physics",
    attributedDay: day,
    payload: {
      type: "test",
      name: "Mock",
      score: 70,
      maxScore: 100,
      durationMinutes: 180,
      lost: [{ nodeId, lostMarks, ofMarks: 10 }],
    },
  });

  it("stays live until something later clears it", () => {
    const log = [mistake("a", "2026-08-01")];
    expect(liveMistakes(log, "ch1")).toHaveLength(1);
    expect(liveMistakes([...log, rated("b", "2026-08-05", 3)], "ch1")).toHaveLength(0);
  });

  it("is NOT cleared by a poor rating, which is the opposite of evidence", () => {
    const log = [mistake("a", "2026-08-01"), rated("b", "2026-08-05", 1)];
    expect(liveMistakes(log, "ch1")).toHaveLength(1);
  });

  it("is not cleared by evidence that came BEFORE it", () => {
    const log = [rated("b", "2026-08-01", 4), mistake("a", "2026-08-05")];
    expect(liveMistakes(log, "ch1")).toHaveLength(1);
  });

  it("is cleared by a later paper that dropped nothing there, and not by one that did", () => {
    const m = mistake("a", "2026-08-01");
    expect(liveMistakes([m, test("t", "2026-08-05", 0)], "ch1")).toHaveLength(0);
    expect(liveMistakes([m, test("t", "2026-08-05", 4)], "ch1")).toHaveLength(1);
  });

  it("never leaves another node's mistakes in the answer", () => {
    const log = [mistake("a", "2026-08-01", "ch1"), mistake("b", "2026-08-01", "ch2")];
    expect(liveMistakes(log, "ch1")).toHaveLength(1);
    expect(mistakes(log)).toHaveLength(2);
  });

  it("keeps the record after it retires — history is never destroyed", () => {
    const log = [mistake("a", "2026-08-01"), rated("b", "2026-08-05", 3)];
    expect(liveMistakes(log, "ch1")).toHaveLength(0);
    expect(mistakes(log)).toHaveLength(1);
  });
});

describe("habit activity is habits only (P2-S-36)", () => {
  it("never counts a study session toward the habit calendar", () => {
    const log: LoggedEvent[] = [
      {
        id: "h",
        ownerId: "me",
        kind: "HABIT_LOGGED",
        subjectId: "habit-1",
        occurredAt: "2026-08-10T00:00:00.000Z",
        zone: "Asia/Kolkata",
        attributedDay: "2026-08-10",
        payload: { type: "completed" },
      },
      {
        id: "s",
        ownerId: "me",
        kind: "STUDY_LOGGED",
        subjectId: "ch1",
        occurredAt: "2026-08-10T00:00:00.000Z",
        zone: "Asia/Kolkata",
        attributedDay: "2026-08-10",
        payload: { type: "study", startMinute: 540, endMinute: 660, breakMinutes: 0 },
      },
    ];
    expect(habitCompletionsByDay(log)).toEqual({ "2026-08-10": 1 });
    expect(focusedByDay(log)).toEqual({ "2026-08-10": 120 });
  });
});
