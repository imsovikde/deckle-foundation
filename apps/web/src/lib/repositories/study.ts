/**
 * The study repository — TRD §8.4, `AZ-03` … `AZ-08`, PRD §7.7.1.
 *
 * Same contract as `HabitRepository` and for the same reasons: every method
 * takes an `ActorContext` first, every method routes through `authorize()` and
 * uses the `rowFilter` it returns, the filter goes INSIDE the read, a deny is a
 * 404 rather than a 403, and `toDto` is the single exit.
 *
 * TWO THINGS ARE SPECIFIC TO STUDY AND BOTH MATTER:
 *
 * 1. Sessions are appended to the SAME event log the habits use, under
 *    `STUDY_LOGGED`, and authorized as `EVENT`. That is what buys append-only
 *    correction, tombstoning and replay without writing any of it twice — and
 *    `EVENT:update`/`EVENT:delete` are denied at the policy layer regardless of
 *    scope, so `P2-S-32` ("historical study data is never destroyed or silently
 *    rewritten") is enforced by the authorizer, not by this file remembering to.
 *
 * 2. Creating a subject also creates its first node (`P2-S-08`). A subject with
 *    nowhere to log against is a dead end, and making the caller do it in two
 *    steps is how the `ZF-1` path gets missed.
 */

import { authorize, type ActorContext } from "@anneal/policy";
import {
  createExamSchema,
  createNodeSchema,
  createSubjectSchema,
  examDtoSchema,
  examGoalSchema,
  logMistakeSchema,
  logStudySchema,
  logTestSchema,
  nodeDtoSchema,
  seedBoardSchema,
  subjectDtoSchema,
  type ExamDto,
  type NodeDto,
  type SubjectDto,
} from "@anneal/contracts";
import {
  DEFAULT_TARGET_RETENTION,
  appendEvent,
  clampTargetRetention,
  defaultGoal,
  programmeById,
  seedPlan,
  type LoggedEvent,
  type StudyPayload,
  type TestPayload,
} from "@anneal/domain";
import type { StorageAdapter } from "./storage.js";

/* ------------------------------------------------------------------ */
/* Stored rows — never leave this module                               */
/* ------------------------------------------------------------------ */

type SubjectRow = {
  id: string;
  ownerId: string;
  name: string;
  icon: string;
  colour: string | null;
  order: number;
  archivedAt: string | null;
  createdAt: string;
  targetRetention?: number;
};

type NodeRow = {
  id: string;
  ownerId: string;
  subjectId: string;
  parentId: string | null;
  name: string;
  kind: NodeDto["kind"];
  planningUnit: boolean;
  order: number;
  archivedAt: string | null;
  createdAt: string;
  marks?: number | null;
  priority?: number;
  deckIds?: string[];
};

type ExamRow = {
  id: string;
  ownerId: string;
  subjectId: string;
  name: string;
  date: string;
  startMinute: number | null;
  weight: number;
  scope: ExamDto["scope"];
  goal: ExamDto["goal"];
  createdAt: string;
};

const SUBJECTS_KEY = "anneal-study-subjects";
const NODES_KEY = "anneal-study-nodes";
const EXAMS_KEY = "anneal-study-exams";
const EVENTS_KEY = "anneal-events";

const toSubjectDto = (row: SubjectRow): SubjectDto =>
  subjectDtoSchema.parse({
    id: row.id,
    name: row.name,
    icon: row.icon,
    colour: row.colour,
    order: row.order,
    archivedAt: row.archivedAt,
    // A row written before the field existed reads as the default rather than
    // failing the DTO parse and vanishing from the picker.
    targetRetention: row.targetRetention ?? DEFAULT_TARGET_RETENTION,
  });

const toNodeDto = (row: NodeRow): NodeDto =>
  nodeDtoSchema.parse({
    id: row.id,
    subjectId: row.subjectId,
    parentId: row.parentId,
    name: row.name,
    kind: row.kind,
    planningUnit: row.planningUnit ?? true,
    order: row.order,
    archivedAt: row.archivedAt,
    marks: row.marks ?? null,
    priority: row.priority ?? 0,
    deckIds: row.deckIds ?? [],
  });

const toExamDto = (row: ExamRow): ExamDto =>
  examDtoSchema.parse({
    id: row.id,
    subjectId: row.subjectId,
    name: row.name,
    date: row.date,
    startMinute: row.startMinute,
    weight: row.weight,
    scope: row.scope,
    goal: row.goal,
  });

export type StudyRepositoryDeps = {
  readonly storage: StorageAdapter;
  /** Injected — the repository never reads an ambient clock. */
  readonly clock: { now(): number };
  /** UUID v7, client-generated (rule 9). */
  readonly ids: { nextId(): string };
};

export class StudyRepository {
  constructor(private readonly deps: StudyRepositoryDeps) {}

  private subjectRows(): SubjectRow[] {
    return this.deps.storage.read<SubjectRow[]>(SUBJECTS_KEY, []);
  }

  private nodeRows(): NodeRow[] {
    return this.deps.storage.read<NodeRow[]>(NODES_KEY, []);
  }

  private examRows(): ExamRow[] {
    return this.deps.storage.read<ExamRow[]>(EXAMS_KEY, []);
  }

  private allEvents(): LoggedEvent[] {
    return this.deps.storage.read<LoggedEvent[]>(EVENTS_KEY, []);
  }

  /* ---------------------------------------------------------------- */
  /* Subjects                                                          */
  /* ---------------------------------------------------------------- */

  subjects(actor: ActorContext): SubjectDto[] {
    const decision = authorize(actor, "read", { type: "STUDY_SUBJECT" });
    if (!decision.allow) return [];
    const { ownerId } = decision.rowFilter;
    return this.subjectRows()
      .filter((r) => r.ownerId === ownerId && r.archivedAt === null)
      .sort((a, b) => a.order - b.order)
      .map(toSubjectDto);
  }

  /**
   * Create a subject AND its first planning node in one act (`P2-S-08`).
   *
   * The node is named after the subject and marked as the planning unit, so
   * "Physics" is immediately loggable. Structure is added later by adding
   * children — and because sessions attach to node ids, adding children never
   * moves the sessions already logged against this one.
   */
  createSubject(actor: ActorContext, input: unknown): SubjectDto | null {
    const decision = authorize(actor, "create", { type: "STUDY_SUBJECT" });
    if (!decision.allow) return null;
    const nodeDecision = authorize(actor, "create", { type: "STUDY_NODE" });
    if (!nodeDecision.allow) return null;

    const parsed = createSubjectSchema.safeParse(input);
    if (!parsed.success) return null;

    const rows = this.subjectRows();
    const now = new Date(this.deps.clock.now()).toISOString();
    const row: SubjectRow = {
      id: this.deps.ids.nextId(),
      // Ownership comes from the DECISION, never from the input.
      ownerId: decision.rowFilter.ownerId,
      name: parsed.data.name,
      icon: parsed.data.icon,
      colour: parsed.data.colour,
      order: rows.length,
      archivedAt: null,
      createdAt: now,
      targetRetention: DEFAULT_TARGET_RETENTION,
    };
    this.deps.storage.write(SUBJECTS_KEY, [...rows, row]);

    const nodes = this.nodeRows();
    this.deps.storage.write(NODES_KEY, [
      ...nodes,
      {
        id: this.deps.ids.nextId(),
        ownerId: row.ownerId,
        subjectId: row.id,
        parentId: null,
        name: row.name,
        kind: "chapter",
        planningUnit: true,
        order: 0,
        archivedAt: null,
        createdAt: now,
        marks: null,
        priority: 0,
        deckIds: [],
      },
    ]);

    return toSubjectDto(row);
  }

  /**
   * `P2-S-14` — the per-subject target retention.
   *
   * Clamped to 0.7 … 0.98 in the domain, not here, so the web tier and a future
   * API cannot disagree about the band. The projected hour cost of a change is
   * a PURE function the caller shows BEFORE calling this — see `planner.ts`.
   * Nothing derived is written by this method (`P2-S-47`); it stores an
   * intention, and every figure that depends on it is recomputed on read.
   */
  setTargetRetention(actor: ActorContext, id: string, target: number): SubjectDto | null {
    const rows = this.subjectRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "update", {
      type: "STUDY_SUBJECT",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return null;

    const next: SubjectRow = {
      ...existing,
      targetRetention: clampTargetRetention(target),
      ownerId: existing.ownerId,
    };
    this.deps.storage.write(
      SUBJECTS_KEY,
      rows.map((r) => (r.id === id ? next : r)),
    );
    return toSubjectDto(next);
  }

  /**
   * Apply a board preset (`P2-S-02`, `P2-S-05`).
   *
   * WHAT MAKES THIS "SEEDS, NEVER CONSTRAINS": every row written below is
   * byte-identical in shape to one the student typed by hand. No `boardId` is
   * recorded on the subject, no node is flagged as preset-owned, and nothing
   * downstream can ask where a node came from — which is what makes it
   * impossible for any later code to lock, hide, or refuse to delete something
   * "because the board says so".
   *
   * The preset's CONTENT is read from the shipped table, never from the input
   * (`AZ-06`). Two ids come in; a validated programme comes out or the call
   * fails closed.
   */
  seedBoard(actor: ActorContext, input: unknown): SubjectDto[] {
    const decision = authorize(actor, "create", { type: "STUDY_SUBJECT" });
    if (!decision.allow) return [];
    if (!authorize(actor, "create", { type: "STUDY_NODE" }).allow) return [];

    const parsed = seedBoardSchema.safeParse(input);
    if (!parsed.success) return [];

    const programme = programmeById(parsed.data.boardId, parsed.data.programmeId);
    if (!programme) return [];

    const { ownerId } = decision.rowFilter;
    const now = new Date(this.deps.clock.now()).toISOString();
    const subjectRows = this.subjectRows();
    const nodeRows = this.nodeRows();

    const created: SubjectRow[] = [];
    const newNodes: NodeRow[] = [];

    for (const plan of seedPlan(programme)) {
      const subject: SubjectRow = {
        id: this.deps.ids.nextId(),
        ownerId,
        name: plan.name,
        icon: plan.icon,
        colour: null,
        order: subjectRows.length + created.length,
        archivedAt: null,
        createdAt: now,
        targetRetention: DEFAULT_TARGET_RETENTION,
      };
      created.push(subject);

      // Ids are minted in plan order, so a child's `parentIndex` always points
      // at a row that already has one.
      const ids = plan.nodes.map(() => this.deps.ids.nextId());
      plan.nodes.forEach((n, i) => {
        newNodes.push({
          id: ids[i]!,
          ownerId,
          subjectId: subject.id,
          parentId: n.parentIndex === null ? null : (ids[n.parentIndex] ?? null),
          name: n.name,
          kind: n.kind,
          planningUnit: n.planningUnit,
          order: i,
          archivedAt: null,
          createdAt: now,
          marks: n.marks,
          priority: 0,
          deckIds: [],
        });
      });
    }

    this.deps.storage.write(SUBJECTS_KEY, [...subjectRows, ...created]);
    this.deps.storage.write(NODES_KEY, [...nodeRows, ...newNodes]);
    return created.map(toSubjectDto);
  }

  renameSubject(actor: ActorContext, id: string, name: string): SubjectDto | null {
    const rows = this.subjectRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "update", {
      type: "STUDY_SUBJECT",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return null;

    const parsed = createSubjectSchema.shape.name.safeParse(name);
    if (!parsed.success) return null;

    // `ownerId` reasserted last so no patch can move a row to another owner.
    const next: SubjectRow = { ...existing, name: parsed.data, ownerId: existing.ownerId };
    this.deps.storage.write(
      SUBJECTS_KEY,
      rows.map((r) => (r.id === id ? next : r)),
    );
    return toSubjectDto(next);
  }

  /**
   * Archive a subject and its nodes.
   *
   * ARCHIVE, NOT DELETE, AND THE SESSIONS ARE UNTOUCHED. `P2-S-32` and the
   * owner's explicit requirement: historical study data is never destroyed. The
   * events stay in the log, still replayable, still chartable, still visible to
   * an accountability partner who has been granted sight of them.
   */
  archiveSubject(actor: ActorContext, id: string): boolean {
    const rows = this.subjectRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "delete", {
      type: "STUDY_SUBJECT",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return false;

    const at = new Date(this.deps.clock.now()).toISOString();
    this.deps.storage.write(
      SUBJECTS_KEY,
      rows.map((r) => (r.id === id ? { ...r, archivedAt: at } : r)),
    );
    this.deps.storage.write(
      NODES_KEY,
      this.nodeRows().map((n) =>
        n.subjectId === id && n.ownerId === existing.ownerId ? { ...n, archivedAt: at } : n,
      ),
    );
    // The subject's exams go with it. An exam is a plan for a syllabus that is
    // no longer on screen, and leaving it would keep pulling a hidden subject
    // into the countdown. The SESSIONS are untouched, as above.
    this.deps.storage.write(
      EXAMS_KEY,
      this.examRows().filter((e) => !(e.subjectId === id && e.ownerId === existing.ownerId)),
    );
    return true;
  }

  /* ---------------------------------------------------------------- */
  /* Nodes                                                             */
  /* ---------------------------------------------------------------- */

  nodes(actor: ActorContext): NodeDto[] {
    const decision = authorize(actor, "read", { type: "STUDY_NODE" });
    if (!decision.allow) return [];
    const { ownerId } = decision.rowFilter;
    return this.nodeRows()
      .filter((r) => r.ownerId === ownerId && r.archivedAt === null)
      .sort((a, b) => a.order - b.order)
      .map(toNodeDto);
  }

  /**
   * `AZ-06`: a write verifies ownership of the target AND of every referenced
   * foreign key. A node pointing at someone else's subject — or someone else's
   * parent node — is a standard escalation path, so both are re-authorized here
   * against the owner the STORE reports.
   */
  createNode(actor: ActorContext, input: unknown): NodeDto | null {
    const decision = authorize(actor, "create", { type: "STUDY_NODE" });
    if (!decision.allow) return null;

    const parsed = createNodeSchema.safeParse(input);
    if (!parsed.success) return null;
    const { ownerId } = decision.rowFilter;

    const subject = this.subjectRows().find((s) => s.id === parsed.data.subjectId);
    if (!subject || subject.ownerId !== ownerId) return null;

    const nodes = this.nodeRows();
    if (parsed.data.parentId !== null) {
      const parent = nodes.find((n) => n.id === parsed.data.parentId);
      if (!parent || parent.ownerId !== ownerId || parent.subjectId !== subject.id) return null;
    }

    const row: NodeRow = {
      id: this.deps.ids.nextId(),
      ownerId,
      subjectId: subject.id,
      parentId: parsed.data.parentId,
      name: parsed.data.name,
      kind: parsed.data.kind,
      planningUnit: parsed.data.planningUnit,
      order: nodes.filter((n) => n.subjectId === subject.id).length,
      archivedAt: null,
      createdAt: new Date(this.deps.clock.now()).toISOString(),
      marks: parsed.data.marks,
      priority: parsed.data.priority,
      deckIds: [],
    };
    this.deps.storage.write(NODES_KEY, [...nodes, row]);
    return toNodeDto(row);
  }

  /**
   * The editable planning attributes of a node.
   *
   * `planningUnit` is here because `P2-S-07` requires it to be movable at any
   * time, and moving it REWRITES NOTHING: sessions attach to node ids and every
   * statistic is derived on read (`P2-S-47`), so history simply re-aggregates at
   * the new level. `marks` and `priority` feed the planner's `weight` term
   * (`P2-S-15`).
   */
  updateNode(
    actor: ActorContext,
    id: string,
    patch: {
      planningUnit?: boolean;
      marks?: number | null;
      priority?: number;
      kind?: NodeDto["kind"];
    },
  ): NodeDto | null {
    const rows = this.nodeRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "update", {
      type: "STUDY_NODE",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return null;

    const fields = createNodeSchema
      .pick({ planningUnit: true, marks: true, priority: true, kind: true })
      .partial()
      .safeParse(patch);
    if (!fields.success) return null;

    // Absent keys are DROPPED rather than spread as `undefined`: under
    // `exactOptionalPropertyTypes` an explicit `undefined` is a different thing
    // from "not supplied", and spreading one would blank a field the caller
    // never mentioned.
    const { planningUnit, marks, priority, kind } = fields.data;
    const next: NodeRow = {
      ...existing,
      ...(planningUnit !== undefined ? { planningUnit } : {}),
      ...(marks !== undefined ? { marks } : {}),
      ...(priority !== undefined ? { priority } : {}),
      // `kind` is a LABEL and never structural (`P2-S-06`) — changing it moves
      // nothing and re-parents nothing.
      ...(kind !== undefined ? { kind } : {}),
      ownerId: existing.ownerId,
    };
    this.deps.storage.write(
      NODES_KEY,
      rows.map((r) => (r.id === id ? next : r)),
    );
    return toNodeDto(next);
  }

  /**
   * Link or unlink a deck (`P2-S-16`, `P2-S-17`).
   *
   * NON-DESTRUCTIVE IN BOTH DIRECTIONS, and that is structural rather than
   * remembered: the link is a list of deck ids ON THE NODE, so unlinking edits
   * this array and cannot reach a card, while archiving a node leaves every deck
   * exactly where it was. Nothing in the card store points back.
   */
  linkDeck(actor: ActorContext, nodeId: string, deckId: string, linked: boolean): NodeDto | null {
    const rows = this.nodeRows();
    const existing = rows.find((r) => r.id === nodeId);
    const decision = authorize(actor, "update", {
      type: "STUDY_NODE",
      id: nodeId,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return null;
    if (!authorize(actor, "read", { type: "DECK", id: deckId, ownerId: existing.ownerId }).allow)
      return null;

    const current = existing.deckIds ?? [];
    const deckIds = linked
      ? current.includes(deckId)
        ? current
        : [...current, deckId]
      : current.filter((d) => d !== deckId);

    const next: NodeRow = { ...existing, deckIds, ownerId: existing.ownerId };
    this.deps.storage.write(
      NODES_KEY,
      rows.map((r) => (r.id === nodeId ? next : r)),
    );
    return toNodeDto(next);
  }

  renameNode(actor: ActorContext, id: string, name: string): NodeDto | null {
    const rows = this.nodeRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "update", {
      type: "STUDY_NODE",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return null;

    const parsed = createNodeSchema.shape.name.safeParse(name);
    if (!parsed.success) return null;

    const next: NodeRow = { ...existing, name: parsed.data, ownerId: existing.ownerId };
    this.deps.storage.write(
      NODES_KEY,
      rows.map((r) => (r.id === id ? next : r)),
    );
    return toNodeDto(next);
  }

  /** Archive a node and its descendants. Sessions are never touched. */
  archiveNode(actor: ActorContext, id: string): boolean {
    const rows = this.nodeRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "delete", {
      type: "STUDY_NODE",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return false;

    // Walk down rather than one level: a node with children would otherwise
    // leave them parented to something the picker no longer shows.
    const doomed = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const n of rows) {
        if (n.parentId !== null && doomed.has(n.parentId) && !doomed.has(n.id)) {
          doomed.add(n.id);
          grew = true;
        }
      }
    }

    const at = new Date(this.deps.clock.now()).toISOString();
    this.deps.storage.write(
      NODES_KEY,
      rows.map((r) =>
        doomed.has(r.id) && r.ownerId === existing.ownerId ? { ...r, archivedAt: at } : r,
      ),
    );
    return true;
  }

  /* ---------------------------------------------------------------- */
  /* Exams — P2-S-33 … P2-S-35, P2-S-48 … P2-S-50                      */
  /* ---------------------------------------------------------------- */

  exams(actor: ActorContext): ExamDto[] {
    const decision = authorize(actor, "read", { type: "STUDY_EXAM" });
    if (!decision.allow) return [];
    const { ownerId } = decision.rowFilter;
    return this.examRows()
      .filter((r) => r.ownerId === ownerId)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
      .map(toExamDto);
  }

  createExam(actor: ActorContext, input: unknown): ExamDto | null {
    const decision = authorize(actor, "create", { type: "STUDY_EXAM" });
    if (!decision.allow) return null;

    const parsed = createExamSchema.safeParse(input);
    if (!parsed.success) return null;
    const { ownerId } = decision.rowFilter;

    // `AZ-06` — the subject AND every node named in the scope must belong to
    // this owner. A scope naming someone else's chapters is a read primitive
    // dressed as a timetable entry.
    const subject = this.subjectRows().find((s) => s.id === parsed.data.subjectId);
    if (!subject || subject.ownerId !== ownerId) return null;

    const scope = this.narrowScope(parsed.data.scope, subject.id, ownerId);
    if (scope === null) return null;

    const row: ExamRow = {
      id: this.deps.ids.nextId(),
      ownerId,
      subjectId: subject.id,
      name: parsed.data.name,
      date: parsed.data.date,
      startMinute: parsed.data.startMinute,
      weight: parsed.data.weight,
      scope,
      goal: parsed.data.goal ?? defaultGoal(),
      createdAt: new Date(this.deps.clock.now()).toISOString(),
    };
    this.deps.storage.write(EXAMS_KEY, [...this.examRows(), row]);
    return toExamDto(row);
  }

  /**
   * `P2-S-49` — a goal is editable forever, and the edit visibly moves the plan.
   *
   * It moves the plan because nothing derived is stored (`P2-S-47`): there is no
   * cache to invalidate and no snapshot to rewrite, so the next read of the
   * planner already reflects this. That is the whole reason `P2-S-47` is worth
   * its cost.
   */
  updateExam(
    actor: ActorContext,
    id: string,
    patch: {
      name?: string;
      date?: string;
      startMinute?: number | null;
      weight?: number;
      scope?: ExamDto["scope"];
      goal?: Partial<ExamDto["goal"]>;
    },
  ): ExamDto | null {
    const rows = this.examRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "update", {
      type: "STUDY_EXAM",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return null;

    const fields = createExamSchema
      .pick({ name: true, date: true, startMinute: true, weight: true })
      .partial()
      .safeParse(patch);
    if (!fields.success) return null;
    // As in `updateNode`: absent keys are dropped, never spread as `undefined`.
    const supplied = Object.fromEntries(
      Object.entries(fields.data).filter(([, v]) => v !== undefined),
    );

    let scope = existing.scope;
    if (patch.scope !== undefined) {
      const narrowed = this.narrowScope(patch.scope, existing.subjectId, existing.ownerId);
      if (narrowed === null) return null;
      scope = narrowed;
    }

    let goal = existing.goal;
    if (patch.goal !== undefined) {
      const merged = examGoalSchema.safeParse({ ...existing.goal, ...patch.goal });
      if (!merged.success) return null;
      goal = merged.data;
    }

    const next: ExamRow = { ...existing, ...supplied, scope, goal, ownerId: existing.ownerId };
    this.deps.storage.write(
      EXAMS_KEY,
      rows.map((r) => (r.id === id ? next : r)),
    );
    return toExamDto(next);
  }

  deleteExam(actor: ActorContext, id: string): boolean {
    const rows = this.examRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "delete", {
      type: "STUDY_EXAM",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return false;
    // An exam is an intention, not a record of what happened, so removing it
    // destroys no history — every session logged against its syllabus is in the
    // event log and stays there (`P2-S-32`).
    this.deps.storage.write(
      EXAMS_KEY,
      rows.filter((r) => r.id !== id),
    );
    return true;
  }

  /**
   * Keep a scope to nodes this owner actually has, inside this subject.
   *
   * Returns `null` — fail closed — when the caller named a node that is not
   * theirs, rather than quietly dropping it: silently accepting a scope that
   * differs from the one submitted would give the student a plan built on a
   * syllabus they did not describe.
   */
  private narrowScope(
    scope: ExamDto["scope"],
    subjectId: string,
    ownerId: string,
  ): ExamDto["scope"] | null {
    if (scope.kind === "all") return scope;
    const mine = new Set(
      this.nodeRows()
        .filter((n) => n.ownerId === ownerId && n.subjectId === subjectId)
        .map((n) => n.id),
    );
    if (scope.nodeIds.some((id) => !mine.has(id))) return null;
    return { kind: "nodes", nodeIds: [...new Set(scope.nodeIds)] };
  }

  /* ---------------------------------------------------------------- */
  /* Sessions — the log                                                */
  /* ---------------------------------------------------------------- */

  events(actor: ActorContext): LoggedEvent[] {
    const decision = authorize(actor, "read", { type: "EVENT" });
    if (!decision.allow) return [];
    const { ownerId } = decision.rowFilter;
    return this.allEvents().filter((e) => e.ownerId === ownerId);
  }

  /**
   * Append a session.
   *
   * A correction passes `supersedesId` and appends a NEW event; nothing is
   * mutated, here or anywhere. The node is re-authorized against its stored
   * owner first (`AZ-06`) — logging hours against someone else's chapter is the
   * same escalation shape as logging against their habit.
   */
  log(actor: ActorContext, input: unknown): LoggedEvent | null {
    const decision = authorize(actor, "create", { type: "EVENT" });
    if (!decision.allow) return null;

    const parsed = logStudySchema.safeParse(input);
    if (!parsed.success) return null;
    const { ownerId } = decision.rowFilter;

    const node = this.nodeRows().find((n) => n.id === parsed.data.nodeId);
    if (!node || node.ownerId !== ownerId) return null;
    if (!authorize(actor, "read", { type: "STUDY_NODE", id: node.id, ownerId: node.ownerId }).allow)
      return null;

    const existing = this.allEvents();

    /*
     * A CORRECTION TO AN ALREADY-CORRECTED EVENT IS REFUSED.
     *
     * `effectiveEvents` collapses a chain by dropping every event that something
     * supersedes. Two events superseding the SAME id therefore both survive, and
     * one session is counted twice in every total derived from it — silently,
     * with no error and no visible duplicate until the hours stop adding up.
     *
     * This is the classic lost update, and it is reachable from one screen (a
     * second tap landing on a row mid-exit) as well as from two tabs. Deny by
     * default, fail closed (rule 6): the caller must re-read and correct the
     * current head. The UI's job is to make sure it never gets here; this makes
     * sure that a UI that slips cannot corrupt the log, which the log being
     * append-only would otherwise make permanent.
     */
    if (this.wouldFork(existing, parsed.data.supersedesId, ownerId)) return null;

    const p = parsed.data.payload;
    // Zod produces `note?: string | undefined` where the domain declares
    // `note?: string`. Dropping absent keys rather than writing `undefined`
    // keeps the stored event clean under `exactOptionalPropertyTypes`.
    const payload: StudyPayload = {
      type: "study",
      startMinute: p.startMinute,
      endMinute: p.endMinute,
      breakMinutes: p.breakMinutes,
      ...(p.rating !== undefined ? { rating: p.rating } : {}),
      ...(p.technique !== undefined ? { technique: p.technique } : {}),
      ...(p.note !== undefined ? { note: p.note } : {}),
      ...(p.focus !== undefined ? { focus: p.focus } : {}),
      ...(p.distractions !== undefined ? { distractions: p.distractions } : {}),
      ...(p.location !== undefined ? { location: p.location } : {}),
    };

    const event = appendEvent(
      {
        ownerId,
        kind: "STUDY_LOGGED",
        subjectId: node.id,
        zone: parsed.data.zone,
        attributedDay: parsed.data.attributedDay,
        ...(parsed.data.supersedesId !== undefined
          ? { supersedesId: parsed.data.supersedesId }
          : {}),
        payload,
      },
      { clock: this.deps.clock, ids: this.deps.ids },
    );
    this.deps.storage.write(EVENTS_KEY, [...existing, event]);
    return event;
  }

  /**
   * THE FORK GUARD, in one place so every append path is held to it.
   *
   * `effectiveEvents` collapses a chain by dropping every event that something
   * supersedes, so TWO events superseding the same id both survive and the
   * record is counted twice in every total derived from it — silently, with no
   * error, and permanently, because the log is append-only. It is the classic
   * lost update and it is reachable from one screen (a second tap landing on a
   * row mid-exit), not just from two tabs.
   *
   * Every method that appends a correction MUST call this. Sessions, practice
   * tests and mistakes all do; anything added later must too, which is why this
   * is a shared method rather than three copies of the same `some()`.
   */
  private wouldFork(
    events: readonly LoggedEvent[],
    supersedesId: string | undefined,
    ownerId: string,
  ): boolean {
    if (supersedesId === undefined) return false;
    return events.some((e) => e.supersedesId === supersedesId && e.ownerId === ownerId);
  }

  /**
   * Append a practice test (`P2-S-51`).
   *
   * Every node named in `lost` is re-authorized against the store, exactly as an
   * exam's scope is: a payload naming another owner's chapters would otherwise
   * be a way to write into a record they can read.
   */
  logTest(actor: ActorContext, input: unknown): LoggedEvent | null {
    const decision = authorize(actor, "create", { type: "EVENT" });
    if (!decision.allow) return null;

    const parsed = logTestSchema.safeParse(input);
    if (!parsed.success) return null;
    const { ownerId } = decision.rowFilter;

    const subject = this.subjectRows().find((s) => s.id === parsed.data.subjectId);
    if (!subject || subject.ownerId !== ownerId) return null;

    const mine = new Set(
      this.nodeRows()
        .filter((n) => n.ownerId === ownerId && n.subjectId === subject.id)
        .map((n) => n.id),
    );
    if (parsed.data.payload.lost.some((l) => !mine.has(l.nodeId))) return null;
    // A score above the maximum is not a typo the model can absorb — it would
    // make the node's observed retention exceed 1 and poison the estimate.
    if (parsed.data.payload.score > parsed.data.payload.maxScore) return null;

    const events = this.allEvents();
    if (this.wouldFork(events, parsed.data.supersedesId, ownerId)) return null;

    const p = parsed.data.payload;
    const payload: TestPayload = {
      type: "test",
      name: p.name,
      score: p.score,
      maxScore: p.maxScore,
      durationMinutes: p.durationMinutes,
      lost: p.lost,
      ...(p.note !== undefined ? { note: p.note } : {}),
    };

    const event = appendEvent(
      {
        ownerId,
        kind: "STUDY_TEST_LOGGED",
        subjectId: subject.id,
        zone: parsed.data.zone,
        attributedDay: parsed.data.attributedDay,
        ...(parsed.data.supersedesId !== undefined
          ? { supersedesId: parsed.data.supersedesId }
          : {}),
        payload,
      },
      { clock: this.deps.clock, ids: this.deps.ids },
    );
    this.deps.storage.write(EVENTS_KEY, [...events, event]);
    return event;
  }

  /** Append a mistake against a node (`P2-S-52`). Retirement is derived on read. */
  logMistake(actor: ActorContext, input: unknown): LoggedEvent | null {
    const decision = authorize(actor, "create", { type: "EVENT" });
    if (!decision.allow) return null;

    const parsed = logMistakeSchema.safeParse(input);
    if (!parsed.success) return null;
    const { ownerId } = decision.rowFilter;

    const node = this.nodeRows().find((n) => n.id === parsed.data.nodeId);
    if (!node || node.ownerId !== ownerId) return null;

    const events = this.allEvents();
    if (this.wouldFork(events, parsed.data.supersedesId, ownerId)) return null;

    const event = appendEvent(
      {
        ownerId,
        kind: "STUDY_MISTAKE_LOGGED",
        subjectId: node.id,
        zone: parsed.data.zone,
        attributedDay: parsed.data.attributedDay,
        ...(parsed.data.supersedesId !== undefined
          ? { supersedesId: parsed.data.supersedesId }
          : {}),
        payload: {
          type: "mistake",
          what: parsed.data.payload.what,
          source: parsed.data.payload.source,
        },
      },
      { clock: this.deps.clock, ids: this.deps.ids },
    );
    this.deps.storage.write(EVENTS_KEY, [...events, event]);
    return event;
  }

  /**
   * Withdraw a session, a test or a mistake — a TOMBSTONE, never a removal.
   *
   * The original event stays in the log forever. What the student sees is that
   * it is gone; what the record retains is that it existed and was withdrawn,
   * which is the difference between a log you can audit and a log you can only
   * hope about.
   */
  withdraw(actor: ActorContext, eventId: string): boolean {
    const decision = authorize(actor, "create", { type: "EVENT" });
    if (!decision.allow) return false;
    const { ownerId } = decision.rowFilter;

    const events = this.allEvents();
    const WITHDRAWABLE = ["STUDY_LOGGED", "STUDY_TEST_LOGGED", "STUDY_MISTAKE_LOGGED"];
    const target = events.find(
      (e) => e.id === eventId && e.ownerId === ownerId && WITHDRAWABLE.includes(e.kind),
    );
    if (!target) return false;
    // Same fork guard as `log`: tombstoning an event that has already been
    // corrected would leave the correction standing and the withdrawal ignored.
    if (this.wouldFork(events, target.id, ownerId)) return false;

    this.deps.storage.write(EVENTS_KEY, [
      ...events,
      appendEvent(
        {
          ownerId,
          kind: target.kind,
          subjectId: target.subjectId,
          zone: target.zone,
          attributedDay: target.attributedDay,
          supersedesId: target.id,
          tombstone: true,
          payload: target.payload,
        },
        { clock: this.deps.clock, ids: this.deps.ids },
      ),
    ]);
    return true;
  }
}
