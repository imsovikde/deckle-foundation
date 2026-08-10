/**
 * Exams and goals — `P2-S-33` … `P2-S-35`, `P2-S-48` … `P2-S-50`, `docs/P2.md` §6.
 *
 * WHAT AN EXAM IS HERE: a dated event on a subject, carrying a weight, a stored
 * goal, and a SYLLABUS SCOPE that may be the whole subject or a named subset of
 * nodes. The subset is the part that matters. A pre-board covering half the
 * syllabus is the normal case, not an edge case, and a model that can only say
 * "this subject has an exam date" will pull the whole syllabus forward for it
 * and mis-plan every February. `scope: "all"` and `scope: "nodes"` are both
 * first-class.
 *
 * `P2-S-34` is the rule that makes several exams per subject coherent: the
 * exam that governs a node is the NEAREST FUTURE ONE WHOSE SCOPE CONTAINS IT.
 * A node outside a near exam's scope is not dragged forward for it, and a node
 * inside two scopes answers to whichever comes first.
 *
 * `P2-S-50` IS ENFORCED BY OMISSION. A goal stores a target score because
 * effort allocation is allowed to use one. There is no function in this module
 * — and there must never be one anywhere — that turns logged evidence into a
 * projected mark, a grade, or a likelihood of reaching that target. `P2-S-24`
 * is absolute: this product predicts retention of material you logged, which is
 * the only claim the data supports.
 *
 * PURITY (AR-02 / AR-04). `today` is passed in; nothing here reads a clock.
 */

/** How much of a subject an exam actually covers (`P2-S-33`). */
export type ExamScope =
  | { readonly kind: "all" }
  /** The node ids the paper covers. Descendants of a listed node are included. */
  | { readonly kind: "nodes"; readonly nodeIds: readonly string[] };

/**
 * The stored goal (`P2-S-48`).
 *
 * Stored, not implied — without it "am I on track?" (`P-2`) has no track to be
 * on. `targetScore` is an AIM the student stated and nothing else (`P2-S-50`).
 */
export type ExamGoal = {
  /** `P2-S-14`. 0.7 … 0.98, defaulting to `DEFAULT_TARGET_RETENTION`. */
  readonly targetRetention: number;
  /** `YYYY-MM-DD` by which the syllabus should be covered, or `null`. */
  readonly coverageBy: string | null;
  /** What the student says they want. Never scored against (`P2-S-50`). */
  readonly targetScore: number | null;
  /** Marks the paper is out of, where the student knows it. */
  readonly maxScore: number | null;
};

export type Exam = {
  readonly id: string;
  readonly subjectId: string;
  readonly name: string;
  /** `YYYY-MM-DD`, in the student's own zone. A paper is a day, not an instant. */
  readonly date: string;
  /** Minutes from midnight, where the student bothered to say. */
  readonly startMinute: number | null;
  /** Relative importance among this subject's papers. 1 is the default. */
  readonly weight: number;
  readonly scope: ExamScope;
  readonly goal: ExamGoal;
};

/** `P2-S-14`. The default, and the band the student may move it within. */
export const DEFAULT_TARGET_RETENTION = 0.9;
export const MIN_TARGET_RETENTION = 0.7;
export const MAX_TARGET_RETENTION = 0.98;

export const clampTargetRetention = (r: number): number =>
  Number.isFinite(r)
    ? Math.min(MAX_TARGET_RETENTION, Math.max(MIN_TARGET_RETENTION, r))
    : DEFAULT_TARGET_RETENTION;

export const defaultGoal = (): ExamGoal => ({
  targetRetention: DEFAULT_TARGET_RETENTION,
  coverageBy: null,
  targetScore: null,
  maxScore: null,
});

/* ------------------------------------------------------------------ */
/* Dates — plain `YYYY-MM-DD` arithmetic, no timezone anywhere         */
/* ------------------------------------------------------------------ */

const EPOCH_DAY_MS = 86_400_000;

/** `YYYY-MM-DD` -> days since the epoch. Undefined-safe on a malformed string. */
export const dayNumber = (day: string): number => {
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return 0;
  return Math.round(Date.UTC(y, m - 1, d) / EPOCH_DAY_MS);
};

/** Days since the epoch -> `YYYY-MM-DD`. */
export const dayFromNumber = (n: number): string =>
  new Date(Math.round(n) * EPOCH_DAY_MS).toISOString().slice(0, 10);

/** Signed whole days from `from` to `to`. Negative means `to` is in the past. */
export const daysBetween = (from: string, to: string): number => dayNumber(to) - dayNumber(from);

/** Shift a day by a whole number of days. */
export const addDays = (day: string, delta: number): string =>
  dayFromNumber(dayNumber(day) + Math.round(delta));

/* ------------------------------------------------------------------ */
/* Scope                                                               */
/* ------------------------------------------------------------------ */

/** The parent chain of a node, for scope membership by inheritance. */
export type NodeParent = { readonly id: string; readonly parentId: string | null };

/**
 * Does this exam's syllabus contain this node?
 *
 * Scope is INHERITED DOWNWARD: naming a book puts every chapter inside it in
 * scope, which is how a student actually describes a pre-board ("everything in
 * Part I"). Listing forty chapters by hand to say the same thing is the kind of
 * friction that makes the feature go unused, and an unused scope means the
 * planner falls back to the whole syllabus and mis-plans (`P2-S-33`).
 */
export function examCoversNode(
  exam: Exam,
  nodeId: string,
  parents: ReadonlyMap<string, string | null>,
): boolean {
  if (exam.scope.kind === "all") return true;
  const inScope = new Set(exam.scope.nodeIds);
  if (inScope.size === 0) return false;

  let cursor: string | null = nodeId;
  const seen = new Set<string>();
  while (cursor !== null && !seen.has(cursor)) {
    if (inScope.has(cursor)) return true;
    seen.add(cursor);
    cursor = parents.get(cursor) ?? null;
  }
  return false;
}

/** Build the parent lookup `examCoversNode` wants, from plain node rows. */
export const parentMap = (nodes: readonly NodeParent[]): ReadonlyMap<string, string | null> =>
  new Map(nodes.map((n) => [n.id, n.parentId]));

/**
 * `P2-S-34` — the exam that governs a node.
 *
 * The nearest one that has not already happened and whose scope contains the
 * node. A paper sat yesterday cannot be prepared for, so it is skipped rather
 * than reported as zero days away; where nothing is left, the node has no
 * deadline and the planner falls back to keeping retention up generally.
 */
export function governingExam(
  exams: readonly Exam[],
  nodeId: string,
  subjectId: string,
  parents: ReadonlyMap<string, string | null>,
  today: string,
): Exam | null {
  let best: Exam | null = null;
  for (const exam of exams) {
    if (exam.subjectId !== subjectId) continue;
    if (daysBetween(today, exam.date) < 0) continue;
    if (!examCoversNode(exam, nodeId, parents)) continue;
    if (best === null || exam.date < best.date) best = exam;
  }
  return best;
}

/** Every exam still ahead, soonest first. */
export const upcomingExams = (exams: readonly Exam[], today: string): readonly Exam[] =>
  exams
    .filter((e) => daysBetween(today, e.date) >= 0)
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

/**
 * The countdown, as a READOUT (`P2-S-35`).
 *
 * Days, and the honest coverage figures. No urgency band, no severity, no
 * threshold at which something turns red — a student looking at this is already
 * anxious, and the product's job is to be accurate rather than to add to it.
 * Deliberately nothing here that a UI could map onto an alarm colour.
 */
export type ExamCountdown = {
  readonly exam: Exam;
  readonly daysRemaining: number;
  /** Planning nodes inside this exam's scope. */
  readonly nodesInScope: number;
  /** Of those, how many have any evidence at all (`P2-S-12`). */
  readonly nodesCovered: number;
  /** `nodesCovered / nodesInScope`, or `null` when the scope is empty. */
  readonly coverage: number | null;
  /**
   * `YYYY-MM-DD` the syllabus is projected to be finished at the student's
   * recent pace, or `null` when there is not enough history to say (`P2-S-23`).
   */
  readonly projectedCoverageDate: string | null;
};

export function examCountdown(
  exam: Exam,
  today: string,
  nodesInScope: number,
  nodesCovered: number,
  /** Planning nodes newly covered per day over the trailing window. */
  coverageRatePerDay: number | null,
): ExamCountdown {
  const remaining = nodesInScope - nodesCovered;
  const projected =
    coverageRatePerDay !== null && coverageRatePerDay > 0 && remaining > 0
      ? addDays(today, Math.ceil(remaining / coverageRatePerDay))
      : remaining === 0
        ? today
        : null;

  return {
    exam,
    daysRemaining: daysBetween(today, exam.date),
    nodesInScope,
    nodesCovered,
    coverage: nodesInScope === 0 ? null : nodesCovered / nodesInScope,
    projectedCoverageDate: projected,
  };
}
