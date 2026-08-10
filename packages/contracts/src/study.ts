/**
 * Study contracts — PRD §7.7.1 (`P2-S-*`), `docs/P2.md`.
 *
 * ONE definition, validated on both sides of every call (AR-06), exactly as the
 * habit contracts are. Validation is at the boundary and there is no trusted
 * caller.
 */

import { z } from "zod";
import {
  MAX_TARGET_RETENTION,
  MIN_TARGET_RETENTION,
  MINUTES_PER_DAY,
  NODE_KINDS,
  STUDY_TECHNIQUES,
} from "@anneal/domain";

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");

/* ------------------------------------------------------------------ */
/* Structure — P2-S-06, the recursive node                             */
/* ------------------------------------------------------------------ */

/**
 * `kind` is a LABEL, never a rung (`P2-S-06`).
 *
 * It drives the default icon and the wording of the "add another" affordance and
 * nothing else. No code may branch on it to decide what may contain what —
 * books genuinely disagree about their own shape, and a model that ranks these
 * is wrong for somebody no matter which order it picks.
 *
 * The tuple lives in `@anneal/domain` so the board presets and this schema
 * cannot drift apart; a second copy here would eventually disagree.
 */
export const nodeKindSchema = z.enum(NODE_KINDS);
export type NodeKind = z.infer<typeof nodeKindSchema>;

export const createSubjectSchema = z.object({
  name: z.string().trim().min(1).max(100),
  /** A doodle slug or an emoji. */
  icon: z.string().max(64).default("note"),
  colour: z.string().max(32).nullable().default(null),
});
export type CreateSubjectInput = z.input<typeof createSubjectSchema>;

export const subjectDtoSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  icon: z.string(),
  colour: z.string().nullable(),
  order: z.number().int(),
  archivedAt: z.string().nullable(),
  /**
   * `P2-S-14`. Per-subject, because a language paper and a physics paper do not
   * deserve the same target and forcing one number on both is how a plan becomes
   * impossible.
   */
  targetRetention: z.number().min(MIN_TARGET_RETENTION).max(MAX_TARGET_RETENTION),
});
export type SubjectDto = z.infer<typeof subjectDtoSchema>;

export const createNodeSchema = z.object({
  subjectId: z.string().min(1),
  name: z.string().trim().min(1).max(160),
  kind: nodeKindSchema.default("chapter"),
  /** `null` is a node directly under the subject. Nesting is unbounded. */
  parentId: z.string().nullable().default(null),
  /**
   * Whether sessions and planning attach here (`P2-S-07`).
   *
   * A flag rather than a depth, so a student whose book has no chapters can mark
   * the units instead. Changing it later rewrites nothing — every statistic is
   * derived on read, so history simply re-aggregates.
   */
  planningUnit: z.boolean().default(true),
  /** Marks or weightage where the board publishes it, else `null` (`P2-S-15`). */
  marks: z.number().nonnegative().max(1000).nullable().default(null),
  /** The student's own emphasis where marks are unknown. 0 normal, 1 high. */
  priority: z.number().int().min(0).max(1).default(0),
});
export type CreateNodeInput = z.input<typeof createNodeSchema>;

export const nodeDtoSchema = z.object({
  id: z.string().min(1),
  subjectId: z.string(),
  parentId: z.string().nullable(),
  name: z.string(),
  kind: nodeKindSchema,
  planningUnit: z.boolean(),
  order: z.number().int(),
  archivedAt: z.string().nullable(),
  marks: z.number().nullable(),
  priority: z.number().int(),
  /** Deck ids linked to this node (`P2-S-16`). Empty is the normal case. */
  deckIds: z.array(z.string().min(1)).max(50),
});
export type NodeDto = z.infer<typeof nodeDtoSchema>;

/* ------------------------------------------------------------------ */
/* Sessions — P2-S-25 … P2-S-32, P2-S-54                               */
/* ------------------------------------------------------------------ */

const minuteOfDay = z
  .number()
  .int()
  .min(0)
  .max(MINUTES_PER_DAY - 1);

/**
 * Logging a session.
 *
 * REQUIRED: the node, the arc, the day and the zone. That is `P2-S-54`'s minimum
 * — a node and a duration — plus the two fields only the caller can know
 * (`DM-05`: `attributedDay` and `zone` are frozen at write, never inferred later
 * from the instant).
 *
 * OPTIONAL, and they must stay optional: breaks, rating, technique, note.
 * `P2-S-30` makes the rating skippable and `ZF` outranks the algorithm, so a
 * required-outcome schema would be a defect, not a stricter contract.
 */
export const logStudySchema = z.object({
  nodeId: z.string().min(1),
  attributedDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "attributedDay must be YYYY-MM-DD"),
  zone: z.string().min(1).max(64),
  payload: z.object({
    type: z.literal("study"),
    startMinute: minuteOfDay,
    endMinute: minuteOfDay,
    /** Clamped to the arc on read as well — a stored value is never trusted. */
    breakMinutes: z.number().int().nonnegative().max(MINUTES_PER_DAY).default(0),
    /** Again / Hard / Good / Easy. Absent means skipped, not missing. */
    rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
    technique: z.enum(STUDY_TECHNIQUES).optional(),
    note: z.string().max(500).optional(),
    /* `P2-S-31` — optional, and they stay optional. See `P2-S-54`. */
    focus: z
      .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
      .optional(),
    distractions: z.number().int().nonnegative().max(500).optional(),
    location: z.string().trim().max(80).optional(),
  }),
  /** Set when this entry corrects an earlier one (the log is append-only). */
  supersedesId: z.string().optional(),
});
export type LogStudyInput = z.infer<typeof logStudySchema>;

/**
 * A practice test (`P2-S-51`).
 *
 * `lost` is the field that makes this its own evidence type: which nodes the
 * dropped marks came from. Without it a mock paper is an hour of reading with a
 * number attached.
 */
export const logTestSchema = z.object({
  subjectId: z.string().min(1),
  attributedDay: isoDay,
  zone: z.string().min(1).max(64),
  payload: z.object({
    type: z.literal("test"),
    name: z.string().trim().min(1).max(80),
    score: z.number().nonnegative().max(10_000),
    maxScore: z.number().positive().max(10_000),
    durationMinutes: z.number().int().nonnegative().max(MINUTES_PER_DAY),
    lost: z
      .array(
        z.object({
          nodeId: z.string().min(1),
          lostMarks: z.number().nonnegative().max(10_000),
          ofMarks: z.number().positive().max(10_000),
        }),
      )
      .max(500)
      .default([]),
    note: z.string().max(500).optional(),
  }),
  supersedesId: z.string().optional(),
});
export type LogTestInput = z.infer<typeof logTestSchema>;

/** A mistake against a node (`P2-S-52`). Retired by later evidence, never deleted. */
export const logMistakeSchema = z.object({
  nodeId: z.string().min(1),
  attributedDay: isoDay,
  zone: z.string().min(1).max(64),
  payload: z.object({
    type: z.literal("mistake"),
    what: z.string().trim().min(1).max(300),
    source: z.enum(["test", "card", "self"]).default("self"),
  }),
  supersedesId: z.string().optional(),
});
export type LogMistakeInput = z.infer<typeof logMistakeSchema>;

/* ------------------------------------------------------------------ */
/* Exams and goals — P2-S-33 … P2-S-35, P2-S-48 … P2-S-50              */
/* ------------------------------------------------------------------ */

/**
 * The syllabus an exam actually covers (`P2-S-33`).
 *
 * `nodes` is not an optimisation — a pre-board over half the syllabus is the
 * normal case, and a schema that could only say "this subject has a date" would
 * make the planner pull the entire syllabus forward for it.
 */
export const examScopeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("all") }),
  z.object({ kind: z.literal("nodes"), nodeIds: z.array(z.string().min(1)).min(1).max(500) }),
]);

/**
 * `P2-S-48`. Stored explicitly, because "am I on track?" needs a track.
 *
 * `targetScore` is validated as a plain number and NOTHING consumes it except
 * effort allocation. `P2-S-50`: storing an aspiration is not a licence to score
 * against it, and there is no field here — and no endpoint anywhere — that
 * returns a projected mark.
 */
export const examGoalSchema = z.object({
  targetRetention: z.number().min(MIN_TARGET_RETENTION).max(MAX_TARGET_RETENTION),
  coverageBy: isoDay.nullable().default(null),
  targetScore: z.number().nonnegative().max(10_000).nullable().default(null),
  maxScore: z.number().positive().max(10_000).nullable().default(null),
});

export const createExamSchema = z.object({
  subjectId: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  date: isoDay,
  startMinute: z
    .number()
    .int()
    .min(0)
    .max(MINUTES_PER_DAY - 1)
    .nullable()
    .default(null),
  weight: z.number().positive().max(100).default(1),
  scope: examScopeSchema.default({ kind: "all" }),
  goal: examGoalSchema.optional(),
});
export type CreateExamInput = z.input<typeof createExamSchema>;

export const examDtoSchema = z.object({
  id: z.string().min(1),
  subjectId: z.string(),
  name: z.string(),
  date: isoDay,
  startMinute: z.number().int().nullable(),
  weight: z.number(),
  scope: examScopeSchema,
  goal: examGoalSchema,
});
export type ExamDto = z.infer<typeof examDtoSchema>;

/* ------------------------------------------------------------------ */
/* Board seeding — P2-S-02, P2-S-05                                    */
/* ------------------------------------------------------------------ */

/**
 * Apply a board preset.
 *
 * Only two ids cross the boundary, and they are validated against the shipped
 * table on the far side. Nothing about the preset's CONTENT is accepted from the
 * caller: a client that could post arbitrary subject and chapter trees under the
 * name of a board is a client that can write anything it likes into someone's
 * syllabus with one request (`AZ-06`, deny by default).
 */
export const seedBoardSchema = z.object({
  boardId: z.string().min(1).max(64),
  programmeId: z.string().min(1).max(64),
});
export type SeedBoardInput = z.infer<typeof seedBoardSchema>;
