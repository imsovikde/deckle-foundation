/**
 * `ActorContext` — TRD §8.2, verbatim in shape.
 *
 * THE ONE RULE THAT MATTERS (TRD AZ-01): `userId` derives EXCLUSIVELY from a
 * verified session or token. Any `userId`, `ownerId` or `accountId` arriving in
 * a path, query string, body or header is untrusted input — it is ignored, or
 * validated to equal the session's user, and it never reaches this type.
 *
 * Authentication is not built yet (P1 explicitly excludes it), so today the
 * context is INJECTED at the edge rather than derived from a session. That is a
 * placeholder for the derivation, not a placeholder for the check: everything
 * downstream already requires a real context and cannot be called without one.
 */

export type UserId = string;
export type SessionId = string;

/**
 * Scopes gate what a token may do at all, before ownership is considered.
 * Narrow by default: a context with no scopes can do nothing.
 */
export type Scope =
  | "habits:read"
  | "habits:write"
  /**
   * Study gets its OWN pair rather than borrowing `habits:*`.
   *
   * Nothing is shared by default (rule 12), and a partner granted sight of
   * someone's habits has not thereby been granted their syllabus, their exam
   * dates, or how many hours they actually managed last week. Reusing the habit
   * scope would make that grant impossible to express — the two would be one
   * switch, and the narrower choice would simply not exist.
   */
  | "study:read"
  | "study:write"
  | "events:read"
  | "events:write"
  | "library:read"
  | "library:write"
  | "export";

export const ALL_SCOPES: readonly Scope[] = [
  "habits:read",
  "habits:write",
  "study:read",
  "study:write",
  "events:read",
  "events:write",
  "library:read",
  "library:write",
  "export",
];

export type ActorContext = {
  /** From the verified session ONLY. Never from request input (AZ-01). */
  readonly userId: UserId;
  readonly sessionId: SessionId;
  /** Authenticator assurance level. */
  readonly aal: 1 | 2;
  /** Epoch ms. Injected, never read from an ambient clock. */
  readonly lastAuthenticatedAt: number;
  readonly scopes: readonly Scope[];
  readonly riskScore: number;
  readonly ipHash: string;
  readonly deviceId?: string;
  readonly requestId: string;
};

/**
 * The resource an action is being taken against.
 *
 * `ownerId` is what the STORE says owns the row, never what the caller claims.
 * Omitting it means "not a specific row yet" — a create, or a list that
 * `authorize` will scope with its row filter.
 */
export type ResourceType =
  | "HABIT"
  | "HABIT_LOG"
  /** A study subject, and the recursive planning nodes under it (`P2-S-06`). */
  | "STUDY_SUBJECT"
  | "STUDY_NODE"
  /**
   * A dated exam on a subject, with its scope and its stored goal (`P2-S-33`,
   * `P2-S-48`). Its own type rather than a field on the subject, because a
   * subject carries SEVERAL papers and each has its own syllabus.
   */
  | "STUDY_EXAM"
  | "EVENT"
  | "FOLDER"
  | "DECK"
  | "CARD"
  | "ACCOUNT";

export type Resource = {
  readonly type: ResourceType;
  readonly id?: string;
  readonly ownerId?: UserId;
};

export type Action = "read" | "create" | "update" | "delete" | "aggregate" | "export";
