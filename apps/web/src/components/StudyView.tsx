"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { durations, pressScale, springs } from "@anneal/design";
import { MINUTES_PER_DAY, focusedMinutes, type StudySession } from "@anneal/domain";
import { ChromeControls, LogoCorner, SunsetAura } from "./Chrome";
import { BottomBar } from "./BottomBar";
import { useAppNav } from "./AppNav";
import { ActivityCalendar } from "./ActivityCalendar";
import { StudyKnob } from "./StudyKnob";
import { BoardSheet, ExamCountdownStrip, ExamSheet } from "./StudySyllabus";
import { DayDetail, SessionRow } from "./StudySession";
import { EvidenceSheet, SplitPanel } from "./StudyEvidence";
import { SyllabusSheet } from "./StudyCrud";
import { HoursSheet, TodayPlan } from "./StudyPlan";
import { StudyCharts } from "./StudyCharts";
import { Sheet } from "./Sheet";
import { HoldToDelete } from "./pickers";
import { Doodle } from "./primitives";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";
import {
  formatClock,
  formatMinutes,
  minuteOfDay,
  snap,
  useStudy,
  type NodeInTree,
  type StudyApi,
} from "@/lib/study-client";
import { useStudyPlan } from "@/lib/plan-client";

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
 * WHAT THE RECORD LAYER ADDS AROUND IT (S8b): the exam countdown as a plain
 * readout, a calendar that reaches every past day and lets it be corrected
 * (`P2-S-40`), the arc split across several chapters (`P2-S-29`), the full
 * optional field set offered after the save (`P2-S-31`), and practice tests and
 * mistakes as their own evidence types (`P2-S-51`, `P2-S-52`).
 */

type Mode = "dial" | "type" | "timer";

export function StudyView({ basePath = "/app" }: { basePath?: string }) {
  const planApi = useStudyPlan(basePath === "/demo");
  const study = planApi.study;
  const { play } = useSound();
  const { destinations, streak, onStreak, onSearch, calendar, search } = useAppNav({
    basePath,
    demo: basePath === "/demo",
    module: "study",
  });

  const [mode, setMode] = useState<Mode>("dial");
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [arc, setArc] = useState<{ start: number; end: number } | null>(null);
  const [typed, setTyped] = useState("");
  /** The row that just appeared. Breaks and the rating live there (`P2-S-28`). */
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  /** `P2-S-29`. Off by default — one session, one chapter is the normal case. */
  const [splitting, setSplitting] = useState(false);
  const [evidenceSubject, setEvidenceSubject] = useState<string | null>(null);
  const [syllabusOpen, setSyllabusOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [chartsOpen, setChartsOpen] = useState(false);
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
      <ChromeControls onSearch={onSearch} streak={streak} onStreak={onStreak} />

      {/*
       * ONE READOUT, NOT THREE STACKED LABELS.
       *
       * This printed the figure, then the word "Study" in caps EIGHT REM below
       * it, then the same figure again in prose — three lines saying one thing,
       * and between them they pushed the first control below the fold on a
       * phone. The label leads quietly, the number is the headline, the sentence
       * under it is the context, and the plan starts immediately after.
       */}
      <header className="mx-auto w-full max-w-2xl px-5 text-center">
        <p className="text-foreground-faint text-[11px] tracking-[0.18em] uppercase">Study</p>
        <h1 className="mt-1 font-serif text-4xl tracking-tight tabular-nums xl:text-5xl">
          {!study.ready
            ? "—"
            : study.subjects.length === 0
              ? "Start studying"
              : formatMinutes(todayMinutes)}
        </h1>
        <p className="text-foreground-faint mt-1 text-sm">
          {!study.ready
            ? " "
            : study.subjects.length === 0
              ? "nothing here yet"
              : /*
                 * FOCUSED, and it says so (`P2-S-28`, `P-5`). Three hours at a
                 * desk with a phone is not three hours of study, and a headline
                 * that claims it is has lied about the student's preparation.
                 */
                `focused today${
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
          {/*
           * `P2-S-18` — the destination OPENS ON TODAY'S PLAN. It sits above the
           * dial because "what should I study" is the question the student
           * arrives with; the dial answers "record what I just did", which comes
           * after. Neither is enforced: the dial logs anything, plan or not.
           */}
          <TodayPlan
            api={planApi}
            onStudy={(id) => {
              setNodeId(id);
              setMode("dial");
            }}
            onHours={() => setHoursOpen(true)}
          />

          {/*
           * THE ACT, IN ONE CARD. The chip, the dial and the primary button are
           * one bordered surface, so the thing done every day reads as a single
           * control instead of three loose rows drifting down the page.
           */}
          <div className="border-border bg-surface/50 rounded-2xl border p-3 sm:p-4">
            <button
              type="button"
              onClick={() => {
                play("click");
                setPicking(true);
              }}
              className="border-border hover:border-border-strong mx-auto flex min-h-11 max-w-full items-center gap-2 rounded-full border px-4 text-sm"
            >
              <Doodle slug={activeSubject?.icon ?? "note"} size={16} />
              <span className="truncate">
                {activeSubject?.name ?? "Choose"}
                {activeNode && activeNode.name !== activeSubject?.name ? (
                  <span className="text-foreground-faint"> · {activeNode.name}</span>
                ) : null}
              </span>
            </button>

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

            {/*
             * `P2-S-29` — one session, one chapter is the DEFAULT and the split is
             * opt-in. Offering it only on the dial is deliberate: the split divides
             * an arc, and the typed and timed paths do not have one to divide.
             */}
            {mode === "dial" && !splitting && activeNodeId && (
              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    play("click");
                    setSplitting(true);
                  }}
                  className="text-foreground-faint hover:text-foreground min-h-11 text-xs"
                >
                  more than one chapter?
                </button>
              </div>
            )}

            {splitting && mode === "dial" ? (
              <SplitPanel
                study={study}
                arc={current}
                activeNodeId={activeNodeId}
                onLogged={(id) => {
                  setSplitting(false);
                  setArc(null);
                  if (id) setJustSaved(id);
                }}
                onCancel={() => setSplitting(false)}
              />
            ) : (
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
            )}
          </div>

          {/*
           * The utility row. Each control is LABELLED, 44 px, and one tap —
           * `P2-S-33` and `P2-S-51` both need to sit near the moment the student
           * is thinking about the subject rather than behind a settings screen,
           * and the syllabus editor is where every create/rename/remove lives.
           * These were three unlabelled circles crowding the chapter chip.
           */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            <ToolChip icon="list" label="Syllabus" onClick={() => setSyllabusOpen(true)} />
            <ToolChip
              icon="calendar"
              label="Exams"
              onClick={() => setExamSubject(activeNode?.subjectId ?? study.subjects[0]?.id ?? null)}
            />
            <ToolChip
              icon="checklist"
              label="Test"
              onClick={() =>
                setEvidenceSubject(activeNode?.subjectId ?? study.subjects[0]?.id ?? null)
              }
            />
            <ToolChip icon="analytics" label="Charts" onClick={() => setChartsOpen(true)} />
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

          <StudyCalendar study={study} />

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

      <SyllabusSheet
        open={syllabusOpen}
        onClose={() => setSyllabusOpen(false)}
        api={planApi}
        demo={basePath === "/demo"}
        onBoard={() => {
          setSyllabusOpen(false);
          setBoardOpen(true);
        }}
        onExams={(id) => {
          setSyllabusOpen(false);
          setExamSubject(id);
        }}
      />

      <HoursSheet open={hoursOpen} onClose={() => setHoursOpen(false)} api={planApi} />

      <StudyCharts open={chartsOpen} onClose={() => setChartsOpen(false)} api={planApi} />

      <EvidenceSheet
        open={evidenceSubject !== null}
        onClose={() => setEvidenceSubject(null)}
        study={study}
        subjectId={evidenceSubject}
      />

      <BottomBar destinations={destinations} />
      {calendar}
      {search}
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
 * The study calendar — its own grid, never merged with habits or cards
 * (`P2-S-36`). Same component and the same intensity formula as the other two;
 * the only thing that differs is the metric driving it, which here is focused
 * minutes (`P2-S-37`).
 *
 * The day's detail opens IN PLACE (`P2-S-39`) and is fully correctable
 * (`P2-S-40`) — see `StudySession.tsx`.
 */
function StudyCalendar({ study }: { study: StudyApi }) {
  const [openDay, setOpenDay] = useState<string | null>(null);
  return (
    <ActivityCalendar
      activity={study.activity}
      today={study.today}
      format={formatMinutes}
      openDay={openDay}
      onOpenDay={setOpenDay}
    >
      {openDay && <DayDetail study={study} day={openDay} />}
    </ActivityCalendar>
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

/**
 * A labelled utility control. 44 px, one tap, and it SAYS WHAT IT DOES.
 *
 * The three it replaces were bare circles pressed against the chapter chip:
 * unlabelled, easy to hit by accident, and impossible to tell apart.
 */
function ToolChip({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const { play } = useSound();
  return (
    <motion.button
      type="button"
      whileTap={{ scale: pressScale.tap }}
      {...(reduce ? {} : { whileHover: { scale: pressScale.hoverSoft } })}
      transition={springs.control}
      onClick={() => {
        play("click");
        onClick();
      }}
      className="border-border hover:border-border-strong text-foreground-weak hover:text-foreground inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs"
    >
      <Doodle slug={icon} size={14} />
      {label}
    </motion.button>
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
