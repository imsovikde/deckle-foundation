/**
 * The repository boundary, proved rather than asserted.
 *
 * These are the tests that would catch a real breach: an actor reading another
 * actor's rows, a caller choosing their own `ownerId`, a child object attached
 * to someone else's parent, a deny that leaks existence by answering
 * differently from an absence.
 *
 * The compile-time half of AZ-03 lives in `compile-probes.ts` and runs in
 * `tsc --noEmit`. This is the runtime half.
 */

import { describe, expect, it } from "vitest";
import { ALL_SCOPES, type ActorContext } from "@anneal/policy";
import { HabitRepository } from "./habits.js";
import { createMemoryAdapter } from "./storage.js";

const actor = (userId: string, over: Partial<ActorContext> = {}): ActorContext => ({
  userId,
  sessionId: `session-${userId}`,
  aal: 2,
  lastAuthenticatedAt: 1_700_000_000_000,
  scopes: ALL_SCOPES,
  riskScore: 0,
  ipHash: "hash",
  requestId: "req",
  ...over,
});

const build = () => {
  let t = 1_700_000_000_000;
  let n = 0;
  return new HabitRepository({
    storage: createMemoryAdapter(),
    clock: {
      now() {
        t += 1000;
        return t;
      },
    },
    ids: {
      nextId() {
        n += 1;
        return `0190-${String(n).padStart(6, "0")}`;
      },
    },
  });
};

const ALICE = actor("alice");
const MALLORY = actor("mallory");

describe("ownership (AZ-04, AZ-08)", () => {
  it("never returns another actor's habits", () => {
    const repo = build();
    repo.create(ALICE, { name: "Read" });
    repo.create(ALICE, { name: "Walk" });
    repo.create(MALLORY, { name: "Mallory's" });

    expect(repo.list(ALICE).map((h) => h.name)).toEqual(["Read", "Walk"]);
    expect(repo.list(MALLORY).map((h) => h.name)).toEqual(["Mallory's"]);
  });

  it("takes ownership from the decision, never from the input", () => {
    const repo = build();
    // Mallory tries to create a row owned by Alice.
    const created = repo.create(MALLORY, { name: "Planted", ownerId: "alice" });
    expect(created).not.toBeNull();
    // It landed in Mallory's list, not Alice's.
    expect(repo.list(ALICE)).toEqual([]);
    expect(repo.list(MALLORY).map((h) => h.name)).toEqual(["Planted"]);
  });

  it("refuses to move a row to another owner through an update", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    repo.update(ALICE, habit.id, { name: "Read more", ownerId: "mallory" });
    expect(repo.list(MALLORY)).toEqual([]);
    expect(repo.list(ALICE).map((h) => h.name)).toEqual(["Read more"]);
  });
});

describe("deny is indistinguishable from absence (AZ-07)", () => {
  it("answers a read of someone else's habit exactly as it answers a read of nothing", () => {
    const repo = build();
    const alices = repo.create(ALICE, { name: "Read" })!;

    const unowned = repo.find(MALLORY, alices.id);
    const missing = repo.find(MALLORY, "does-not-exist");

    expect(unowned).toBeNull();
    expect(missing).toBeNull();
    expect(unowned).toEqual(missing); // no oracle: both are simply "no"
  });

  it("answers a write to someone else's habit exactly as it answers a write to nothing", () => {
    const repo = build();
    const alices = repo.create(ALICE, { name: "Read" })!;

    expect(repo.update(MALLORY, alices.id, { name: "Owned" })).toBeNull();
    expect(repo.update(MALLORY, "does-not-exist", { name: "Owned" })).toBeNull();
    expect(repo.archive(MALLORY, alices.id)).toBe(false);
    expect(repo.archive(MALLORY, "does-not-exist")).toBe(false);

    // And the attempt changed nothing.
    expect(repo.list(ALICE).map((h) => h.name)).toEqual(["Read"]);
  });
});

describe("foreign keys are authorized too (AZ-06)", () => {
  it("refuses to log against a habit the actor does not own", () => {
    const repo = build();
    const alices = repo.create(ALICE, { name: "Read" })!;

    const event = repo.log(MALLORY, {
      habitId: alices.id,
      attributedDay: "2026-08-02",
      zone: "UTC",
      payload: { type: "completed" },
    });

    expect(event).toBeNull();
    expect(repo.events(MALLORY)).toEqual([]);
    expect(repo.events(ALICE)).toEqual([]);
  });

  it("refuses to log against a habit that does not exist", () => {
    const repo = build();
    expect(
      repo.log(ALICE, {
        habitId: "nope",
        attributedDay: "2026-08-02",
        zone: "UTC",
        payload: { type: "completed" },
      }),
    ).toBeNull();
  });
});

describe("scopes and assurance", () => {
  it("refuses every operation to an actor holding no scopes", () => {
    const repo = build();
    const none = actor("alice", { scopes: [] });
    expect(repo.create(none, { name: "Read" })).toBeNull();
    expect(repo.list(none)).toEqual([]);
    expect(repo.events(none)).toEqual([]);
  });

  it("still reads at low assurance but the policy gates the destructive actions", () => {
    const repo = build();
    const low = actor("alice", { aal: 1 });
    repo.create(low, { name: "Read" });
    expect(repo.list(low)).toHaveLength(1);
  });
});

describe("input validation at the boundary", () => {
  it("rejects a habit with no name", () => {
    const repo = build();
    expect(repo.create(ALICE, { name: "   " })).toBeNull();
    expect(repo.create(ALICE, {})).toBeNull();
    expect(repo.list(ALICE)).toEqual([]);
  });

  it("rejects an out-of-range name rather than truncating it", () => {
    const repo = build();
    expect(repo.create(ALICE, { name: "x".repeat(101) })).toBeNull();
  });

  it("rejects a malformed attributedDay", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    expect(
      repo.log(ALICE, {
        habitId: habit.id,
        attributedDay: "02-08-2026",
        zone: "UTC",
        payload: { type: "completed" },
      }),
    ).toBeNull();
  });

  it("defaults an unspecified type to BINARY (PRD H-02)", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    expect(habit.type).toBe("BINARY");
  });
});

describe("output DTOs only (TRD §12)", () => {
  it("never emits the internal columns", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    expect(habit).not.toHaveProperty("ownerId");
    expect(habit).not.toHaveProperty("createdAt");
    expect(Object.keys(habit).sort()).toEqual(
      [
        "archivedAt",
        "colour",
        "config",
        "icon",
        "id",
        "name",
        "order",
        "startDay",
        "texture",
        "type",
      ].sort(),
    );
  });

  /**
   * A habit stored before `texture` existed must still read. The DTO is parsed,
   * not cast, so a missing field is a thrown error and a habit that vanishes
   * from the list — not a field that quietly reads as undefined.
   */
  it("reads a row written before texture existed", () => {
    const storage = createMemoryAdapter();
    const repo = new HabitRepository({
      storage,
      clock: { now: () => Date.parse("2026-08-09T00:00:00Z") },
      ids: { nextId: () => "h1" },
    });
    const created = repo.create(ALICE, { name: "Legacy" })!;

    const rows = storage.read<Record<string, unknown>[]>("anneal-habits", []);
    storage.write(
      "anneal-habits",
      rows.map(({ texture: _texture, ...rest }) => rest),
    );

    const [listed] = repo.list(ALICE);
    expect(listed?.id).toBe(created.id);
    expect(listed?.texture).toBeNull();
  });
});

describe("the log stays append-only through the repository", () => {
  it("keeps the superseded entry and adds the correction", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    const first = repo.log(ALICE, {
      habitId: habit.id,
      attributedDay: "2026-08-02",
      zone: "UTC",
      payload: { type: "completed" },
    })!;
    repo.log(ALICE, {
      habitId: habit.id,
      attributedDay: "2026-08-02",
      zone: "UTC",
      payload: { type: "skipped" },
      supersedesId: first.id,
    });

    // Both rows are still there: history is not rewritten.
    expect(repo.events(ALICE)).toHaveLength(2);
  });

  it("exposes no method that could remove an event", () => {
    const repo = build();
    const names = Object.getOwnPropertyNames(Object.getPrototypeOf(repo));
    expect(names.filter((n) => /deleteEvent|removeEvent|updateEvent|purge/i.test(n))).toEqual([]);
  });
});

describe("soft delete and restore (PRD H-06)", () => {
  it("removes the habit from the list without removing the row", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    expect(repo.remove(ALICE, habit.id)).toBe(true);

    expect(repo.list(ALICE)).toEqual([]);
    expect(repo.find(ALICE, habit.id)).toBeNull();
    // The row is still there — that is what makes it reversible.
    expect(repo.listDeleted(ALICE).map((h) => h.id)).toEqual([habit.id]);
  });

  it("restores it", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    repo.remove(ALICE, habit.id);
    expect(repo.restore(ALICE, habit.id)).toBe(true);
    expect(repo.list(ALICE).map((h) => h.name)).toEqual(["Read"]);
  });

  it("cascades to the log by APPENDING tombstones, never by erasing", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    repo.log(ALICE, {
      habitId: habit.id,
      attributedDay: "2026-08-02",
      zone: "UTC",
      payload: { type: "completed" },
    });
    const before = repo.events(ALICE).length;

    repo.remove(ALICE, habit.id);

    const after = repo.events(ALICE);
    expect(after.length).toBeGreaterThan(before); // the log only ever grows
    expect(after.filter((e) => e.tombstone).length).toBe(1);
    expect(repo.historyFor(ALICE, habit.id)).toEqual([]);
  });

  it("refuses to delete another actor's habit", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    expect(repo.remove(MALLORY, habit.id)).toBe(false);
    expect(repo.remove(MALLORY, "does-not-exist")).toBe(false);
    expect(repo.list(ALICE)).toHaveLength(1);
  });

  it("requires full assurance to delete", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    expect(repo.remove(actor("alice", { aal: 1 }), habit.id)).toBe(false);
    expect(repo.list(ALICE)).toHaveLength(1);
  });
});

describe("archive (PRD H-05)", () => {
  it("moves the habit out of the active list and back", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    repo.archive(ALICE, habit.id);
    expect(repo.list(ALICE)).toEqual([]);
    expect(repo.listArchived(ALICE).map((h) => h.name)).toEqual(["Read"]);

    repo.unarchive(ALICE, habit.id);
    expect(repo.list(ALICE).map((h) => h.name)).toEqual(["Read"]);
    expect(repo.listArchived(ALICE)).toEqual([]);
  });

  it("refuses to archive another actor's habit", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    expect(repo.archive(MALLORY, habit.id)).toBe(false);
    expect(repo.list(ALICE)).toHaveLength(1);
  });
});

describe("log entry CRUD (PRD H-07)", () => {
  const entry = (repo: HabitRepository, habitId: string, day = "2026-08-02") =>
    repo.log(ALICE, {
      habitId,
      attributedDay: day,
      zone: "UTC",
      payload: { type: "completed" },
    })!;

  it("edits by superseding, keeping the original", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    const first = entry(repo, habit.id);

    const corrected = repo.editLogEntry(ALICE, first.id, { type: "skipped" });
    expect(corrected).not.toBeNull();
    expect(corrected!.supersedesId).toBe(first.id);

    expect(repo.events(ALICE)).toHaveLength(2); // history intact
    const standing = repo.historyFor(ALICE, habit.id);
    expect(standing).toHaveLength(1);
    expect(standing[0]!.payload.type).toBe("skipped");
  });

  it("deletes by tombstone, keeping the original", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    const first = entry(repo, habit.id);

    expect(repo.deleteLogEntry(ALICE, first.id)).toBe(true);
    expect(repo.events(ALICE)).toHaveLength(2);
    expect(repo.historyFor(ALICE, habit.id)).toEqual([]);
  });

  it("refuses to touch another actor's entry, and says nothing about it", () => {
    const repo = build();
    const habit = repo.create(ALICE, { name: "Read" })!;
    const first = entry(repo, habit.id);

    expect(repo.editLogEntry(MALLORY, first.id, { type: "skipped" })).toBeNull();
    expect(repo.editLogEntry(MALLORY, "does-not-exist", { type: "skipped" })).toBeNull();
    expect(repo.deleteLogEntry(MALLORY, first.id)).toBe(false);
    expect(repo.deleteLogEntry(MALLORY, "does-not-exist")).toBe(false);

    // Untouched.
    expect(repo.historyFor(ALICE, habit.id)).toHaveLength(1);
  });
});

describe("reorder (PRD H-12)", () => {
  it("stores the order per user and never touches another actor's rows", () => {
    const repo = build();
    const a = repo.create(ALICE, { name: "A" })!;
    const b = repo.create(ALICE, { name: "B" })!;
    const m = repo.create(MALLORY, { name: "M" })!;

    repo.reorder(ALICE, [b.id, a.id, m.id]);
    expect(repo.list(ALICE).map((h) => h.name)).toEqual(["B", "A"]);
    expect(repo.list(MALLORY).map((h) => h.name)).toEqual(["M"]);
  });
});
