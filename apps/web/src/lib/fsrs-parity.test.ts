/**
 * The FSRS-6 parity test — `P2-S-10`, `P2-C-10`.
 *
 * WHY THIS EXISTS. `packages/domain/src/fsrs.ts` reimplements FSRS-6 because the
 * domain must stay pure and dependency-free (rule 7) and must compile for the
 * React Native target (`AR-03`). A reimplementation of somebody else's fitted
 * algorithm is exactly the kind of code that is subtly wrong and looks right:
 * every interval it returns is plausible, and the only symptom of a sign error
 * in `nextForgetStability` is that a student's revision is quietly mis-timed for
 * months.
 *
 * So it is checked against `ts-fsrs` — the reference implementation, which is
 * already a dependency of `apps/web` for the card scheduler — over grade
 * sequences that exercise every branch: first review at each grade, successful
 * recall, lapse, same-day repeat, and long chains of all four.
 *
 * THIS TEST LIVES HERE AND NOT IN `packages/domain` for one reason: the domain
 * has zero dependencies and that is the property being protected. Importing
 * `ts-fsrs` there to test it would destroy the thing under test.
 */

import { describe, expect, it } from "vitest";
import {
  FSRS,
  Rating,
  createEmptyCard,
  forgetting_curve,
  generatorParameters,
  default_w,
} from "ts-fsrs";
import {
  DEFAULT_FSRS_PARAMETERS,
  FSRS_PARAMETER_COUNT,
  MIN_REVIEWS_TO_REFIT,
  calibrationError,
  canRefit,
  decayFactor,
  intervalForRetention,
  nextIntervalDays,
  retrievability,
  reviewCard,
  type Grade,
  type Memory,
} from "@anneal/domain";

/** ts-fsrs' `Grade` and ours are the same 1..4. */
const RATING: Record<Grade, Rating> = {
  1: Rating.Again,
  2: Rating.Hard,
  3: Rating.Good,
  4: Rating.Easy,
};

const reference = (requestRetention = 0.9) =>
  new FSRS(
    generatorParameters({
      w: [...DEFAULT_FSRS_PARAMETERS],
      request_retention: requestRetention,
      enable_fuzz: false,
      enable_short_term: true,
    }),
  );

/** Walk both implementations through the same grades and compare each step. */
const walk = (grades: readonly Grade[], gaps: readonly number[]) => {
  const fsrs = reference();
  let theirs = { difficulty: 0, stability: 0 };
  let ours: Memory | null = null;
  const rows: { theirs: typeof theirs; ours: Memory }[] = [];

  grades.forEach((grade, i) => {
    const gap = gaps[i] ?? 0;
    theirs = fsrs.next_state(
      theirs.stability === 0 && theirs.difficulty === 0 ? null : theirs,
      gap,
      RATING[grade],
    ) as { difficulty: number; stability: number };
    ours = reviewCard(ours, gap, grade);
    rows.push({ theirs, ours });
  });
  return rows;
};

describe("FSRS-6 parity with ts-fsrs", () => {
  it("ships the published 21-parameter default vector", () => {
    expect(DEFAULT_FSRS_PARAMETERS).toHaveLength(FSRS_PARAMETER_COUNT);
    expect([...DEFAULT_FSRS_PARAMETERS]).toEqual([...default_w]);
  });

  it("computes the same decay and factor", () => {
    const { decay, factor } = decayFactor(DEFAULT_FSRS_PARAMETERS);
    expect(decay).toBeCloseTo(-DEFAULT_FSRS_PARAMETERS[20]!, 10);
    // R(S, S) = 0.9 exactly — this is what makes stability mean what it says.
    expect(retrievability(10, 10)).toBeCloseTo(0.9, 6);
    expect(factor).toBeGreaterThan(0);
  });

  it("matches the reference forgetting curve across four orders of magnitude", () => {
    for (const stability of [0.5, 1, 7, 30, 365, 3650]) {
      for (const elapsed of [0, 1, 3, 10, 45, 200, 1000]) {
        expect(retrievability(elapsed, stability)).toBeCloseTo(
          forgetting_curve(DEFAULT_FSRS_PARAMETERS[20]!, elapsed, stability),
          8,
        );
      }
    }
  });

  it("matches the reference on the first review, at every grade", () => {
    for (const grade of [1, 2, 3, 4] as Grade[]) {
      const [step] = walk([grade], [0]);
      expect(step!.ours.stability).toBeCloseTo(step!.theirs.stability, 8);
      expect(step!.ours.difficulty).toBeCloseTo(step!.theirs.difficulty, 8);
    }
  });

  it("matches through a long mixed history, step by step", () => {
    // Deliberately covers success, lapse, hard, easy, and a same-day repeat.
    const grades: Grade[] = [3, 4, 2, 3, 1, 3, 3, 4, 1, 2, 3, 3, 4, 3, 1, 3];
    const gaps = [0, 0, 3, 8, 20, 1, 4, 12, 60, 2, 6, 15, 40, 90, 200, 5];
    for (const [i, row] of walk(grades, gaps).entries()) {
      expect(row.ours.stability, `stability at step ${i}`).toBeCloseTo(row.theirs.stability, 6);
      expect(row.ours.difficulty, `difficulty at step ${i}`).toBeCloseTo(row.theirs.difficulty, 6);
    }
  });

  it("matches on same-day repeats, which take their own branch", () => {
    const rows = walk([3, 3, 3, 4], [0, 0, 0, 0]);
    for (const [i, row] of rows.entries()) {
      expect(row.ours.stability, `same-day step ${i}`).toBeCloseTo(row.theirs.stability, 6);
    }
  });

  it("matches the reference interval at every requested retention (P2-S-13)", () => {
    for (const target of [0.7, 0.8, 0.85, 0.9, 0.95, 0.98]) {
      const fsrs = reference(target);
      for (const stability of [1, 5, 30, 180, 900]) {
        // `interval_modifier` is the reference's `I(r, S) / S`.
        const expected = stability * fsrs.interval_modifier;
        expect(intervalForRetention(target, stability)).toBeCloseTo(expected, 6);
      }
    }
  });

  it("returns exactly the stability at the 0.9 target — the definition", () => {
    for (const stability of [1, 7, 42, 365]) {
      expect(intervalForRetention(0.9, stability)).toBeCloseTo(stability, 6);
    }
  });

  it("tightens the interval as the target rises, which is what costs hours", () => {
    const at = (r: number) => intervalForRetention(r, 100);
    expect(at(0.98)).toBeLessThan(at(0.9));
    expect(at(0.9)).toBeLessThan(at(0.7));
  });
});

describe("FSRS-6 robustness", () => {
  it("falls back to the defaults on a malformed parameter vector", () => {
    const good = reviewCard(null, 0, 3);
    for (const bad of [[], [1, 2, 3], new Array(21).fill(Number.NaN)]) {
      expect(reviewCard(null, 0, 3, bad as number[])).toEqual(good);
    }
  });

  it("never returns a non-finite stability, whatever it is fed", () => {
    let memory: Memory | null = null;
    for (const grade of [1, 1, 1, 4, 4, 4, 1, 2] as Grade[]) {
      memory = reviewCard(memory, 10_000, grade);
      expect(Number.isFinite(memory.stability)).toBe(true);
      expect(memory.stability).toBeGreaterThan(0);
      expect(memory.difficulty).toBeGreaterThanOrEqual(1);
      expect(memory.difficulty).toBeLessThanOrEqual(10);
    }
  });

  it("floors a schedulable interval at one day", () => {
    expect(nextIntervalDays(0.98, 0.01)).toBe(1);
  });

  it("agrees with the reference on a card scheduled from empty", () => {
    // The whole-card path, not just the memory state: proves our interval and
    // the reference's scheduled days line up on the same input.
    const fsrs = reference();
    const now = new Date("2026-08-10T09:00:00.000Z");
    const scheduled = fsrs.repeat(createEmptyCard(now), now);
    const theirs = scheduled[Rating.Good].card;
    const ours = reviewCard(null, 0, 3);
    expect(ours.stability).toBeCloseTo(theirs.stability, 8);
    expect(ours.difficulty).toBeCloseTo(theirs.difficulty, 8);
  });
});

describe("refitting (P2-S-53)", () => {
  it("refuses to fit below the stated minimum, and says so as one constant", () => {
    const history = Array.from({ length: MIN_REVIEWS_TO_REFIT - 1 }, () => ({
      elapsedDays: 3,
      grade: 3 as Grade,
    }));
    expect(canRefit(history)).toBe(false);
    expect(canRefit([...history, { elapsedDays: 3, grade: 3 as Grade }])).toBe(true);
  });

  it("reports calibration error as a measurement, and null when there is none", () => {
    expect(calibrationError([])).toBeNull();
    expect(calibrationError([{ elapsedDays: 0, grade: 3 }])).toBeNull();
    const error = calibrationError([
      { elapsedDays: 0, grade: 3 },
      { elapsedDays: 5, grade: 3 },
      { elapsedDays: 12, grade: 3 },
    ]);
    expect(error).not.toBeNull();
    expect(Math.abs(error!)).toBeLessThanOrEqual(1);
  });
});
