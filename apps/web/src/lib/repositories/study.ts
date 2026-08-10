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
  createNodeSchema,
  createSubjectSchema,
  logStudySchema,
  nodeDtoSchema,
  subjectDtoSchema,
  type NodeDto,
  type SubjectDto,
} from "@anneal/contracts";
import { appendEvent, type LoggedEvent, type StudyPayload } from "@anneal/domain";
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
};

const SUBJECTS_KEY = "anneal-study-subjects";
const NODES_KEY = "anneal-study-nodes";
const EVENTS_KEY = "anneal-events";

const toSubjectDto = (row: SubjectRow): SubjectDto =>
  subjectDtoSchema.parse({
    id: row.id,
    name: row.name,
    icon: row.icon,
    colour: row.colour,
    order: row.order,
    archivedAt: row.archivedAt,
  });

const toNodeDto = (row: NodeRow): NodeDto =>
  nodeDtoSchema.parse({
    id: row.id,
    subjectId: row.subjectId,
    parentId: row.parentId,
    name: row.name,
    kind: row.kind,
    // A row written before the flag existed reads as a planning unit rather
    // than failing the DTO parse and vanishing from the picker.
    planningUnit: row.planningUnit ?? true,
    order: row.order,
    archivedAt: row.archivedAt,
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
      },
    ]);

    return toSubjectDto(row);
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
    };
    this.deps.storage.write(NODES_KEY, [...nodes, row]);
    return toNodeDto(row);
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
    if (parsed.data.supersedesId !== undefined) {
      const target = parsed.data.supersedesId;
      const alreadySuperseded = existing.some(
        (e) => e.supersedesId === target && e.ownerId === ownerId,
      );
      if (alreadySuperseded) return null;
    }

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
   * Withdraw a session — a TOMBSTONE, never a removal.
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
    const target = events.find(
      (e) => e.id === eventId && e.ownerId === ownerId && e.kind === "STUDY_LOGGED",
    );
    if (!target) return false;
    // Same fork guard as `log`: tombstoning an event that has already been
    // corrected would leave the correction standing and the withdrawal ignored.
    if (events.some((e) => e.supersedesId === target.id && e.ownerId === ownerId)) return false;

    this.deps.storage.write(EVENTS_KEY, [
      ...events,
      appendEvent(
        {
          ownerId,
          kind: "STUDY_LOGGED",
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
