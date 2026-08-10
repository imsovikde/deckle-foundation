/**
 * Study contracts — PRD §7.7.1 (`P2-S-*`), `docs/P2.md`.
 *
 * ONE definition, validated on both sides of every call (AR-06), exactly as the
 * habit contracts are. Validation is at the boundary and there is no trusted
 * caller.
 */

import { z } from "zod";
import { MINUTES_PER_DAY, STUDY_TECHNIQUES } from "@anneal/domain";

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
 */
export const nodeKindSchema = z.enum(["book", "unit", "chapter", "section", "topic"]);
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
  }),
  /** Set when this entry corrects an earlier one (the log is append-only). */
  supersedesId: z.string().optional(),
});
export type LogStudyInput = z.infer<typeof logStudySchema>;
