"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { durations, springs, stagger } from "@anneal/design";
import { NODE_KINDS, type NodeKind } from "@anneal/domain";
import { Sheet, SheetLabel } from "./Sheet";
import { HoldToDelete } from "./pickers";
import { Doodle } from "./primitives";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";
import type { NodeInTree } from "@/lib/study-client";
import type { PlanApi } from "@/lib/plan-client";
import { useLibrary } from "@/lib/store";

/**
 * The syllabus manager — create, rename, edit and remove, all reachable.
 *
 * WHY THIS EXISTS AS ITS OWN SURFACE. The picker and the editor were the same
 * sheet, with editing hidden behind a per-subject pencil toggle. Two things
 * followed, and both were reported: renaming was IMPOSSIBLE — `renameSubject`
 * and `renameNode` existed in the repository and nothing in the product ever
 * called them — and removing something was undiscoverable, because you had to
 * find a toggle before the control appeared.
 *
 * Splitting them fixes both without costing the common path anything. PICKING
 * what you studied stays exactly one tap (`NodePicker`, in `StudySession.tsx`);
 * CHANGING the syllabus is this sheet, one tap from the same row. `ZF-1` is
 * about the act you perform every day, and reorganising a syllabus is not it.
 *
 * DELETION IS ARCHIVAL AND THE SESSIONS SURVIVE (`P2-S-32`). Removing a chapter
 * hides it from every picker and leaves every hour ever logged against it in the
 * event log, still replayable and still in the totals for the days it happened.
 * That is the whole point of an append-only log, and it is why this can offer a
 * plain hold-to-delete without a warning: nothing here destroys history.
 */

/* ------------------------------------------------------------------ */
/* Inline rename — the U in CRUD, and it was entirely missing          */
/* ------------------------------------------------------------------ */

/**
 * Tap the name, type, done.
 *
 * Enter and blur commit; Escape restores. An empty name is a cancel rather than
 * an error, because there is no name to save and telling somebody off for
 * clearing a field is friction with nothing at the end of it.
 */
function InlineRename({
  value,
  onRename,
  label,
  className,
}: {
  value: string;
  onRename: (next: string) => void;
  label: string;
  className?: string;
}) {
  const { play } = useSound();
  /*
   * `null` means "not editing". Folding the two pieces of state into one is
   * what removes the effect that used to sync `draft` back to `value`: entering
   * edit mode seeds the draft from the prop, and leaving it throws the draft
   * away, so there is never a stale copy to reconcile.
   */
  const [draft, setDraft] = useState<string | null>(null);
  const editing = draft !== null;

  const commit = () => {
    const trimmed = (draft ?? "").trim();
    setDraft(null);
    if (trimmed === "" || trimmed === value) return;
    play("commit");
    onRename(trimmed);
  };

  if (editing) {
    return (
      <input
        autoFocus
        value={draft ?? ""}
        aria-label={label}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
          if (e.key === "Escape") {
            e.preventDefault();
            setDraft(null);
          }
        }}
        className={cn(
          "border-border bg-background min-h-11 w-full min-w-0 rounded-lg border px-2 text-sm",
          className,
        )}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        play("click");
        setDraft(value);
      }}
      aria-label={`${label} — ${value}. Tap to rename`}
      className={cn(
        "hover:bg-surface-raised/60 flex min-h-11 w-full min-w-0 items-center rounded-lg px-2 text-left text-sm",
        className,
      )}
    >
      <span className="truncate">{value}</span>
    </button>
  );
}

/** `P2-S-46`'s four tiers, in the words a student reads. */
const CONFIDENCE_COPY = {
  measured: "measured",
  estimated: "estimated",
  assumed: "your own estimate",
  unknown: "not started",
} as const;

/* ------------------------------------------------------------------ */
/* The sheet                                                           */
/* ------------------------------------------------------------------ */

export function SyllabusSheet({
  open,
  onClose,
  api,
  demo = false,
  onBoard,
  onExams,
}: {
  open: boolean;
  onClose: () => void;
  api: PlanApi;
  demo?: boolean;
  onBoard: () => void;
  onExams: (subjectId: string) => void;
}) {
  const study = api.study;
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const [expanded, setExpanded] = useState<string | null>(null);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [newSubject, setNewSubject] = useState("");

  return (
    <Sheet open={open} onClose={onClose} title="Your syllabus">
      <p className="text-foreground-weak mb-3 text-sm">
        Rename anything by tapping it. Removing a subject or a chapter hides it — every hour you
        logged against it stays in your history.
      </p>

      <ul className="flex flex-col">
        {study.subjects.map((subject, i) => {
          const tree = study.treeFor(subject.id);
          const isOpen = expanded === subject.id;
          return (
            <motion.li
              key={subject.id}
              initial={reduce ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduce
                  ? { duration: durations.none }
                  : { ...springs.rise, delay: stagger("row", i) }
              }
              className="border-border/70 border-b py-1 last:border-b-0"
            >
              <div className="flex items-center gap-1">
                <span className="text-foreground-faint shrink-0 pl-1">
                  <Doodle slug={subject.icon} size={15} />
                </span>
                <InlineRename
                  value={subject.name}
                  label="Subject name"
                  onRename={(name) => study.renameSubject(subject.id, name)}
                  className="flex-1"
                />
                <span className="text-foreground-faint shrink-0 text-[11px] tabular-nums">
                  {tree.filter((n) => n.planningUnit).length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    play("click");
                    setExpanded(isOpen ? null : subject.id);
                  }}
                  aria-expanded={isOpen}
                  aria-label={`${isOpen ? "Hide" : "Show"} chapters in ${subject.name}`}
                  className="text-foreground-faint hover:text-foreground flex size-11 shrink-0 items-center justify-center rounded-full"
                >
                  <motion.span
                    animate={{ rotate: isOpen ? 90 : 0 }}
                    transition={reduce ? { duration: durations.none } : springs.control}
                    className="flex"
                  >
                    <Doodle slug="arrow-single-right" size={13} />
                  </motion.span>
                </button>
              </div>

              {/*
               * `grid-template-rows: 0fr -> 1fr`, never `height: auto`. Motion
               * measures `auto` once and it goes stale the moment a chapter is
               * added or removed — which, with a seeded board, is constantly.
               */}
              <motion.div
                initial={false}
                animate={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                transition={reduce ? { duration: durations.none } : springs.panel}
                className="grid overflow-hidden"
              >
                <div className="min-h-0">
                  <ul className="flex flex-col pt-1 pb-2">
                    {tree.map((node) => (
                      <NodeRow key={node.id} node={node} api={api} demo={demo} />
                    ))}
                  </ul>

                  {addingTo === subject.id ? (
                    <form
                      className="flex items-center gap-2 pl-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = draft.trim();
                        if (!trimmed) return;
                        play("commit");
                        study.createNode({
                          subjectId: subject.id,
                          name: trimmed,
                          kind: "chapter",
                        });
                        setDraft("");
                      }}
                    >
                      <input
                        autoFocus
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Chapter name"
                        aria-label={`New chapter in ${subject.name}`}
                        className="border-border bg-background min-h-11 min-w-0 flex-1 rounded-lg border px-2 text-sm"
                      />
                      <button
                        type="submit"
                        className="border-border hover:border-border-strong inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 text-xs"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingTo(null);
                          setDraft("");
                        }}
                        className="text-foreground-faint hover:text-foreground min-h-11 shrink-0 px-1 text-xs"
                      >
                        done
                      </button>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1 pl-3">
                      <button
                        type="button"
                        onClick={() => {
                          play("click");
                          setAddingTo(subject.id);
                        }}
                        className="text-foreground-faint hover:text-foreground min-h-11 px-1 text-xs"
                      >
                        + chapter
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          play("click");
                          onExams(subject.id);
                        }}
                        className="text-foreground-faint hover:text-foreground min-h-11 px-1 text-xs"
                      >
                        exams &amp; target
                      </button>
                      <span className="ml-auto flex items-center gap-1.5 pr-1">
                        <span className="text-foreground-faint text-[11px]">remove subject</span>
                        <HoldToDelete
                          onDelete={() => {
                            study.archiveSubject(subject.id);
                            setExpanded(null);
                          }}
                          label={`Remove ${subject.name}`}
                          hint="hold"
                          size={26}
                        />
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.li>
          );
        })}
      </ul>

      <form
        className="border-border/70 mt-3 flex items-center gap-2 border-t pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = newSubject.trim();
          if (!trimmed) return;
          play("commit");
          const created = study.createSubject(trimmed);
          setNewSubject("");
          if (created) setExpanded(created.id);
        }}
      >
        <input
          value={newSubject}
          onChange={(e) => setNewSubject(e.target.value)}
          placeholder="New subject"
          aria-label="New subject"
          className="border-border bg-background min-h-11 min-w-0 flex-1 rounded-lg border px-2 text-sm"
        />
        <button
          type="submit"
          className="sunset-fill inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset"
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

/**
 * One chapter, with everything that can be done to it.
 *
 * The controls that change PLANNING behaviour — the planning-unit flag, the
 * marks — sit behind one more tap, because they are rarer than renaming and a
 * row with six controls at 320 px is a row you cannot hit any of.
 */
function NodeRow({ node, api, demo }: { node: NodeInTree; api: PlanApi; demo: boolean }) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const [open, setOpen] = useState(false);
  const study = api.study;
  const db = useLibrary(demo);

  /*
   * `P2-S-46`, and acceptance criterion 12: the CONFIDENCE TIER IS VISIBLE per
   * chapter, not only on a plan row. A student needs to be able to look at a
   * chapter and see whether the number attached to it rests on a mock paper, on
   * graded cards, or on their own say-so — because that is what tells them
   * whether to argue with it.
   */
  const state = open ? api.retentionFor(node.id) : null;

  return (
    <li
      className={cn(
        "flex flex-col",
        node.depth === 1 && "pl-4",
        node.depth === 2 && "pl-8",
        node.depth >= 3 && "pl-12",
      )}
    >
      <div className="flex items-center gap-1">
        <InlineRename
          value={node.name}
          label="Chapter name"
          onRename={(name) => study.renameNode(node.id, name)}
          className="flex-1 text-foreground-weak"
        />
        <button
          type="button"
          onClick={() => {
            play("click");
            setOpen((v) => !v);
          }}
          aria-expanded={open}
          aria-label={`Options for ${node.name}`}
          className="text-foreground-faint hover:text-foreground flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <Doodle slug="setting" size={13} />
        </button>
        <HoldToDelete
          onDelete={() => study.archiveNode(node.id)}
          label={`Remove ${node.name}`}
          hint="hold"
          size={24}
        />
      </div>

      <motion.div
        initial={false}
        animate={{ gridTemplateRows: open ? "1fr" : "0fr" }}
        transition={reduce ? { duration: durations.none } : springs.panel}
        className="grid overflow-hidden"
      >
        <div className="min-h-0">
          <div className="border-border/60 mt-1 mb-2 flex flex-col gap-2 rounded-lg border p-2">
            <div>
              <SheetLabel>Plan against this</SheetLabel>
              <button
                type="button"
                aria-pressed={node.planningUnit}
                onClick={() => {
                  play("click");
                  study.updateNode(node.id, { planningUnit: !node.planningUnit });
                }}
                className={cn(
                  "transition-token-colors inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-xs",
                  node.planningUnit
                    ? "border-foreground text-foreground"
                    : "border-border text-foreground-weak",
                )}
              >
                <Doodle slug={node.planningUnit ? "tick" : "square"} size={12} />
                {node.planningUnit ? "A planning unit" : "Structure only"}
              </button>
              {/*
               * `P2-S-07` — the flag moves at any time and REWRITES NOTHING.
               * Sessions attach to node ids and every figure is derived on read,
               * so history simply re-aggregates at the new level.
               */}
              <p className="text-foreground-faint mt-1 text-[11px]">
                Sessions and the plan attach to planning units. Changing this keeps every hour you
                have already logged.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="text-foreground-faint flex items-center gap-1.5 text-[11px]">
                worth
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={node.marks ?? ""}
                  placeholder="—"
                  aria-label={`Marks ${node.name} is worth`}
                  onChange={(e) =>
                    study.updateNode(node.id, {
                      marks: e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="border-border bg-background min-h-11 w-16 rounded-lg border px-2 text-sm tabular-nums"
                />
                marks
              </label>
              <button
                type="button"
                aria-pressed={node.priority > 0}
                onClick={() => {
                  play("click");
                  study.updateNode(node.id, { priority: node.priority > 0 ? 0 : 1 });
                }}
                className={cn(
                  "transition-token-colors inline-flex min-h-11 items-center rounded-full border px-3 text-xs",
                  node.priority > 0
                    ? "border-foreground text-foreground"
                    : "border-border text-foreground-weak",
                )}
              >
                {node.priority > 0 ? "High priority" : "Normal priority"}
              </button>
            </div>

            {/*
             * `P2-S-16`, `P2-S-17` — LINKING A DECK IS THE CARD BRIDGE.
             *
             * It is what lets a chapter reach `measured`: the tier-2 estimate
             * consumes the real FSRS state of real graded cards (P2.md 4.4).
             * The link lived in the repository with nothing calling it, so the
             * bridge existed and was unreachable — a data layer with no screen.
             *
             * Non-destructive both ways (`P2-S-17`): unlinking edits this list
             * and cannot reach a card; removing the chapter leaves every deck
             * exactly where it is.
             */}
            <div>
              <SheetLabel>
                Cards for this chapter
                {state ? ` · evidence: ${CONFIDENCE_COPY[state.confidence]}` : ""}
              </SheetLabel>
              {db.decks.length === 0 ? (
                <p className="text-foreground-faint text-[11px]">
                  No decks yet. Make one under Cards and it can be linked here.
                </p>
              ) : (
                <ul className="border-border/60 max-h-40 overflow-y-auto rounded-lg border p-1">
                  {db.decks.map((deck) => {
                    const linked = node.deckIds.includes(deck.id);
                    return (
                      <li key={deck.id}>
                        <button
                          type="button"
                          aria-pressed={linked}
                          onClick={() => {
                            play("click");
                            study.linkDeck(node.id, deck.id, !linked);
                          }}
                          className={cn(
                            "flex min-h-11 w-full items-center gap-2 rounded-md px-2 text-left text-xs",
                            linked ? "bg-surface-raised text-foreground" : "text-foreground-weak",
                          )}
                        >
                          <Doodle slug={linked ? "tick" : "square"} size={12} />
                          <span className="truncate">{deck.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {state && (
                <p className="text-foreground-faint mt-1 text-[11px]">
                  {!state.covered
                    ? "Not started — this is not a low score, it is a different thing."
                    : `${Math.round((state.retention ?? 0) * 100)}% recall now, ${
                        CONFIDENCE_COPY[state.confidence]
                      }.${
                        state.confidence === "measured"
                          ? ""
                          : " Link a deck or record a paper to measure it."
                      }`}
                </p>
              )}
            </div>

            <div>
              <SheetLabel>What kind of thing is it?</SheetLabel>
              <div className="flex flex-wrap gap-1.5">
                {NODE_KINDS.map((kind: NodeKind) => (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={node.kind === kind}
                    onClick={() => {
                      play("click");
                      study.updateNode(node.id, { kind });
                    }}
                    className={cn(
                      "transition-token-colors inline-flex min-h-11 items-center rounded-full border px-3 text-xs capitalize",
                      node.kind === kind
                        ? "border-foreground text-foreground"
                        : "border-border text-foreground-weak",
                    )}
                  >
                    {kind}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </li>
  );
}
