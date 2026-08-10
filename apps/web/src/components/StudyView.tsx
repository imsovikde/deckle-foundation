"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { activityIntensityPercent, durations, pressScale, springs, stagger } from "@anneal/design";
import { MINUTES_PER_DAY, focusedMinutes, type StudySession } from "@anneal/domain";
import { ChromeControls, LogoCorner, SunsetAura } from "./Chrome";
import { BottomBar } from "./BottomBar";
import { useAppNav } from "./AppNav";
import { StudyKnob } from "./StudyKnob";
import { BoardSheet, ExamCountdownStrip, ExamSheet } from "./StudySyllabus";
import { Sheet } from "./Sheet";
import { HoldToDelete } from "./pickers";
import { Doodle } from "./primitives";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";
import { monthGrid, monthsOfYear, MONTH_LABELS, WEEKDAY_LABELS } from "@/lib/schedule";
import {
  formatClock,
  formatMinutes,
  minuteOfDay,
  snap,
  useStudy,
  type NodeInTree,
} from "@/lib/study-client";

/**
 * Study — the destination. `docs/P2.md` §5, `PRD` §7.7.1.
 *
 * THE KNOB IS THE SCREEN. Everything else is arranged around it, because the act
 * this surface exists for is "I just finished, record it" and that act happens
 * every single day. `P-4` is unforgiving here: if logging is not close to a
 * single gesture the log goes incomplete, and an incomplete log makes every
 * number derived from it a lie.
 *
 * So the default state is already the answer. The arc ends NOW and begins one
 * typical session earlier; the node is the last one logged. The commonest case
 * — "that was about the usual, just now" — is drag nothing, tap Log. One
 * interaction, against `ZF-1`'s budget of three.
 *
 * WHAT IS DELIBERATELY NOT HERE: the daily plan, the retention estimate, the
 * exam countdown, boards. Those are `P2-S-10`/`P2-S-44` and they need the
 * planner, which is not built. A screen that showed a placeholder plan would be
 * worse than one that honestly shows only what it can measure — the student
 * cannot tell a stubbed recommendation from a real one, and the first time they
 * find out, they stop trusting all of them.
 */

const RATINGS = [
  { value: 1 as const, label: "Again", hint: "gone" },
  { value: 2 as const, label: "Hard", hint: "shaky" },
  { value: 3 as const, label: "Good", hint: "solid" },
  { value: 4 as const, label: "Easy", hint: "effortless" },
];

const BREAK_STEPS = [5, 10, 15, 30];

type Mode = "dial" | "type" | "timer";

export function StudyView({ basePath = "/app" }: { basePath?: string }) {
  const study = useStudy();
  const { play } = useSound();
  const { destinations, streak, onStreak, calendar } = useAppNav({
    basePath,
    demo: basePath === "/demo",
  });

  const [mode, setMode] = useState<Mode>("dial");
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [arc, setArc] = useState<{ start: number; end: number } | null>(null);
  const [typed, setTyped] = useState("");
  /** The row that just appeared. Breaks and the rating live there (`P2-S-28`). */
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  /** The subject whose exams are open, or `null`. `P2-S-33`. */
  const [examSubject, setExamSubject] = useState<string | null>(null);

  const nodes = study.nodes;

  /*
   * The node defaults to the last one logged, then to the first that exists.
   * Re-derived rather than stored, so deleting the remembered node cannot leave
   * the screen pointing at something that is gone.
   */
  const activeNodeId = useMemo(() => {
    if (nodeId && nodes.some((n) => n.id === nodeId)) return nodeId;
    const last = study.sessions[0]?.subjectId;
    if (last && nodes.some((n) => n.id === last)) return last;
    return nodes[0]?.id ?? null;
  }, [nodeId, nodes, study.sessions]);

  const activeNode = activeNodeId ? study.nodeById(activeNodeId) : undefined;
  const activeSubject = activeNode ? study.subjectById(activeNode.subjectId) : undefined;

  /*
   * The default arc: ends now, begins one typical session earlier. Recomputed
   * only while untouched — once the student has dragged, their value stands.
   */
  const defaultArc = useMemo(() => {
    const end = snap(minuteOfDay());
    const start =
      (((end - study.typicalMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    return { start, end };
  }, [study.typicalMinutes]);

  const current = arc ?? defaultArc;

  const todayMinutes = study.focusedOn(study.today);
  const todaySessions = study.sessionsOn(study.today);

  const commit = (minutes?: number) => {
    if (!activeNodeId) return;
    const payload =
      minutes === undefined
        ? { start: current.start, end: current.end }
        : {
            start:
              (((snap(minuteOfDay()) - minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) %
              MINUTES_PER_DAY,
            end: snap(minuteOfDay()),
          };
    const event = study.log({
      nodeId: activeNodeId,
      attributedDay: study.today,
      payload: {
        type: "study",
        startMinute: payload.start,
        endMinute: payload.end,
        breakMinutes: 0,
      },
    });
    if (!event) return;
    play("commit");
    setJustSaved(event.id);
    setArc(null);
    setTyped("");
  };

  return (
    <main className="pad-bottom-bar relative min-h-dvh w-full pt-14">
      <SunsetAura />
      <LogoCorner />
      <ChromeControls onSearch={() => {}} streak={streak} onStreak={onStreak} />

      <header className="mx-auto w-full max-w-2xl px-5 text-center">
        <h1 className="font-serif text-3xl tracking-tight xl:text-4xl">
          {!study.ready
            ? "Study"
            : study.subjects.length === 0
              ? "Start studying"
              : todayMinutes > 0
                ? formatMinutes(todayMinutes)
                : "Study"}
        </h1>
        <p className="text-foreground-faint mt-8 text-center text-[11px] tracking-[0.18em] uppercase">
          Study
        </p>
        <p className="text-foreground-faint mt-1 text-center text-sm">
          {!study.ready
            ? " "
            : study.subjects.length === 0
              ? "nothing here yet"
              : /*
                 * FOCUSED, and it says so (`P2-S-28`, `P-5`). Three hours at a
                 * desk with a phone is not three hours of study, and a headline
                 * that claims it is has lied about the student's preparation.
                 */
                `${formatMinutes(todayMinutes)} focused today${
                  study.streak.current > 0 ? ` · ${study.streak.current}-day streak` : ""
                }`}
        </p>
      </header>

      {study.ready && study.subjects.length === 0 ? (
        <EmptyState
          onCreate={(name) => study.createSubject(name)}
          onBoard={() => setBoardOpen(true)}
        />
      ) : (
        <div className="mx-auto mt-6 w-full max-w-2xl px-5">
          {/* What the hours attach to. One tap opens the picker. */}
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                play("click");
                setPicking(true);
              }}
              className="border-border hover:border-border-strong flex min-h-11 min-w-0 items-center gap-2 rounded-full border px-4 text-sm"
            >
              <Doodle slug={activeSubject?.icon ?? "note"} size={16} />
              <span className="truncate">
                {activeSubject?.name ?? "Choose"}
                {activeNode && activeNode.name !== activeSubject?.name ? (
                  <span className="text-foreground-faint"> · {activeNode.name}</span>
                ) : null}
              </span>
            </button>
            {/*
             * `P2-S-33` is one tap from the logging surface, not buried in a
             * settings screen. Setting a date is the single act that turns this
             * from a log into a plan, and it has to be reachable at the moment
             * the student is thinking about the subject.
             */}
            <button
              type="button"
              onClick={() => {
                play("click");
                setExamSubject(activeNode?.subjectId ?? study.subjects[0]?.id ?? null);
              }}
              aria-label="Exam dates for this subject"
              className="border-border hover:border-border-strong flex size-11 shrink-0 items-center justify-center rounded-full border"
            >
              <Doodle slug="calendar" size={16} />
            </button>
          </div>

          <div className="mt-5">
            {mode === "dial" && (
              <StudyKnob
                start={current.start}
                end={current.end}
                onChange={setArc}
                disabled={!activeNodeId}
              />
            )}
            {mode === "type" && (
              <TypedEntry value={typed} onChange={setTyped} endMinute={snap(minuteOfDay())} />
            )}
            {mode === "timer" && (
              <TimerFace
                startedAt={study.timer?.startedAt ?? null}
                nodeName={activeNode?.name ?? ""}
              />
            )}
          </div>

          {/*
           * `P2-S-26`: the dial is never the only path. These three write the
           * same record — the typed and timed paths produce a start minute and
           * an end minute exactly as the dial does, so they cannot drift.
           */}
          <div
            role="radiogroup"
            aria-label="How to enter the time"
            className="mt-4 flex items-center justify-center gap-1"
          >
            {(
              [
                ["dial", "Dial", "clock"],
                ["type", "Type", "calculator"],
                ["timer", "Timer", "play"],
              ] as const
            ).map(([value, label, icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={mode === value}
                onClick={() => {
                  play("click");
                  setMode(value);
                }}
                className={cn(
                  "transition-token-colors inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs",
                  mode === value
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-foreground-faint hover:text-foreground",
                )}
              >
                <Doodle slug={icon} size={14} />
                {label}
              </button>
            ))}
          </div>

          <div className="mt-5 flex justify-center">
            {mode === "timer" ? (
              study.timer ? (
                <PrimaryButton
                  onClick={() => {
                    const e = study.stopTimer();
                    if (e) {
                      play("commit");
                      setJustSaved(e.id);
                    }
                  }}
                >
                  Stop and log
                </PrimaryButton>
              ) : (
                <PrimaryButton
                  disabled={!activeNodeId}
                  onClick={() => {
                    if (!activeNodeId) return;
                    play("click");
                    study.startTimer(activeNodeId);
                  }}
                >
                  Start
                </PrimaryButton>
              )
            ) : (
              <PrimaryButton
                disabled={
                  !activeNodeId || (mode === "type" && (!Number(typed) || Number(typed) <= 0))
                }
                onClick={() => commit(mode === "type" ? Number(typed) : undefined)}
              >
                Log
              </PrimaryButton>
            )}
          </div>

          {/* Today's sessions. The one just saved carries the extras. */}
          {todaySessions.length > 0 && (
            <section className="mt-8">
              <h2 className="text-foreground-faint mb-2 text-[10px] tracking-[0.18em] uppercase">
                Today
              </h2>
              <ul className="flex flex-col gap-2">
                <AnimatePresence initial={false}>
                  {todaySessions.map((session, i) => (
                    <SessionRow
                      key={session.id}
                      session={session}
                      index={i}
                      expanded={session.id === justSaved}
                      nodeName={study.nodeById(session.subjectId)?.name ?? "—"}
                      onExpand={() => setJustSaved((id) => (id === session.id ? null : session.id))}
                      onAmend={(patch) => {
                        const next = study.log({
                          nodeId: session.subjectId,
                          attributedDay: session.attributedDay,
                          payload: { ...session.payload, ...patch },
                          supersedesId: session.id,
                        });
                        if (next) setJustSaved(next.id);
                      }}
                      onWithdraw={() => {
                        study.withdraw(session.id);
                        setJustSaved(null);
                      }}
                    />
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          )}

          <ExamCountdownStrip study={study} onOpen={(id) => setExamSubject(id)} />

          <StudyCalendar activity={study.activity} today={study.today} />

          <History sessions={study.sessions} today={study.today} nodeName={study.nodeById} />
        </div>
      )}

      <NodeSheet
        open={picking}
        onClose={() => setPicking(false)}
        study={study}
        activeNodeId={activeNodeId}
        onBoard={() => {
          setPicking(false);
          setBoardOpen(true);
        }}
        onPick={(id) => {
          setNodeId(id);
          setPicking(false);
        }}
      />

      <BoardSheet
        open={boardOpen}
        onClose={() => setBoardOpen(false)}
        study={study}
        onSeeded={() => setNodeId(null)}
      />

      <ExamSheet
        open={examSubject !== null}
        onClose={() => setExamSubject(null)}
        study={study}
        subject={examSubject ? study.subjectById(examSubject) : undefined}
      />

      <BottomBar destinations={destinations} />
      {calendar}
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function PrimaryButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={onClick}
      whileTap={{ scale: pressScale.tapSoft }}
      {...(reduce ? {} : { whileHover: { scale: pressScale.hoverSoft } })}
      transition={springs.control}
      className="sunset-fill inline-flex min-h-11 items-center rounded-full px-6 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
    >
      {children}
    </motion.button>
  );
}

/** `P2-S-26`'s typed path. Minutes, because that is what a student says. */
function TypedEntry({
  value,
  onChange,
  endMinute,
}: {
  value: string;
  onChange: (v: string) => void;
  endMinute: number;
}) {
  const minutes = Number(value) || 0;
  return (
    <div className="mx-auto flex max-w-[280px] flex-col items-center gap-3 py-8">
      <label htmlFor="study-minutes" className="text-foreground-weak text-sm">
        How many minutes?
      </label>
      <input
        id="study-minutes"
        type="number"
        inputMode="numeric"
        min={1}
        max={1440}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="90"
        className="border-border bg-surface w-32 rounded-lg border px-3 py-2 text-center font-serif text-2xl tabular-nums"
      />
      <p className="text-foreground-faint text-xs tabular-nums">
        {minutes > 0
          ? `${formatClock(
              (((endMinute - minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY,
            )} – ${formatClock(endMinute)}`
          : "ending now"}
      </p>
    </div>
  );
}

/**
 * The running timer.
 *
 * The elapsed figure is recomputed from the STORED INSTANT on every tick rather
 * than incremented, so a backgrounded tab (where `setInterval` is throttled to
 * once a minute or stops entirely) shows the right number the moment it returns
 * instead of however many ticks it happened to receive.
 *
 * The clock is read inside the effect, never during render: a render that calls
 * `Date.now()` is not idempotent, and React may render twice.
 */
function TimerFace({ startedAt, nodeName }: { startedAt: number | null; nodeName: string }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (startedAt === null) return;
    const read = () => setElapsed(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    // The first read is on the next frame rather than in the effect body: a
    // synchronous setState there cascades a render, and this is a subscription
    // to an external clock, so it belongs in a callback either way. Resuming a
    // timer that has been running for an hour therefore corrects within ~16 ms.
    const frame = requestAnimationFrame(read);
    const id = setInterval(read, 1000);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(id);
    };
  }, [startedAt]);

  const seconds = startedAt === null ? 0 : elapsed;
  const hh = Math.floor(seconds / 3600);
  const mm = Math.floor((seconds % 3600) / 60);
  const ss = seconds % 60;

  return (
    <div className="flex flex-col items-center gap-2 py-10">
      <p className="font-serif text-4xl tabular-nums" aria-live="off">
        {hh > 0 ? `${hh}:` : ""}
        {String(mm).padStart(hh > 0 ? 2 : 1, "0")}:{String(ss).padStart(2, "0")}
      </p>
      <p className="text-foreground-faint text-xs">
        {startedAt === null ? "not running" : nodeName}
      </p>
    </div>
  );
}

/**
 * One logged session.
 *
 * Breaks and the rating live HERE, after the save, never before it (`P2-S-28`,
 * `P2-S-30`). That ordering is the whole point: neither can stand between the
 * student and a saved log, and a student who ignores both still has a complete,
 * honest record of the hours.
 */
function SessionRow({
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
  onAmend: (patch: Partial<StudySession["payload"]>) => void;
  onWithdraw: () => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const { play } = useSound();
  const focused = focusedMinutes(session.payload);
  const breaks = session.payload.breakMinutes;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, pointerEvents: "auto" }}
      /*
       * A ROW ON ITS WAY OUT MUST NOT TAKE A TAP.
       *
       * Amending a session appends a new event, so the standing session gets a
       * new id and this row's `key` changes — React mounts the replacement and
       * `AnimatePresence` keeps the old one mounted for the length of its exit.
       * For that half-second there are two rows in the DOM holding the SAME
       * session, and the stale one still closes over the pre-amendment payload.
       * A second tap landing on it appends a correction to an event that has
       * already been corrected, which forks the chain: both corrections then
       * stand, and the session is counted twice in every total derived from it.
       *
       * Observed, not theorised — logging then tapping `+15m` and `Good` in
       * quick succession produced a 1h session reported as 1h 45m.
       * `StudyRepository.log` refuses the fork as well; this is what stops it
       * from being reachable in the first place.
       */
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
          {formatClock(session.payload.startMinute)}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm">{nodeName}</span>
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
              <p className="text-foreground-faint mb-1.5 text-[10px] tracking-[0.18em] uppercase">
                Breaks {breaks > 0 ? `· ${formatMinutes(breaks)}` : ""}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BREAK_STEPS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      play("click");
                      onAmend({ breakMinutes: breaks + m });
                    }}
                    className="border-border hover:border-border-strong inline-flex min-h-11 items-center rounded-full border px-3 text-xs tabular-nums"
                  >
                    +{m}m
                  </button>
                ))}
                {breaks > 0 && (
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
              <p className="text-foreground-faint mb-1.5 text-[10px] tracking-[0.18em] uppercase">
                How well did it stick?
              </p>
              <div className="flex flex-wrap gap-1.5">
                {RATINGS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    aria-pressed={session.payload.rating === r.value}
                    onClick={() => {
                      play("grade");
                      onAmend({ rating: r.value });
                    }}
                    className={cn(
                      "transition-token-colors inline-flex min-h-11 items-center rounded-full border px-3 text-xs",
                      session.payload.rating === r.value
                        ? "border-foreground text-foreground"
                        : "border-border text-foreground-weak hover:border-border-strong",
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <p className="text-foreground-faint mt-1.5 text-[11px]">
                Optional — skipping is fine.
              </p>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-foreground-faint text-[11px] tabular-nums">
                {formatClock(session.payload.startMinute)} –{" "}
                {formatClock(session.payload.endMinute)}
              </span>
              {/*
               * Withdrawing appends a tombstone; the original event stays in the
               * log forever (`P2-S-32`). Hold-to-delete is this product's
               * confirmation, and it is not a dialog.
               */}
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

/**
 * The study calendar — its own grid, never merged with habits or cards
 * (`P2-S-36`). Same component language and the same intensity formula; the only
 * thing that differs is the metric driving it, which here is focused minutes.
 */
function StudyCalendar({ activity, today }: { activity: Record<string, number>; today: string }) {
  const [scope, setScope] = useState<"month" | "year">("month");
  const [openDay, setOpenDay] = useState<string | null>(null);
  const { play } = useSound();
  const [y, m] = today.split("-").map(Number) as [number, number];
  const max = Math.max(60, ...Object.values(activity));
  const active = Object.values(activity).filter((n) => n > 0).length;

  /*
   * A day cell is 37 x 37 at 320 px, not the 44 x 44 the rest of the product
   * holds to, and that is geometry rather than a lapse: seven columns inside a
   * 280 px content width leaves 36.6 px each before any gap. A month grid cannot
   * be seven 44 px columns on a 320 px phone.
   *
   * It clears WCAG 2.2 AA (2.5.8 asks 24 x 24) with room to spare; 44 x 44 is
   * 2.5.5, AAA, and 2.5.8's own exception covers a layout this dense. Every cell
   * carries its date and total as an `aria-label`, so the information is
   * reachable without hitting the square at all.
   */
  const cell = (iso: string | null, i: number) => {
    const n = iso ? (activity[iso] ?? 0) : 0;
    return (
      <button
        key={i}
        type="button"
        disabled={iso === null}
        aria-label={iso ? `${iso}, ${formatMinutes(n)}` : undefined}
        onClick={() => {
          if (!iso) return;
          play("click");
          setOpenDay((d) => (d === iso ? null : iso));
        }}
        className={cn(
          "aspect-square rounded-[3px]",
          iso === null ? "day-cell-empty" : `day-cell-${activityIntensityPercent(n, max)}`,
          iso === today && "day-cell-today",
          openDay === iso && "ring-foreground ring-2",
        )}
      />
    );
  };

  return (
    <section className="mt-8">
      <div className="mb-2 flex items-baseline gap-2">
        <h2 className="text-foreground-faint text-[10px] tracking-[0.18em] uppercase">
          {scope === "month" ? MONTH_LABELS[m - 1] : y}
        </h2>
        <span className="text-foreground-faint ml-auto text-[11px]">{active} active days</span>
        <button
          type="button"
          onClick={() => {
            play("click");
            setScope((s) => (s === "month" ? "year" : "month"));
          }}
          className="text-foreground-weak hover:text-foreground min-h-11 text-xs"
        >
          {scope === "month" ? "whole year" : "this month"}
        </button>
      </div>

      {scope === "month" ? (
        <>
          <div className="text-foreground-faint mb-1 grid grid-cols-7 text-center text-[10px]">
            {WEEKDAY_LABELS.map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">{monthGrid(y, m).flat().map(cell)}</div>
        </>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {monthsOfYear(y).map((mo) => (
            <div key={mo.month}>
              <p className="text-foreground-weak mb-1 text-[10px]">{mo.label}</p>
              <div className="grid grid-cols-7 gap-[2px]">
                {monthGrid(mo.year, mo.month).flat().map(cell)}
              </div>
            </div>
          ))}
        </div>
      )}

      {/*
       * `P2-S-39`: the day's detail opens IN PLACE, on this page, not through a
       * route change. Losing your position in the grid to read one day is how a
       * history stops being browsed.
       */}
      {openDay && <DayDetail day={openDay} minutes={activity[openDay] ?? 0} />}
    </section>
  );
}

function DayDetail({ day, minutes }: { day: string; minutes: number }) {
  const study = useStudy();
  const reduce = useReducedMotion() ?? false;
  const sessions = study.sessionsOn(day);

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? { duration: durations.none } : springs.pop}
      className="border-border bg-surface/60 mt-3 rounded-xl border p-3"
    >
      <p className="text-sm">
        <span className="tabular-nums">{day}</span>
        <span className="text-foreground-faint"> · {formatMinutes(minutes)} focused</span>
      </p>
      {sessions.length === 0 ? (
        <p className="text-foreground-faint mt-1 text-xs">Nothing logged.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center gap-2 text-xs">
              <span className="text-foreground-faint tabular-nums">
                {formatClock(s.payload.startMinute)}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {study.nodeById(s.subjectId)?.name ?? "—"}
              </span>
              <span className="tabular-nums">{formatMinutes(focusedMinutes(s.payload))}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  );
}

function History({
  sessions,
  today,
  nodeName,
}: {
  sessions: readonly StudySession[];
  today: string;
  nodeName: (id: string) => { name: string } | undefined;
}) {
  const earlier = sessions.filter((s) => s.attributedDay !== today).slice(0, 30);
  if (earlier.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-foreground-faint mb-2 text-[10px] tracking-[0.18em] uppercase">
        Earlier
      </h2>
      <ul className="flex flex-col gap-1.5">
        {earlier.map((s) => (
          <li
            key={s.id}
            className="border-border flex items-center gap-3 rounded-lg border px-3 py-2 text-sm"
          >
            <span className="text-foreground-faint shrink-0 text-xs tabular-nums">
              {s.attributedDay.slice(5)}
            </span>
            <span className="min-w-0 flex-1 truncate">{nodeName(s.subjectId)?.name ?? "—"}</span>
            <span className="shrink-0 tabular-nums">
              {formatMinutes(focusedMinutes(s.payload))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** `P2-S-08` — a subject and its first loggable node, from one field. */
function EmptyState({
  onCreate,
  onBoard,
}: {
  onCreate: (name: string) => void;
  onBoard: () => void;
}) {
  const [name, setName] = useState("");
  const { play } = useSound();
  return (
    <div className="mx-auto mt-10 w-full max-w-sm px-5 text-center">
      <p className="text-foreground-weak text-sm">
        Name a subject. Chapters can come later, or never.
      </p>
      <form
        className="mt-4 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = name.trim();
          if (!trimmed) return;
          play("commit");
          onCreate(trimmed);
          setName("");
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Physics"
          aria-label="Subject name"
          className="border-border bg-surface min-h-11 flex-1 rounded-lg border px-3 text-sm"
        />
        <button
          type="submit"
          className="sunset-fill inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset"
        >
          Add
        </button>
      </form>
      {/*
       * The board route is offered SECOND and never in the way (`P2-S-01`).
       * Typing one subject and starting must stay the shortest path; a preset is
       * a convenience for the student who wants their whole syllabus at once,
       * not a step everybody has to walk through first.
       */}
      <button
        type="button"
        onClick={() => {
          play("click");
          onBoard();
        }}
        className="text-foreground-faint hover:text-foreground mt-4 min-h-11 text-xs"
      >
        or start from a board
      </button>
    </div>
  );
}

/**
 * The picker. Subjects, with their node tree indented by depth (`P2-S-06`).
 *
 * Adding a subject and adding a chapter are both one field and one tap, in the
 * sheet, without leaving it — the structure is the thing most likely to be
 * extended mid-session, and sending someone to a settings screen to do it is
 * how a half-built syllabus stays half-built.
 */
function NodeSheet({
  open,
  onClose,
  study,
  activeNodeId,
  onPick,
  onBoard,
}: {
  open: boolean;
  onClose: () => void;
  study: ReturnType<typeof useStudy>;
  activeNodeId: string | null;
  onPick: (id: string) => void;
  onBoard: () => void;
}) {
  const { play } = useSound();
  const [adding, setAdding] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [newSubject, setNewSubject] = useState("");
  /** Which subject is open for editing. Picking stays one tap when it is not. */
  const [editing, setEditing] = useState<string | null>(null);
  /** Collapsed by default: a seeded board is two hundred rows (`P2-S-05`). */
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Sheet open={open} onClose={onClose} title="What did you study?">
      {study.subjects.map((subject) => {
        const tree = study.treeFor(subject.id);
        const isOpen = expanded.has(subject.id) || study.subjects.length === 1;
        const editable = editing === subject.id;
        return (
          <section key={subject.id} className="border-border/70 border-b py-2 last:border-b-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  play("click");
                  toggle(subject.id);
                }}
                aria-expanded={isOpen}
                className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left"
              >
                <Doodle slug={subject.icon} size={15} />
                <span className="truncate text-sm">{subject.name}</span>
                <span className="text-foreground-faint shrink-0 text-[11px] tabular-nums">
                  {tree.filter((n) => n.planningUnit).length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  play("click");
                  setEditing(editable ? null : subject.id);
                  setExpanded((prev) => new Set(prev).add(subject.id));
                }}
                aria-pressed={editable}
                aria-label={`Edit ${subject.name}`}
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-full",
                  editable ? "text-foreground" : "text-foreground-faint hover:text-foreground",
                )}
              >
                <Doodle slug="pencil" size={14} />
              </button>
            </div>

            {/*
             * `grid-template-rows: 0fr -> 1fr`, never `height: auto` — Motion
             * measures `auto` once and the value goes stale the moment a chapter
             * is added or removed, which with a two-hundred-row board is the
             * difference between a list and a clipped list.
             */}
            <DisclosureRows open={isOpen}>
              <ul className="flex flex-col">
                {tree.map((node: NodeInTree) => (
                  <li key={node.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        play("click");
                        onPick(node.id);
                      }}
                      aria-current={node.id === activeNodeId ? "true" : undefined}
                      className={cn(
                        "flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-sm",
                        node.id === activeNodeId
                          ? "bg-surface-raised text-foreground"
                          : "text-foreground-weak hover:text-foreground",
                        node.depth === 1 && "pl-6",
                        node.depth === 2 && "pl-10",
                        node.depth >= 3 && "pl-14",
                      )}
                    >
                      <span className="truncate">{node.name}</span>
                      {!node.planningUnit && (
                        <span className="text-foreground-faint shrink-0 text-[10px]">
                          {node.kind}
                        </span>
                      )}
                    </button>
                    {editable && (
                      <>
                        {/*
                         * `P2-S-07` — the planning unit is a FLAG, movable at any
                         * time. Moving it rewrites nothing: sessions attach to
                         * node ids and every figure is derived on read, so the
                         * same history simply re-aggregates at the new level.
                         */}
                        <button
                          type="button"
                          onClick={() => {
                            play("click");
                            study.updateNode(node.id, { planningUnit: !node.planningUnit });
                          }}
                          aria-pressed={node.planningUnit}
                          aria-label={`Plan against ${node.name}`}
                          className={cn(
                            "flex size-11 shrink-0 items-center justify-center rounded-full",
                            node.planningUnit ? "text-foreground" : "text-foreground-faint",
                          )}
                        >
                          <Doodle slug={node.planningUnit ? "tick" : "square"} size={13} />
                        </button>
                        <HoldToDelete
                          onDelete={() => study.archiveNode(node.id)}
                          label={`Remove ${node.name}`}
                          hint=""
                          size={24}
                        />
                      </>
                    )}
                  </li>
                ))}
              </ul>

              {adding === subject.id ? (
                <form
                  className="mt-1 flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = draft.trim();
                    if (!trimmed) return;
                    play("commit");
                    study.createNode({ subjectId: subject.id, name: trimmed, kind: "chapter" });
                    setDraft("");
                  }}
                >
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Chapter name"
                    aria-label={`New chapter in ${subject.name}`}
                    className="border-border bg-background min-h-11 flex-1 rounded-lg border px-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setAdding(null);
                      setDraft("");
                    }}
                    className="text-foreground-faint hover:text-foreground min-h-11 px-2 text-xs"
                  >
                    done
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      play("click");
                      setAdding(subject.id);
                    }}
                    className="text-foreground-faint hover:text-foreground min-h-11 px-2 text-xs"
                  >
                    + chapter
                  </button>
                  {editable && (
                    <span className="ml-auto flex items-center gap-1 pr-1">
                      <span className="text-foreground-faint text-[11px]">remove subject</span>
                      <HoldToDelete
                        onDelete={() => {
                          study.archiveSubject(subject.id);
                          setEditing(null);
                        }}
                        label={`Remove ${subject.name}`}
                        hint=""
                        size={24}
                      />
                    </span>
                  )}
                </div>
              )}
            </DisclosureRows>
          </section>
        );
      })}

      <form
        className="border-border/70 mt-3 flex items-center gap-2 border-t pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = newSubject.trim();
          if (!trimmed) return;
          play("commit");
          study.createSubject(trimmed);
          setNewSubject("");
        }}
      >
        <input
          value={newSubject}
          onChange={(e) => setNewSubject(e.target.value)}
          placeholder="New subject"
          aria-label="New subject"
          className="border-border bg-background min-h-11 flex-1 rounded-lg border px-2 text-sm"
        />
        <button
          type="submit"
          className="border-border hover:border-border-strong inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 text-xs"
        >
          Add
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          play("click");
          onBoard();
        }}
        className="text-foreground-faint hover:text-foreground mt-1 min-h-11 w-full text-left text-xs"
      >
        or add a whole board
      </button>
    </Sheet>
  );
}

/** `grid-template-rows` disclosure. Never `height: auto` — see the note above. */
function DisclosureRows({ open, children }: { open: boolean; children: React.ReactNode }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.div
      initial={false}
      animate={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      transition={reduce ? { duration: durations.none } : springs.panel}
      className="grid overflow-hidden"
    >
      <div className="min-h-0">{children}</div>
    </motion.div>
  );
}
