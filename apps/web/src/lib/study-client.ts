"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type {
  CreateExamInput,
  CreateNodeInput,
  ExamDto,
  LogMistakeInput,
  LogStudyInput,
  LogTestInput,
  NodeDto,
  SeedBoardInput,
  SubjectDto,
} from "@anneal/contracts";
import {
  SNAP_MINUTES,
  focusedByDay,
  focusedMinutes,
  liveMistakes,
  medianSessionMinutes,
  mistakes as allMistakes,
  parentMap,
  practiceTests,
  sessionsForNode,
  studySessions,
  studyStreak,
  studyTotals,
  type Exam,
  type LoggedEvent,
  type Mistake,
  type PracticeTest,
  type StudySession,
} from "@anneal/domain";
import { StudyRepository } from "./repositories/study";
import { localStorageAdapter } from "./repositories/storage";
import { currentZone, localActor, recentDays, todayInZone, uuidV7 } from "./habits-client";

/**
 * The study store — the same shape as `useHabits`, deliberately.
 *
 * EVERY read goes back through the repository. The raw arrays are only the
 * CHANGE SIGNAL; reading them directly in a component would walk straight past
 * `authorize()` and the ownership predicate, which is the bug the boundary
 * exists to make impossible. The memo is what makes that affordable — see the
 * note in `habits-client.ts`, the mechanism is identical.
 *
 * Identity, `uuidV7`, `todayInZone`, `currentZone` and `recentDays` are IMPORTED
 * from `habits-client` rather than copied. There is one local actor and one
 * definition of "today", and a second copy of either would eventually disagree
 * with the first.
 */

const repository = new StudyRepository({
  storage: localStorageAdapter,
  clock: { now: () => Date.now() },
  ids: { nextId: uuidV7 },
});

const SUBJECTS_KEY = "anneal-study-subjects";
const NODES_KEY = "anneal-study-nodes";
const EXAMS_KEY = "anneal-study-exams";
const EVENTS_KEY = "anneal-events";
const TIMER_KEY = "anneal-study-timer";

/**
 * A running timer is stored as THE INSTANT IT STARTED, never as an accumulating
 * count — the same decision `habits-client` makes, for the same reason.
 *
 * Elapsed time is then a subtraction, which is why it survives a refresh, a
 * sleep, a backgrounded tab and a killed renderer: none of those can lose a
 * number that was never being kept in memory (`ZF-6`, work in progress is never
 * lost). One timer at a time — a student is in one place.
 */
export type StudyTimer = { readonly nodeId: string; readonly startedAt: number };
const NO_TIMER: StudyTimer | null = null;

/** Stable empty snapshots — a new `[]` per render restarts React forever. */
const NO_SUBJECTS: SubjectDto[] = [];
const NO_NODES: NodeDto[] = [];
const NO_EXAMS: ExamDto[] = [];
const NO_EVENTS: LoggedEvent[] = [];

const memoise = <T>(key: () => unknown, compute: () => T, empty: T) => {
  let lastKey: unknown = Symbol("unset");
  let lastValue: T = empty;
  return (): T => {
    if (typeof window === "undefined") return empty;
    const next = key();
    if (next !== lastKey) {
      lastKey = next;
      lastValue = compute();
    }
    return lastValue;
  };
};

const rawSubjects = () => localStorageAdapter.read(SUBJECTS_KEY, NO_SUBJECTS);
const rawNodes = () => localStorageAdapter.read(NODES_KEY, NO_NODES);
const rawExams = () => localStorageAdapter.read(EXAMS_KEY, NO_EXAMS);
const rawEvents = () => localStorageAdapter.read(EVENTS_KEY, NO_EVENTS);

const selectSubjects = memoise(rawSubjects, () => repository.subjects(localActor()), NO_SUBJECTS);
const selectNodes = memoise(rawNodes, () => repository.nodes(localActor()), NO_NODES);
const selectExams = memoise(rawExams, () => repository.exams(localActor()), NO_EXAMS);
const selectEvents = memoise(rawEvents, () => repository.events(localActor()), NO_EVENTS);

const subscribeAll = (onChange: () => void) => {
  const offs = [
    localStorageAdapter.subscribe(SUBJECTS_KEY, onChange),
    localStorageAdapter.subscribe(NODES_KEY, onChange),
    localStorageAdapter.subscribe(EXAMS_KEY, onChange),
    localStorageAdapter.subscribe(EVENTS_KEY, onChange),
    localStorageAdapter.subscribe(TIMER_KEY, onChange),
  ];
  return () => offs.forEach((off) => off());
};

/** Minutes from midnight, in the viewer's own zone. The dial's unit. */
export const minuteOfDay = (at: number = Date.now()): number => {
  const d = new Date(at);
  return d.getHours() * 60 + d.getMinutes();
};

/** A node with its depth in the tree, for an indented picker (`P2-S-06`). */
export type NodeInTree = NodeDto & { readonly depth: number };

/**
 * Flatten the recursive node tree in display order.
 *
 * Depth is computed by walking, not stored, so re-parenting a node can never
 * leave a stale depth behind. The guard against a cycle is the `seen` set: a
 * corrupted `parentId` chain must render a short list, never hang the tab.
 */
const flatten = (nodes: readonly NodeDto[], subjectId: string): NodeInTree[] => {
  const mine = nodes.filter((n) => n.subjectId === subjectId);
  const out: NodeInTree[] = [];
  const seen = new Set<string>();
  const walk = (parentId: string | null, depth: number) => {
    for (const n of mine) {
      if (n.parentId !== parentId || seen.has(n.id)) continue;
      seen.add(n.id);
      out.push({ ...n, depth });
      walk(n.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
};

export type StudyApi = {
  subjects: SubjectDto[];
  nodes: NodeDto[];
  exams: ExamDto[];
  events: LoggedEvent[];
  today: string;
  ready: boolean;

  /** The subject's nodes, in tree order, each carrying its depth. */
  treeFor: (subjectId: string) => NodeInTree[];
  nodeById: (id: string) => NodeDto | undefined;
  subjectById: (id: string) => SubjectDto | undefined;
  /** Every node's parent, for exam-scope inheritance (`P2-S-33`). */
  parents: ReadonlyMap<string, string | null>;
  /** The exams as the domain wants them — the DTO is already that shape. */
  examModels: readonly Exam[];

  createSubject: (name: string) => SubjectDto | null;
  renameSubject: (id: string, name: string) => void;
  archiveSubject: (id: string) => void;
  setTargetRetention: (id: string, target: number) => void;
  seedBoard: (input: SeedBoardInput) => SubjectDto[];
  createNode: (
    input: Omit<CreateNodeInput, "planningUnit" | "marks" | "priority">,
  ) => NodeDto | null;
  renameNode: (id: string, name: string) => void;
  archiveNode: (id: string) => void;
  updateNode: (
    id: string,
    patch: {
      planningUnit?: boolean;
      marks?: number | null;
      priority?: number;
      kind?: NodeDto["kind"];
    },
  ) => void;
  linkDeck: (nodeId: string, deckId: string, linked: boolean) => void;

  createExam: (input: CreateExamInput) => ExamDto | null;
  updateExam: (id: string, patch: Parameters<StudyRepository["updateExam"]>[2]) => void;
  deleteExam: (id: string) => void;

  log: (input: Omit<LogStudyInput, "zone">) => LoggedEvent | null;
  logTest: (input: Omit<LogTestInput, "zone">) => LoggedEvent | null;
  logMistake: (input: Omit<LogMistakeInput, "zone">) => LoggedEvent | null;
  withdraw: (eventId: string) => void;

  /** Practice tests and mistakes that still stand (`P2-S-51`, `P2-S-52`). */
  tests: readonly PracticeTest[];
  mistakes: readonly Mistake[];
  /** A node's mistakes not yet retired by later evidence. Derived, never stored. */
  liveMistakesFor: (nodeId: string) => readonly Mistake[];

  timer: StudyTimer | null;
  startTimer: (nodeId: string) => void;
  /** Stops and logs. Returns the event, or `null` if it ran for under a minute. */
  stopTimer: () => LoggedEvent | null;
  cancelTimer: () => void;

  /** Standing sessions, newest first. */
  sessions: readonly StudySession[];
  sessionsFor: (nodeId: string) => readonly StudySession[];
  sessionsOn: (day: string) => readonly StudySession[];

  /** Focused minutes per day — the study calendar's intensity metric. */
  activity: Record<string, number>;
  focusedOn: (day: string) => number;
  totals: (days: number) => ReturnType<typeof studyTotals>;
  streak: { current: number; longest: number };
  /** The default arc length, so the commonest case needs no drag (`P2-S-54`). */
  typicalMinutes: number;
};

export function useStudy(): StudyApi {
  const subjects = useSyncExternalStore(subscribeAll, selectSubjects, () => NO_SUBJECTS);
  const nodes = useSyncExternalStore(subscribeAll, selectNodes, () => NO_NODES);
  const exams = useSyncExternalStore(subscribeAll, selectExams, () => NO_EXAMS);
  const events = useSyncExternalStore(subscribeAll, selectEvents, () => NO_EVENTS);
  const timer = useSyncExternalStore(
    subscribeAll,
    () => localStorageAdapter.read<StudyTimer | null>(TIMER_KEY, NO_TIMER),
    () => NO_TIMER,
  );

  const today = todayInZone();

  /*
   * `ready` is false until the client has mounted. Rendering the empty state
   * during SSR and then the real list would flash "nothing here yet" at someone
   * who has a term's worth of sessions.
   */
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  /* -------- derived on read, every time, never stored (P2-S-47) -------- */

  const sessions = useMemo(() => studySessions(events).slice().reverse(), [events]);
  const tests = useMemo(() => practiceTests(events).slice().reverse(), [events]);
  const mistakes = useMemo(() => allMistakes(events).slice().reverse(), [events]);
  const liveMistakesFor = useCallback((nodeId: string) => liveMistakes(events, nodeId), [events]);
  const activity = useMemo(() => focusedByDay(events), [events]);
  const streak = useMemo(() => studyStreak(events, today), [events, today]);
  const typicalMinutes = useMemo(() => medianSessionMinutes(events), [events]);

  const treeFor = useCallback((subjectId: string) => flatten(nodes, subjectId), [nodes]);
  const nodeById = useCallback((id: string) => nodes.find((n) => n.id === id), [nodes]);
  const subjectById = useCallback((id: string) => subjects.find((s) => s.id === id), [subjects]);
  const parents = useMemo(() => parentMap(nodes), [nodes]);
  /*
   * `ExamDto` and the domain's `Exam` are the same shape by construction — the
   * schema was written from the domain type. Widening here rather than mapping
   * keeps them provably identical: a divergence is a type error, not a silent
   * drift between two hand-written copies.
   */
  const examModels = useMemo<readonly Exam[]>(() => exams, [exams]);

  const createSubject = useCallback(
    (name: string) => repository.createSubject(localActor(), { name }),
    [],
  );
  const renameSubject = useCallback((id: string, name: string) => {
    repository.renameSubject(localActor(), id, name);
  }, []);
  const archiveSubject = useCallback((id: string) => {
    repository.archiveSubject(localActor(), id);
  }, []);
  const setTargetRetention = useCallback((id: string, target: number) => {
    repository.setTargetRetention(localActor(), id, target);
  }, []);
  const seedBoard = useCallback(
    (input: SeedBoardInput) => repository.seedBoard(localActor(), input),
    [],
  );

  const createNode = useCallback(
    (input: Omit<CreateNodeInput, "planningUnit" | "marks" | "priority">) =>
      repository.createNode(localActor(), input),
    [],
  );
  const renameNode = useCallback((id: string, name: string) => {
    repository.renameNode(localActor(), id, name);
  }, []);
  const archiveNode = useCallback((id: string) => {
    repository.archiveNode(localActor(), id);
  }, []);
  const updateNode = useCallback(
    (
      id: string,
      patch: {
        planningUnit?: boolean;
        marks?: number | null;
        priority?: number;
        kind?: NodeDto["kind"];
      },
    ) => {
      repository.updateNode(localActor(), id, patch);
    },
    [],
  );
  const linkDeck = useCallback((nodeId: string, deckId: string, linked: boolean) => {
    repository.linkDeck(localActor(), nodeId, deckId, linked);
  }, []);

  const createExam = useCallback(
    (input: CreateExamInput) => repository.createExam(localActor(), input),
    [],
  );
  const updateExam = useCallback(
    (id: string, patch: Parameters<StudyRepository["updateExam"]>[2]) => {
      repository.updateExam(localActor(), id, patch);
    },
    [],
  );
  const deleteExam = useCallback((id: string) => {
    repository.deleteExam(localActor(), id);
  }, []);

  const log = useCallback(
    (input: Omit<LogStudyInput, "zone">) =>
      repository.log(localActor(), { ...input, zone: currentZone() }),
    [],
  );
  const logTest = useCallback(
    (input: Omit<LogTestInput, "zone">) =>
      repository.logTest(localActor(), { ...input, zone: currentZone() }),
    [],
  );
  const logMistake = useCallback(
    (input: Omit<LogMistakeInput, "zone">) =>
      repository.logMistake(localActor(), { ...input, zone: currentZone() }),
    [],
  );
  const withdraw = useCallback((eventId: string) => {
    repository.withdraw(localActor(), eventId);
  }, []);

  const startTimer = useCallback((nodeId: string) => {
    localStorageAdapter.write<StudyTimer>(TIMER_KEY, { nodeId, startedAt: Date.now() });
  }, []);

  const cancelTimer = useCallback(() => {
    localStorageAdapter.write(TIMER_KEY, NO_TIMER);
  }, []);

  /**
   * Stop and write the session.
   *
   * The record is produced from the SAME two fields the dial produces — a start
   * minute and an end minute — so `P2-S-26`'s "identical records" is structural
   * rather than a promise: there is no separate timer payload that could drift
   * from the dial's.
   *
   * A run under a minute is discarded rather than logged as zero. Rounding it
   * up would put a fictitious minute into the totals; logging a zero would put
   * a row in the history that says nothing happened.
   */
  const stopTimer = useCallback((): LoggedEvent | null => {
    const running = localStorageAdapter.read<StudyTimer | null>(TIMER_KEY, NO_TIMER);
    localStorageAdapter.write(TIMER_KEY, NO_TIMER);
    if (!running) return null;
    const elapsed = Math.round((Date.now() - running.startedAt) / 60_000);
    if (elapsed < 1) return null;
    const endMinute = minuteOfDay();
    return repository.log(localActor(), {
      nodeId: running.nodeId,
      attributedDay: todayInZone(),
      zone: currentZone(),
      payload: {
        type: "study",
        startMinute: (((endMinute - elapsed) % 1440) + 1440) % 1440,
        endMinute,
        breakMinutes: 0,
      },
    });
  }, []);

  const sessionsFor = useCallback((nodeId: string) => sessionsForNode(events, nodeId), [events]);
  const sessionsOn = useCallback(
    (day: string) => sessions.filter((e) => e.attributedDay === day),
    [sessions],
  );
  const focusedOn = useCallback((day: string) => activity[day] ?? 0, [activity]);
  const totals = useCallback(
    (days: number) => studyTotals(events, recentDays(today, days)),
    [events, today],
  );

  return {
    subjects,
    nodes,
    exams,
    events,
    today,
    ready,
    treeFor,
    nodeById,
    subjectById,
    parents,
    examModels,
    createSubject,
    renameSubject,
    archiveSubject,
    setTargetRetention,
    seedBoard,
    createNode,
    renameNode,
    archiveNode,
    updateNode,
    linkDeck,
    createExam,
    updateExam,
    deleteExam,
    log,
    logTest,
    logMistake,
    withdraw,
    tests,
    mistakes,
    liveMistakesFor,
    timer,
    startTimer,
    stopTimer,
    cancelTimer,
    sessions,
    sessionsFor,
    sessionsOn,
    activity,
    focusedOn,
    totals,
    streak,
    typicalMinutes,
  };
}

/* ------------------------------------------------------------------ */
/* Formatting — shared so two surfaces cannot disagree                 */
/* ------------------------------------------------------------------ */

/** `95` -> `1h 35m`. Minutes alone below an hour; never `0h 35m`. */
export const formatMinutes = (m: number): string => {
  const total = Math.max(0, Math.round(m));
  const h = Math.floor(total / 60);
  const mins = total % 60;
  if (h === 0) return `${mins}m`;
  return mins === 0 ? `${h}h` : `${h}h ${mins}m`;
};

/** `570` -> `9:30`. 24-hour, because the dial is a 24-hour dial. */
export const formatClock = (minuteOfDay: number): string => {
  const m = ((Math.round(minuteOfDay) % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
};

/** Round to the dial's step (`P2-S-27`). */
export const snap = (minute: number, step = SNAP_MINUTES) => Math.round(minute / step) * step;

export { focusedMinutes };
