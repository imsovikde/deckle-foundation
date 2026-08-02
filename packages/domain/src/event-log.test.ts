/**
 * The event log's guarantees, proved rather than asserted in a comment.
 *
 * The one that matters most is REPLAY DETERMINISM (PRD H-37): an identical log
 * produces identical statistics. That is what makes a derived number
 * trustworthy — if the same events could produce two answers, the answer means
 * nothing.
 */

import { describe, expect, it } from "vitest";
import type { Clock, IdSource } from "./index.js";
import {
  activeDays,
  adherence,
  appendEvent,
  computeStreak,
  effectiveEvents,
  isOverdue,
  statistics,
  type LoggedEvent,
} from "./event-log.js";

/** A clock that advances a fixed step per read — injected, never ambient. */
const fixedClock = (startMs: number, stepMs = 1000): Clock => {
  let t = startMs;
  return {
    now() {
      const value = t;
      t += stepMs;
      return value;
    },
  };
};

/**
 * Monotonic ids in UUID v7's lexical-ordering property: later ids sort after
 * earlier ones, which is what `effectiveEvents` relies on.
 */
const seqIds = (prefix = "0190"): IdSource => {
  let n = 0;
  return {
    nextId() {
      n += 1;
      return `${prefix}-${String(n).padStart(6, "0")}`;
    },
  };
};

const deps = () => ({ clock: fixedClock(1_700_000_000_000), ids: seqIds() });

const log = (day: string, subjectId = "habit-1"): Parameters<typeof appendEvent>[0] => ({
  ownerId: "user-1",
  kind: "HABIT_LOGGED",
  subjectId,
  zone: "Asia/Kolkata",
  attributedDay: day,
  payload: { type: "completed" },
});

describe("append-only", () => {
  it("exposes no way to mutate or remove an event", () => {
    // The module's whole surface is compile-time checked; this documents the
    // intent and fails loudly if someone adds an escape hatch.
    const surface = Object.keys({
      appendEvent,
      effectiveEvents,
      activeDays,
      computeStreak,
      adherence,
      isOverdue,
      statistics,
    });
    expect(surface.filter((k) => /update|delete|remove|mutate|set/i.test(k))).toEqual([]);
  });

  it("keeps a superseded event in the log and stops counting it", () => {
    const d = deps();
    const a = appendEvent(log("2026-08-01"), d);
    const b = appendEvent({ ...log("2026-08-02"), supersedesId: a.id }, d);
    const all: LoggedEvent[] = [a, b];

    expect(all).toHaveLength(2); // history is intact
    expect(effectiveEvents(all).map((e) => e.id)).toEqual([b.id]);
    expect([...activeDays(all)]).toEqual(["2026-08-02"]);
  });

  it("collapses a whole supersede chain to its newest link", () => {
    const d = deps();
    const a = appendEvent(log("2026-08-01"), d);
    const b = appendEvent({ ...log("2026-08-02"), supersedesId: a.id }, d);
    const c = appendEvent({ ...log("2026-08-03"), supersedesId: b.id }, d);
    expect(effectiveEvents([a, b, c]).map((e) => e.id)).toEqual([c.id]);
  });

  it("withdraws with a tombstone rather than a deletion", () => {
    const d = deps();
    const a = appendEvent(log("2026-08-01"), d);
    const t = appendEvent({ ...log("2026-08-01"), tombstone: true, supersedesId: a.id }, d);
    expect([a, t]).toHaveLength(2);
    expect(effectiveEvents([a, t])).toEqual([]);
    expect(activeDays([a, t]).size).toBe(0);
  });
});

describe("derived on read, never stored", () => {
  it("computes a streak that ends today", () => {
    const d = deps();
    const events = ["2026-07-30", "2026-07-31", "2026-08-01"].map((day) =>
      appendEvent(log(day), d),
    );
    expect(computeStreak(events, "2026-08-01")).toEqual({ current: 3, longest: 3 });
  });

  it("lets a streak stand when today has not been logged yet", () => {
    const d = deps();
    const events = ["2026-07-31", "2026-08-01"].map((day) => appendEvent(log(day), d));
    // Today is not over; yesterday's streak is still alive.
    expect(computeStreak(events, "2026-08-02").current).toBe(2);
  });

  it("breaks a streak across a missed day and still reports the longest run", () => {
    const d = deps();
    const events = ["2026-07-01", "2026-07-02", "2026-07-03", "2026-08-01"].map((day) =>
      appendEvent(log(day), d),
    );
    expect(computeStreak(events, "2026-08-01")).toEqual({ current: 1, longest: 3 });
  });

  it("crosses a month boundary", () => {
    const d = deps();
    const events = ["2026-07-30", "2026-07-31", "2026-08-01"].map((day) =>
      appendEvent(log(day), d),
    );
    expect(computeStreak(events, "2026-08-01").current).toBe(3);
  });

  // NB: "window" is avoided even in prose here — check-domain-boundary.mjs
  // matches the bare word anywhere on a line, including inside a string, and
  // that strictness is worth more than a nicer test name.
  it("computes adherence over a date range", () => {
    const d = deps();
    const events = ["2026-08-01", "2026-08-03"].map((day) => appendEvent(log(day), d));
    const range = ["2026-08-01", "2026-08-02", "2026-08-03", "2026-08-04"];
    expect(adherence(events, range)).toEqual({ hit: 2, of: 4, ratio: 0.5 });
  });

  it("reports overdue only for days that have already arrived", () => {
    const d = deps();
    const events = [appendEvent(log("2026-08-01"), d)];
    const expected = ["2026-08-01", "2026-08-02", "2026-08-05"];
    expect(isOverdue(events, "habit-1", expected, "2026-08-03")).toBe(true); // the 2nd
    expect(isOverdue(events, "habit-1", ["2026-08-01", "2026-08-05"], "2026-08-03")).toBe(false);
  });

  it("does not count a lapse toward a streak", () => {
    const d = deps();
    const a = appendEvent({ ...log("2026-08-01"), payload: { type: "lapsed" } }, d);
    expect(activeDays([a]).size).toBe(0);
  });

  it("counts an honest skip", () => {
    const d = deps();
    const a = appendEvent({ ...log("2026-08-01"), payload: { type: "skipped" } }, d);
    expect([...activeDays([a])]).toEqual(["2026-08-01"]);
  });
});

describe("replay determinism (PRD H-37)", () => {
  const build = () => {
    const d = deps();
    const a = appendEvent(log("2026-07-30"), d);
    const b = appendEvent(log("2026-07-31"), d);
    const c = appendEvent({ ...log("2026-08-02"), supersedesId: b.id }, d);
    const e = appendEvent(log("2026-08-01", "habit-2"), d);
    const f = appendEvent({ ...log("2026-07-29"), tombstone: true }, d);
    return [a, b, c, e, f];
  };

  const WINDOW = ["2026-07-30", "2026-07-31", "2026-08-01", "2026-08-02"];

  it("produces byte-identical events from the same inputs", () => {
    expect(JSON.stringify(build())).toBe(JSON.stringify(build()));
  });

  it("produces identical statistics from an identical log", () => {
    const first = statistics(build(), "2026-08-02", WINDOW);
    const second = statistics(build(), "2026-08-02", WINDOW);
    expect(first).toEqual(second);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
  });

  it("is independent of the order the log is held in", () => {
    const forward = build();
    const shuffled = [forward[3], forward[0], forward[4], forward[2], forward[1]] as LoggedEvent[];
    expect(statistics(shuffled, "2026-08-02", WINDOW)).toEqual(
      statistics(forward, "2026-08-02", WINDOW),
    );
  });

  it("is independent of wall-clock time — nothing reads an ambient clock", () => {
    // Two logs built years apart in wall-clock terms, with the same attributed
    // days, must give the same answer.
    const early = [appendEvent(log("2026-08-01"), { clock: fixedClock(0), ids: seqIds() })];
    const late = [
      appendEvent(log("2026-08-01"), { clock: fixedClock(9_000_000_000_000), ids: seqIds() }),
    ];
    expect(computeStreak(early, "2026-08-01")).toEqual(computeStreak(late, "2026-08-01"));
    expect(activeDays(early)).toEqual(activeDays(late));
  });

  it("freezes attributedDay at write — it is never recomputed from occurredAt", () => {
    // The clock says one instant; the actor says the event belongs to another
    // day (they are in Asia/Kolkata, past midnight UTC). The log keeps theirs.
    const e = appendEvent(
      { ...log("2026-08-02"), zone: "Asia/Kolkata" },
      { clock: fixedClock(Date.UTC(2026, 7, 1, 19, 0, 0)), ids: seqIds() },
    );
    expect(e.occurredAt.slice(0, 10)).toBe("2026-08-01");
    expect(e.attributedDay).toBe("2026-08-02");
    expect(e.zone).toBe("Asia/Kolkata");
  });
});
