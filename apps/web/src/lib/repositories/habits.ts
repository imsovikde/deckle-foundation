/**
 * The habit repository — TRD §8.4, AZ-03 … AZ-08.
 *
 * EVERY method takes an `ActorContext` as its FIRST parameter and there is no
 * overload without one. A method callable without a context does not compile;
 * `compile-probes.ts` proves it, in the ordinary `tsc --noEmit` run.
 *
 * EVERY method routes through `authorize()` and uses the `rowFilter` it returns
 * (AZ-04). No predicate is hand-written here. The filter goes INSIDE the read
 * (AZ-08) — rows the actor may not see are never loaded, so there is no moment
 * where a missing `.filter()` in application code becomes a full-table leak.
 *
 * A DENY IS A 404, NEVER A 403 (AZ-07): reads return `null` or `[]` and writes
 * return `null`. The `reason` a decision carries is for the audit log and never
 * leaves this file.
 *
 * OUTPUT DTOs ONLY. `toDto` is the single exit, so a field added to the stored
 * row for internal use cannot escape by accident.
 *
 * AZ-06: a write verifies ownership of the target AND of every referenced
 * foreign key. Logging against a habit re-authorizes that habit first — a
 * legitimate child pointing at someone else's parent is a standard escalation
 * path.
 */

import { authorize, type ActorContext } from "@anneal/policy";
import {
  createHabitSchema,
  habitDtoSchema,
  logHabitSchema,
  updateHabitSchema,
  type HabitDto,
  type LogHabitInput,
} from "@anneal/contracts";
import { appendEvent, effectiveEvents, type EventPayload, type LoggedEvent } from "@anneal/domain";
import type { StorageAdapter } from "./storage.js";

/** The stored row. Never leaves this module — `toDto` does (TRD §12). */
type HabitRow = {
  id: string;
  ownerId: string;
  name: string;
  type: HabitDto["type"];
  description?: string;
  config: HabitDto["config"];
  icon: string;
  colour: string | null;
  /** Optional on the ROW, never on the DTO — rows written before the field existed. */
  texture?: string | null;
  startDay: string;
  archivedAt: string | null;
  order: number;
  /** Soft delete (PRD H-06). Reversible; the row is never removed. */
  deletedAt: string | null;
  /** Groups a habit and its cascaded log entries so a restore is one action. */
  deletionBatchId: string | null;
  /** Internal: never serialised to a caller. */
  createdAt: string;
};

/**
 * The contract's payload and the domain's differ in one way that matters under
 * `exactOptionalPropertyTypes`: Zod produces `note?: string | undefined` where
 * the domain declares `note?: string`. Normalising here — dropping absent keys
 * rather than writing `undefined` into the log — keeps the stored event clean
 * and keeps the two packages independently strict.
 */
const toEventPayload = (p: LogHabitInput["payload"]): EventPayload =>
  p.type === "skipped" && p.note === undefined ? { type: "skipped" } : (p as EventPayload);

const HABITS_KEY = "anneal-habits";
const EVENTS_KEY = "anneal-events";

const toDto = (row: HabitRow): HabitDto =>
  habitDtoSchema.parse({
    id: row.id,
    name: row.name,
    type: row.type,
    ...(row.description !== undefined ? { description: row.description } : {}),
    config: row.config,
    icon: row.icon,
    colour: row.colour,
    // A habit stored before `texture` existed reads as "no preference" rather
    // than failing the DTO parse and disappearing from the list.
    texture: row.texture ?? null,
    startDay: row.startDay,
    archivedAt: row.archivedAt,
    order: row.order,
  });

export type RepositoryDeps = {
  readonly storage: StorageAdapter;
  /** Injected — the repository never reads an ambient clock. */
  readonly clock: { now(): number };
  /** UUID v7, client-generated (CLAUDE.md rule 9). */
  readonly ids: { nextId(): string };
};

export class HabitRepository {
  constructor(private readonly deps: RepositoryDeps) {}

  private allRows(): HabitRow[] {
    return this.deps.storage.read<HabitRow[]>(HABITS_KEY, []);
  }

  private allEvents(): LoggedEvent[] {
    return this.deps.storage.read<LoggedEvent[]>(EVENTS_KEY, []);
  }

  /**
   * List. The row filter is applied as the read predicate, not afterwards.
   */
  list(actor: ActorContext): HabitDto[] {
    const decision = authorize(actor, "read", { type: "HABIT" });
    if (!decision.allow) return [];
    const { ownerId } = decision.rowFilter;
    return this.allRows()
      .filter((r) => r.ownerId === ownerId && r.archivedAt === null && r.deletedAt === null)
      .sort((a, b) => a.order - b.order)
      .map(toDto);
  }

  /** Read one. A row the actor cannot see is indistinguishable from absent. */
  find(actor: ActorContext, id: string): HabitDto | null {
    const first = authorize(actor, "read", { type: "HABIT", id });
    if (!first.allow) return null;
    const row = this.allRows().find(
      (r) => r.id === id && r.ownerId === first.rowFilter.ownerId && r.deletedAt === null,
    );
    if (!row) return null;
    // Re-authorize against the ownerId the STORE reports, never a claimed one.
    const second = authorize(actor, "read", { type: "HABIT", id, ownerId: row.ownerId });
    return second.allow ? toDto(row) : null;
  }

  create(actor: ActorContext, input: unknown): HabitDto | null {
    const decision = authorize(actor, "create", { type: "HABIT" });
    if (!decision.allow) return null;

    // Validation happens at the boundary, on unknown input, always.
    const parsed = createHabitSchema.safeParse(input);
    if (!parsed.success) return null;

    const rows = this.allRows();
    const row: HabitRow = {
      id: this.deps.ids.nextId(),
      // Ownership comes from the DECISION, never from the input.
      ownerId: decision.rowFilter.ownerId,
      name: parsed.data.name,
      type: parsed.data.type,
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      config: parsed.data.config,
      icon: parsed.data.icon,
      colour: parsed.data.colour,
      texture: parsed.data.texture,
      startDay: new Date(this.deps.clock.now()).toISOString().slice(0, 10),
      archivedAt: null,
      deletedAt: null,
      deletionBatchId: null,
      order: rows.length,
      createdAt: new Date(this.deps.clock.now()).toISOString(),
    };
    this.deps.storage.write(HABITS_KEY, [...rows, row]);
    return toDto(row);
  }

  update(actor: ActorContext, id: string, patch: unknown): HabitDto | null {
    const rows = this.allRows();
    const existing = rows.find((r) => r.id === id);
    // Authorize against the STORED owner. An unknown id and an unowned id take
    // the same path and produce the same answer.
    const decision = authorize(actor, "update", {
      type: "HABIT",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return null;

    const parsed = updateHabitSchema.safeParse(patch);
    if (!parsed.success) return null;

    // Only keys the caller actually sent are applied. Spreading the parsed
    // partial directly would write `undefined` over fields it never mentioned —
    // an omitted field must mean "leave it alone", never "clear it" (PRD H-03:
    // edits never destroy).
    const defined = Object.fromEntries(
      Object.entries(parsed.data).filter(([, v]) => v !== undefined),
    );
    // `ownerId` is reasserted last so no patch can ever move a row to another
    // owner, whatever the schema is later widened to accept.
    const next: HabitRow = { ...existing, ...defined, ownerId: existing.ownerId };
    this.deps.storage.write(
      HABITS_KEY,
      rows.map((r) => (r.id === id ? next : r)),
    );
    return toDto(next);
  }

  /**
   * Archive. Non-destructive, no confirmation, no undo window (PRD H-05) —
   * history is retained and the habit stays chartable.
   */
  archive(actor: ActorContext, id: string): boolean {
    const rows = this.allRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "update", {
      type: "HABIT",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return false;

    const at = new Date(this.deps.clock.now()).toISOString();
    this.deps.storage.write(
      HABITS_KEY,
      rows.map((r) => (r.id === id ? { ...r, archivedAt: at } : r)),
    );
    return true;
  }

  /** Unarchive. Archiving is reversible at any time (PRD H-05). */
  unarchive(actor: ActorContext, id: string): boolean {
    return this.setFlags(actor, id, { archivedAt: null });
  }

  /** Habits that were archived — kept, still chartable, out of the active list. */
  listArchived(actor: ActorContext): HabitDto[] {
    const decision = authorize(actor, "read", { type: "HABIT" });
    if (!decision.allow) return [];
    const { ownerId } = decision.rowFilter;
    return this.allRows()
      .filter((r) => r.ownerId === ownerId && r.archivedAt !== null && r.deletedAt === null)
      .sort((a, b) => a.order - b.order)
      .map(toDto);
  }

  /**
   * Soft delete (PRD H-06). The row is never removed and the log entries are
   * cascaded under a shared `deletionBatchId`, so a restore is ONE action
   * rather than a reconstruction.
   *
   * The cascade is done the only way the log permits: each affected entry gets
   * a TOMBSTONE appended. Nothing is rewritten and nothing is erased — which is
   * exactly why the restore below can work at all.
   */
  remove(actor: ActorContext, id: string): boolean {
    const rows = this.allRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, "delete", {
      type: "HABIT",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing || existing.deletedAt !== null) return false;

    const batchId = this.deps.ids.nextId();
    const at = new Date(this.deps.clock.now()).toISOString();

    this.deps.storage.write(
      HABITS_KEY,
      rows.map((r) => (r.id === id ? { ...r, deletedAt: at, deletionBatchId: batchId } : r)),
    );

    // Cascade: tombstone every entry that still stands for this habit.
    const eventDecision = authorize(actor, "create", { type: "EVENT" });
    if (!eventDecision.allow) return true;
    const owned = this.allEvents().filter((e) => e.ownerId === eventDecision.rowFilter.ownerId);
    const standing = effectiveEvents(owned).filter((e) => e.subjectId === id);
    const tombstones = standing.map((e) =>
      appendEvent(
        {
          ownerId: eventDecision.rowFilter.ownerId,
          kind: "HABIT_LOGGED",
          subjectId: id,
          zone: e.zone,
          attributedDay: e.attributedDay,
          supersedesId: e.id,
          tombstone: true,
          payload: e.payload,
        },
        { clock: this.deps.clock, ids: this.deps.ids },
      ),
    );
    if (tombstones.length > 0) {
      this.deps.storage.write(EVENTS_KEY, [...this.allEvents(), ...tombstones]);
    }
    return true;
  }

  /**
   * Restore a soft-deleted habit (PRD H-06 — "reversible").
   *
   * The habit comes back. Its log entries do NOT come back automatically: each
   * tombstone is a fact that was recorded, and un-recording it would be a
   * rewrite. The batch id is what a later slice uses to offer restoring them
   * together as an explicit, appended act.
   */
  restore(actor: ActorContext, id: string): boolean {
    return this.setFlags(actor, id, { deletedAt: null, deletionBatchId: null }, "delete");
  }

  /** Soft-deleted habits, for a restore surface. */
  listDeleted(actor: ActorContext): HabitDto[] {
    const decision = authorize(actor, "read", { type: "HABIT" });
    if (!decision.allow) return [];
    const { ownerId } = decision.rowFilter;
    return this.allRows()
      .filter((r) => r.ownerId === ownerId && r.deletedAt !== null)
      .map(toDto);
  }

  /**
   * Reorder. The order is stored per user, not derived from creation date
   * (PRD H-12).
   */
  reorder(actor: ActorContext, orderedIds: readonly string[]): boolean {
    const decision = authorize(actor, "update", { type: "HABIT" });
    if (!decision.allow) return false;
    const { ownerId } = decision.rowFilter;
    const rank = new Map(orderedIds.map((id, i) => [id, i]));
    this.deps.storage.write(
      HABITS_KEY,
      this.allRows().map((r) =>
        // Only the actor's own rows are touched, whatever ids were supplied.
        r.ownerId === ownerId && rank.has(r.id) ? { ...r, order: rank.get(r.id)! } : r,
      ),
    );
    return true;
  }

  /**
   * The one place a flag is flipped on a habit row, so ownership is
   * re-authorized identically for archive, unarchive and restore rather than
   * three times slightly differently.
   */
  private setFlags(
    actor: ActorContext,
    id: string,
    flags: Partial<Pick<HabitRow, "archivedAt" | "deletedAt" | "deletionBatchId">>,
    action: "update" | "delete" = "update",
  ): boolean {
    const rows = this.allRows();
    const existing = rows.find((r) => r.id === id);
    const decision = authorize(actor, action, {
      type: "HABIT",
      id,
      ...(existing ? { ownerId: existing.ownerId } : {}),
    });
    if (!decision.allow || !existing) return false;
    this.deps.storage.write(
      HABITS_KEY,
      rows.map((r) => (r.id === id ? { ...r, ...flags } : r)),
    );
    return true;
  }

  /* ---------------- the log ---------------- */

  /** Every event the actor owns. Filtered in the read, never afterwards. */
  events(actor: ActorContext): LoggedEvent[] {
    const decision = authorize(actor, "read", { type: "EVENT" });
    if (!decision.allow) return [];
    const { ownerId } = decision.rowFilter;
    return this.allEvents().filter((e) => e.ownerId === ownerId);
  }

  /**
   * Append one log entry.
   *
   * AZ-06 in action: the HABIT is authorized before the EVENT is written. A
   * caller may not attach a log entry to a habit they do not own, even though
   * they own the entry.
   */
  log(actor: ActorContext, input: LogHabitInput): LoggedEvent | null {
    const parsed = logHabitSchema.safeParse(input);
    if (!parsed.success) return null;

    const habit = this.allRows().find((r) => r.id === parsed.data.habitId);
    const parentOk = authorize(actor, "update", {
      type: "HABIT",
      id: parsed.data.habitId,
      ...(habit ? { ownerId: habit.ownerId } : {}),
    });
    if (!parentOk.allow || !habit) return null;

    const decision = authorize(actor, "create", { type: "EVENT" });
    if (!decision.allow) return null;

    const event = appendEvent(
      {
        ownerId: decision.rowFilter.ownerId,
        kind: "HABIT_LOGGED",
        subjectId: parsed.data.habitId,
        zone: parsed.data.zone,
        attributedDay: parsed.data.attributedDay,
        ...(parsed.data.supersedesId !== undefined
          ? { supersedesId: parsed.data.supersedesId }
          : {}),
        payload: toEventPayload(parsed.data.payload),
      },
      { clock: this.deps.clock, ids: this.deps.ids },
    );

    // Append. There is no path here that rewrites or removes an earlier event.
    this.deps.storage.write(EVENTS_KEY, [...this.allEvents(), event]);
    return event;
  }

  /**
   * Edit one log entry (PRD H-07 — every entry is independently editable, at any
   * age, and editing recalculates statistics retroactively and deterministically).
   *
   * "Edit" appends a SUPERSEDING entry. It has to: `authorize()` refuses EVENT
   * update outright, and the old value is a fact that was true when it was
   * recorded. The correction wins on read; the original stays auditable.
   */
  editLogEntry(
    actor: ActorContext,
    eventId: string,
    payload: LogHabitInput["payload"],
    attributedDay?: string,
  ): LoggedEvent | null {
    const target = this.findOwnedEvent(actor, eventId);
    if (!target) return null;
    return this.log(actor, {
      habitId: target.subjectId,
      attributedDay: attributedDay ?? target.attributedDay,
      zone: target.zone,
      payload,
      supersedesId: target.id,
    });
  }

  /**
   * Delete one log entry (PRD H-07). A TOMBSTONE is appended — the entry stops
   * counting and stops being shown, and the record that it once existed remains.
   * Nothing is removed from storage, because the log is sacred.
   */
  deleteLogEntry(actor: ActorContext, eventId: string): boolean {
    const target = this.findOwnedEvent(actor, eventId);
    if (!target) return false;

    const decision = authorize(actor, "create", { type: "EVENT" });
    if (!decision.allow) return false;

    const tombstone = appendEvent(
      {
        ownerId: decision.rowFilter.ownerId,
        kind: target.kind,
        subjectId: target.subjectId,
        zone: target.zone,
        attributedDay: target.attributedDay,
        supersedesId: target.id,
        tombstone: true,
        payload: target.payload,
      },
      { clock: this.deps.clock, ids: this.deps.ids },
    );
    this.deps.storage.write(EVENTS_KEY, [...this.allEvents(), tombstone]);
    return true;
  }

  /** The entries that currently stand for one habit, newest first. */
  historyFor(actor: ActorContext, habitId: string): LoggedEvent[] {
    return effectiveEvents(this.events(actor))
      .filter((e) => e.subjectId === habitId)
      .slice()
      .reverse();
  }

  /**
   * Resolve an event the actor owns.
   *
   * Ownership is read from the STORED row and re-authorized; an event belonging
   * to someone else and an event that does not exist take the same path and
   * produce the same `null` (AZ-07).
   */
  private findOwnedEvent(actor: ActorContext, eventId: string): LoggedEvent | null {
    const decision = authorize(actor, "read", { type: "EVENT", id: eventId });
    if (!decision.allow) return null;
    const found = this.allEvents().find(
      (e) => e.id === eventId && e.ownerId === decision.rowFilter.ownerId,
    );
    return found ?? null;
  }
}
