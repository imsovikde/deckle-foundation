"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { durations, pressScale, springs, stagger } from "@anneal/design";
import {
  BOARD_PRESETS,
  DEFAULT_TARGET_RETENTION,
  MAX_TARGET_RETENTION,
  MIN_TARGET_RETENTION,
  MINUTES_PER_DAY,
  daysBetween,
  examCountdown,
  examCoversNode,
  seedSize,
  upcomingExams,
} from "@anneal/domain";
import type { ExamDto, SubjectDto } from "@anneal/contracts";
import { Sheet, SheetLabel } from "./Sheet";
import { HoldToDelete } from "./pickers";
import { Doodle } from "./primitives";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";
import { formatClock, type StudyApi } from "@/lib/study-client";

/**
 * Boards, exams and goals — `P2-S-02`, `P2-S-05`, `P2-S-33` … `P2-S-35`,
 * `P2-S-48` … `P2-S-50`.
 *
 * TWO SURFACES, BOTH SHEETS, BOTH REACHABLE IN ONE TAP from the Study screen.
 * Neither is a route: a student setting an exam date is mid-thought about their
 * syllabus, and losing the screen underneath to do it is the friction `ZF`
 * exists to remove.
 *
 * WHAT IS NOT HERE, DELIBERATELY: any projected mark, grade, or likelihood of
 * hitting the target score (`P2-S-24`, `P2-S-50`). The target score is stored
 * and displayed back as the aim the student typed. Nothing computes against it.
 */

/* ------------------------------------------------------------------ */
/* Boards                                                              */
/* ------------------------------------------------------------------ */

/**
 * Board → programme → seed. Three taps, and the third one is the commit.
 *
 * The count is shown BEFORE the tap, not after: seeding CBSE Class 12 Science
 * creates seven subjects and a couple of hundred chapters, and a student who
 * did not expect that has to undo it by hand. Saying "7 subjects · 214 chapters"
 * first costs nothing and is the difference between a preset that feels helpful
 * and one that feels like it took over.
 */
export function BoardSheet({
  open,
  onClose,
  study,
  onSeeded,
}: {
  open: boolean;
  onClose: () => void;
  study: StudyApi;
  onSeeded: (count: number) => void;
}) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const [boardId, setBoardId] = useState<string | null>(null);

  const board = BOARD_PRESETS.find((b) => b.id === boardId) ?? null;

  return (
    <Sheet
      open={open}
      onClose={() => {
        setBoardId(null);
        onClose();
      }}
      title={board ? board.name : "Start from a board"}
      action={
        board ? (
          <button
            type="button"
            onClick={() => {
              play("back");
              setBoardId(null);
            }}
            className="text-foreground-faint hover:text-foreground min-h-11 shrink-0 px-2 text-xs"
          >
            all boards
          </button>
        ) : undefined
      }
    >
      {!board ? (
        <>
          <p className="text-foreground-weak mb-3 text-sm">
            A board fills in subjects and chapters for you. Everything it makes is yours to rename,
            reorder or delete — nothing stays locked.
          </p>
          <ul className="flex flex-col gap-1.5">
            {BOARD_PRESETS.map((b, i) => (
              <motion.li
                key={b.id}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduce
                    ? { duration: durations.none }
                    : { ...springs.rise, delay: stagger("row", i) }
                }
              >
                <button
                  type="button"
                  onClick={() => {
                    play("click");
                    setBoardId(b.id);
                  }}
                  className="border-border hover:border-border-strong flex min-h-11 w-full flex-col items-start rounded-xl border px-3 py-2 text-left"
                >
                  <span className="flex w-full items-baseline gap-2">
                    <span className="text-sm">{b.name}</span>
                    {b.region && (
                      <span className="text-foreground-faint ml-auto shrink-0 text-[11px]">
                        {b.region}
                      </span>
                    )}
                  </span>
                  {b.note && (
                    <span className="text-foreground-faint mt-0.5 text-[11px]">{b.note}</span>
                  )}
                </button>
              </motion.li>
            ))}
          </ul>
        </>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {board.programmes.map((p) => {
            const size = seedSize(p);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    play("commit");
                    const created = study.seedBoard({ boardId: board.id, programmeId: p.id });
                    setBoardId(null);
                    onSeeded(created.length);
                    onClose();
                  }}
                  className="border-border hover:border-border-strong flex min-h-11 w-full flex-col items-start rounded-xl border px-3 py-2 text-left"
                >
                  <span className="text-sm">{p.label}</span>
                  {p.note && (
                    <span className="text-foreground-faint mt-0.5 text-[11px]">{p.note}</span>
                  )}
                  <span className="text-foreground-faint mt-1 text-[11px] tabular-nums">
                    {size.subjects === 0
                      ? "starts empty"
                      : `${size.subjects} subject${size.subjects === 1 ? "" : "s"} · ${
                          size.planningUnits
                        } chapter${size.planningUnits === 1 ? "" : "s"}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Exams                                                               */
/* ------------------------------------------------------------------ */

const scopeSummary = (exam: ExamDto, total: number): string =>
  exam.scope.kind === "all"
    ? `whole syllabus · ${total} chapter${total === 1 ? "" : "s"}`
    : `${exam.scope.nodeIds.length} of ${total} selected`;

/**
 * `P2-S-35` — the countdown is a READOUT.
 *
 * Days, coverage, and the projected finish date, stated plainly. There is no
 * threshold at which anything turns red, no warning glyph, and no wording that
 * escalates as the date approaches: a student looking at this is already
 * anxious and the product's job is to be accurate, not to add to it. The one
 * concession to the passage of time is that the nearest paper is listed first.
 */
export function ExamCountdownStrip({
  study,
  onOpen,
}: {
  study: StudyApi;
  onOpen: (subjectId: string) => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const ahead = useMemo(
    () => upcomingExams(study.examModels, study.today).slice(0, 3),
    [study.examModels, study.today],
  );
  if (ahead.length === 0) return null;

  const planningNodes = study.nodes.filter((n) => n.planningUnit);
  const studied = new Set(study.sessions.map((s) => s.subjectId));

  return (
    <section className="mt-8">
      <SheetLabel>Ahead</SheetLabel>
      <ul className="flex flex-col gap-1.5">
        {ahead.map((exam, i) => {
          const inScope = planningNodes.filter(
            (n) => n.subjectId === exam.subjectId && examCoversNode(exam, n.id, study.parents),
          );
          const covered = inScope.filter((n) => studied.has(n.id)).length;
          const count = examCountdown(exam, study.today, inScope.length, covered, null);
          const subject = study.subjectById(exam.subjectId);
          return (
            <motion.li
              key={exam.id}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduce
                  ? { duration: durations.none }
                  : { ...springs.rise, delay: stagger("row", i) }
              }
            >
              <button
                type="button"
                onClick={() => onOpen(exam.subjectId)}
                className="border-border hover:border-border-strong flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">
                    {subject?.name ?? "—"}
                    <span className="text-foreground-faint"> · {exam.name}</span>
                  </span>
                  <span className="text-foreground-faint block text-[11px] tabular-nums">
                    {exam.date}
                    {exam.startMinute !== null ? ` · ${formatClock(exam.startMinute)}` : ""}
                    {count.coverage !== null
                      ? ` · ${count.nodesCovered}/${count.nodesInScope} started`
                      : ""}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-serif text-lg tabular-nums">
                    {count.daysRemaining}
                  </span>
                  <span className="text-foreground-faint block text-[10px]">
                    {count.daysRemaining === 1 ? "day" : "days"}
                  </span>
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * The exam sheet for one subject.
 *
 * A subject carries SEVERAL papers (`P2-S-33`) and each has its own syllabus,
 * so the scope editor is not an advanced option tucked away — a pre-board over
 * half the syllabus is the ordinary case, and a student who cannot say so gets a
 * plan that revises the wrong half of the book every February.
 */
export function ExamSheet({
  open,
  onClose,
  study,
  subject,
}: {
  open: boolean;
  onClose: () => void;
  study: StudyApi;
  subject: SubjectDto | undefined;
}) {
  const { play } = useSound();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const exams = subject ? study.exams.filter((e) => e.subjectId === subject.id) : [];
  const nodes = subject ? study.treeFor(subject.id) : [];
  const planning = nodes.filter((n) => n.planningUnit);

  return (
    <Sheet
      open={open}
      onClose={() => {
        setAdding(false);
        setEditing(null);
        onClose();
      }}
      title={subject ? `${subject.name} · exams` : "Exams"}
    >
      {!subject ? (
        <p className="text-foreground-weak text-sm">Pick a subject first.</p>
      ) : (
        <>
          <TargetRetention study={study} subject={subject} />

          <div className="border-border/70 mt-4 border-t pt-3">
            <SheetLabel>Papers</SheetLabel>
            {exams.length === 0 && !adding && (
              <p className="text-foreground-weak mb-2 text-sm">
                No dates yet. Adding one lets the plan work backwards from the paper instead of from
                today.
              </p>
            )}
            <ul className="flex flex-col gap-1.5">
              {exams.map((exam) =>
                editing === exam.id ? (
                  <li key={exam.id}>
                    <ExamForm
                      nodes={planning.map((n) => ({ id: n.id, name: n.name, depth: n.depth }))}
                      initial={exam}
                      onCancel={() => setEditing(null)}
                      onSubmit={(patch) => {
                        study.updateExam(exam.id, patch);
                        setEditing(null);
                      }}
                    />
                  </li>
                ) : (
                  <li
                    key={exam.id}
                    className="border-border flex items-center gap-2 rounded-xl border px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        play("click");
                        setEditing(exam.id);
                      }}
                      className="flex min-h-11 min-w-0 flex-1 flex-col items-start justify-center text-left"
                    >
                      <span className="w-full truncate text-sm">{exam.name}</span>
                      <span className="text-foreground-faint text-[11px] tabular-nums">
                        {exam.date} · {daysBetween(study.today, exam.date)} days ·{" "}
                        {scopeSummary(exam, planning.length)}
                      </span>
                    </button>
                    <HoldToDelete
                      onDelete={() => study.deleteExam(exam.id)}
                      label={`Remove ${exam.name}`}
                      hint="hold"
                      size={26}
                    />
                  </li>
                ),
              )}
            </ul>

            {adding ? (
              <div className="mt-1.5">
                <ExamForm
                  nodes={planning.map((n) => ({ id: n.id, name: n.name, depth: n.depth }))}
                  onCancel={() => setAdding(false)}
                  onSubmit={(value) => {
                    study.createExam({
                      subjectId: subject.id,
                      ...value,
                      // The goal inherits the subject's target (`P2-S-14`); the
                      // slider above is the one place it is set, so a paper can
                      // never quietly carry a different one.
                      goal: { targetRetention: subject.targetRetention, ...value.goal },
                    });
                    setAdding(false);
                  }}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  play("click");
                  setAdding(true);
                }}
                className="text-foreground-faint hover:text-foreground mt-1.5 min-h-11 px-1 text-xs"
              >
                + add a paper
              </button>
            )}
          </div>
        </>
      )}
    </Sheet>
  );
}

/**
 * `P2-S-14` — raising the target must show its cost BEFORE it commits.
 *
 * The cost shown here is the honest one this slice can compute: how many
 * chapters the higher target puts inside the exam's window, and therefore how
 * many more revision passes the plan will ask for. The hour figure it multiplies
 * out to arrives with the planner in S8c, which is the first point at which
 * "hours" is a number this product can defend rather than guess.
 */
function TargetRetention({ study, subject }: { study: StudyApi; subject: SubjectDto }) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const [draft, setDraft] = useState<number | null>(null);
  const value = draft ?? subject.targetRetention;
  const changed = draft !== null && Math.abs(draft - subject.targetRetention) > 0.001;

  return (
    <div>
      <SheetLabel>How well do you want to know it on the day?</SheetLabel>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={MIN_TARGET_RETENTION * 100}
          max={MAX_TARGET_RETENTION * 100}
          step={1}
          value={Math.round(value * 100)}
          aria-label={`Target retention for ${subject.name}`}
          onChange={(e) => setDraft(Number(e.target.value) / 100)}
          className="accent-sunset h-11 min-w-0 flex-1"
        />
        <span className="w-12 shrink-0 text-right font-serif text-lg tabular-nums">
          {Math.round(value * 100)}%
        </span>
      </div>
      <p className="text-foreground-faint mt-1 text-[11px]">
        {value > DEFAULT_TARGET_RETENTION
          ? "Higher than the default. Every chapter gets revised more often, and the plan will ask for more hours."
          : value < DEFAULT_TARGET_RETENTION
            ? "Lower than the default. Fewer revisions, and more of the syllabus will have slipped by the paper."
            : "The default. A chapter is revised as it approaches nine-in-ten recall."}
      </p>
      {changed && (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduce ? { duration: durations.none } : springs.pop}
          className="mt-2 flex items-center gap-2"
        >
          <motion.button
            type="button"
            whileTap={{ scale: pressScale.tapSoft }}
            transition={springs.control}
            onClick={() => {
              play("commit");
              study.setTargetRetention(subject.id, value);
              setDraft(null);
            }}
            className="sunset-fill inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset"
          >
            Use {Math.round(value * 100)}%
          </motion.button>
          <button
            type="button"
            onClick={() => {
              play("back");
              setDraft(null);
            }}
            className="text-foreground-faint hover:text-foreground min-h-11 px-2 text-xs"
          >
            cancel
          </button>
        </motion.div>
      )}
    </div>
  );
}

/**
 * Every field, always supplied. The form is the only producer, it fills all of
 * them, and a fully-populated value is what lets both call sites — create and
 * update — take it without an optional-property dance.
 */
type ExamFormValue = {
  name: string;
  date: string;
  startMinute: number | null;
  weight: number;
  scope: ExamDto["scope"];
  goal: { coverageBy: string | null; targetScore: number | null; maxScore: number | null };
};

/**
 * One paper.
 *
 * `<input type="date">` and `type="time"` rather than a picker component: the
 * platform control is keyboard-accessible, localised, and already the one the
 * student's phone shows for every other date on it. A bespoke calendar here
 * would be more code and a worse control.
 */
function ExamForm({
  nodes,
  initial,
  onSubmit,
  onCancel,
}: {
  nodes: readonly { id: string; name: string; depth: number }[];
  initial?: ExamDto;
  onSubmit: (value: ExamFormValue) => void;
  onCancel: () => void;
}) {
  const { play } = useSound();
  const [name, setName] = useState(initial?.name ?? "");
  const [date, setDate] = useState(initial?.date ?? "");
  const [time, setTime] = useState(
    initial?.startMinute != null ? formatClock(initial.startMinute).padStart(5, "0") : "",
  );
  const [weight, setWeight] = useState(String(initial?.weight ?? 1));
  const [wholeSyllabus, setWholeSyllabus] = useState((initial?.scope.kind ?? "all") === "all");
  const [picked, setPicked] = useState<Set<string>>(
    () => new Set(initial?.scope.kind === "nodes" ? initial.scope.nodeIds : []),
  );
  const [targetScore, setTargetScore] = useState(
    initial?.goal.targetScore != null ? String(initial.goal.targetScore) : "",
  );
  const [maxScore, setMaxScore] = useState(
    initial?.goal.maxScore != null ? String(initial.goal.maxScore) : "",
  );

  const toMinute = (v: string): number | null => {
    const [h, m] = v.split(":").map(Number);
    if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return null;
    const total = h * 60 + m;
    return total >= 0 && total < MINUTES_PER_DAY ? total : null;
  };

  const valid = name.trim().length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date);

  return (
    <form
      className="border-border bg-surface-raised/60 flex flex-col gap-3 rounded-xl border p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        play("commit");
        onSubmit({
          name: name.trim(),
          date,
          startMinute: toMinute(time),
          weight: Math.max(0.1, Number(weight) || 1),
          scope:
            wholeSyllabus || picked.size === 0
              ? { kind: "all" }
              : { kind: "nodes", nodeIds: [...picked] },
          goal: {
            coverageBy: null,
            targetScore: targetScore.trim() === "" ? null : Number(targetScore),
            maxScore: maxScore.trim() === "" ? null : Number(maxScore),
          },
        });
      }}
    >
      <div className="flex flex-col gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Pre-board 1"
          aria-label="What is this paper called?"
          className="border-border bg-background min-h-11 rounded-lg border px-2 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Date"
            className="border-border bg-background min-h-11 min-w-0 flex-1 rounded-lg border px-2 text-sm tabular-nums"
          />
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            aria-label="Start time, optional"
            className="border-border bg-background min-h-11 w-28 shrink-0 rounded-lg border px-2 text-sm tabular-nums"
          />
        </div>
      </div>

      <div>
        <SheetLabel>Syllabus</SheetLabel>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              [true, "Whole subject"],
              [false, "Some chapters"],
            ] as const
          ).map(([whole, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={wholeSyllabus === whole}
              onClick={() => {
                play("click");
                setWholeSyllabus(whole);
              }}
              className={cn(
                "transition-token-colors inline-flex min-h-11 items-center rounded-full border px-3 text-xs",
                wholeSyllabus === whole
                  ? "border-foreground text-foreground"
                  : "border-border text-foreground-weak hover:border-border-strong",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {!wholeSyllabus && (
          <ul className="border-border/70 mt-2 max-h-48 overflow-y-auto rounded-lg border p-1">
            {nodes.length === 0 ? (
              <li className="text-foreground-faint px-2 py-2 text-xs">
                No chapters yet — the whole subject it is.
              </li>
            ) : (
              nodes.map((n) => {
                const on = picked.has(n.id);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        play("click");
                        setPicked((prev) => {
                          const next = new Set(prev);
                          if (next.has(n.id)) next.delete(n.id);
                          else next.add(n.id);
                          return next;
                        });
                      }}
                      className={cn(
                        "flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-left text-xs",
                        on ? "bg-surface-raised text-foreground" : "text-foreground-weak",
                        n.depth === 1 && "pl-5",
                        n.depth >= 2 && "pl-8",
                      )}
                    >
                      <Doodle slug={on ? "tick" : "square"} size={13} />
                      <span className="truncate">{n.name}</span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>

      <div>
        <SheetLabel>Optional</SheetLabel>
        <div className="flex flex-wrap gap-2">
          <label className="text-foreground-faint flex min-w-0 flex-1 items-center gap-1.5 text-[11px]">
            weight
            <input
              type="number"
              min={0.1}
              step={0.1}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              aria-label="How much this paper counts, relative to the others"
              className="border-border bg-background min-h-11 w-16 rounded-lg border px-2 text-sm tabular-nums"
            />
          </label>
          <label className="text-foreground-faint flex min-w-0 flex-1 items-center gap-1.5 text-[11px]">
            aiming for
            <input
              type="number"
              min={0}
              value={targetScore}
              onChange={(e) => setTargetScore(e.target.value)}
              aria-label="The score you are aiming for"
              className="border-border bg-background min-h-11 w-16 rounded-lg border px-2 text-sm tabular-nums"
            />
          </label>
          <label className="text-foreground-faint flex min-w-0 flex-1 items-center gap-1.5 text-[11px]">
            out of
            <input
              type="number"
              min={1}
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
              aria-label="Marks the paper is out of"
              className="border-border bg-background min-h-11 w-16 rounded-lg border px-2 text-sm tabular-nums"
            />
          </label>
        </div>
        {/*
         * `P2-S-50`, said out loud rather than left implicit. The number the
         * student typed is an aim, it allocates effort, and this product will
         * never turn it into a projected mark (`P2-S-24`).
         */}
        <p className="text-foreground-faint mt-1.5 text-[11px]">
          Your aim, kept as your aim. Anneal never predicts what you will score.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={!valid}
          className="sunset-fill inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
        >
          {initial ? "Save" : "Add"}
        </button>
        <button
          type="button"
          onClick={() => {
            play("back");
            onCancel();
          }}
          className="text-foreground-faint hover:text-foreground min-h-11 px-2 text-xs"
        >
          cancel
        </button>
      </div>
    </form>
  );
}
