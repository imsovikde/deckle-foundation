"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { ALL_SCOPES, type ActorContext } from "@anneal/policy";
import type { CreateHabitInput, HabitDto, LogHabitInput } from "@anneal/contracts";
import { adherence, computeStreak, effectiveEvents, type LoggedEvent } from "@anneal/domain";
import { HabitRepository } from "./repositories/habits";
import { localStorageAdapter } from "./repositories/storage";

/* ------------------------------------------------------------------ */
/* Identity                                                            */
/* ------------------------------------------------------------------ */

const ACTOR_KEY = "anneal-local-actor";

/**
 * UUID v7 — client-generated, time-ordered (CLAUDE.md rule 9).
 *
 * The first 48 bits are the millisecond timestamp, which is what makes ids sort
 * chronologically and lets the event log order itself without a separate
 * sequence column. Randomness comes from the platform CSPRNG, never
 * `Math.random`.
 *
 * Unguessability is NEVER treated as access control: every read of a row by id
 * still goes through `authorize()`.
 */
export function uuidV7(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const ms = Date.now();
  bytes[0] = (ms / 2 ** 40) & 0xff;
  bytes[1] = (ms / 2 ** 32) & 0xff;
  bytes[2] = (ms / 2 ** 24) & 0xff;
  bytes[3] = (ms / 2 ** 16) & 0xff;
  bytes[4] = (ms / 2 ** 8) & 0xff;
  bytes[5] = ms & 0xff;
  bytes[6] = (bytes[6]! & 0x0f) | 0x70; // version 7
  bytes[8] = (bytes[8]! & 0x3f) | 0x80; // variant
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * The actor, INJECTED at the edge.
 *
 * Authentication is explicitly out of scope for this prompt, so there is no
 * session to derive a `userId` from. Rather than pretend — and rather than let
 * anything downstream run without a context — a stable local identity is
 * generated once and injected here.
 *
 * This is a placeholder for the DERIVATION and nothing else. Every repository
 * still demands a context, still routes through `authorize()`, and still scopes
 * every query by the id this returns. When real sessions land, only this
 * function changes.
 */
export function localActor(): ActorContext {
  let userId = localStorageAdapter.read<string | null>(ACTOR_KEY, null);
  if (!userId) {
    userId = uuidV7();
    localStorageAdapter.write(ACTOR_KEY, userId);
  }
  return {
    userId,
    sessionId: "local",
    // AAL 2: on a local-first build this device IS the credential. Claiming 1
    // would silently block delete and export, which the policy gates on
    // assurance, and the user would have no way to raise it.
    aal: 2,
    lastAuthenticatedAt: Date.now(),
    scopes: ALL_SCOPES,
    riskScore: 0,
    ipHash: "local",
    requestId: "local",
  };
}

/* ------------------------------------------------------------------ */
/* Wiring                                                              */
/* ------------------------------------------------------------------ */

const repository = new HabitRepository({
  storage: localStorageAdapter,
  clock: { now: () => Date.now() },
  ids: { nextId: uuidV7 },
});

const HABITS_KEY = "anneal-habits";
const EVENTS_KEY = "anneal-events";
const TIMERS_KEY = "anneal-habit-timers";

/** Stable empty snapshots — a new `[]` per render restarts React forever. */
const NO_HABITS: HabitDto[] = [];
const NO_EVENTS: LoggedEvent[] = [];
const NO_TIMERS: RunningTimer[] = [];

/** `YYYY-MM-DD` in the viewer's own zone — not UTC, and never guessed later. */
export const todayInZone = (): string => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

export const currentZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

/** The `n` days ending today, oldest first. */
export const recentDays = (today: string, n: number): string[] => {
  const [y, m, d] = today.split("-").map(Number) as [number, number, number];
  const end = Date.UTC(y, m - 1, d);
  return Array.from({ length: n }, (_, i) =>
    new Date(end - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10),
  );
};

/* ------------------------------------------------------------------ */
/* Running timers — ZF-6, work in progress is never lost               */
/* ------------------------------------------------------------------ */

/**
 * A running timer is stored as the INSTANT IT STARTED, not as an accumulating
 * count. Elapsed time is then a subtraction, which is why it survives a
 * refresh, a sleep, a backgrounded tab and a killed renderer: none of those can
 * lose a number that was never being kept in memory.
 */
export type RunningTimer = { readonly habitId: string; readonly startedAt: number };

/* ------------------------------------------------------------------ */
/* The hook                                                            */
/* ------------------------------------------------------------------ */

/**
 * Repository-backed selectors, memoised on the identity of the underlying
 * storage array.
 *
 * EVERY read goes back through the repository. The raw arrays are only the
 * CHANGE SIGNAL — reading them directly in a component would walk straight past
 * `authorize()` and the ownership predicate, which is precisely the bug the
 * boundary exists to make impossible.
 *
 * The memo is what makes that affordable. `useSyncExternalStore` demands a
 * referentially STABLE snapshot, and a repository call returns a fresh array
 * every time; without this cache React would re-render forever. The storage
 * adapter hands back the same array identity until something writes, so that
 * identity is the cache key.
 */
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

const rawHabits = () => localStorageAdapter.read(HABITS_KEY, NO_HABITS);
const rawEvents = () => localStorageAdapter.read(EVENTS_KEY, NO_EVENTS);

const selectHabits = memoise(rawHabits, () => repository.list(localActor()), NO_HABITS);
const selectArchived = memoise(rawHabits, () => repository.listArchived(localActor()), NO_HABITS);
const selectDeleted = memoise(rawHabits, () => repository.listDeleted(localActor()), NO_HABITS);
const selectEvents = memoise(rawEvents, () => repository.events(localActor()), NO_EVENTS);

const subscribeAll = (onChange: () => void) => {
  const offs = [
    localStorageAdapter.subscribe(HABITS_KEY, onChange),
    localStorageAdapter.subscribe(EVENTS_KEY, onChange),
    localStorageAdapter.subscribe(TIMERS_KEY, onChange),
  ];
  return () => offs.forEach((off) => off());
};

export type HabitsApi = {
  /** Active habits, in the user's own order. */
  habits: HabitDto[];
  archived: HabitDto[];
  deleted: HabitDto[];
  events: LoggedEvent[];
  timers: RunningTimer[];
  today: string;
  ready: boolean;

  create: (input: CreateHabitInput) => HabitDto | null;
  update: (id: string, patch: Partial<CreateHabitInput>) => void;
  archive: (id: string) => void;
  unarchive: (id: string) => void;
  remove: (id: string) => void;
  restore: (id: string) => void;
  reorder: (orderedIds: string[]) => void;

  log: (input: Omit<LogHabitInput, "zone">) => void;
  editEntry: (eventId: string, payload: LogHabitInput["payload"], day?: string) => void;
  deleteEntry: (eventId: string) => void;
  historyFor: (habitId: string) => LoggedEvent[];

  startTimer: (habitId: string) => void;
  stopTimer: (habitId: string) => void;
  timerFor: (habitId: string) => RunningTimer | undefined;

  streakFor: (habitId: string) => number;
  adherenceFor: (habitId: string, days: number) => number;
  entryFor: (habitId: string, day: string) => LoggedEvent | null;
};

export function useHabits(): HabitsApi {
  const habits = useSyncExternalStore(subscribeAll, selectHabits, () => NO_HABITS);
  const archived = useSyncExternalStore(subscribeAll, selectArchived, () => NO_HABITS);
  const deleted = useSyncExternalStore(subscribeAll, selectDeleted, () => NO_HABITS);
  const events = useSyncExternalStore(subscribeAll, selectEvents, () => NO_EVENTS);
  const timers = useSyncExternalStore(
    subscribeAll,
    () => localStorageAdapter.read(TIMERS_KEY, NO_TIMERS),
    () => NO_TIMERS,
  );

  const today = todayInZone();

  /*
   * `ready` is false until the client has mounted. Rendering the empty state
   * during SSR and then the real list would flash "nothing here yet" at someone
   * who has twenty habits.
   */
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  /** The entries that currently stand — derived on read, never stored. */
  const standing = useMemo(() => effectiveEvents(events), [events]);

  const create = useCallback(
    (input: CreateHabitInput) => repository.create(localActor(), input),
    [],
  );
  const update = useCallback((id: string, patch: Partial<CreateHabitInput>) => {
    repository.update(localActor(), id, patch);
  }, []);
  const archive = useCallback((id: string) => void repository.archive(localActor(), id), []);
  const unarchive = useCallback((id: string) => void repository.unarchive(localActor(), id), []);
  const remove = useCallback((id: string) => void repository.remove(localActor(), id), []);
  const restore = useCallback((id: string) => void repository.restore(localActor(), id), []);
  const reorder = useCallback(
    (orderedIds: string[]) => void repository.reorder(localActor(), orderedIds),
    [],
  );

  const log = useCallback((input: Omit<LogHabitInput, "zone">) => {
    repository.log(localActor(), { ...input, zone: currentZone() });
  }, []);
  const editEntry = useCallback(
    (eventId: string, payload: LogHabitInput["payload"], day?: string) => {
      repository.editLogEntry(localActor(), eventId, payload, day);
    },
    [],
  );
  const deleteEntry = useCallback((eventId: string) => {
    repository.deleteLogEntry(localActor(), eventId);
  }, []);
  const historyFor = useCallback(
    (habitId: string) =>
      events
        .filter((e) => e.subjectId === habitId)
        .filter((e) => standing.some((s) => s.id === e.id))
        .slice()
        .reverse(),
    [events, standing],
  );

  const readTimers = () => localStorageAdapter.read(TIMERS_KEY, NO_TIMERS);

  const startTimer = useCallback((habitId: string) => {
    const others = readTimers().filter((t) => t.habitId !== habitId);
    localStorageAdapter.write(TIMERS_KEY, [...others, { habitId, startedAt: Date.now() }]);
  }, []);

  const stopTimer = useCallback(
    (habitId: string) => {
      const running = readTimers().find((t) => t.habitId === habitId);
      localStorageAdapter.write(
        TIMERS_KEY,
        readTimers().filter((t) => t.habitId !== habitId),
      );
      if (!running) return;
      const seconds = Math.max(0, Math.round((Date.now() - running.startedAt) / 1000));
      if (seconds === 0) return;

      // Accumulate onto today's entry rather than replacing it: two sittings of
      // ten minutes are twenty, not ten.
      const standing = effectiveEvents(repository.events(localActor())).find(
        (e) => e.subjectId === habitId && e.attributedDay === today,
      );
      const already =
        standing && standing.payload.type === "duration" ? standing.payload.seconds : 0;

      repository.log(localActor(), {
        habitId,
        attributedDay: today,
        zone: currentZone(),
        payload: { type: "duration", seconds: already + seconds },
        ...(standing ? { supersedesId: standing.id } : {}),
      });
    },
    [today],
  );

  const timerFor = useCallback(
    (habitId: string) => timers.find((t) => t.habitId === habitId),
    [timers],
  );

  /* -------- derived on read, every time, never stored -------- */

  const entryFor = useCallback(
    (habitId: string, day: string) =>
      standing.find((e) => e.subjectId === habitId && e.attributedDay === day) ?? null,
    [standing],
  );

  const streakFor = useCallback(
    (habitId: string) =>
      computeStreak(
        events.filter((e) => e.subjectId === habitId),
        today,
      ).current,
    [events, today],
  );

  const adherenceFor = useCallback(
    (habitId: string, days: number) =>
      adherence(
        events.filter((e) => e.subjectId === habitId),
        recentDays(today, days),
      ).ratio,
    [events, today],
  );

  return {
    habits,
    archived,
    deleted,
    events,
    timers,
    today,
    ready,
    create,
    update,
    archive,
    unarchive,
    remove,
    restore,
    reorder,
    log,
    editEntry,
    deleteEntry,
    historyFor,
    startTimer,
    stopTimer,
    timerFor,
    streakFor,
    adherenceFor,
    entryFor,
  };
}
