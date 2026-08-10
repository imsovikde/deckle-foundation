"use client";

import { useState } from "react";
import { MINUTES_PER_DAY } from "@anneal/domain";
import { NodePicker } from "./StudySession";
import { Sheet, SheetLabel } from "./Sheet";
import { Doodle } from "./primitives";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";
import { formatClock, formatMinutes, type StudyApi } from "@/lib/study-client";

/**
 * Multi-chapter sessions, practice tests and mistakes — `P2-S-29`, `P2-S-51`,
 * `P2-S-52`.
 */

/* ------------------------------------------------------------------ */
/* Splitting the arc — P2-S-29                                         */
/* ------------------------------------------------------------------ */

/**
 * One sitting, several chapters.
 *
 * `P2-S-29` keeps one-session-one-chapter as the default because chapter
 * attribution is what makes the whole model work — a session attributed only to
 * a subject teaches the scheduler nothing about which chapter to resurface. But
 * a three-hour evening genuinely does cover two chapters, and forcing that into
 * one attribution asks the student to lie to their own log.
 *
 * So the arc SPLITS: contiguous segments across the same span, each writing its
 * own ordinary record. There is no multi-session event type and no special case
 * downstream — three segments are three sessions, and every figure that reads
 * them was already correct.
 *
 * Minutes are typed rather than dragged. Two handles on a 280 px dial are
 * already at the limit of a thumb (rule 2); four would be a control nobody can
 * hit, and the split is the rarer path, so it takes the plainer input.
 */
export function SplitPanel({
  study,
  arc,
  activeNodeId,
  onLogged,
  onCancel,
}: {
  study: StudyApi;
  arc: { start: number; end: number };
  activeNodeId: string | null;
  onLogged: (lastEventId: string) => void;
  onCancel: () => void;
}) {
  const { play } = useSound();
  const total = (arc.end - arc.start + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const [segments, setSegments] = useState<{ nodeId: string; minutes: number }[]>(() => {
    const half = Math.round(total / 2);
    return [
      { nodeId: activeNodeId ?? "", minutes: half },
      { nodeId: "", minutes: total - half },
    ];
  });
  const [picking, setPicking] = useState<number | null>(null);

  const assigned = segments.reduce((n, s) => n + Math.max(0, s.minutes), 0);
  const remainder = total - assigned;
  const complete = segments.every((s) => s.nodeId !== "" && s.minutes > 0) && remainder === 0;

  const setSegment = (i: number, patch: Partial<(typeof segments)[number]>) =>
    setSegments((prev) => prev.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  return (
    <div className="border-border bg-surface-raised/50 mt-4 rounded-xl border p-3">
      <SheetLabel>
        Split {formatMinutes(total)} across {segments.length} chapters
      </SheetLabel>

      <ul className="flex flex-col gap-2">
        {segments.map((seg, i) => {
          const node = seg.nodeId ? study.nodeById(seg.nodeId) : undefined;
          // Segments run back to back from the arc's start, so the clock time
          // shown is the real one each record will carry.
          const from =
            (arc.start + segments.slice(0, i).reduce((n, s) => n + Math.max(0, s.minutes), 0)) %
            MINUTES_PER_DAY;
          return (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span className="text-foreground-faint w-10 shrink-0 text-[11px] tabular-nums">
                {formatClock(from)}
              </span>
              <button
                type="button"
                onClick={() => {
                  play("click");
                  setPicking(i);
                }}
                className="border-border hover:border-border-strong flex min-h-11 min-w-0 flex-1 items-center rounded-lg border px-2 text-left text-sm"
              >
                <span className="truncate">{node?.name ?? "Choose a chapter"}</span>
              </button>
              <input
                type="number"
                min={0}
                max={total}
                inputMode="numeric"
                value={seg.minutes}
                aria-label={`Minutes on segment ${i + 1}`}
                onChange={(e) => setSegment(i, { minutes: Math.max(0, Number(e.target.value)) })}
                className="border-border bg-background min-h-11 w-16 shrink-0 rounded-lg border px-2 text-sm tabular-nums"
              />
              {segments.length > 2 && (
                <button
                  type="button"
                  onClick={() => {
                    play("back");
                    setSegments((prev) => prev.filter((_, j) => j !== i));
                  }}
                  aria-label={`Remove segment ${i + 1}`}
                  className="text-foreground-faint hover:text-foreground flex size-11 shrink-0 items-center justify-center rounded-full"
                >
                  <Doodle slug="cross" size={12} />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            play("click");
            // The new segment takes the remainder, or halves the last one.
            setSegments((prev) => {
              if (remainder > 0) return [...prev, { nodeId: "", minutes: remainder }];
              const last = prev[prev.length - 1];
              if (!last) return prev;
              const half = Math.round(last.minutes / 2);
              return [
                ...prev.slice(0, -1),
                { ...last, minutes: last.minutes - half },
                { nodeId: "", minutes: half },
              ];
            });
          }}
          className="text-foreground-faint hover:text-foreground min-h-11 px-1 text-xs"
        >
          + another chapter
        </button>
        <span
          className={cn(
            "ml-auto text-[11px] tabular-nums",
            remainder === 0 ? "text-foreground-faint" : "text-foreground",
          )}
        >
          {remainder === 0
            ? "adds up"
            : remainder > 0
              ? `${formatMinutes(remainder)} unassigned`
              : `${formatMinutes(-remainder)} over`}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={!complete}
          onClick={() => {
            let cursor = arc.start;
            let last = "";
            for (const seg of segments) {
              const end = (cursor + seg.minutes) % MINUTES_PER_DAY;
              const event = study.log({
                nodeId: seg.nodeId,
                attributedDay: study.today,
                payload: { type: "study", startMinute: cursor, endMinute: end, breakMinutes: 0 },
              });
              if (event) last = event.id;
              cursor = end;
            }
            play("commit");
            onLogged(last);
          }}
          className="sunset-fill inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
        >
          Log {segments.length} sessions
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

      <NodePicker
        open={picking !== null}
        onClose={() => setPicking(null)}
        study={study}
        onPick={(id) => {
          if (picking !== null) setSegment(picking, { nodeId: id });
          setPicking(null);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Practice tests and mistakes — P2-S-51, P2-S-52                      */
/* ------------------------------------------------------------------ */

/**
 * The evidence sheet.
 *
 * A mock paper and an hour of reading are not the same input, and a tracker that
 * cannot tell them apart is throwing away its best data (`P2-S-51`). What earns
 * a practice test its own type is the per-node breakdown: WHICH chapters the
 * dropped marks came from is the only part of a score that can change what the
 * student does tomorrow.
 *
 * Mistakes (`P2-S-52`) share the sheet because they are the same act of
 * self-assessment, seconds apart — you write down what you got wrong while you
 * are marking the paper. They are RETIRED by later evidence, never deleted, and
 * the retirement is computed on read, so a past-day correction cannot leave a
 * stale flag behind.
 */
export function EvidenceSheet({
  open,
  onClose,
  study,
  subjectId,
}: {
  open: boolean;
  onClose: () => void;
  study: StudyApi;
  subjectId: string | null;
}) {
  const { play } = useSound();
  const [mode, setMode] = useState<"test" | "mistake">("test");

  const subject = subjectId ? study.subjectById(subjectId) : undefined;
  const nodes = subject ? study.treeFor(subject.id).filter((n) => n.planningUnit) : [];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={subject ? `${subject.name} · evidence` : "Evidence"}
    >
      {!subject ? (
        <p className="text-foreground-weak text-sm">Pick a subject first.</p>
      ) : (
        <>
          <div role="radiogroup" aria-label="What are you recording?" className="mb-3 flex gap-1">
            {(
              [
                ["test", "Practice test"],
                ["mistake", "A mistake"],
              ] as const
            ).map(([value, label]) => (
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
                  "transition-token-colors inline-flex min-h-11 items-center rounded-full px-3 text-xs",
                  mode === value
                    ? "bg-surface-raised text-foreground shadow-sm"
                    : "text-foreground-faint hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "test" ? (
            <TestForm study={study} subjectId={subject.id} nodes={nodes} onDone={onClose} />
          ) : (
            <MistakeForm study={study} nodes={nodes} onDone={onClose} />
          )}
        </>
      )}
    </Sheet>
  );
}

function TestForm({
  study,
  subjectId,
  nodes,
  onDone,
}: {
  study: StudyApi;
  subjectId: string;
  nodes: readonly { id: string; name: string }[];
  onDone: () => void;
}) {
  const { play } = useSound();
  const [name, setName] = useState("");
  const [score, setScore] = useState("");
  const [maxScore, setMaxScore] = useState("");
  const [duration, setDuration] = useState("");
  const [lost, setLost] = useState<Record<string, { lostMarks: string; ofMarks: string }>>({});

  const s = Number(score);
  const m = Number(maxScore);
  const valid = name.trim() !== "" && m > 0 && s >= 0 && s <= m;

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        play("commit");
        study.logTest({
          subjectId,
          attributedDay: study.today,
          payload: {
            type: "test",
            name: name.trim(),
            score: s,
            maxScore: m,
            durationMinutes: Math.max(0, Number(duration) || 0),
            lost: Object.entries(lost)
              .map(([nodeId, v]) => ({
                nodeId,
                lostMarks: Number(v.lostMarks) || 0,
                ofMarks: Number(v.ofMarks) || 0,
              }))
              .filter((l) => l.ofMarks > 0),
          },
        });
        onDone();
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Sample paper 3"
        aria-label="What was the paper?"
        className="border-border bg-background min-h-11 rounded-lg border px-2 text-sm"
      />
      <div className="flex flex-wrap gap-2">
        <label className="text-foreground-faint flex min-w-0 flex-1 items-center gap-1.5 text-[11px]">
          scored
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            aria-label="Marks scored"
            className="border-border bg-background min-h-11 w-16 rounded-lg border px-2 text-sm tabular-nums"
          />
        </label>
        <label className="text-foreground-faint flex min-w-0 flex-1 items-center gap-1.5 text-[11px]">
          out of
          <input
            type="number"
            min={1}
            inputMode="numeric"
            value={maxScore}
            onChange={(e) => setMaxScore(e.target.value)}
            aria-label="Marks available"
            className="border-border bg-background min-h-11 w-16 rounded-lg border px-2 text-sm tabular-nums"
          />
        </label>
        <label className="text-foreground-faint flex min-w-0 flex-1 items-center gap-1.5 text-[11px]">
          took
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            aria-label="Minutes taken"
            className="border-border bg-background min-h-11 w-16 rounded-lg border px-2 text-sm tabular-nums"
          />
        </label>
      </div>

      <div>
        <SheetLabel>Where did the marks go?</SheetLabel>
        <p className="text-foreground-faint mb-1.5 text-[11px]">
          This is the part that changes tomorrow&rsquo;s plan. Skipping it is fine — the score alone
          still counts.
        </p>
        <ul className="border-border/70 max-h-52 overflow-y-auto rounded-lg border p-1">
          {nodes.length === 0 ? (
            <li className="text-foreground-faint px-2 py-2 text-xs">No chapters yet.</li>
          ) : (
            nodes.map((n) => {
              const v = lost[n.id] ?? { lostMarks: "", ofMarks: "" };
              return (
                <li key={n.id} className="flex items-center gap-2 px-1 py-0.5">
                  <span className="min-w-0 flex-1 truncate text-xs">{n.name}</span>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={v.lostMarks}
                    placeholder="lost"
                    aria-label={`Marks lost on ${n.name}`}
                    onChange={(e) =>
                      setLost((prev) => ({ ...prev, [n.id]: { ...v, lostMarks: e.target.value } }))
                    }
                    className="border-border bg-background min-h-11 w-14 shrink-0 rounded-lg border px-1.5 text-xs tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={v.ofMarks}
                    placeholder="of"
                    aria-label={`Marks available on ${n.name}`}
                    onChange={(e) =>
                      setLost((prev) => ({ ...prev, [n.id]: { ...v, ofMarks: e.target.value } }))
                    }
                    className="border-border bg-background min-h-11 w-14 shrink-0 rounded-lg border px-1.5 text-xs tabular-nums"
                  />
                </li>
              );
            })
          )}
        </ul>
      </div>

      <button
        type="submit"
        disabled={!valid}
        className="sunset-fill inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
      >
        Record the paper
      </button>
    </form>
  );
}

function MistakeForm({
  study,
  nodes,
  onDone,
}: {
  study: StudyApi;
  nodes: readonly { id: string; name: string }[];
  onDone: () => void;
}) {
  const { play } = useSound();
  const [nodeId, setNodeId] = useState(nodes[0]?.id ?? "");
  const [what, setWhat] = useState("");

  const live = nodeId ? study.liveMistakesFor(nodeId) : [];

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nodeId || what.trim() === "") return;
        play("commit");
        study.logMistake({
          nodeId,
          attributedDay: study.today,
          payload: { type: "mistake", what: what.trim(), source: "self" },
        });
        setWhat("");
        onDone();
      }}
    >
      <label className="text-foreground-faint flex flex-col gap-1 text-[11px]">
        Which chapter?
        <select
          value={nodeId}
          onChange={(e) => setNodeId(e.target.value)}
          className="border-border bg-background min-h-11 rounded-lg border px-2 text-sm"
        >
          {nodes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
      </label>

      <input
        value={what}
        onChange={(e) => setWhat(e.target.value)}
        placeholder="signs in the work-energy theorem"
        aria-label="What went wrong?"
        className="border-border bg-background min-h-11 rounded-lg border px-2 text-sm"
      />

      {live.length > 0 && (
        <div>
          <SheetLabel>Still open on this chapter</SheetLabel>
          <ul className="flex flex-col gap-1">
            {live.map((m) => (
              <li key={m.id} className="flex items-center gap-2 text-xs">
                <span className="text-foreground-faint shrink-0 tabular-nums">
                  {m.attributedDay.slice(5)}
                </span>
                <span className="min-w-0 flex-1 truncate">{m.payload.what}</span>
              </li>
            ))}
          </ul>
          <p className="text-foreground-faint mt-1 text-[11px]">
            These clear themselves when you rate the chapter Good, or sit a paper and drop nothing
            here. Nothing is ever deleted.
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={!nodeId || what.trim() === ""}
        className="sunset-fill inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
      >
        Note it
      </button>
    </form>
  );
}
