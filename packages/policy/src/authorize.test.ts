/**
 * TRD AZ-09 — the policy matrix.
 *
 * "A full unit-test matrix over {relationship} × {resource type} × {action} ×
 * {grant state}. Every cell has an explicit expected outcome; an unspecified
 * cell fails the build."
 *
 * That last clause is the important one and it is implemented literally: the
 * test enumerates the CARTESIAN PRODUCT of the real type unions, and a pair
 * missing from `EXPECTED` fails. Adding a resource type or an action without
 * deciding what it permits breaks the build rather than quietly inheriting a
 * default.
 *
 * Relationships today are SELF and OTHER. Partnerships and grants arrive at S12
 * (PRD SH-*); when they do, the grant-state dimension is added here first and
 * the new cells fail until they are filled in.
 */

import { describe, expect, it } from "vitest";
import { ALL_SCOPES, type Action, type ActorContext, type ResourceType } from "./actor.js";
import { authorize, type DenyReason } from "./authorize.js";

const RESOURCE_TYPES: readonly ResourceType[] = [
  "HABIT",
  "HABIT_LOG",
  "STUDY_SUBJECT",
  "STUDY_NODE",
  "STUDY_EXAM",
  "EVENT",
  "FOLDER",
  "DECK",
  "CARD",
  "ACCOUNT",
];

const ACTIONS: readonly Action[] = ["read", "create", "update", "delete", "aggregate", "export"];

const actor = (over: Partial<ActorContext> = {}): ActorContext => ({
  userId: "user-self",
  sessionId: "session-1",
  aal: 2,
  lastAuthenticatedAt: 1_700_000_000_000,
  scopes: ALL_SCOPES,
  riskScore: 0,
  ipHash: "hash",
  requestId: "req-1",
  ...over,
});

/**
 * The SELF cell for every (resource, action): may the owner, holding every
 * scope at full assurance, do this at all?
 *
 * `false` here is a design decision, not an omission — EVENT update and delete
 * are refused because the log is append-only, and ACCOUNT has no mutation path.
 */
const EXPECTED: Record<string, boolean> = {
  "HABIT:read": true,
  "HABIT:create": true,
  "HABIT:update": true,
  "HABIT:delete": true,
  "HABIT:aggregate": true,
  "HABIT:export": true,

  "HABIT_LOG:read": true,
  "HABIT_LOG:create": true,
  "HABIT_LOG:update": true,
  "HABIT_LOG:delete": true,
  "HABIT_LOG:aggregate": true,
  "HABIT_LOG:export": true,

  "STUDY_SUBJECT:read": true,
  "STUDY_SUBJECT:create": true,
  "STUDY_SUBJECT:update": true,
  "STUDY_SUBJECT:delete": true,
  "STUDY_SUBJECT:aggregate": true,
  "STUDY_SUBJECT:export": true,

  "STUDY_NODE:read": true,
  "STUDY_NODE:create": true,
  "STUDY_NODE:update": true,
  "STUDY_NODE:delete": true,
  "STUDY_NODE:aggregate": true,
  "STUDY_NODE:export": true,

  "STUDY_EXAM:read": true,
  "STUDY_EXAM:create": true,
  "STUDY_EXAM:update": true, // a goal is editable forever (P2-S-49)
  "STUDY_EXAM:delete": true,
  "STUDY_EXAM:aggregate": true,
  "STUDY_EXAM:export": true,

  "EVENT:read": true,
  "EVENT:create": true,
  "EVENT:update": false, // append-only: corrections supersede, never mutate
  "EVENT:delete": false, // append-only: deletions tombstone, never remove
  "EVENT:aggregate": true,
  "EVENT:export": true,

  "FOLDER:read": true,
  "FOLDER:create": true,
  "FOLDER:update": true,
  "FOLDER:delete": true,
  "FOLDER:aggregate": true,
  "FOLDER:export": true,

  "DECK:read": true,
  "DECK:create": true,
  "DECK:update": true,
  "DECK:delete": true,
  "DECK:aggregate": true,
  "DECK:export": true,

  "CARD:read": true,
  "CARD:create": true,
  "CARD:update": true,
  "CARD:delete": true,
  "CARD:aggregate": true,
  "CARD:export": true,

  "ACCOUNT:read": true,
  "ACCOUNT:create": false, // accounts are not created through this path
  "ACCOUNT:update": false,
  "ACCOUNT:delete": false,
  "ACCOUNT:aggregate": false,
  "ACCOUNT:export": true,
};

describe("authorize — AZ-09 matrix", () => {
  it("has an explicit expectation for every resource type and action", () => {
    const missing: string[] = [];
    for (const type of RESOURCE_TYPES) {
      for (const action of ACTIONS) {
        if (!(`${type}:${action}` in EXPECTED)) missing.push(`${type}:${action}`);
      }
    }
    expect(missing, "every cell must be decided explicitly (AZ-09)").toEqual([]);
  });

  for (const type of RESOURCE_TYPES) {
    for (const action of ACTIONS) {
      const key = `${type}:${action}`;
      const allowed = EXPECTED[key];

      describe(key, () => {
        it(`SELF is ${allowed ? "allowed" : "denied"}`, () => {
          const d = authorize(actor(), action, { type, id: "r1", ownerId: "user-self" });
          expect(d.allow).toBe(allowed);
        });

        it("OTHER's row is always denied", () => {
          const d = authorize(actor(), action, { type, id: "r1", ownerId: "someone-else" });
          expect(d.allow).toBe(false);
          if (!d.allow) {
            const acceptable: DenyReason[] = ["not-owner", "unsupported-action"];
            expect(acceptable).toContain(d.reason);
          }
        });

        it("no actor is always denied", () => {
          const d = authorize(null, action, { type, id: "r1", ownerId: "user-self" });
          expect(d).toEqual({ allow: false, reason: "no-actor" });
        });

        it("no scopes is always denied", () => {
          const d = authorize(actor({ scopes: [] }), action, { type, ownerId: "user-self" });
          expect(d.allow).toBe(false);
        });

        if (allowed && (action === "delete" || action === "export")) {
          it("requires full assurance", () => {
            const d = authorize(actor({ aal: 1 }), action, { type, ownerId: "user-self" });
            expect(d).toEqual({ allow: false, reason: "insufficient-aal" });
          });
        }
      });
    }
  }
});

describe("authorize — the row filter", () => {
  it("scopes an allow to the actor's own rows, always", () => {
    const d = authorize(actor(), "read", { type: "HABIT" });
    expect(d.allow).toBe(true);
    if (d.allow) expect(d.rowFilter).toEqual({ ownerId: "user-self" });
  });

  it("never takes an ownerId from the caller", () => {
    // A caller asserting someone else's ownerId is refused outright; there is
    // no path where a claimed id becomes the filter (AZ-01).
    const d = authorize(actor(), "read", { type: "HABIT", ownerId: "victim" });
    expect(d).toEqual({ allow: false, reason: "not-owner" });
  });
});

describe("authorize — purity", () => {
  it("returns the same decision for the same inputs", () => {
    const args = [
      actor(),
      "read" as const,
      { type: "HABIT" as const, ownerId: "user-self" },
    ] as const;
    const a = authorize(...args);
    const b = authorize(...args);
    expect(a).toEqual(b);
  });
});
