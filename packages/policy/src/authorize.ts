/**
 * `authorize()` — the SINGLE choke point, TRD §8.2.
 *
 * Every read, write and aggregate in the product passes through this function
 * and nothing else decides access. It is PURE and DETERMINISTIC (AZ-09): same
 * inputs, same decision, no clock, no randomness, no I/O.
 *
 * DENY BY DEFAULT. The function is written as a series of reasons to refuse,
 * ending in a single narrow allow. A resource type or action nobody thought
 * about is refused, not permitted — which is the whole point of writing it this
 * way rather than as a list of permissions.
 *
 * WHAT IT RETURNS, AND WHY IT MATTERS. An allow carries a `rowFilter`. That
 * filter is the ownership predicate, and it is what repositories put INSIDE the
 * query (AZ-04, AZ-08). Callers never hand-write a predicate and never filter
 * after fetching — one missed `.filter()` in application code is a full-table
 * leak, whereas a missing predicate here cannot happen because the repository
 * cannot build a query without one.
 *
 * A deny carries a `reason`. The reason is FOR LOGS. It never reaches a client:
 * the transport turns every deny into a 404 (AZ-07), because telling someone
 * "403, that exists but is not yours" is telling them it exists.
 *
 * @see docs/internal-security.md
 */

import type { Action, ActorContext, Resource, Scope, UserId } from "./actor.js";

/** Reasons are for the audit log. Never serialised to a response. */
export type DenyReason =
  | "no-actor"
  | "insufficient-aal"
  | "missing-scope"
  | "not-owner"
  | "unknown-resource"
  | "unsupported-action";

/**
 * The ownership predicate a repository must place inside its query.
 *
 * It is deliberately a plain object rather than a string: a SQL fragment can be
 * concatenated, dropped or forgotten, and this cannot be any of those without
 * the type system noticing.
 */
export type RowFilter = { readonly ownerId: UserId };

/** `"all"` is the owner reading their own row. Partner masks arrive with S12. */
export type FieldMask = "all" | readonly string[];

export type Decision =
  | { readonly allow: true; readonly rowFilter: RowFilter; readonly fieldMask: FieldMask }
  | { readonly allow: false; readonly reason: DenyReason };

/**
 * Which scope each (resource, action) pair demands.
 *
 * A pair absent from this table is UNSUPPORTED and denied — that is how a new
 * resource type fails closed until someone decides what it needs.
 */
const SCOPE_TABLE: Record<string, Scope> = {
  "HABIT:read": "habits:read",
  "HABIT:aggregate": "habits:read",
  "HABIT:create": "habits:write",
  "HABIT:update": "habits:write",
  "HABIT:delete": "habits:write",
  "HABIT:export": "export",

  "HABIT_LOG:read": "habits:read",
  "HABIT_LOG:aggregate": "habits:read",
  "HABIT_LOG:create": "habits:write",
  "HABIT_LOG:update": "habits:write",
  "HABIT_LOG:delete": "habits:write",
  "HABIT_LOG:export": "export",

  "STUDY_SUBJECT:read": "study:read",
  "STUDY_SUBJECT:aggregate": "study:read",
  "STUDY_SUBJECT:create": "study:write",
  "STUDY_SUBJECT:update": "study:write",
  "STUDY_SUBJECT:delete": "study:write",
  "STUDY_SUBJECT:export": "export",

  "STUDY_NODE:read": "study:read",
  "STUDY_NODE:aggregate": "study:read",
  "STUDY_NODE:create": "study:write",
  "STUDY_NODE:update": "study:write",
  "STUDY_NODE:delete": "study:write",
  "STUDY_NODE:export": "export",

  // Exams answer to `study:*` and never to `habits:*`. A partner granted sight
  // of someone's habits has not been granted their exam timetable (rule 12).
  "STUDY_EXAM:read": "study:read",
  "STUDY_EXAM:aggregate": "study:read",
  "STUDY_EXAM:create": "study:write",
  "STUDY_EXAM:update": "study:write",
  "STUDY_EXAM:delete": "study:write",
  "STUDY_EXAM:export": "export",

  "EVENT:read": "events:read",
  "EVENT:aggregate": "events:read",
  "EVENT:create": "events:write",
  "EVENT:export": "export",

  "FOLDER:read": "library:read",
  "FOLDER:aggregate": "library:read",
  "FOLDER:create": "library:write",
  "FOLDER:update": "library:write",
  "FOLDER:delete": "library:write",
  "FOLDER:export": "export",

  "DECK:read": "library:read",
  "DECK:aggregate": "library:read",
  "DECK:create": "library:write",
  "DECK:update": "library:write",
  "DECK:delete": "library:write",
  "DECK:export": "export",

  "CARD:read": "library:read",
  "CARD:aggregate": "library:read",
  "CARD:create": "library:write",
  "CARD:update": "library:write",
  "CARD:delete": "library:write",
  "CARD:export": "export",

  "ACCOUNT:read": "library:read",
  "ACCOUNT:export": "export",
};

/**
 * The append-only log has no update and no delete, at any authorization level.
 *
 * This is not a permission that happens to be absent — it is a property of the
 * log (PRD §1.3, "the log is sacred"). A correction appends a new row carrying
 * `supersedesId`; a deletion appends a tombstone. Denying it here means no
 * caller can mutate history even holding every scope.
 */
const APPEND_ONLY: readonly string[] = ["EVENT:update", "EVENT:delete"];

export function authorize(
  actor: ActorContext | null | undefined,
  action: Action,
  resource: Resource,
): Decision {
  // Deny before anything else if there is no verified actor. Sessions or policy
  // being unavailable must fail the request, never fall through to a default
  // allow (CLAUDE.md rule 6).
  if (!actor || !actor.userId) return { allow: false, reason: "no-actor" };

  const key = `${resource.type}:${action}`;

  if (APPEND_ONLY.includes(key)) return { allow: false, reason: "unsupported-action" };

  const required = SCOPE_TABLE[key];
  if (!required) return { allow: false, reason: "unsupported-action" };
  if (!actor.scopes.includes(required)) return { allow: false, reason: "missing-scope" };

  // Destructive and exporting actions need a fully authenticated session, not a
  // long-lived low-assurance one.
  if ((action === "delete" || action === "export") && actor.aal < 2) {
    return { allow: false, reason: "insufficient-aal" };
  }

  // If the store told us who owns the row, it must be this actor. A caller
  // CLAIMING an ownerId never reaches here — repositories pass what they read,
  // and for anything not yet read the row filter does the work instead.
  if (resource.ownerId !== undefined && resource.ownerId !== actor.userId) {
    return { allow: false, reason: "not-owner" };
  }

  return { allow: true, rowFilter: { ownerId: actor.userId }, fieldMask: "all" };
}

/**
 * Every (resource, action) pair the policy knows about, for the AZ-09 matrix
 * test. Exported so the test enumerates the real table rather than a copy of
 * it that could drift.
 */
export const POLICY_KEYS: readonly string[] = Object.keys(SCOPE_TABLE);
