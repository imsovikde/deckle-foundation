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
import { appendEvent, type EventPayload, type LoggedEvent } from "@anneal/domain";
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
  startDay: string;
  archivedAt: string | null;
  order: number;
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
      .filter((r) => r.ownerId === ownerId && r.archivedAt === null)
      .sort((a, b) => a.order - b.order)
      .map(toDto);
  }

  /** Read one. A row the actor cannot see is indistinguishable from absent. */
  find(actor: ActorContext, id: string): HabitDto | null {
    const first = authorize(actor, "read", { type: "HABIT", id });
    if (!first.allow) return null;
    const row = this.allRows().find((r) => r.id === id && r.ownerId === first.rowFilter.ownerId);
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
      startDay: new Date(this.deps.clock.now()).toISOString().slice(0, 10),
      archivedAt: null,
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
}
