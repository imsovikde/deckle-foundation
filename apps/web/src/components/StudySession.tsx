"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { durations, springs, stagger } from "@anneal/design";
import {
  MINUTES_PER_DAY,
  STUDY_TECHNIQUES,
  focusedMinutes,
  type StudySession,
  type StudyTechnique,
} from "@anneal/domain";
import { HoldToDelete } from "./pickers";
import { Doodle } from "./primitives";
import { Sheet, SheetLabel } from "./Sheet";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";
import { formatClock, formatMinutes, minuteOfDay, snap, type StudyApi } from "@/lib/study-client";

/**
 * The record — `P2-S-28` … `P2-S-32`, `P2-S-39` … `P2-S-40`, `P2-S-51`,
 * `P2-S-52`.
 *
 * ONE ROW COMPONENT, TWO PLACES. The row that appears the moment a session is
 * saved and the rows inside a past day's detail are the SAME component with the
 * same editor. That is not tidiness: `P2-S-40` says a past day must be
 * correctable, and the fastest way for that promise to rot is for the two
 * surfaces to be separate code where one gains a field the other never does.
 *
 * EVERY EDIT IS AN APPEND (`P2-S-32`). `onAmend` writes a NEW event carrying
 * `supersedesId`; nothing here mutates anything. Withdrawal appends a tombstone.
 * The exiting row sets `pointerEvents: none`, because an amendment changes the
 * standing event's id and therefore this row's React key — for the length of the
 * exit there are two rows holding the same session, and a tap landing on the
 * stale one forks the correction chain and counts the session twice, forever.
 * Observed, not theorised. `StudyRepository` refuses the fork as well; this is
 * what stops it being reachable.
 */

const RATINGS = [
  { value: 1 as const, label: "Again" },
  { value: 2 as const, label: "Hard" },
  { value: 3 as const, label: "Good" },
  { value: 4 as const, label: "Easy" },
];

const BREAK_STEPS = [5, 10, 15, 30];

/** `P2-S-20` — the two high-utility techniques first, rereading last. */
const TECHNIQUE_LABELS: Record<StudyTechnique, string> = {
  recall: "Self-testing",
  practice: "Problems",
  notes: "Notes",
  reading: "Reading",
  lecture: "Lecture",
};

const FOCUS_VALUES = [1, 2, 3, 4, 5] as const;

type Patch = Partial<StudySession["payload"]>;

export function SessionRow({
  session,
  index,
  expanded,
  nodeName,
  onExpand,
  onAmend,
  onWithdraw,
}: {
  session: StudySession;
  index: number;
  expanded: boolean;
  nodeName: string;
  onExpand: () => void;
  onAmend: (patch: Patch) => void;
  onWithdraw: () => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const { play } = useSound();
  const p = session.payload;
  const focused = focusedMinutes(p);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, pointerEvents: "auto" }}
      exit={{ opacity: 0, y: -4, pointerEvents: "none" }}
      transition={
        reduce ? { duration: durations.none } : { ...springs.rise, delay: stagger("row", index) }
      }
      className="border-border bg-surface/60 rounded-xl border"
    >
      <button
        type="button"
        onClick={() => {
          play("click");
          onExpand();
        }}
        aria-expanded={expanded}
        className="flex min-h-11 w-full items-center gap-3 px-3 py-2.5 text-left"
      >
        <span className="text-foreground-faint shrink-0 text-xs tabular-nums">
          {formatClock(p.startMinute)}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm">
          {nodeName}
          {p.technique && (
            <span className="text-foreground-faint"> · {TECHNIQUE_LABELS[p.technique]}</span>
          )}
        </span>
        <span className="shrink-0 text-sm tabular-nums">{formatMinutes(focused)}</span>
      </button>

      {/*
       * `grid-template-rows: 0fr -> 1fr`, never `height: auto`. Motion measures
       * `auto` once and the value goes stale the moment the content changes,
       * which is exactly how the habit form's revealed section ended up
       * overlapping the controls below it.
       */}
      <motion.div
        initial={false}
        animate={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
        transition={reduce ? { duration: durations.none } : springs.panel}
        className="grid overflow-hidden"
      >
        <div className="min-h-0">
          <div className="border-border/70 flex flex-col gap-3 border-t px-3 py-3">
            <div>
              <SheetLabel>
                Breaks {p.breakMinutes > 0 ? `· ${formatMinutes(p.breakMinutes)}` : ""}
              </SheetLabel>
              <div className="flex flex-wrap gap-1.5">
                {BREAK_STEPS.map((m) => (
                  <Chip
                    key={m}
                    onClick={() => onAmend({ breakMinutes: p.breakMinutes + m })}
                    sound="click"
                  >
                    +{m}m
                  </Chip>
                ))}
                {p.breakMinutes > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      play("back");
                      onAmend({ breakMinutes: 0 });
                    }}
                    className="text-foreground-faint hover:text-foreground inline-flex min-h-11 items-center px-2 text-xs"
                  >
                    clear
                  </button>
                )}
              </div>
            </div>

            <div>
              <SheetLabel>How well did it stick?</SheetLabel>
              <div className="flex flex-wrap gap-1.5">
                {RATINGS.map((r) => (
                  <Chip
                    key={r.value}
                    pressed={p.rating === r.value}
                    onClick={() => onAmend({ rating: r.value })}
                    sound="grade"
                  >
                    {r.label}
                  </Chip>
                ))}
              </div>
            </div>

            {/*
             * `P2-S-31` — everything below is optional and offered AFTER the
             * save. `P2-S-54` fixes the minimum record at a node and a duration;
             * a student who ignores all of this still has a complete, honest
             * log of the hours, which is the point.
             */}
            <div>
              <SheetLabel>What were you doing?</SheetLabel>
              <div className="flex flex-wrap gap-1.5">
                {STUDY_TECHNIQUES.map((t) => (
                  <Chip
                    key={t}
                    pressed={p.technique === t}
                    onClick={() => onAmend({ technique: t })}
                    sound="click"
                  >
                    {TECHNIQUE_LABELS[t]}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-4">
              <div>
                <SheetLabel>Focus</SheetLabel>
                <div className="flex items-center gap-0.5">
                  {FOCUS_VALUES.map((f) => (
                    <button
                      key={f}
                      type="button"
                      aria-label={`Focus ${f} of 5`}
                      aria-pressed={p.focus === f}
                      onClick={() => {
                        play("click");
                        onAmend({ focus: f });
                      }}
                      className="flex size-11 items-center justify-center"
                    >
                      <Doodle
                        slug={p.focus !== undefined && f <= p.focus ? "tick-2" : "square"}
                        size={13}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <label className="text-foreground-faint flex items-center gap-1.5 text-[11px]">
                pulled away
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={p.distractions ?? ""}
                  placeholder="0"
                  aria-label="How many times you were pulled away"
                  onChange={(e) =>
                    onAmend({
                      distractions: e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="border-border bg-background min-h-11 w-16 rounded-lg border px-2 text-sm tabular-nums"
                />
              </label>
            </div>

            <label className="text-foreground-faint flex flex-col gap-1 text-[11px]">
              Where, and anything worth remembering
              <input
                value={p.location ?? ""}
                placeholder="library"
                aria-label="Where you studied"
                onChange={(e) => onAmend({ location: e.target.value })}
                className="border-border bg-background min-h-11 rounded-lg border px-2 text-sm"
              />
              <input
                value={p.note ?? ""}
                placeholder="stuck on the second worked example"
                aria-label="A note about this session"
                onChange={(e) => onAmend({ note: e.target.value })}
                className="border-border bg-background min-h-11 rounded-lg border px-2 text-sm"
              />
            </label>

            <div className="flex items-center justify-between">
              <span className="text-foreground-faint text-[11px] tabular-nums">
                {formatClock(p.startMinute)} – {formatClock(p.endMinute)}
              </span>
              <HoldToDelete
                onDelete={onWithdraw}
                label="Withdraw this session"
                hint="hold"
                size={26}
              />
            </div>
          </div>
        </div>
      </motion.div>
    </motion.li>
  );
}

function Chip({
  children,
  pressed,
  onClick,
  sound,
}: {
  children: React.ReactNode;
  pressed?: boolean;
  onClick: () => void;
  sound: "click" | "grade";
}) {
  const { play } = useSound();
  return (
    <button
      type="button"
      {...(pressed !== undefined ? { "aria-pressed": pressed } : {})}
      onClick={() => {
        play(sound);
        onClick();
      }}
      className={cn(
        "transition-token-colors inline-flex min-h-11 items-center rounded-full border px-3 text-xs",
        pressed
          ? "border-foreground text-foreground"
          : "border-border text-foreground-weak hover:border-border-strong",
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* The day's detail — P2-S-39, P2-S-40                                 */
/* ------------------------------------------------------------------ */

/**
 * One day, fully browsable and fully correctable, IN PLACE.
 *
 * `P2-S-40` exists because forgetting to log on the day is the single most
 * common failure. If it cannot be fixed afterwards the record decays into
 * uselessness, and every number derived from it becomes a polite fiction. So
 * this view can do three things a read-only history cannot: amend a session,
 * withdraw one, and ADD one that was never logged — all through the same
 * append-only path (`P2-S-32`), never by editing a stored row.
 */
export function DayDetail({ study, day }: { study: StudyApi; day: string }) {
  const reduce = useReducedMotion() ?? false;
  const { play } = useSound();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const sessions = study.sessionsOn(day);
  const tests = study.tests.filter((t) => t.attributedDay === day);
  const minutes = study.focusedOn(day);

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? { duration: durations.none } : springs.pop}
      className="border-border bg-surface/60 mt-3 rounded-xl border p-3"
    >
      <p className="mb-2 text-sm">
        <span className="tabular-nums">{day}</span>
        <span className="text-foreground-faint"> · {formatMinutes(minutes)} focused</span>
        {day !== study.today && <span className="text-foreground-faint"> · past day</span>}
      </p>

      {sessions.length === 0 && tests.length === 0 ? (
        <p className="text-foreground-faint text-xs">Nothing logged.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {sessions.map((s, i) => (
            <SessionRow
              key={s.id}
              session={s}
              index={i}
              expanded={expanded === s.id}
              nodeName={study.nodeById(s.subjectId)?.name ?? "—"}
              onExpand={() => setExpanded((id) => (id === s.id ? null : s.id))}
              onAmend={(patch) => {
                const next = study.log({
                  nodeId: s.subjectId,
                  attributedDay: s.attributedDay,
                  payload: { ...s.payload, ...patch },
                  supersedesId: s.id,
                });
                if (next) setExpanded(next.id);
              }}
              onWithdraw={() => {
                study.withdraw(s.id);
                setExpanded(null);
              }}
            />
          ))}
          {tests.map((t) => (
            <li
              key={t.id}
              className="border-border flex items-center gap-2 rounded-xl border px-3 py-2"
            >
              <Doodle slug="checklist" size={14} />
              <span className="min-w-0 flex-1 truncate text-sm">{t.payload.name}</span>
              <span className="shrink-0 text-sm tabular-nums">
                {t.payload.score}/{t.payload.maxScore}
              </span>
              <HoldToDelete
                onDelete={() => study.withdraw(t.id)}
                label={`Withdraw ${t.payload.name}`}
                hint=""
                size={24}
              />
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <PastDayLogger study={study} day={day} onDone={() => setAdding(false)} />
      ) : (
        <button
          type="button"
          onClick={() => {
            play("click");
            setAdding(true);
          }}
          className="text-foreground-faint hover:text-foreground mt-2 min-h-11 text-xs"
        >
          + log a session on this day
        </button>
      )}
    </motion.div>
  );
}

/**
 * Log a session onto a past day (`P2-S-40`).
 *
 * Duration and node, and nothing else required — the same minimum record the
 * dial writes (`P2-S-54`). The clock time is derived from the duration ending at
 * the student's usual finishing hour rather than asked for: someone
 * reconstructing Tuesday remembers "about two hours of chemistry", not that it
 * ran from 19:05 to 21:10, and asking for a precision they do not have produces
 * either a blocked log or an invented one.
 */
function PastDayLogger({
  study,
  day,
  onDone,
}: {
  study: StudyApi;
  day: string;
  onDone: () => void;
}) {
  const { play } = useSound();
  const [nodeId, setNodeId] = useState(
    () => study.sessions[0]?.subjectId ?? study.nodes.find((n) => n.planningUnit)?.id ?? "",
  );
  const [minutes, setMinutes] = useState(String(study.typicalMinutes));
  const [picking, setPicking] = useState(false);

  const node = study.nodeById(nodeId);
  const value = Number(minutes);
  const valid = node !== undefined && value > 0;

  return (
    <>
      <form
        className="border-border/70 mt-2 flex flex-wrap items-center gap-2 border-t pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          const end = snap(minuteOfDay());
          play("commit");
          study.log({
            nodeId,
            attributedDay: day,
            payload: {
              type: "study",
              startMinute: (((end - value) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY,
              endMinute: end,
              breakMinutes: 0,
            },
          });
          onDone();
        }}
      >
        <button
          type="button"
          onClick={() => {
            play("click");
            setPicking(true);
          }}
          className="border-border hover:border-border-strong flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border px-2 text-left text-sm"
        >
          <span className="truncate">{node?.name ?? "Choose a chapter"}</span>
        </button>
        <label className="text-foreground-faint flex shrink-0 items-center gap-1.5 text-[11px]">
          <input
            type="number"
            min={1}
            max={MINUTES_PER_DAY}
            inputMode="numeric"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            aria-label="How many minutes"
            className="border-border bg-background min-h-11 w-16 rounded-lg border px-2 text-sm tabular-nums"
          />
          min
        </label>
        <button
          type="submit"
          disabled={!valid}
          className="sunset-fill inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
        >
          Log
        </button>
        <button
          type="button"
          onClick={() => {
            play("back");
            onDone();
          }}
          className="text-foreground-faint hover:text-foreground min-h-11 shrink-0 px-2 text-xs"
        >
          cancel
        </button>
      </form>

      <NodePicker
        open={picking}
        onClose={() => setPicking(false)}
        study={study}
        onPick={(id) => {
          setNodeId(id);
          setPicking(false);
        }}
      />
    </>
  );
}

/** A read-only node picker. The editing one lives on the Study screen. */
export function NodePicker({
  open,
  onClose,
  study,
  onPick,
  title = "Which chapter?",
}: {
  open: boolean;
  onClose: () => void;
  study: StudyApi;
  onPick: (id: string) => void;
  title?: string;
}) {
  const { play } = useSound();
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {study.subjects.map((subject) => (
        <section key={subject.id} className="mb-3">
          <SheetLabel>{subject.name}</SheetLabel>
          <ul className="flex flex-col">
            {study
              .treeFor(subject.id)
              .filter((n) => n.planningUnit)
              .map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      play("click");
                      onPick(n.id);
                    }}
                    className={cn(
                      "text-foreground-weak hover:text-foreground flex min-h-11 w-full items-center rounded-lg px-2 text-left text-sm",
                      n.depth === 1 && "pl-6",
                      n.depth >= 2 && "pl-10",
                    )}
                  >
                    <span className="truncate">{n.name}</span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}
