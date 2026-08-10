"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { durations, pressScale, springs, stagger } from "@anneal/design";
import { type ScoredNode } from "@anneal/domain";
import { Sheet, SheetLabel } from "./Sheet";
import { Doodle } from "./primitives";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";
import { formatMinutes } from "@/lib/study-client";
import type { PlanApi } from "@/lib/plan-client";

/**
 * Today's plan — `P2-S-18`, `P2-S-18b`, `P2-S-19` … `P2-S-23`, `P2-S-46`.
 *
 * THE PLAN IS A SUGGESTION AND IS NEVER ENFORCED (`P2-S-21`). Nothing on this
 * surface locks anything, hides anything, or refuses anything. The dial below it
 * logs any chapter at any time whether or not the plan mentioned it, dismissing
 * an entry costs one tap, and a dismissed entry comes back tomorrow. `ZF`
 * outranks the algorithm: a student who wants to study something else is right,
 * and the model updates around them.
 *
 * EVERY ENTRY EXPLAINS ITSELF (`P2-S-22`). One tap opens the real numbers —
 * current retention, projection at the paper, the target, days remaining, and
 * the score's own term breakdown. The reason chip is the NAME OF THE
 * HIGHEST-CONTRIBUTING TERM (`P2-S-18`), taken straight from the ranking, so the
 * label cannot disagree with the order.
 *
 * CONFIDENCE IS ON THE ROW, NOT BURIED (`P2-S-46`). `measured` and `assumed`
 * look different at a glance, because a plan built on self-report deserves to be
 * argued with more freely than one built on a mock paper.
 */

const CONFIDENCE_LABEL = {
  measured: "measured",
  estimated: "estimated",
  assumed: "assumed",
  unknown: "not started",
} as const;

const TECHNIQUE_LABEL = {
  read: "First pass",
  recall: "Self-test",
  practice: "Problems",
} as const;

const TERM_LABEL: Record<string, string> = {
  forgettingRisk: "Forgetting by the paper",
  coverageDebt: "Never covered",
  examUrgency: "Exam is close",
  weight: "Worth marks",
  weakness: "Marks dropped here",
  mistakeRate: "Mistakes still open",
  overdue: "Past its revision date",
  interleave: "Breaks up one subject",
};

const percent = (n: number) => `${Math.round(n * 100)}%`;

export function TodayPlan({
  api,
  onStudy,
  onHours,
}: {
  api: PlanApi;
  /** Pick this node on the dial below. The plan proposes; the dial acts. */
  onStudy: (nodeId: string) => void;
  onHours: () => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const { play } = useSound();
  const [explaining, setExplaining] = useState<ScoredNode | null>(null);

  const { plan, study } = api;

  if (study.subjects.length === 0) return null;

  return (
    <section className="mt-6">
      <div className="mb-2 flex items-baseline gap-2">
        <h2 className="text-foreground-faint text-[10px] tracking-[0.18em] uppercase">Today</h2>
        <button
          type="button"
          onClick={() => {
            play("click");
            onHours();
          }}
          className="text-foreground-faint hover:text-foreground ml-auto min-h-11 text-[11px] tabular-nums"
        >
          {formatMinutes(plan.totalMinutes)} of {formatMinutes(plan.availableMinutes)}
          {api.availableIsStated ? "" : " (usual)"}
        </button>
      </div>

      {plan.entries.length === 0 ? (
        <div className="border-border bg-surface/60 rounded-xl border px-3 py-4">
          <p className="text-foreground-weak text-sm">
            {api.dismissed.size > 0
              ? "Nothing left on today's list."
              : "Nothing to suggest yet — log a session or add an exam date and the plan will fill in."}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {plan.entries.map((entry, i) => {
              const s = entry.scored;
              const c = s.candidate;
              const tier = c.state.confidence;
              return (
                <motion.li
                  key={c.nodeId}
                  layout
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, pointerEvents: "auto" }}
                  /*
                   * A row on its way out must not take a tap — the same hazard
                   * the session rows carry. Dismissing re-ranks the list, so an
                   * exiting row is briefly still mounted over live ones.
                   */
                  exit={{ opacity: 0, y: -4, pointerEvents: "none" }}
                  transition={
                    reduce
                      ? { duration: durations.none }
                      : { ...springs.rise, delay: stagger("row", i) }
                  }
                  className="border-border bg-surface/60 overflow-hidden rounded-xl border"
                >
                  <div className="flex items-stretch">
                    <button
                      type="button"
                      onClick={() => {
                        play("click");
                        onStudy(c.nodeId);
                      }}
                      className="flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-0.5 px-3 py-2.5 text-left"
                    >
                      <span className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-sm">{c.nodeName}</span>
                        <span className="shrink-0 text-xs tabular-nums">
                          {formatMinutes(entry.minutes)}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-foreground-faint text-[10px] tracking-[0.14em] uppercase">
                          {s.reason}
                        </span>
                        <span className="text-foreground-faint text-[11px]">{c.subjectName}</span>
                        <span className="text-foreground-faint text-[11px]">
                          · {TECHNIQUE_LABEL[entry.technique]}
                        </span>
                        <ConfidenceDot tier={tier} />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        play("click");
                        setExplaining(s);
                      }}
                      aria-label={`Why ${c.nodeName} is on today's list`}
                      className="text-foreground-faint hover:text-foreground flex w-11 shrink-0 items-center justify-center"
                    >
                      <Doodle slug="question" size={14} />
                    </button>
                    {/*
                     * `P2-S-21` — dismissing costs exactly one tap, and it hides
                     * NOTHING: the chapter is still in the picker, still on the
                     * calendar, still loggable. It just stops being suggested
                     * until tomorrow.
                     */}
                    <button
                      type="button"
                      onClick={() => {
                        play("back");
                        api.dismiss(c.nodeId);
                      }}
                      aria-label={`Not today: ${c.nodeName}`}
                      className="text-foreground-faint hover:text-foreground flex w-11 shrink-0 items-center justify-center"
                    >
                      <Doodle slug="cross" size={12} />
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {(plan.deferred > 0 || api.dismissed.size > 0) && (
        <p className="text-foreground-faint mt-2 text-[11px]">
          {plan.deferred > 0 && `${plan.deferred} more didn't fit today. `}
          {api.dismissed.size > 0 && `${api.dismissed.size} set aside — back tomorrow.`}
        </p>
      )}

      <ExplainSheet
        api={api}
        scored={explaining}
        onClose={() => setExplaining(null)}
        onStudy={(id) => {
          setExplaining(null);
          onStudy(id);
        }}
      />
    </section>
  );
}

/**
 * The confidence tier, at a glance (`P2-S-46`).
 *
 * Filled, half, hollow — a shape rather than a colour, so it survives both
 * themes and does not read as a warning. `unknown` says "not started" in words
 * because `P2-S-12` forbids rendering an uncovered node as a low anything.
 */
function ConfidenceDot({ tier }: { tier: keyof typeof CONFIDENCE_LABEL }) {
  return (
    <span
      className="text-foreground-faint inline-flex items-center gap-1 text-[11px]"
      title={`Evidence: ${CONFIDENCE_LABEL[tier]}`}
    >
      <Doodle
        slug={tier === "measured" ? "tick-2" : tier === "estimated" ? "tick" : "square"}
        size={11}
      />
      {CONFIDENCE_LABEL[tier]}
    </span>
  );
}

/**
 * `P2-S-22` — the numbers behind one recommendation.
 *
 * Everything here comes from `explain()`, which reads the SAME terms array the
 * ranking summed. There is no second computation, so the explanation cannot
 * drift from the order — which is the only way this promise stays true as the
 * weights are tuned.
 */
function ExplainSheet({
  api,
  scored,
  onClose,
  onStudy,
}: {
  api: PlanApi;
  scored: ScoredNode | null;
  onClose: () => void;
  onStudy: (nodeId: string) => void;
}) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  // Nothing to explain: render nothing at all rather than an empty sheet.
  if (scored === null) return null;

  const e = api.explainFor(scored);
  const max = Math.max(...e.terms.map((t) => t.contribution), 0.0001);
  // The figure is each term's SHARE OF THE SCORE, not its raw 0..1 value: two
  // terms can both sit at 1.0 and contribute very differently once weighted,
  // and printing 100 beside 100 with bars of different lengths reads as a bug.
  const totalContribution = e.terms.reduce((n, t) => n + t.contribution, 0) || 1;

  return (
    <Sheet open onClose={onClose} title={scored.candidate.nodeName}>
      <p className="text-foreground-weak mb-3 text-sm">
        <span className="text-foreground-faint text-[10px] tracking-[0.14em] uppercase">
          {e.reason}
        </span>
        {" — "}
        {e.topTerm === "coverageDebt"
          ? "you have not started this one, and the syllabus needs it."
          : e.topTerm === "forgettingRisk"
            ? "it is projected to be below your target on the day of the paper."
            : e.topTerm === "examUrgency"
              ? "the paper covering it is close."
              : e.topTerm === "weight"
                ? "it is worth more marks than the alternatives."
                : e.topTerm === "interleave"
                  ? "your last few sessions were all one subject."
                  : "recent evidence says this one keeps going wrong."}
      </p>

      <dl className="border-border/70 mb-4 grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border p-3 text-sm">
        <Fact
          label="Now"
          value={e.retentionNow === null ? "not started" : percent(e.retentionNow)}
        />
        <Fact
          label={e.examName ? `At ${e.examName}` : "At the paper"}
          value={
            e.projectedAtExam === null
              ? "—"
              : /*
                 * `P2-S-23` — thin evidence shows a RANGE, never a confident
                 * single number. The band comes from the confidence tier.
                 */
                e.projectedRange && e.confidence !== "measured"
                ? `${percent(e.projectedRange.low)}–${percent(e.projectedRange.high)}`
                : percent(e.projectedAtExam)
          }
        />
        <Fact label="Your target" value={percent(e.target)} />
        <Fact
          label="Days to go"
          value={e.daysToExam === null ? "no date set" : String(Math.max(0, e.daysToExam))}
        />
        <Fact label="Evidence" value={CONFIDENCE_LABEL[e.confidence]} />
        <Fact label="Worth" value={e.marks === null ? "—" : `${e.marks} marks`} />
        {e.openMistakes > 0 && <Fact label="Open mistakes" value={String(e.openMistakes)} />}
      </dl>

      <SheetLabel>What put it here</SheetLabel>
      <ul className="mb-4 flex flex-col gap-1.5">
        {e.terms.map((term, i) => (
          <li key={term.name} className="flex items-center gap-2">
            <span className="text-foreground-weak w-40 shrink-0 truncate text-[11px]">
              {TERM_LABEL[term.name] ?? term.name}
            </span>
            <span className="bg-border/60 h-2 min-w-0 flex-1 overflow-hidden rounded-full">
              <motion.span
                initial={reduce ? false : { scaleX: 0 }}
                animate={{ scaleX: term.contribution / max }}
                transition={
                  reduce ? { duration: durations.none } : { ...springs.rise, delay: 0.03 * i }
                }
                className="bar-sunset-x block h-full w-full origin-left rounded-full"
              />
            </span>
            <span className="text-foreground-faint w-9 shrink-0 text-right text-[11px] tabular-nums">
              {Math.round((term.contribution / totalContribution) * 100)}%
            </span>
          </li>
        ))}
      </ul>
      <p className="text-foreground-faint mb-4 text-[11px]">
        Weights v{e.weightsVersion} · model v{e.modelVersion}. Anneal predicts how much of what you
        logged you will still recall — never a mark or a grade.
      </p>

      <div className="flex items-center gap-2">
        <motion.button
          type="button"
          whileTap={{ scale: pressScale.tapSoft }}
          transition={springs.control}
          onClick={() => {
            play("click");
            onStudy(scored.candidate.nodeId);
          }}
          className="sunset-fill inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset"
        >
          Study this
        </motion.button>
        <button
          type="button"
          onClick={() => {
            play("back");
            api.dismiss(scored.candidate.nodeId);
            onClose();
          }}
          className="text-foreground-faint hover:text-foreground min-h-11 px-2 text-xs"
        >
          not today
        </button>
      </div>
    </Sheet>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-foreground-faint text-[10px] tracking-[0.14em] uppercase">{label}</dt>
      <dd className="truncate tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * `P2-S-19` — the student states their hours, or the median stands in.
 *
 * Presets rather than a free field first, because "how long have I got today" is
 * answered in halves of an hour and a number pad is three taps and a keyboard.
 */
export function HoursSheet({
  open,
  onClose,
  api,
}: {
  open: boolean;
  onClose: () => void;
  api: PlanApi;
}) {
  const { play } = useSound();
  const options = [30, 60, 90, 120, 180, 240, 300];

  return (
    <Sheet open={open} onClose={onClose} title="How long have you got?">
      <p className="text-foreground-weak mb-3 text-sm">
        The plan is cut to fit. Anything that does not fit is deferred, never hidden.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={api.availableIsStated && api.availableMinutes === m}
            onClick={() => {
              play("click");
              api.setAvailableMinutes(m);
              onClose();
            }}
            className={cn(
              "transition-token-colors inline-flex min-h-11 items-center rounded-full border px-3 text-xs tabular-nums",
              api.availableIsStated && api.availableMinutes === m
                ? "border-foreground text-foreground"
                : "border-border text-foreground-weak hover:border-border-strong",
            )}
          >
            {formatMinutes(m)}
          </button>
        ))}
      </div>
      {api.availableIsStated && (
        <p className="text-foreground-faint mt-3 text-[11px]">
          Currently {formatMinutes(api.availableMinutes)} — stated by you.
        </p>
      )}
    </Sheet>
  );
}
