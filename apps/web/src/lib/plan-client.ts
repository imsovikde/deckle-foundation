"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  buildDailyPlan,
  cardEvidence,
  coverageDebt,
  coveragePace,
  evidenceForNode,
  explain,
  governingExam,
  nodeRetention,
  practiceTests,
  projectedHourCost,
  scoreNode,
  studySessions,
  type DailyPlan,
  type NodeRetention,
  type PlanCandidate,
  type PlanContext,
  type ScoredNode,
} from "@anneal/domain";
import { useStudy, type StudyApi } from "./study-client";
import { useLibrary } from "./store";
import { localStorageAdapter } from "./repositories/storage";
import { todayIso } from "./schedule";

/**
 * The planner, assembled — `docs/P2.md` §4, `P2-S-10` … `P2-S-24`, `P2-S-44`.
 *
 * THIS IS WHERE THE TWO HALVES OF THE PRODUCT MEET. Study owns subjects, nodes,
 * sessions and exams; the library owns folders, decks and cards. The tier-2
 * estimate CONSUMES tier 1 (`P2-S-11`), so a node with linked decks has to see
 * the real FSRS state of the real cards — which means one hook that holds both
 * stores. That is the whole reason this file exists rather than living in
 * `study-client`.
 *
 * NOTHING HERE IS STORED (`P2-S-47`). Every figure below is recomputed from the
 * append-only log on every read. There is no cache to invalidate, no mastery
 * snapshot, and therefore no way for a past-day correction to leave a stale
 * number behind — which is exactly why correcting a past day moves every
 * downstream figure with no invalidation step.
 *
 * The one thing that IS persisted is the student's STATED available minutes,
 * because that is an input they typed, not a derived value.
 */

const AVAILABLE_KEY = "anneal-study-available-minutes";
const DISMISSED_KEY = "anneal-study-dismissed";

/** Dismissals are per day, so yesterday's never silence today's plan. */
type Dismissed = { readonly day: string; readonly nodeIds: readonly string[] };
const NO_DISMISSED: Dismissed = { day: "", nodeIds: [] };

export type PlanApi = {
  study: StudyApi;
  /** The tier-2 estimate for one node. `covered: false` means UNCOVERED. */
  retentionFor: (nodeId: string) => NodeRetention;
  /** Every planning node, scored. Ranked by `plan`, exposed here for charts. */
  scored: readonly ScoredNode[];
  plan: DailyPlan;
  /** The numbers behind one entry (`P2-S-22`). */
  explainFor: (scored: ScoredNode) => ReturnType<typeof explain>;
  /** Stated hours (`P2-S-19`), and its default: the trailing median. */
  availableMinutes: number;
  setAvailableMinutes: (minutes: number) => void;
  availableIsStated: boolean;
  dismissed: ReadonlySet<string>;
  dismiss: (nodeId: string) => void;
  restore: (nodeId: string) => void;
  /** `P2-S-14` — what a target change would cost, before it commits. */
  hourCostAt: (subjectId: string, target: number) => number;
};

export function useStudyPlan(demo = false): PlanApi {
  const study = useStudy();
  const { cards } = useLibrary(demo);
  const today = todayIso();

  const storedAvailable = useSyncExternalStore(
    (fn) => localStorageAdapter.subscribe(AVAILABLE_KEY, fn),
    () => localStorageAdapter.read<number | null>(AVAILABLE_KEY, null),
    () => null,
  );
  const storedDismissed = useSyncExternalStore(
    (fn) => localStorageAdapter.subscribe(DISMISSED_KEY, fn),
    () => localStorageAdapter.read<Dismissed>(DISMISSED_KEY, NO_DISMISSED),
    () => NO_DISMISSED,
  );

  const dismissed = useMemo(
    () => new Set(storedDismissed.day === today ? storedDismissed.nodeIds : []),
    [storedDismissed, today],
  );

  /*
   * `P2-S-19` — the plan fits STATED hours, defaulting to the trailing median
   * of what the student actually does. A plan that assumes eight hours from
   * someone who studies three is not a plan.
   */
  const availableMinutes = storedAvailable ?? Math.max(30, study.typicalMinutes * 3);

  /**
   * Card evidence per node — the §4.4 bridge.
   *
   * Only decks LINKED to a node contribute, and only cards that have actually
   * been graded (`cardEvidence` drops the rest). A deck of untouched cards is
   * not evidence of anything, and counting it would let a student manufacture
   * `measured` confidence by typing questions.
   */
  const cardsByNode = useMemo(() => {
    const byDeck = new Map<string, typeof cards>();
    for (const c of cards) {
      const list = byDeck.get(c.deckId);
      if (list) list.push(c);
      else byDeck.set(c.deckId, [c]);
    }

    const out = new Map<string, { day: string; quality: number }[]>();
    for (const node of study.nodes) {
      if (node.deckIds.length === 0) continue;
      const cards = node.deckIds.flatMap((id) => byDeck.get(id) ?? []);
      if (cards.length === 0) continue;
      out.set(node.id, [
        ...cardEvidence(
          cards.map((c) => ({
            memory: c.stability > 0 ? { stability: c.stability, difficulty: c.difficulty } : null,
            reps: c.reps,
            lastReviewDay:
              c.lastReview === null ? null : new Date(c.lastReview).toISOString().slice(0, 10),
          })),
          today,
        ),
      ]);
    }
    return out;
  }, [cards, study.nodes, today]);

  /** Open mistakes per node, derived — never stored (`P2-S-52`). */
  const openMistakes = useMemo(() => {
    const out = new Map<string, number>();
    for (const node of study.nodes) {
      const live = study.liveMistakesFor(node.id).length;
      if (live > 0) out.set(node.id, live);
    }
    return out;
  }, [study]);

  /** The most recent paper's loss rate on each node — the `weakness` term. */
  const lossRate = useMemo(() => {
    const out = new Map<string, number>();
    for (const t of practiceTests(study.events)) {
      for (const entry of t.payload.lost) {
        if (entry.ofMarks <= 0) continue;
        // Later tests overwrite earlier ones: `practiceTests` is oldest-first,
        // so the last write per node is the most recent result.
        out.set(entry.nodeId, Math.min(1, entry.lostMarks / entry.ofMarks));
      }
    }
    return out;
  }, [study.events]);

  const retentionFor = useCallback(
    (nodeId: string): NodeRetention => {
      const node = study.nodeById(nodeId);
      const subject = node ? study.subjectById(node.subjectId) : undefined;
      return nodeRetention(
        evidenceForNode(study.events, nodeId, cardsByNode.get(nodeId) ?? []),
        today,
        subject?.targetRetention ?? 0.9,
        openMistakes.get(nodeId) ?? 0,
      );
    },
    [study, cardsByNode, today, openMistakes],
  );

  /** Which nodes have ever been touched, and when they were FIRST touched. */
  const firstTouch = useMemo(() => {
    const out = new Map<string, string>();
    for (const s of studySessions(study.events)) {
      const existing = out.get(s.subjectId);
      if (existing === undefined || s.attributedDay < existing)
        out.set(s.subjectId, s.attributedDay);
    }
    return out;
  }, [study.events]);

  const scored = useMemo<readonly ScoredNode[]>(() => {
    const planning = study.nodes.filter((n) => n.planningUnit);
    if (planning.length === 0) return [];

    const context: PlanContext = {
      today,
      recentSubjectIds: study.sessions
        .map((s) => study.nodeById(s.subjectId)?.subjectId)
        .filter((id): id is string => id !== undefined),
      availableMinutes,
      typicalMinutes: study.typicalMinutes,
    };

    /*
     * Coverage debt is per SUBJECT, because that is the scope an exam covers and
     * a syllabus a student is behind on. Computed once per subject rather than
     * per node — it is the same number for every node in the scope.
     */
    const debtBySubject = new Map<string, number>();
    for (const subject of study.subjects) {
      const nodes = planning.filter((n) => n.subjectId === subject.id);
      const covered = nodes.filter((n) => firstTouch.has(n.id)).length;
      const exam = study.examModels.find((e) => e.subjectId === subject.id && e.date >= today);
      const days = exam
        ? Math.max(0, Math.round((Date.parse(exam.date) - Date.parse(today)) / 86_400_000))
        : 180;
      const pace = coveragePace(
        nodes.map((n) => firstTouch.get(n.id)).filter((d): d is string => d !== undefined),
        today,
      );
      debtBySubject.set(subject.id, coverageDebt(nodes.length, covered, days, pace));
    }

    const maxMarks = planning.reduce((n, x) => Math.max(n, x.marks ?? 0), 0);
    // Syllabus position, for the tiebreak among equally-scored candidates.
    const subjectOrder = new Map(study.subjects.map((s, i) => [s.id, i]));

    return planning.map((node) => {
      const subject = study.subjectById(node.subjectId);
      const candidate: PlanCandidate = {
        nodeId: node.id,
        nodeName: node.name,
        subjectId: node.subjectId,
        subjectName: subject?.name ?? "",
        state: retentionFor(node.id),
        exam: governingExam(study.examModels, node.id, node.subjectId, study.parents, today),
        marks: node.marks,
        priority: node.priority,
        recentLossRate: lossRate.get(node.id) ?? null,
        targetRetention: subject?.targetRetention ?? 0.9,
        sequence: (subjectOrder.get(node.subjectId) ?? 99) * 1000 + node.order,
      };
      return scoreNode(candidate, context, maxMarks, debtBySubject.get(node.subjectId) ?? 0);
    });
  }, [study, today, availableMinutes, retentionFor, firstTouch, lossRate]);

  const plan = useMemo(
    () =>
      buildDailyPlan(
        scored,
        {
          today,
          recentSubjectIds: study.sessions
            .map((s) => study.nodeById(s.subjectId)?.subjectId)
            .filter((id): id is string => id !== undefined),
          availableMinutes,
          typicalMinutes: study.typicalMinutes,
        },
        dismissed,
      ),
    [scored, today, study, availableMinutes, dismissed],
  );

  const hourCostAt = useCallback(
    (subjectId: string, target: number) => {
      const nodes = study.nodes
        .filter((n) => n.planningUnit && n.subjectId === subjectId)
        .map((n) => ({
          state: retentionFor(n.id),
          examDay:
            governingExam(study.examModels, n.id, n.subjectId, study.parents, today)?.date ?? null,
        }));
      return projectedHourCost(nodes, today, target, study.typicalMinutes);
    },
    [study, retentionFor, today],
  );

  const setAvailableMinutes = useCallback((minutes: number) => {
    localStorageAdapter.write(AVAILABLE_KEY, Math.max(5, Math.round(minutes)));
  }, []);

  const dismiss = useCallback(
    (nodeId: string) => {
      const current = dismissed.has(nodeId) ? [...dismissed] : [...dismissed, nodeId];
      localStorageAdapter.write<Dismissed>(DISMISSED_KEY, { day: today, nodeIds: current });
    },
    [dismissed, today],
  );

  const restore = useCallback(
    (nodeId: string) => {
      localStorageAdapter.write<Dismissed>(DISMISSED_KEY, {
        day: today,
        nodeIds: [...dismissed].filter((id) => id !== nodeId),
      });
    },
    [dismissed, today],
  );

  return {
    study,
    retentionFor,
    scored,
    plan,
    explainFor: explain,
    availableMinutes,
    setAvailableMinutes,
    availableIsStated: storedAvailable !== null,
    dismissed,
    dismiss,
    restore,
    hourCostAt,
  };
}
