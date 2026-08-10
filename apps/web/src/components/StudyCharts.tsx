"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { durations, springs, stagger } from "@anneal/design";
import {
  STUDY_TECHNIQUES,
  addDays,
  daysBetween,
  elapsedMinutes,
  focusedMinutes,
  studySessions,
  type StudyTechnique,
} from "@anneal/domain";
import { Sheet, SheetLabel } from "./Sheet";
import { formatMinutes } from "@/lib/study-client";
import type { PlanApi } from "@/lib/plan-client";

/**
 * The charts surface — `P2-S-41`, `P2-S-42`, `P2-S-43`, `P2-S-23`.
 *
 * `@shadcn/chart` IS NOT INSTALLED, and that is settled rather than preferred
 * (`data-visualization.md` §3.1). Its `ChartStyle` helper injects per-chart
 * custom properties through `dangerouslySetInnerHTML`, which `FE-03` bans with
 * no exceptions and which the nonce-based CSP would block regardless. What is
 * used is the composition UNDERNEATH it — Recharts primitives — with the series
 * palette declared once as `--chart-1 … --chart-6` in the generated stylesheet
 * and referenced on the mark. No style element is ever injected, and there is no
 * `dangerouslySetInnerHTML` anywhere in this file or in what it renders.
 *
 * WHAT IS DELIBERATELY NOT RECHARTS (§3.3). The technique mix and the
 * focused-vs-elapsed ratio are a composition bar and a stat tile — flex and
 * `motion` spans. A charting library would be heavier and worse for both, and
 * the DRD says so explicitly.
 *
 * STATISTICAL HONESTY (`P2-S-43`). Every magnitude axis starts at zero. The
 * projection chart draws the TARGET as a reference line rather than rescaling
 * to make the bars look full. Where evidence is thin the value carries its band
 * (`P2-S-23`), and an UNCOVERED node is absent from the projection chart
 * entirely rather than plotted at zero — `P2-S-12` again: not started is not a
 * low score.
 *
 * NEVER A MARK OR A GRADE (`P2-S-24`). Every axis here is hours, chapters, or
 * retention of logged material.
 */

const AXIS = {
  stroke: "var(--chart-axis)",
  fontSize: 10,
  tickLine: false,
  axisLine: false,
} as const;

export function StudyCharts({
  open,
  onClose,
  api,
}: {
  open: boolean;
  onClose: () => void;
  api: PlanApi;
}) {
  const { study } = api;

  const sessions = useMemo(() => studySessions(study.events), [study.events]);

  /* ---- 1. Hours per subject over time (the last eight weeks) ---- */
  const hoursOverTime = useMemo(() => {
    const weeks: { label: string; start: string }[] = [];
    for (let i = 7; i >= 0; i -= 1) {
      const start = addDays(study.today, -7 * i);
      weeks.push({ label: start.slice(5), start });
    }
    const names = study.subjects.map((s) => s.name);
    return {
      names,
      rows: weeks.map((week, i) => {
        const end = i === weeks.length - 1 ? study.today : weeks[i + 1]!.start;
        const row: Record<string, string | number> = { label: week.label };
        for (const name of names) row[name] = 0;
        for (const s of sessions) {
          if (s.attributedDay < week.start || s.attributedDay > end) continue;
          const node = study.nodeById(s.subjectId);
          const subject = node ? study.subjectById(node.subjectId) : undefined;
          if (!subject) continue;
          row[subject.name] = (Number(row[subject.name]) || 0) + focusedMinutes(s.payload) / 60;
        }
        for (const name of names) row[name] = Math.round(Number(row[name]) * 10) / 10;
        return row;
      }),
    };
  }, [sessions, study]);

  /* ---- 2. Coverage against time remaining (P-2) ---- */
  const coverage = useMemo(() => {
    const touched = new Set(sessions.map((s) => s.subjectId));
    return study.subjects
      .map((subject) => {
        const nodes = study.nodes.filter((n) => n.planningUnit && n.subjectId === subject.id);
        const exam = study.examModels
          .filter((e) => e.subjectId === subject.id && e.date >= study.today)
          .sort((a, b) => (a.date < b.date ? -1 : 1))[0];
        return {
          name: subject.name,
          covered: nodes.filter((n) => touched.has(n.id)).length,
          total: nodes.length,
          days: exam ? daysBetween(study.today, exam.date) : null,
        };
      })
      .filter((c) => c.total > 0);
  }, [sessions, study]);

  /* ---- 3. Projected retention at the paper, per chapter ---- */
  const projections = useMemo(
    () =>
      api.scored
        // `P2-S-12` — uncovered nodes are ABSENT, never plotted at zero.
        .filter((s) => s.candidate.state.covered && s.projection?.projected != null)
        .map((s) => ({
          name: s.candidate.nodeName,
          value: Math.round((s.projection!.projected ?? 0) * 100),
          target: Math.round(s.candidate.targetRetention * 100),
          measured: s.candidate.state.confidence === "measured",
        }))
        .sort((a, b) => a.value - b.value)
        .slice(0, 12),
    [api.scored],
  );

  /* ---- 4. Focused against elapsed (P-5) ---- */
  const focus = useMemo(() => {
    let focused = 0;
    let elapsed = 0;
    for (const s of sessions) {
      focused += focusedMinutes(s.payload);
      elapsed += elapsedMinutes(s.payload);
    }
    return { focused, elapsed, ratio: elapsed === 0 ? null : focused / elapsed };
  }, [sessions]);

  /* ---- 5. Technique mix (§2.1) ---- */
  const techniques = useMemo(() => {
    const out = new Map<StudyTechnique | "unsaid", number>();
    for (const s of sessions) {
      const key = s.payload.technique ?? "unsaid";
      out.set(key, (out.get(key) ?? 0) + focusedMinutes(s.payload));
    }
    const total = [...out.values()].reduce((n, v) => n + v, 0);
    return { rows: out, total };
  }, [sessions]);

  /* ---- 6. Time of day ---- */
  const timeOfDay = useMemo(() => {
    const buckets = Array.from({ length: 12 }, (_, i) => ({
      label: `${i * 2}`.padStart(2, "0"),
      hours: 0,
    }));
    for (const s of sessions) {
      const bucket = buckets[Math.floor(s.payload.startMinute / 120)];
      if (bucket) bucket.hours += focusedMinutes(s.payload) / 60;
    }
    return buckets.map((b) => ({ ...b, hours: Math.round(b.hours * 10) / 10 }));
  }, [sessions]);

  const hasData = sessions.length > 0;

  return (
    <Sheet open={open} onClose={onClose} title="Your patterns">
      {!hasData ? (
        <p className="text-foreground-weak text-sm">
          Nothing to chart yet. Log a session and these fill in.
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          <Panel title="Hours per subject" note="Focused time, by week.">
            <div className="h-42">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={hoursOverTime.rows}
                  margin={{ top: 4, right: 4, bottom: 0, left: -22 }}
                >
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="label" {...AXIS} />
                  {/* Zero-based, always — `P2-S-43`. */}
                  <YAxis {...AXIS} width={38} allowDecimals domain={[0, "auto"]} />
                  {hoursOverTime.names.map((name, i) => (
                    <Bar
                      key={name}
                      dataKey={name}
                      stackId="hours"
                      fill={`var(--chart-${(i % 6) + 1})`}
                      radius={i === hoursOverTime.names.length - 1 ? [3, 3, 0, 0] : 0}
                      isAnimationActive={false}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <Legend names={hoursOverTime.names} />
          </Panel>

          <Panel
            title="Coverage against time"
            note="Sixty per cent is triumphant with four months left and a catastrophe with three weeks."
          >
            <ul className="flex flex-col gap-2">
              {coverage.map((c, i) => (
                <li key={c.name}>
                  <div className="mb-1 flex items-baseline gap-2 text-[11px]">
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                    <span className="text-foreground-faint shrink-0 tabular-nums">
                      {c.covered}/{c.total} started
                      {c.days !== null ? ` · ${c.days}d left` : ""}
                    </span>
                  </div>
                  <Track value={c.covered / c.total} index={i} />
                </li>
              ))}
            </ul>
          </Panel>

          {projections.length > 0 && (
            <Panel
              title="Projected recall at the paper"
              note="What the model expects you to still recall on the day, not today. The line is your target."
            >
              <div className="h-42 min-h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={projections}
                    margin={{ top: 0, right: 8, bottom: 0, left: 0 }}
                  >
                    <CartesianGrid stroke="var(--chart-grid)" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} {...AXIS} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={96}
                      {...AXIS}
                      tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 13)}…` : v)}
                    />
                    <ReferenceLine
                      x={projections[0]!.target}
                      stroke="var(--chart-axis)"
                      strokeDasharray="3 3"
                    />
                    <Bar dataKey="value" radius={[0, 3, 3, 0]} isAnimationActive={false}>
                      {projections.map((p) => (
                        /*
                         * `P2-S-46` — a measured node is drawn in the accent, an
                         * estimated one in the neutral. The chart says how much
                         * it is resting on rather than presenting every bar with
                         * the same confidence.
                         */
                        <Cell
                          key={p.name}
                          fill={p.measured ? "var(--chart-1)" : "var(--chart-6)"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-foreground-faint mt-1 text-[11px]">
                Solid bars rest on measured evidence; muted ones are estimates and carry a wider
                margin. Chapters you have not started are not shown — they are not a low score.
              </p>
            </Panel>
          )}

          <Panel
            title="Focused against elapsed"
            note="Breaks subtracted. This is the honest figure."
          >
            <div className="flex items-baseline gap-3">
              <span className="font-serif text-3xl tabular-nums">
                {focus.ratio === null ? "—" : `${Math.round(focus.ratio * 100)}%`}
              </span>
              <span className="text-foreground-faint text-[11px]">
                {formatMinutes(focus.focused)} focused of {formatMinutes(focus.elapsed)} at the desk
              </span>
            </div>
            <div className="mt-2">
              <Track value={focus.ratio ?? 0} index={0} />
            </div>
          </Panel>

          <Panel
            title="How you study"
            note="Self-testing and problems are the two techniques the evidence rates highly. Reading is not."
          >
            <ul className="flex flex-col gap-1.5">
              {[...STUDY_TECHNIQUES, "unsaid" as const].map((t, i) => {
                const minutes = techniques.rows.get(t) ?? 0;
                if (minutes === 0) return null;
                return (
                  <li key={t} className="flex items-center gap-2">
                    <span className="w-24 shrink-0 text-[11px] capitalize">
                      {t === "unsaid" ? "not said" : t}
                    </span>
                    <span className="min-w-0 flex-1">
                      <Track value={minutes / techniques.total} index={i} />
                    </span>
                    <span className="text-foreground-faint w-14 shrink-0 text-right text-[11px] tabular-nums">
                      {formatMinutes(minutes)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="When you study" note="Focused hours by time of day.">
            <div className="h-42">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timeOfDay} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                  <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="label" {...AXIS} interval={1} />
                  <YAxis {...AXIS} width={38} allowDecimals domain={[0, "auto"]} />
                  <Bar
                    dataKey="hours"
                    fill="var(--chart-2)"
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      )}
    </Sheet>
  );
}

function Panel({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <SheetLabel>{title}</SheetLabel>
      <p className="text-foreground-faint mb-2 text-[11px]">{note}</p>
      {children}
    </section>
  );
}

/**
 * The composition track — flex plus one `motion` span.
 *
 * §3.3: the ranked breakdown and the composition bar are deliberately NOT
 * Recharts. Dozens render at once and a chart instance each would cost far more
 * for a simpler result.
 */
function Track({ value, index }: { value: number; index: number }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <span className="bg-border/60 block h-2 w-full overflow-hidden rounded-full">
      <motion.span
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: Math.max(0, Math.min(1, value)) }}
        transition={
          reduce ? { duration: durations.none } : { ...springs.rise, delay: stagger("row", index) }
        }
        className="bar-sunset-x block h-full w-full origin-left rounded-full"
      />
    </span>
  );
}

/** The legend, replaced per §4.3 — Recharts' own is not used. */
function Legend({ names }: { names: readonly string[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
      {names.map((name, i) => (
        <li key={name} className="text-foreground-faint flex items-center gap-1.5 text-[11px]">
          <span
            aria-hidden
            className={`inline-block size-2 rounded-full chart-swatch-${(i % 6) + 1}`}
          />
          <span className="truncate">{name}</span>
        </li>
      ))}
    </ul>
  );
}
