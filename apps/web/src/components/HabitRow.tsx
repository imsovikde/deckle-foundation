"use client";

import { useEffect, useState } from "react";
import { Reorder, motion, useDragControls, useReducedMotion } from "motion/react";
import { durations, pressScale, springs, stagger } from "@anneal/design";
import type { HabitDto, LogHabitInput } from "@anneal/contracts";
import type { LoggedEvent } from "@anneal/domain";
import { Doodle, TextureCanvas, textureSeed } from "./primitives";
import { CheckIcon } from "./icons";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";
import { mixHex, resolveSwatch, resolveTextureIndex, swatchClass } from "@/lib/palette";
import type { RunningTimer } from "@/lib/habits-client";

/**
 * ONE ROW SILHOUETTE, five archetypes (PRD §5.1, UI-UX §5.2).
 *
 * Every habit is the same shape — swatched card, entity doodle, name, a line of
 * state, a fourteen-day strip, and ONE primary control on the right. What
 * differs between the archetypes is what that control MEANS, never where it is
 * or how big it is, so the row never has to be re-read as the list grows.
 *
 * It is built in the material the rest of the application already uses: the
 * same entity swatch and `.grain` as a library card, and the same `day-cell-*`
 * intensity ladder as the streak calendar. No new colour, no new radius, no new
 * spring.
 *
 * ONE TAP LOGS (ZF-1). No modal, no confirmation, no navigation, no blocking
 * toast. Tapping again corrects the entry by appending a superseding event —
 * which is also why there is no "are you sure": undo IS the same tap, and
 * confirming a reversible action is exactly what ZF-5 forbids.
 *
 * THE ROW DOES NOT MOVE WHEN LOGGED. Completed habits are not sorted to the
 * bottom and not removed. A list that rearranges under the thumb makes the next
 * tap a guess.
 *
 * This is deliberately NOT modelled on the flashcard interaction. That surface
 * is scheduled for redesign at S8 and has already been judged inadequate;
 * copying its card / deck / review model into habit logging would propagate a
 * rejected interaction.
 */

const HHMMSS = (total: number): string => {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

/**
 * Two payload shapes meet in this file and the direction matters.
 *
 * READING an entry uses the DOMAIN's payload, which is readonly — that is the
 * shape the log stores. WRITING one uses the CONTRACT's, because that is what
 * gets validated at the boundary. They are not interchangeable and are not made
 * so with a cast: the row reads one and writes the other.
 */
type StoredPayload = LoggedEvent["payload"];
type NewPayload = LogHabitInput["payload"];

/** Live elapsed seconds, recomputed from the timer's start instant. */
function useElapsed(timer: RunningTimer | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!timer) return;
    // The only thing on this screen that ticks, and only while a timer runs —
    // nothing animates at rest.
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [timer]);
  return timer ? Math.max(0, Math.round((now - timer.startedAt) / 1000)) : 0;
}

export type HabitRowProps = {
  habit: HabitDto;
  streak: number;
  /** Fourteen days, oldest first, with the standing entry for each. */
  strip: readonly (LoggedEvent | null)[];
  entry: LoggedEvent | null;
  timer: RunningTimer | undefined;
  /** Position in the list — drives the entrance stagger and the grip's label. */
  index: number;
  total: number;
  onLog: (payload: NewPayload, supersedesId?: string) => void;
  /** Withdraw today's entry entirely, by tombstone. See `fireOrUndo`. */
  onUndo: (eventId: string) => void;
  onStartTimer: () => void;
  onStopTimer: () => void;
  onOpen: () => void;
  /** Keyboard reorder — one step up (-1) or down (+1). */
  onNudge: (delta: -1 | 1) => void;
};

export function HabitRow({
  habit,
  streak,
  strip,
  entry,
  timer,
  index,
  total,
  onLog,
  onUndo,
  onStartTimer,
  onStopTimer,
  onOpen,
  onNudge,
}: HabitRowProps) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const elapsed = useElapsed(timer);
  const [dragging, setDragging] = useState(false);

  /*
   * DRAG IS HANDLE-ONLY, and that is a mobile requirement rather than a taste.
   *
   * A `Reorder.Item` that listens on its whole body sets `touch-action: none`
   * across the row, which means a thumb dragging up the list reorders instead of
   * scrolling. On a surface whose whole point is a scrollable list of rows, that
   * is not a trade-off — it is the list breaking. The handle keeps the gesture
   * explicit and leaves the rest of the row scrolling normally.
   */
  const controls = useDragControls();

  const payload = entry?.payload;
  const done = isSatisfied(habit, payload);

  const swatch = resolveSwatch(habit.id, habit.colour);
  const textureIndex = resolveTextureIndex(habit.id, habit.texture);
  const detail = detailLine(habit);

  const fire = (next: NewPayload) => {
    play("success");
    onLog(next, entry?.id);
  };

  /**
   * UNDO REMOVES THE ENTRY. It does not replace it with a skip.
   *
   * A skip is an honest "not today" and it deliberately COUNTS — it keeps a
   * streak alive. So logging a skip to undo a completion left the row still
   * reading as satisfied and the second tap did nothing: the control latched on
   * and there was no way back. Withdrawing the entry by tombstone returns the
   * row to "not yet today", which is what the tap means, and the log keeps both
   * the completion and its withdrawal.
   */
  const undo = () => {
    if (!entry) return;
    play("back");
    onUndo(entry.id);
  };

  return (
    <Reorder.Item
      as="li"
      value={habit}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      /*
       * The entrance runs once, on mount, capped by `staggers.row` so a list of
       * forty habits still finishes arriving in 0.4s rather than eight seconds.
       * Reduced motion collapses the delay too — a staggered zero-duration
       * animation is still a staggered wait.
       */
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
      transition={
        reduce ? { duration: durations.none } : { ...springs.rise, delay: stagger("row", index) }
      }
      {...(reduce ? {} : { whileHover: { y: -2 } })}
      className={cn(
        "habit-row grain",
        swatchClass(habit.id, habit.colour),
        done && "is-done",
        dragging && "is-dragging",
      )}
    >
      {/*
        The card's own texture. Derived from the id when the habit has no
        preference, exactly as its colour is, so every habit has a surface and
        none of them look alike (design.md §2).
      */}
      <TextureCanvas
        className="habit-row-texture"
        textureIndex={textureIndex}
        ink={mixHex(swatch.bg, swatch.fg)}
        seed={textureSeed(habit.id)}
      />

      {/*
        The grip is the drag affordance AND the keyboard one. Arrow keys move the
        row a step at a time, which is the same operation the pointer performs,
        so there is no second, lesser path for anyone not using a mouse.
      */}
      <button
        type="button"
        aria-label={`Reorder ${habit.name}. Position ${index + 1} of ${total}. Use the arrow keys`}
        onPointerDown={(e) => {
          if (reduce) return;
          e.preventDefault();
          controls.start(e);
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          const delta = e.key === "ArrowUp" ? -1 : 1;
          if (index + delta < 0 || index + delta >= total) return;
          play("click");
          onNudge(delta);
        }}
        className="habit-row-grip grid size-6 shrink-0 place-items-center rounded-md"
      >
        <Doodle slug="move" size={14} />
      </button>

      {/*
        The body opens the habit. That is what makes skip, edit and delete two
        taps rather than one (ZF-2) without putting five controls on a row.
      */}
      <button
        type="button"
        onClick={() => {
          play("click");
          onOpen();
        }}
        aria-label={`Open ${habit.name}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-l-2xl text-left"
      >
        <span className="habit-row-tile grid size-11 shrink-0 place-items-center rounded-xl">
          <Doodle slug={habit.icon} size={24} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="swatch-ink block truncate text-sm font-medium">{habit.name}</span>
          <span className="swatch-ink/70 mt-0.5 block truncate text-xs opacity-70">
            {timer ? HHMMSS(elapsed) : stateLine(habit, payload, streak)}
          </span>
          {detail && (
            <span className="swatch-ink mt-0.5 block truncate text-[11px] opacity-55">
              {detail}
            </span>
          )}
          <span className="mt-1.5 flex gap-[2px]" aria-hidden>
            {strip.map((e, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-[1px]",
                  isSatisfied(habit, e?.payload ?? undefined) && (e || habit.type === "AVOIDANCE")
                    ? "habit-strip-on"
                    : "habit-strip-off",
                )}
              />
            ))}
          </span>
        </span>
      </button>

      <PrimaryAction
        habit={habit}
        payload={payload}
        done={done}
        running={Boolean(timer)}
        reduce={reduce}
        onFire={fire}
        onUndo={undo}
        onStartTimer={() => {
          play("click");
          onStartTimer();
        }}
        onStopTimer={() => {
          play("success");
          onStopTimer();
        }}
      />
    </Reorder.Item>
  );
}

/* ------------------------------------------------------------------ */
/* What "done" means, per archetype                                    */
/* ------------------------------------------------------------------ */

export function isSatisfied(habit: HabitDto, p: StoredPayload | undefined): boolean {
  if (!p) {
    // AVOIDANCE inverts the default: success is the resting state and only a
    // slip requires an action (PRD §5.1). No entry means it is holding.
    return habit.type === "AVOIDANCE";
  }
  switch (p.type) {
    case "completed":
    case "skipped":
    case "avoided":
      return true;
    case "lapsed":
      return false;
    case "quantity": {
      const target = habit.config.target;
      if (target === undefined) return p.value > 0;
      return habit.config.comparator === "AT_MOST" ? p.value <= target : p.value >= target;
    }
    case "duration": {
      const target = habit.config.target;
      if (target === undefined) return p.seconds > 0;
      const minutes = p.seconds / 60;
      return habit.config.comparator === "AT_MOST" ? minutes <= target : minutes >= target;
    }
    case "checklist":
      return p.done.length >= (habit.config.minRequired ?? Math.max(1, p.total));
    default:
      return false;
  }
}

/**
 * WHAT THE HABIT ASKS OF YOU, on the row, without opening anything.
 *
 * `stateLine` says how today is going. This says what "done" actually MEANS —
 * eight glasses, fifteen minutes, the steps by name. Those facts were only
 * legible after tapping into the habit, which turned the list into a set of
 * names whose definitions you had to already remember; "5 min meditation" and
 * "20 min meditation" were the same row twice. Putting the definition on the
 * surface is ZF-2: the answer belongs where the question is asked, not one
 * navigation away.
 *
 * `null` where there is nothing to say — a BINARY habit's name IS its
 * definition, and a line reading "done or not" is chrome.
 */
function detailLine(habit: HabitDto): string | null {
  const target = habit.config.target;
  // "at least" is the default and goes unsaid; "at most" changes the meaning.
  const bound = habit.config.comparator === "AT_MOST" ? "at most " : "";

  switch (habit.type) {
    case "QUANTITATIVE":
      return target === undefined ? null : `${bound}${target} ${habit.config.unit ?? "times"}`;
    case "DURATION":
      return target === undefined ? null : `${bound}${target} min`;
    case "CHECKLIST": {
      const labels = (habit.config.items ?? []).map((i) => i.label).filter(Boolean);
      return labels.length > 0 ? labels.join(" · ") : null;
    }
    default:
      return null;
  }
}

function stateLine(habit: HabitDto, p: StoredPayload | undefined, streak: number): string {
  const tail = streak > 0 ? ` · ${streak}-day streak` : "";
  const unit = habit.config.unit ?? "";
  const target = habit.config.target;

  if (habit.type === "AVOIDANCE") {
    return p?.type === "lapsed" ? `slipped today${tail}` : `holding${tail}`;
  }
  if (!p) {
    if (habit.type === "QUANTITATIVE" && target !== undefined)
      return `0 / ${target} ${unit}${tail}`;
    if (habit.type === "DURATION" && target !== undefined) return `0 / ${target} min${tail}`;
    if (habit.type === "CHECKLIST") return `0 / ${habit.config.items?.length ?? 0}${tail}`;
    return streak > 0 ? `${streak}-day streak` : "not yet today";
  }
  switch (p.type) {
    case "skipped":
      return `skipped${tail}`;
    case "quantity":
      return `${p.value}${target !== undefined ? ` / ${target}` : ""} ${p.unit}${tail}`;
    case "duration":
      return `${Math.round(p.seconds / 60)}${target !== undefined ? ` / ${target}` : ""} min${tail}`;
    case "checklist":
      return `${p.done.length} / ${p.total}${tail}`;
    default:
      return `done${tail}`;
  }
}

/* ------------------------------------------------------------------ */
/* The primary control                                                 */
/* ------------------------------------------------------------------ */

function PrimaryAction({
  habit,
  payload,
  done,
  running,
  reduce,
  onFire,
  onUndo,
  onStartTimer,
  onStopTimer,
}: {
  habit: HabitDto;
  payload: StoredPayload | undefined;
  done: boolean;
  running: boolean;
  reduce: boolean;
  onFire: (p: NewPayload) => void;
  onUndo: () => void;
  onStartTimer: () => void;
  onStopTimer: () => void;
}) {
  const common = {
    type: "button" as const,
    ...(reduce ? {} : { whileHover: { scale: pressScale.hoverSoft } }),
    whileTap: { scale: pressScale.tap },
    transition: springs.control,
  };

  const shell = (extra: string) =>
    cn("grid size-12 shrink-0 place-items-center rounded-full transition-token-colors", extra);

  const filled = "sunset-fill shadow-sm ring-1 ring-white/25 ring-inset";
  const satisfied = "habit-action-done";

  switch (habit.type) {
    case "DURATION":
      return (
        <motion.button
          {...common}
          aria-label={
            running ? `Stop the timer for ${habit.name}` : `Start a timer for ${habit.name}`
          }
          onClick={running ? onStopTimer : onStartTimer}
          className={shell(running ? "habit-action-running" : done ? satisfied : filled)}
        >
          <Doodle slug={running ? "pause" : "play"} size={20} />
        </motion.button>
      );

    case "QUANTITATIVE": {
      const current = payload?.type === "quantity" ? payload.value : 0;
      const unit = habit.config.unit ?? "";
      return (
        <motion.button
          {...common}
          // One tap adds one unit. Two taps add two. Nothing to type and nothing
          // to dismiss — never block on optional input (ZF-3).
          aria-label={`Add one ${unit || "unit"} to ${habit.name}. Currently ${current}`}
          onClick={() => onFire({ type: "quantity", value: current + 1, unit })}
          className={shell(done ? satisfied : filled)}
        >
          <span className="text-sm font-medium tabular-nums">+1</span>
        </motion.button>
      );
    }

    case "CHECKLIST": {
      const items = habit.config.items ?? [];
      const doneIds = payload?.type === "checklist" ? payload.done : [];
      const next = items.find((i) => !doneIds.includes(i.id));
      return (
        <motion.button
          {...common}
          aria-label={
            next ? `Tick ${next.label} on ${habit.name}` : `Clear ${habit.name}'s checklist`
          }
          onClick={() =>
            done
              ? onUndo()
              : onFire({
                  type: "checklist",
                  done: next ? [...doneIds, next.id] : [],
                  total: items.length,
                })
          }
          className={shell(done ? satisfied : filled)}
        >
          <span className="text-xs font-medium tabular-nums">
            {doneIds.length}/{items.length}
          </span>
        </motion.button>
      );
    }

    case "AVOIDANCE": {
      const slipped = payload?.type === "lapsed";
      return (
        <motion.button
          {...common}
          // The action records a SLIP. Requiring a daily tap to record NOT doing
          // something is friction with no informational value (PRD §5.1).
          aria-label={
            slipped ? `Undo today's slip on ${habit.name}` : `Record a slip on ${habit.name}`
          }
          onClick={() => onFire(slipped ? { type: "avoided" } : { type: "lapsed" })}
          className={shell(slipped ? "habit-action-slip" : "habit-action-hold")}
        >
          <span className="text-[11px] font-medium">{slipped ? "slip" : "hold"}</span>
        </motion.button>
      );
    }

    case "BINARY":
    default:
      return (
        <motion.button
          {...common}
          aria-label={done ? `Undo ${habit.name}` : `Complete ${habit.name}`}
          aria-pressed={done}
          onClick={() => (done ? onUndo() : onFire({ type: "completed" }))}
          className={shell(done ? satisfied : filled)}
        >
          <CheckIcon size={20} />
        </motion.button>
      );
  }
}
