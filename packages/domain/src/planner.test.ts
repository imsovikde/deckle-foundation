/**
 * The planner and the tier-2 estimator.
 *
 * These are the tests the owner's results actually rest on, so they assert the
 * PROPERTIES the spec argues for rather than the numbers a particular weight
 * vector happens to produce:
 *
 *   - an uncovered node is never a low retention score (`P2-S-12`);
 *   - cramming does not manufacture stability (`P-6`);
 *   - the reason label is the top term, always (`P2-S-18`);
 *   - a nearer exam moves the plan (`P2-S-13`, `P2-S-49`);
 *   - the explanation reads the same numbers the ranking did (`P2-S-22`).
 */

import { describe, expect, it } from "vitest";
import type { LoggedEvent } from "./event-log.js";
import type { Exam } from "./exams.js";
import {
  PLANNER_WEIGHTS,
  REASON_FOR_TERM,
  TERM_NAMES,
  buildDailyPlan,
  coverageDebt,
  coveragePace,
  explain,
  scoreNode,
  type PlanCandidate,
  type PlanContext,
} from "./planner.js";
import {
  NODE_MODEL,
  cardEvidence,
  evidenceForNode,
  nodeRetention,
  nodeRetrievability,
  projectToExam,
  projectedHourCost,
} from "./retention.js";

/* ------------------------------------------------------------------ */
/* Fixtures                                                            */
/* ------------------------------------------------------------------ */

const session = (
  id: string,
  day: string,
  minutes: number,
  over: Record<string, unknown> = {},
  nodeId = "ch1",
): LoggedEvent => ({
  id,
  ownerId: "me",
  kind: "STUDY_LOGGED",
  subjectId: nodeId,
  occurredAt: `${day}T09:00:00.000Z`,
  zone: "Asia/Kolkata",
  attributedDay: day,
  payload: { type: "study", startMinute: 540, endMinute: 540 + minutes, breakMinutes: 0, ...over },
});

const test = (id: string, day: string, lostMarks: number, ofMarks = 20): LoggedEvent => ({
  id,
  ownerId: "me",
  kind: "STUDY_TEST_LOGGED",
  subjectId: "physics",
  occurredAt: `${day}T09:00:00.000Z`,
  zone: "Asia/Kolkata",
  attributedDay: day,
  payload: {
    type: "test",
    name: "Mock",
    score: 60,
    maxScore: 100,
    durationMinutes: 180,
    lost: [{ nodeId: "ch1", lostMarks, ofMarks }],
  },
});

const exam = (over: Partial<Exam> = {}): Exam => ({
  id: "e1",
  subjectId: "physics",
  name: "Board",
  date: "2026-12-01",
  startMinute: null,
  weight: 1,
  scope: { kind: "all" },
  goal: { targetRetention: 0.9, coverageBy: null, targetScore: null, maxScore: null },
  ...over,
});

const state = (log: readonly LoggedEvent[], at = "2026-08-10", target = 0.9) =>
  nodeRetention(evidenceForNode(log, "ch1"), at, target);

const candidate = (over: Partial<PlanCandidate> = {}): PlanCandidate => ({
  nodeId: "ch1",
  nodeName: "Rotational Motion",
  subjectId: "physics",
  subjectName: "Physics",
  state: state([]),
  exam: null,
  marks: null,
  priority: 0,
  recentLossRate: null,
  targetRetention: 0.9,
  sequence: 0,
  ...over,
});

const context = (over: Partial<PlanContext> = {}): PlanContext => ({
  today: "2026-08-10",
  recentSubjectIds: [],
  availableMinutes: 180,
  typicalMinutes: 60,
  ...over,
});

/* ------------------------------------------------------------------ */
/* Tier 2 — the estimator                                              */
/* ------------------------------------------------------------------ */

describe("the node estimate (P2-S-11, P2-S-12)", () => {
  it("an untouched node is UNCOVERED, not a low score", () => {
    const s = state([]);
    expect(s.covered).toBe(false);
    expect(s.retention).toBeNull();
    expect(s.stability).toBeNull();
    expect(s.confidence).toBe("unknown");
    // The one that matters: nothing here can be read as a poor result.
    expect(s.retention).not.toBe(0);
    expect(s.influence).toBe(0);
  });

  it("stability grows with evidence and decays with time", () => {
    const one = state([session("a", "2026-08-01", 60)]);
    const two = state([session("a", "2026-07-01", 60), session("b", "2026-08-01", 60)]);
    expect(two.stability!).toBeGreaterThan(one.stability!);
    expect(nodeRetrievability(0, 10)).toBeCloseTo(1, 6);
    // The definition: at t = S, recall is 0.9.
    expect(nodeRetrievability(10, 10)).toBeCloseTo(0.9, 6);
    // A power law has a long tail on purpose — a chapter once known is not gone
    // a year later — but it must be far below any usable target well before then.
    expect(nodeRetrievability(180, 10)).toBeLessThan(0.7);
    expect(nodeRetrievability(400, 10)).toBeLessThan(nodeRetrievability(180, 10));
  });

  it("CRAMMING DOES NOT MANUFACTURE STABILITY — the P-6 test", () => {
    const day = "2026-08-01";
    const massed = state([
      session("a", day, 60),
      session("b", day, 60),
      session("c", day, 60),
      session("d", day, 60),
    ]);
    const spaced = state([
      session("a", "2026-06-01", 60),
      session("b", "2026-06-20", 60),
      session("c", "2026-07-12", 60),
      session("d", "2026-08-01", 60),
    ]);
    // Same four hours. Spacing wins, and not by a rounding error.
    expect(spaced.stability!).toBeGreaterThan(massed.stability! * 1.5);
  });

  it("rereading moves the estimate far less than self-testing", () => {
    const read = state([session("a", "2026-08-01", 60, { technique: "reading" })]);
    const recall = state([session("a", "2026-08-01", 60, { technique: "recall" })]);
    expect(recall.stability!).toBeGreaterThan(read.stability!);
  });

  it("a bad paper SHRINKS the estimate rather than adding to it", () => {
    const before = state([session("a", "2026-06-01", 60), session("b", "2026-07-01", 60)]);
    const after = state([
      session("a", "2026-06-01", 60),
      session("b", "2026-07-01", 60),
      test("t", "2026-08-01", 18),
    ]);
    expect(after.stability!).toBeLessThan(before.stability!);
  });

  it("reports the confidence tier from the evidence, and lowers its influence", () => {
    expect(state([session("a", "2026-08-01", 60)]).confidence).toBe("assumed");
    expect(state([session("a", "2026-08-01", 60, { rating: 3 })]).confidence).toBe("estimated");
    expect(state([session("a", "2026-08-01", 60), test("t", "2026-08-02", 2)]).confidence).toBe(
      "measured",
    );
    expect(NODE_MODEL.influence.measured).toBeGreaterThan(NODE_MODEL.influence.estimated);
    expect(NODE_MODEL.influence.estimated).toBeGreaterThan(NODE_MODEL.influence.assumed);
  });

  it("widens the reported range as confidence falls (P2-S-23)", () => {
    const assumed = state([session("a", "2026-08-01", 60)]);
    const measured = state([session("a", "2026-08-01", 60), test("t", "2026-08-02", 2)]);
    const width = (s: typeof assumed) => (s.range ? s.range.high - s.range.low : 0);
    expect(width(assumed)).toBeGreaterThan(width(measured));
  });

  it("reaches `measured` on linked cards alone — the §4.4 bridge", () => {
    const cards = Array.from({ length: 8 }, () => ({
      memory: { stability: 20, difficulty: 5 },
      reps: 3,
      lastReviewDay: "2026-08-05",
    }));
    const evidence = evidenceForNode([], "ch1", cardEvidence(cards, "2026-08-10"));
    expect(evidence).toHaveLength(8);
    expect(nodeRetention(evidence, "2026-08-10", 0.9).confidence).toBe("measured");
  });

  it("ignores linked cards that were never graded", () => {
    const cards = [{ memory: null, reps: 0, lastReviewDay: null }];
    expect(cardEvidence(cards, "2026-08-10")).toHaveLength(0);
  });

  it("replays to a past date exactly — no snapshot needed (P2-S-47)", () => {
    const log = [session("a", "2026-06-01", 60), session("b", "2026-07-01", 60)];
    const evidence = evidenceForNode(log, "ch1");
    const atJune = nodeRetention(evidence, "2026-06-15", 0.9);
    const again = nodeRetention(evidenceForNode(log, "ch1"), "2026-06-15", 0.9);
    expect(again).toEqual(atJune);
    // And a later reading is a different, larger-stability answer from the same log.
    expect(nodeRetention(evidence, "2026-08-10", 0.9).retention).toBeLessThan(atJune.retention!);
  });
});

describe("the exam-anchored projection (P2-S-13)", () => {
  const s = state([session("a", "2026-06-01", 60), session("b", "2026-06-20", 60)]);

  it("projects to the DAY OF THE PAPER, not to today", () => {
    const near = projectToExam(s, "2026-08-20", "2026-08-10", 0.9);
    const far = projectToExam(s, "2027-02-17", "2026-08-10", 0.9);
    expect(near.projected!).toBeGreaterThan(far.projected!);
    expect(near.daysToExam).toBe(10);
    expect(far.daysToExam).toBe(191);
  });

  it("says nothing at all for an uncovered node", () => {
    const p = projectToExam(state([]), "2027-02-17", "2026-08-10", 0.9);
    expect(p.projected).toBeNull();
    expect(p.clears).toBeNull();
    expect(p.reviewBy).toBeNull();
  });

  it("reports a deadline, and says plainly when it has already passed", () => {
    const late = projectToExam(s, "2027-06-01", "2026-08-10", 0.9);
    // This node was last touched in June and decayed long ago, so the deadline
    // is in the past — and the projection SAYS SO rather than dressing a past
    // date up as time remaining.
    expect(late.reviewBy).not.toBeNull();
    expect(late.overdueSince).not.toBeNull();
    expect(late.overdueSince! < "2026-08-10").toBe(true);
  });

  it("never reports a deadline after the paper — there is nothing to prepare for", () => {
    const fresh = nodeRetention(
      evidenceForNode([session("a", "2026-08-09", 90, { rating: 4 })], "ch1"),
      "2026-08-10",
      0.7,
    );
    const p = projectToExam(fresh, "2026-08-12", "2026-08-10", 0.7);
    expect(p.reviewBy!).toBe("2026-08-12");
    expect(p.overdueSince).toBeNull();
  });

  it("opens the single-pass period LATER as the paper approaches (P2-S-13)", () => {
    const far = projectToExam(s, "2027-06-01", "2026-08-10", 0.9);
    const near = projectToExam(s, "2026-09-01", "2026-08-10", 0.9);
    // The same node, two papers. The window that one revision can span sits
    // just before whichever paper is being prepared for — which is exactly what
    // "revision tightens as the exam approaches" means mechanically.
    expect(far.singlePassFrom! > "2027-01-01").toBe(true);
    expect(near.singlePassFrom! < "2026-09-02").toBe(true);
  });

  it("a higher target costs more hours, and the cost is computable BEFORE it commits", () => {
    const nodes = [{ state: s, examDay: "2027-02-17" }];
    const at90 = projectedHourCost(nodes, "2026-08-10", 0.9, 60);
    const at98 = projectedHourCost(nodes, "2026-08-10", 0.98, 60);
    expect(at98).toBeGreaterThan(at90);
    expect(at90).toBeGreaterThan(0);
  });

  it("charges an uncovered node for its first pass as well (P2-S-12)", () => {
    const cost = projectedHourCost(
      [{ state: state([]), examDay: "2027-02-17" }],
      "2026-08-10",
      0.9,
      60,
    );
    expect(cost).toBeGreaterThan(0);
  });
});

/* ------------------------------------------------------------------ */
/* The score — P2-S-44, P2-S-45, P2-S-18                               */
/* ------------------------------------------------------------------ */

describe("the priority score (P2-S-44, P2-S-45)", () => {
  it("has a weight for every term and a term for every weight", () => {
    const weightKeys = Object.keys(PLANNER_WEIGHTS).filter((k) => k !== "version");
    expect([...TERM_NAMES].sort()).toEqual(weightKeys.sort());
    for (const name of TERM_NAMES) expect(REASON_FOR_TERM[name]).toBeTruthy();
  });

  it("normalises every term to 0..1 and adds up to the score", () => {
    const s = scoreNode(
      candidate({ state: state([session("a", "2026-01-01", 60)]), exam: exam(), marks: 12 }),
      context(),
      12,
      0.5,
    );
    for (const term of s.terms) {
      expect(term.value).toBeGreaterThanOrEqual(0);
      expect(term.value).toBeLessThanOrEqual(1);
      expect(term.contribution).toBeCloseTo(term.value * term.weight, 10);
    }
    expect(s.score).toBeCloseTo(
      s.terms.reduce((n, t) => n + t.contribution, 0),
      10,
    );
  });

  it("THE REASON IS THE TOP TERM'S NAME, always (P2-S-18)", () => {
    const cases = [
      candidate({ state: state([session("a", "2025-01-01", 60)]), exam: exam() }),
      candidate({ state: state([]), exam: exam() }),
      candidate({ marks: 20, state: state([session("a", "2026-08-09", 60, { rating: 4 })]) }),
      candidate({ recentLossRate: 0.9, state: state([session("a", "2026-08-09", 60)]) }),
    ];
    for (const c of cases) {
      const s = scoreNode(c, context(), 20, 1);
      const top = s.terms.reduce((a, b) => (b.contribution > a.contribution ? b : a));
      expect(s.topTerm).toBe(top.name);
      expect(s.reason).toBe(REASON_FOR_TERM[top.name]);
    }
  });

  it("NEVER scores an uncovered node on forgetting risk (P2-S-12)", () => {
    const s = scoreNode(candidate({ state: state([]), exam: exam() }), context(), 10, 1);
    expect(s.terms.find((t) => t.name === "forgettingRisk")!.value).toBe(0);
    expect(s.terms.find((t) => t.name === "coverageDebt")!.value).toBe(1);
    expect(s.reason).toBe("NEVER COVERED");
  });

  it("lets a low confidence tier push the plan around LESS (P2-S-46)", () => {
    const old = "2026-01-01";
    const assumed = state([session("a", old, 60)]);
    const measured = state([session("a", old, 60), test("t", old, 19)]);
    const risk = (s: typeof assumed) =>
      scoreNode(candidate({ state: s, exam: exam() }), context(), 10, 0).terms.find(
        (t) => t.name === "forgettingRisk",
      )!.value;
    // Both are badly forgotten; the measured one is allowed to say so louder.
    expect(risk(measured)).toBeGreaterThan(risk(assumed));
  });

  it("a NEARER exam raises urgency — setting a date moves the plan (P2-S-49)", () => {
    const c = candidate({ state: state([session("a", "2026-07-01", 60)]) });
    const none = scoreNode(c, context(), 10, 0);
    const far = scoreNode({ ...c, exam: exam({ date: "2027-06-01" }) }, context(), 10, 0);
    const near = scoreNode({ ...c, exam: exam({ date: "2026-08-20" }) }, context(), 10, 0);
    expect(none.score).toBeLessThan(near.score);
    expect(far.score).toBeLessThan(near.score);
  });

  it("weights by marks where they are known, by priority where they are not", () => {
    const w = (over: Partial<PlanCandidate>) =>
      scoreNode(candidate(over), context(), 20, 0).terms.find((t) => t.name === "weight")!.value;
    expect(w({ marks: 20 })).toBe(1);
    expect(w({ marks: 5 })).toBe(0.25);
    expect(w({ marks: null, priority: 1 })).toBeGreaterThan(w({ marks: null, priority: 0 }));
  });

  it("raises interleave only when the last sessions were all one OTHER subject", () => {
    const blocked = context({ recentSubjectIds: ["chemistry", "chemistry", "chemistry"] });
    const mixed = context({ recentSubjectIds: ["chemistry", "physics", "chemistry"] });
    const value = (ctx: PlanContext) =>
      scoreNode(candidate(), ctx, 10, 0).terms.find((t) => t.name === "interleave")!.value;
    expect(value(blocked)).toBe(1);
    expect(value(mixed)).toBe(0);
    // And a node from the blocking subject itself gets nothing.
    expect(
      scoreNode(candidate({ subjectId: "chemistry" }), blocked, 10, 0).terms.find(
        (t) => t.name === "interleave",
      )!.value,
    ).toBe(0);
  });
});

/* ------------------------------------------------------------------ */
/* The plan — P2-S-18b, P2-S-19, P2-S-20, P2-S-21                      */
/* ------------------------------------------------------------------ */

const scoredSet = () => {
  const make = (nodeId: string, subjectId: string, log: LoggedEvent[], marks: number | null) =>
    scoreNode(
      candidate({
        nodeId,
        nodeName: nodeId,
        subjectId,
        subjectName: subjectId,
        state: nodeRetention(evidenceForNode(log, nodeId), "2026-08-10", 0.9),
        exam: exam(),
        marks,
      }),
      context(),
      20,
      0.6,
    );
  return [
    make("a", "physics", [session("s1", "2026-01-01", 60, {}, "a")], 20),
    make("b", "physics", [session("s2", "2026-08-09", 60, {}, "b")], 5),
    make("c", "chemistry", [], 12),
    make("d", "chemistry", [session("s3", "2026-05-01", 60, {}, "d")], 8),
  ];
};

describe("the daily plan", () => {
  it("FITS THE STATED HOURS and defers the rest rather than hiding it (P2-S-19)", () => {
    const plan = buildDailyPlan(scoredSet(), context({ availableMinutes: 70 }));
    expect(plan.totalMinutes).toBeLessThanOrEqual(70);
    expect(plan.entries.length).toBeGreaterThan(0);
    expect(plan.deferred).toBeGreaterThan(0);
    expect(plan.entries.length + plan.deferred).toBe(4);
  });

  it("always offers at least one entry, even with almost no time stated", () => {
    const plan = buildDailyPlan(scoredSet(), context({ availableMinutes: 1 }));
    expect(plan.entries).toHaveLength(1);
  });

  it("ranks by score, not by age — next best action (P2-S-18b)", () => {
    const plan = buildDailyPlan(scoredSet(), context({ availableMinutes: 600 }));
    const scores = plan.entries.map((e) => e.scored.score);
    // The first entry is the highest scorer; the list is not sorted by last-studied.
    expect(scores[0]).toBe(Math.max(...scores));
  });

  it("breaks a run of one subject when an alternative exists (§2.1)", () => {
    const plan = buildDailyPlan(scoredSet(), context({ availableMinutes: 600 }));
    const subjects = plan.entries.map((e) => e.scored.candidate.subjectId);
    let run = 1;
    for (let i = 1; i < subjects.length; i += 1) {
      run = subjects[i] === subjects[i - 1] ? run + 1 : 1;
      expect(run, `three in a row of ${subjects[i]}`).toBeLessThanOrEqual(2);
    }
  });

  it("suggests READING only for uncovered material (P2-S-20)", () => {
    const plan = buildDailyPlan(scoredSet(), context({ availableMinutes: 600 }));
    for (const entry of plan.entries) {
      if (entry.technique === "read") expect(entry.scored.candidate.state.covered).toBe(false);
      else expect(entry.scored.candidate.state.covered).toBe(true);
    }
  });

  it("skips a dismissed entry without hiding anything else (P2-S-21)", () => {
    const all = scoredSet();
    const full = buildDailyPlan(all, context({ availableMinutes: 600 }));
    const one = full.entries[0]!.scored.candidate.nodeId;
    const after = buildDailyPlan(all, context({ availableMinutes: 600 }), new Set([one]));
    expect(after.entries.map((e) => e.scored.candidate.nodeId)).not.toContain(one);
    expect(after.entries).toHaveLength(full.entries.length - 1);
  });

  it("is deterministic — the same input ranks the same way every time", () => {
    const a = buildDailyPlan(scoredSet(), context({ availableMinutes: 600 }));
    const b = buildDailyPlan(scoredSet(), context({ availableMinutes: 600 }));
    expect(a.entries.map((e) => e.scored.candidate.nodeId)).toEqual(
      b.entries.map((e) => e.scored.candidate.nodeId),
    );
  });
});

describe("coverage against time remaining (P-2)", () => {
  it("is zero when the pace comfortably clears the syllabus", () => {
    expect(coverageDebt(20, 10, 100, 1)).toBe(0);
  });

  it("is one when nothing is being covered at all, or the paper has passed", () => {
    expect(coverageDebt(20, 10, 100, 0)).toBe(1);
    expect(coverageDebt(20, 10, 0, 5)).toBe(1);
  });

  it("is zero once everything is covered, however little time is left", () => {
    expect(coverageDebt(20, 20, 1, 0)).toBe(0);
  });

  it("counts only first touches, inside the trailing period", () => {
    expect(coveragePace([], "2026-08-10")).toBe(0);
    expect(coveragePace(["2026-08-01", "2026-08-05"], "2026-08-10", 10)).toBeCloseTo(0.2, 6);
    // A touch outside the window, and one in the future, both ignored.
    expect(coveragePace(["2020-01-01", "2027-01-01"], "2026-08-10", 10)).toBe(0);
  });
});

describe("the explanation (P2-S-22)", () => {
  it("reads the same numbers the ranking used", () => {
    const s = scoreNode(
      candidate({ state: state([session("a", "2026-01-01", 60)]), exam: exam(), marks: 12 }),
      context(),
      20,
      0.5,
    );
    const e = explain(s);
    expect(e.reason).toBe(s.reason);
    expect(e.topTerm).toBe(s.topTerm);
    expect(e.score).toBe(s.score);
    expect(e.terms[0]!.contribution).toBeGreaterThanOrEqual(e.terms[1]!.contribution);
    expect(e.weightsVersion).toBe(PLANNER_WEIGHTS.version);
  });

  it("says `not started` rather than a number for an uncovered node", () => {
    const e = explain(scoreNode(candidate({ state: state([]), exam: exam() }), context(), 10, 1));
    expect(e.retentionNow).toBeNull();
    expect(e.projectedAtExam).toBeNull();
    expect(e.confidence).toBe("unknown");
  });

  it("NEVER carries a projected mark, grade or likelihood (P2-S-24, P2-S-50)", () => {
    const e = explain(
      scoreNode(candidate({ state: state([session("a", "2026-08-01", 60)]) }), context(), 10, 0),
    );
    const keys = Object.keys(e);
    for (const banned of ["grade", "predictedScore", "projectedMark", "likelihood", "percentile"]) {
      expect(keys).not.toContain(banned);
    }
  });
});

describe("the tiebreak (P2-S-18b)", () => {
  it("follows the syllabus when scores are identical, not the id", () => {
    const make = (nodeId: string, sequence: number) =>
      scoreNode(
        candidate({ nodeId, nodeName: nodeId, sequence, state: state([]) }),
        context(),
        0,
        1,
      );
    // Deliberately out of order, and with ids that sort the other way.
    const plan = buildDailyPlan(
      [make("zzz", 3), make("aaa", 1), make("mmm", 2)],
      context({ availableMinutes: 600 }),
    );
    expect(plan.entries.map((e) => e.scored.candidate.nodeId)).toEqual(["aaa", "mmm", "zzz"]);
  });

  it("never lets the tiebreak override a real difference in score", () => {
    const weak = scoreNode(
      candidate({ nodeId: "late", sequence: 0, state: state([]) }),
      context(),
      0,
      0,
    );
    const strong = scoreNode(
      candidate({ nodeId: "early", sequence: 999, state: state([]) }),
      context(),
      0,
      1,
    );
    const plan = buildDailyPlan([weak, strong], context({ availableMinutes: 600 }));
    expect(plan.entries[0]!.scored.candidate.nodeId).toBe("early");
  });
});
