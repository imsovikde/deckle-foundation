/**
 * TRD AZ-03 — "Every repository method REQUIRES an `ActorContext`. A repository
 * method callable without one MUST NOT COMPILE."
 *
 * This file is the proof, and it runs in the ordinary `tsc --noEmit` pass — no
 * separate harness, no test runner, nothing that can be skipped.
 *
 * HOW IT WORKS, because it reads backwards. `@ts-expect-error` asserts that the
 * NEXT LINE FAILS to compile. If someone makes a repository method callable
 * without an actor, that line starts compiling, the suppression becomes unused,
 * and TypeScript reports "Unused '@ts-expect-error' directive" — a build error.
 *
 * So: this file failing to compile means the boundary is intact. This file
 * compiling silently means it is intact. This file producing an "unused
 * directive" error means someone opened a hole.
 *
 * Nothing here is executed. It exists to be type-checked.
 */

import type { ActorContext } from "@anneal/policy";
import { HabitRepository } from "./habits.js";

declare const repo: HabitRepository;
declare const actor: ActorContext;

export function probes(): void {
  /* ---- every method rejects a missing ActorContext ---- */

  // @ts-expect-error AZ-03: list() requires an ActorContext.
  repo.list();

  // @ts-expect-error AZ-03: find() requires an ActorContext.
  repo.find("habit-1");

  // @ts-expect-error AZ-03: create() requires an ActorContext.
  repo.create({ name: "Read" });

  // @ts-expect-error AZ-03: update() requires an ActorContext.
  repo.update("habit-1", { name: "Read" });

  // @ts-expect-error AZ-03: archive() requires an ActorContext.
  repo.archive("habit-1");

  // @ts-expect-error AZ-03: events() requires an ActorContext.
  repo.events();

  // @ts-expect-error AZ-03: log() requires an ActorContext.
  repo.log({
    habitId: "h",
    attributedDay: "2026-08-02",
    zone: "UTC",
    payload: { type: "completed" },
  });

  /* ---- an actor may not be faked with a plain object ---- */

  // @ts-expect-error AZ-01: an ActorContext is not an arbitrary object; a
  // caller cannot assemble one from a userId they chose.
  repo.list({ userId: "victim" });

  // @ts-expect-error AZ-03: undefined is not an ActorContext.
  repo.list(undefined);

  // @ts-expect-error AZ-03: null is not an ActorContext.
  repo.list(null);

  /* ---- with a real context, every call type-checks ---- */

  repo.list(actor);
  repo.find(actor, "habit-1");
  repo.create(actor, { name: "Read" });
  repo.update(actor, "habit-1", { name: "Read" });
  repo.archive(actor, "habit-1");
  repo.events(actor);
  repo.log(actor, {
    habitId: "habit-1",
    attributedDay: "2026-08-02",
    zone: "UTC",
    payload: { type: "completed" },
  });
}
