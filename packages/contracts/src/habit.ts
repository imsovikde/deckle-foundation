/**
 * Habit contracts — PRD §5 (`H-01` … `H-51`), TRD §12.1.
 *
 * ONE definition, validated on both sides of every call (PRD AR-06). A field
 * typed here is typed everywhere; a schema duplicated in an app package is a
 * schema that will disagree with this one eventually.
 *
 * Validation lives at the boundary and is never skipped for a "trusted" caller.
 * There is no trusted caller.
 */

import { z } from "zod";

/**
 * The five archetypes (PRD §5.1). They share one row silhouette in the
 * interface; what differs is what a completion MEANS.
 */
export const habitTypeSchema = z.enum([
  /** Done / not done. */
  "BINARY",
  /** A numeric target with a direction. */
  "QUANTITATIVE",
  /** A time target, by timer or manual entry. */
  "DURATION",
  /** A composite of N sub-items. */
  "CHECKLIST",
  /**
   * A habit of NOT doing something. Success is the default state and only
   * failure requires action, so the occurrence auto-resolves at day close
   * unless a slip is logged (PRD §5.1, and ZF-1 — a daily tap to record not
   * doing something is friction with no informational value).
   */
  "AVOIDANCE",
]);
export type HabitType = z.infer<typeof habitTypeSchema>;

/**
 * Direction is EXPLICIT on every numeric habit (PRD §5.1 merged decision).
 * Without it "keep social media under 30 minutes" is unrepresentable and every
 * numeric habit is implicitly a build habit.
 */
export const comparatorSchema = z.enum(["AT_LEAST", "AT_MOST"]);
export type Comparator = z.infer<typeof comparatorSchema>;

export const checklistItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(100),
  required: z.boolean().default(true),
});

export const habitConfigSchema = z.object({
  /** `QUANTITATIVE` and `DURATION` only. */
  target: z.number().positive().max(100_000).optional(),
  comparator: comparatorSchema.optional(),
  /**
   * Stored WITH each log entry too (PRD H-13), so a historical chart stays
   * unambiguous even after the habit's unit is changed.
   */
  unit: z.string().max(24).optional(),
  /** `CHECKLIST` only. */
  items: z.array(checklistItemSchema).max(20).optional(),
  minRequired: z.number().int().nonnegative().optional(),
});
export type HabitConfig = z.infer<typeof habitConfigSchema>;

/**
 * Creating a habit. ONLY name and type are required and every other field has a
 * working default (PRD H-01, H-02, ZF-3) — quick-create from a name alone must
 * be one interaction, so nothing else may be mandatory.
 */
export const createHabitSchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: habitTypeSchema.default("BINARY"),
  description: z.string().max(500).optional(),
  config: habitConfigSchema.default({}),
  /** A doodle slug or an emoji. */
  icon: z.string().max(64).default("checklist"),
  colour: z.string().max(32).nullable().default(null),
  /**
   * A texture slug. `null` means "no preference", and the interface derives a
   * stable one from the habit's id — the same rule `colour` already follows, so
   * a habit created from a name alone still looks like itself (ZF-3).
   */
  texture: z.string().max(32).nullable().default(null),
});
export type CreateHabitInput = z.input<typeof createHabitSchema>;

export const updateHabitSchema = createHabitSchema.partial();

/**
 * What a habit looks like leaving the boundary.
 *
 * An OUTPUT DTO, not the stored entity. Serialising an entity directly is how a
 * column added for internal use becomes a field in a public response nobody
 * meant to publish (TRD §12).
 */
export const habitDtoSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  type: habitTypeSchema,
  description: z.string().optional(),
  config: habitConfigSchema,
  icon: z.string(),
  colour: z.string().nullable(),
  texture: z.string().nullable(),
  /** `YYYY-MM-DD`. */
  startDay: z.string(),
  archivedAt: z.string().nullable(),
  order: z.number().int(),
});
export type HabitDto = z.infer<typeof habitDtoSchema>;

/**
 * Logging. `attributedDay` and `zone` come from the caller because only the
 * caller knows what day it is where they are — and both are frozen at write
 * (PRD DM-05).
 */
export const logHabitSchema = z.object({
  habitId: z.string().min(1),
  attributedDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "attributedDay must be YYYY-MM-DD"),
  zone: z.string().min(1).max(64),
  payload: z.discriminatedUnion("type", [
    z.object({ type: z.literal("completed") }),
    z.object({ type: z.literal("skipped"), note: z.string().max(280).optional() }),
    z.object({
      type: z.literal("quantity"),
      value: z.number().finite().nonnegative().max(1_000_000),
      unit: z.string().max(24),
    }),
    z.object({
      type: z.literal("duration"),
      seconds: z.number().int().nonnegative().max(86_400),
    }),
    z.object({
      type: z.literal("checklist"),
      done: z.array(z.string()).max(20),
      total: z.number().int().nonnegative().max(20),
    }),
    z.object({ type: z.literal("avoided") }),
    z.object({ type: z.literal("lapsed") }),
  ]),
  /** Set when this entry corrects an earlier one (the log is append-only). */
  supersedesId: z.string().optional(),
});
export type LogHabitInput = z.infer<typeof logHabitSchema>;
