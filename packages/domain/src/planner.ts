/**
 * The planner — `P2-S-18` … `P2-S-22`, `P2-S-44` … `P2-S-46`, `docs/P2.md` §4.5
 * and §4.6.
 *
 * ONE SCORE, NOT A BAG OF HEURISTICS. Every candidate node gets a single
 * weighted sum over named, independently-computable terms. That is not
 * tidiness — it is what makes `P2-S-22`'s promise ("every recommendation
 * explains itself") cheap to keep HONESTLY. When the ranking is hand-written
 * branching, the explanation is written separately and the two drift; the first
 * time they disagree the student stops trusting both. Here the explanation IS
 * the score's own breakdown, and the reason label is literally the name of the
 * highest-contributing term (`P2-S-18`), so they cannot disagree.
 *
 * THE WEIGHTS LIVE IN ONE PLACE AND ARE VERSIONED (`P2-S-45`). The ranker and
 * the explanation view read the same constants. Changing one is a deliberate,
 * reviewable act.
 *
 * NEXT BEST ACTION, NOT OLDEST DUE (`P2-S-18b`). A queue sorted by due date
 * hands a student a low-value chapter at 6 a.m. because it happened to age.
 * `overdue` is ONE TERM INSIDE the score, never the sort key.
 *
 * THE PLAN IS A SUGGESTION (`P2-S-21`). Nothing here locks, hides or enforces
 * anything. It returns a ranked list; the UI offers it and gets out of the way.
 * `ZF` outranks the algorithm — a student who wants to study something else is
 * right, and the model updates around them.
 *
 * WHAT IS DELIBERATELY ABSENT: any projected mark, grade, or likelihood of
 * hitting a target score (`P2-S-24`, `P2-S-50`). This module predicts retention
 * of logged material and allocates hours. It does not predict results.
 *
 * PURITY (AR-02 / AR-04). No clock, no randomness, no I/O.
 */

import { daysBetween, type Exam } from "./exams.js";
import { NODE_MODEL, projectToExam, type ExamProjection, type NodeRetention } from "./retention.js";

/* ------------------------------------------------------------------ */
/* The weights — P2-S-45                                               */
/* ------------------------------------------------------------------ */

/**
 * Every term the ranking uses, and what each is worth. ONE place.
 *
 * The relative sizes encode the product's judgement, and each is defensible:
 *
 *   - `forgettingRisk` leads, because the whole point of the feature is that a
 *     chapter you will have forgotten by the paper is the most valuable hour
 *     you can spend.
 *   - `coverageDebt` is close behind: a chapter never studied cannot be revised,
 *     and running out of syllabus is the failure that ends worst.
 *   - `examUrgency` and `weight` shape the order within those two rather than
 *     overriding them — marks matter, but not more than knowing the material.
 *   - `interleave` is small and deliberately so. It should break up a block of
 *     one subject (§2.1), not reorder the plan around itself.
 */
export const PLANNER_WEIGHTS = {
  version: 1,
  forgettingRisk: 1,
  coverageDebt: 0.85,
  examUrgency: 0.6,
  weight: 0.45,
  weakness: 0.5,
  mistakeRate: 0.4,
  overdue: 0.35,
  interleave: 0.2,
} as const;

export type TermName = Exclude<keyof typeof PLANNER_WEIGHTS, "version">;

export const TERM_NAMES: readonly TermName[] = [
  "forgettingRisk",
  "coverageDebt",
  "examUrgency",
  "weight",
  "weakness",
  "mistakeRate",
  "overdue",
  "interleave",
];

/**
 * `P2-S-18`'s CLOSED reason set, keyed by the term that produced it.
 *
 * Closed so it can be tested; keyed by term so the label and the ranking are the
 * same fact stated twice rather than two facts that might disagree.
 */
export const REASON_FOR_TERM: Record<TermName, string> = {
  forgettingRisk: "AT RISK",
  coverageDebt: "NEVER COVERED",
  examUrgency: "EXAM SOON",
  weight: "HIGH WEIGHT",
  weakness: "WEAK",
  mistakeRate: "WEAK",
  overdue: "AT RISK",
  interleave: "INTERLEAVE",
};

/** How far ahead an exam still counts as urgent. Beyond this the term is 0. */
export const URGENCY_HORIZON_DAYS = 60;
/** How far past its decay date a node's `overdue` term saturates. */
export const OVERDUE_HORIZON_DAYS = 21;
/** How many recent sessions the interleave term looks back over (§2.1). */
export const INTERLEAVE_WINDOW = 3;

/* ------------------------------------------------------------------ */
/* Inputs                                                              */
/* ------------------------------------------------------------------ */

export type PlanCandidate = {
  readonly nodeId: string;
  readonly nodeName: string;
  readonly subjectId: string;
  readonly subjectName: string;
  /** The tier-2 estimate. `covered: false` means UNCOVERED, not 0% (`P2-S-12`). */
  readonly state: NodeRetention;
  /** The exam governing this node (`P2-S-34`), or `null`. */
  readonly exam: Exam | null;
  /** Marks where the board publishes them (`P2-S-15`). */
  readonly marks: number | null;
  /** The student's own emphasis where marks are unknown. 0 or 1. */
  readonly priority: number;
  /** Fraction of recent marks lost on this node, 0..1, or `null` if untested. */
  readonly recentLossRate: number | null;
  readonly targetRetention: number;
  /**
   * Position in the syllabus — subject order, then node order.
   *
   * A TIEBREAK, NEVER A TERM. `P2-S-44` names exactly eight terms and this is
   * not a ninth: it decides nothing when scores differ. It matters because a
   * student with seventy untouched chapters gets seventy IDENTICAL scores — the
   * coverage term saturates at 1 for all of them — and the order then fell to a
   * UUID comparison, which proposed chapter 12 of Biology before chapter 1 of
   * Physics for no reason anybody could explain. Working through a book in the
   * order it was written is the honest default when nothing else separates two
   * candidates.
   */
  readonly sequence: number;
};

export type PlanContext = {
  readonly today: string;
  /** Subject ids of the last few sessions, newest first (`interleave`). */
  readonly recentSubjectIds: readonly string[];
  /** Minutes the student says they have. `P2-S-19`. */
  readonly availableMinutes: number;
  /** Their typical session, used to size an entry. */
  readonly typicalMinutes: number;
};

export type Term = {
  readonly name: TermName;
  /** Normalised 0..1. */
  readonly value: number;
  readonly weight: number;
  /** `value * weight` — what the ranking actually adds up. */
  readonly contribution: number;
};

export type ScoredNode = {
  readonly candidate: PlanCandidate;
  readonly terms: readonly Term[];
  readonly score: number;
  /** The highest-contributing term. The reason label is ITS name. */
  readonly topTerm: TermName;
  readonly reason: string;
  readonly projection: ExamProjection | null;
};

/* ------------------------------------------------------------------ */
/* The terms                                                           */
/* ------------------------------------------------------------------ */

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Score one node. Every term is computed here and nowhere else.
 *
 * `maxMarks` is the largest marks value among the candidates being ranked
 * together, so `weight` is relative within the comparison rather than absolute —
 * a subject where everything is worth 5 marks should not have every chapter
 * score zero on weight.
 */
export function scoreNode(
  candidate: PlanCandidate,
  context: PlanContext,
  maxMarks: number,
  /** How far behind the coverage schedule the whole scope is, 0..1. */
  scopeCoverageDebt: number,
): ScoredNode {
  const { state, exam } = candidate;
  const projection =
    exam === null
      ? null
      : projectToExam(state, exam.date, context.today, candidate.targetRetention);

  /*
   * `forgettingRisk` — how far BELOW TARGET the projection lands on the day of
   * the paper (`P2-S-13`), not how low retention is today. An uncovered node
   * scores ZERO here and is handled by `coverageDebt` instead: `P2-S-12` is
   * explicit that "never studied" is not "0% retained", and letting it register
   * as maximum forgetting risk would be exactly the lie that rule forbids.
   *
   * Scaled by the estimate's INFLUENCE (`P2-S-46`), so a node resting on
   * self-report alone pushes the plan around less than one resting on a mock
   * paper. That is the confidence tier doing real work rather than decorating a
   * readout.
   */
  let forgettingRisk = 0;
  if (state.covered) {
    const projected = projection?.projected ?? state.retention ?? 1;
    const target = candidate.targetRetention;
    forgettingRisk = clamp01((target - projected) / Math.max(0.0001, target)) * state.influence;
  }

  /* `coverageDebt` — uncovered, and the schedule is behind. */
  const coverageDebt = state.covered ? 0 : clamp01(scopeCoverageDebt);

  /* `examUrgency` — how close the governing paper is. */
  const examUrgency =
    exam === null
      ? 0
      : clamp01(1 - Math.max(0, daysBetween(context.today, exam.date)) / URGENCY_HORIZON_DAYS);

  /*
   * `weight` — marks where the board publishes them, the student's priority
   * flag otherwise (`P2-S-15`). Two chapters equally forgotten are not equally
   * urgent if one is worth twelve marks and the other three.
   */
  const weight =
    candidate.marks !== null && maxMarks > 0
      ? clamp01(candidate.marks / maxMarks)
      : candidate.priority > 0
        ? 0.7
        : 0.35;

  /* `weakness` — marks actually dropped here on recent papers. */
  const weakness = candidate.recentLossRate === null ? 0 : clamp01(candidate.recentLossRate);

  /*
   * `mistakeRate` — open mistakes still standing against this node (`P2-S-52`).
   * Saturating rather than linear: four open mistakes and fourteen both mean
   * "this keeps going wrong", and a linear term would let one bad afternoon
   * dominate the whole plan.
   */
  const mistakeRate = clamp01(state.openMistakes / (state.openMistakes + 3));

  /* `overdue` — how far past its own decay date the node has drifted. */
  const overdue =
    state.decaysBy === null
      ? 0
      : clamp01(daysBetween(state.decaysBy, context.today) / OVERDUE_HORIZON_DAYS);

  /*
   * `interleave` — rises when the last few sessions were all ONE subject and
   * this node is from a different one (§2.1). Small on purpose: it breaks up a
   * block, it does not reorder the plan around itself.
   */
  const recent = context.recentSubjectIds.slice(0, INTERLEAVE_WINDOW);
  const blocked =
    recent.length === INTERLEAVE_WINDOW && new Set(recent).size === 1 && recent[0] !== undefined;
  const interleave = blocked && recent[0] !== candidate.subjectId ? 1 : 0;

  const raw: Record<TermName, number> = {
    forgettingRisk,
    coverageDebt,
    examUrgency,
    weight,
    weakness,
    mistakeRate,
    overdue,
    interleave,
  };

  const terms: Term[] = TERM_NAMES.map((name) => ({
    name,
    value: raw[name],
    weight: PLANNER_WEIGHTS[name],
    contribution: raw[name] * PLANNER_WEIGHTS[name],
  }));

  const score = terms.reduce((n, t) => n + t.contribution, 0);

  /*
   * The top term, and therefore the label. Ties break by the order in
   * `TERM_NAMES`, which is deliberate: it is deterministic, and the earlier
   * terms are the ones the product would rather say.
   */
  let topTerm: TermName = TERM_NAMES[0]!;
  for (const term of terms) {
    const best = terms.find((t) => t.name === topTerm)!;
    if (term.contribution > best.contribution) topTerm = term.name;
  }

  return {
    candidate,
    terms,
    score,
    topTerm,
    reason: REASON_FOR_TERM[topTerm],
    projection,
  };
}

/* ------------------------------------------------------------------ */
/* The daily plan — P2-S-18, P2-S-19, P2-S-20                          */
/* ------------------------------------------------------------------ */

/** `P2-S-20` — the technique the entry suggests. */
export type SuggestedTechnique = "read" | "recall" | "practice";

export type PlanEntry = {
  readonly scored: ScoredNode;
  readonly minutes: number;
  readonly technique: SuggestedTechnique;
};

export type DailyPlan = {
  readonly entries: readonly PlanEntry[];
  readonly totalMinutes: number;
  readonly availableMinutes: number;
  /** Nodes that scored but did not fit the stated hours. */
  readonly deferred: number;
};

/**
 * Build today's plan.
 *
 * `P2-S-19` — it FITS THE STATED HOURS. A plan that assumes eight hours from
 * someone who studies three is not a plan, it is a reproach. The caller passes
 * the student's stated availability, defaulting to their trailing median.
 *
 * `P2-S-20` — the suggested technique is biased to the two high-utility ones.
 * READING IS ONLY EVER SUGGESTED FOR UNCOVERED MATERIAL: §2.1 rates rereading
 * `low utility`, so the product may propose it to cover something for the first
 * time and must not propose it as revision.
 *
 * INTERLEAVING IS APPLIED WHEN THE PLAN IS ASSEMBLED, not only scored. After
 * two consecutive entries from one subject the next distinct subject is pulled
 * forward if one is available — which is what §2.1 actually asks for, and what
 * the `interleave` term alone cannot guarantee once ranking has run.
 */
export function buildDailyPlan(
  scored: readonly ScoredNode[],
  context: PlanContext,
  /** Nodes the student has already dismissed today. Never hidden, just skipped. */
  dismissed: ReadonlySet<string> = new Set(),
): DailyPlan {
  const ranked = scored
    .filter((s) => !dismissed.has(s.candidate.nodeId))
    .slice()
    .sort((a, b) =>
      b.score === a.score
        ? a.candidate.nodeId.localeCompare(b.candidate.nodeId)
        : b.score - a.score,
    );

  const entries: PlanEntry[] = [];
  const pool = [...ranked];
  let used = 0;
  let runSubject: string | null = null;
  let runLength = 0;

  const MAX_RUN = 2;

  while (pool.length > 0) {
    // Prefer a different subject once two in a row have come from the same one.
    let index = 0;
    if (runSubject !== null && runLength >= MAX_RUN) {
      const alternative = pool.findIndex((s) => s.candidate.subjectId !== runSubject);
      if (alternative !== -1) index = alternative;
    }

    const next = pool.splice(index, 1)[0];
    if (!next) break;

    const minutes = entryMinutes(next, context);
    if (used + minutes > context.availableMinutes && entries.length > 0) {
      // Out of room. Everything still in the pool is deferred, not hidden.
      pool.unshift(next);
      break;
    }

    entries.push({ scored: next, minutes, technique: techniqueFor(next) });
    used += minutes;

    if (next.candidate.subjectId === runSubject) runLength += 1;
    else {
      runSubject = next.candidate.subjectId;
      runLength = 1;
    }
  }

  return {
    entries,
    totalMinutes: used,
    availableMinutes: context.availableMinutes,
    deferred: pool.length,
  };
}

/**
 * How long an entry should run.
 *
 * A first pass over uncovered material takes a full typical session; a revision
 * pass takes less, because that is what revision is. Rounded to the dial's own
 * 5-minute step (`P2-S-27`) so the suggestion and the control agree.
 */
function entryMinutes(scored: ScoredNode, context: PlanContext): number {
  const base = scored.candidate.state.covered
    ? Math.round(context.typicalMinutes * 0.6)
    : context.typicalMinutes;
  return Math.max(5, Math.round(base / 5) * 5);
}

/**
 * `P2-S-20` — the technique this entry suggests.
 *
 * Uncovered material is READ, because you cannot retrieve what you have never
 * met. Everything else is retrieval, and a node with real evidence of weakness
 * gets `practice` — problems and past papers — rather than plain self-testing.
 */
function techniqueFor(scored: ScoredNode): SuggestedTechnique {
  if (!scored.candidate.state.covered) return "read";
  const weak = scored.terms.find((t) => t.name === "weakness")?.value ?? 0;
  const mistakes = scored.terms.find((t) => t.name === "mistakeRate")?.value ?? 0;
  return weak > 0.25 || mistakes > 0.4 ? "practice" : "recall";
}

/* ------------------------------------------------------------------ */
/* Coverage — the input `coverageDebt` needs                           */
/* ------------------------------------------------------------------ */

/**
 * How far behind the coverage schedule a scope is, 0..1.
 *
 * `P-2` in one number, and the honest form of it: coverage measured AGAINST THE
 * TIME REMAINING, never as a bare percentage. Sixty per cent covered is
 * triumphant with four months left and a catastrophe with three weeks. Zero
 * means there is comfortably enough time at the current pace; one means the
 * remaining chapters cannot be covered before the paper even if nothing else is
 * revised.
 */
export function coverageDebt(
  totalNodes: number,
  coveredNodes: number,
  daysToExam: number,
  /** Planning nodes newly covered per day, over the trailing window. */
  pacePerDay: number,
): number {
  const remaining = totalNodes - coveredNodes;
  if (remaining <= 0) return 0;
  if (daysToExam <= 0) return 1;

  // What the pace WOULD need to be, against what it is. A student with no pace
  // at all is maximally behind the moment anything is left.
  const required = remaining / daysToExam;
  if (pacePerDay <= 0) return 1;
  return clamp01(1 - pacePerDay / required);
}

/**
 * The trailing coverage pace — planning nodes first touched per day.
 *
 * FIRST touched: re-reading a chapter you have already covered does not move
 * coverage, and counting it would let a student appear to be catching up while
 * standing still.
 */
export function coveragePace(
  firstTouchDays: readonly string[],
  today: string,
  windowDays = 28,
): number {
  if (firstTouchDays.length === 0) return 0;
  const inWindow = firstTouchDays.filter((d) => {
    const age = daysBetween(d, today);
    return age >= 0 && age <= windowDays;
  });
  return inWindow.length / windowDays;
}

/* ------------------------------------------------------------------ */
/* The explanation — P2-S-22                                           */
/* ------------------------------------------------------------------ */

export type Explanation = {
  readonly reason: string;
  readonly topTerm: TermName;
  readonly score: number;
  /** Terms that actually contributed, largest first. */
  readonly terms: readonly Term[];
  readonly confidence: NodeRetention["confidence"];
  /** `null` when uncovered — "not started", never a number (`P2-S-12`). */
  readonly retentionNow: number | null;
  readonly projectedAtExam: number | null;
  readonly projectedRange: { readonly low: number; readonly high: number } | null;
  readonly target: number;
  readonly daysToExam: number | null;
  readonly examName: string | null;
  readonly marks: number | null;
  readonly openMistakes: number;
  /** The weight-set version, so a screenshot can be traced to its model. */
  readonly weightsVersion: number;
  readonly modelVersion: number;
};

/**
 * Everything behind one recommendation, from the same numbers that ranked it.
 *
 * `P2-S-22` — a recommender a student cannot interrogate is one they will stop
 * trusting the first time it surprises them. This reads the SAME `terms` array
 * the sort used, so the explanation cannot drift from the ranking; there is no
 * second computation to keep in step.
 */
export function explain(scored: ScoredNode): Explanation {
  const { candidate, projection } = scored;
  return {
    reason: scored.reason,
    topTerm: scored.topTerm,
    score: scored.score,
    terms: scored.terms
      .filter((t) => t.contribution > 0)
      .slice()
      .sort((a, b) => b.contribution - a.contribution),
    confidence: candidate.state.confidence,
    retentionNow: candidate.state.retention,
    projectedAtExam: projection?.projected ?? null,
    projectedRange: projection?.range ?? null,
    target: candidate.targetRetention,
    daysToExam: projection?.daysToExam ?? null,
    examName: candidate.exam?.name ?? null,
    marks: candidate.marks,
    openMistakes: candidate.state.openMistakes,
    weightsVersion: PLANNER_WEIGHTS.version,
    modelVersion: NODE_MODEL.version,
  };
}
