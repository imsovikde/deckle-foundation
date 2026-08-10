/**
 * The study repository boundary, proved rather than asserted.
 *
 * The tests that matter most here are the two that guard the LOG, because the
 * log is append-only and a corruption written into it is permanent:
 *
 *   - a correction to an already-corrected event is refused. Allowing it forks
 *     the chain, both corrections then stand, and the session is silently
 *     counted twice in every total derived from it. This was observed in the
 *     browser before the guard existed — a one-hour session reported as 1h 45m.
 *   - archiving structure never touches the sessions logged against it.
 *
 * The rest is the same boundary the habit repository is held to: an actor
 * cannot read another's rows, cannot choose their own `ownerId`, and cannot
 * attach a child to someone else's parent.
 */

import { describe, expect, it } from "vitest";
import { ALL_SCOPES, type ActorContext } from "@anneal/policy";
import { effectiveEvents, focusedByDay, studySessions } from "@anneal/domain";
import { StudyRepository } from "./study.js";
import { createMemoryAdapter } from "./storage.js";

const actor = (userId: string, over: Partial<ActorContext> = {}): ActorContext => ({
  userId,
  sessionId: `session-${userId}`,
  aal: 2,
  lastAuthenticatedAt: 1_700_000_000_000,
  scopes: ALL_SCOPES,
  riskScore: 0,
  ipHash: "hash",
  requestId: "req",
  ...over,
});

const build = () => {
  let t = 1_700_000_000_000;
  let n = 0;
  return new StudyRepository({
    storage: createMemoryAdapter(),
    clock: {
      now() {
        t += 1000;
        return t;
      },
    },
    ids: {
      nextId() {
        n += 1;
        return `0190-${String(n).padStart(6, "0")}`;
      },
    },
  });
};

const session = (nodeId: string, over: Record<string, unknown> = {}) => ({
  nodeId,
  attributedDay: "2026-08-10",
  zone: "Asia/Kolkata",
  payload: { type: "study", startMinute: 540, endMinute: 660, breakMinutes: 0 },
  ...over,
});

/** Create a subject and return its auto-created first node (`P2-S-08`). */
const seed = (repo: StudyRepository, a: ActorContext, name = "Physics") => {
  const subject = repo.createSubject(a, { name });
  const node = repo.nodes(a).find((n) => n.subjectId === subject!.id)!;
  return { subject: subject!, node };
};

/* ------------------------------------------------------------------ */

describe("structure", () => {
  it("creates a loggable node alongside the subject (P2-S-08)", () => {
    const repo = build();
    const me = actor("me");
    const { subject, node } = seed(repo, me);
    expect(node.name).toBe(subject.name);
    expect(node.planningUnit).toBe(true);
    expect(node.parentId).toBeNull();
    expect(repo.log(me, session(node.id))).not.toBeNull();
  });

  it("nests to arbitrary depth (P2-S-06)", () => {
    const repo = build();
    const me = actor("me");
    const { subject, node } = seed(repo, me);
    const child = repo.createNode(me, {
      subjectId: subject.id,
      name: "Ch 4",
      kind: "chapter",
      parentId: node.id,
    });
    const grandchild = repo.createNode(me, {
      subjectId: subject.id,
      name: "Biot–Savart",
      kind: "topic",
      parentId: child!.id,
    });
    expect(grandchild?.parentId).toBe(child!.id);
  });

  it("refuses a node parented to another actor's node (AZ-06)", () => {
    const repo = build();
    const me = actor("me");
    const them = actor("them");
    const mine = seed(repo, me);
    const theirs = seed(repo, them, "Chemistry");
    expect(
      repo.createNode(me, {
        subjectId: mine.subject.id,
        name: "stolen",
        parentId: theirs.node.id,
      }),
    ).toBeNull();
  });

  it("does not leak another actor's subjects or nodes", () => {
    const repo = build();
    const me = actor("me");
    const them = actor("them");
    seed(repo, them, "Chemistry");
    expect(repo.subjects(me)).toEqual([]);
    expect(repo.nodes(me)).toEqual([]);
  });

  it("refuses a session logged against another actor's node (AZ-06)", () => {
    const repo = build();
    const me = actor("me");
    const them = actor("them");
    const theirs = seed(repo, them, "Chemistry");
    expect(repo.log(me, session(theirs.node.id))).toBeNull();
  });
});

describe("the log is sacred (P2-S-32)", () => {
  it("corrects by appending, leaving the original in place", () => {
    const repo = build();
    const me = actor("me");
    const { node } = seed(repo, me);
    const first = repo.log(me, session(node.id))!;
    const fixed = repo.log(
      me,
      session(node.id, {
        payload: { type: "study", startMinute: 540, endMinute: 660, breakMinutes: 20 },
        supersedesId: first.id,
      }),
    );

    expect(fixed).not.toBeNull();
    expect(repo.events(me)).toHaveLength(2);
    const standing = studySessions(repo.events(me));
    expect(standing).toHaveLength(1);
    expect(standing[0]!.payload.breakMinutes).toBe(20);
  });

  it("REFUSES a correction to an already-corrected event", () => {
    const repo = build();
    const me = actor("me");
    const { node } = seed(repo, me);
    const first = repo.log(me, session(node.id))!;

    // Two corrections racing on the same target — a second tap landing on a row
    // mid-exit, or a second tab. The first wins; the second is refused.
    const breakEdit = repo.log(
      me,
      session(node.id, {
        payload: { type: "study", startMinute: 540, endMinute: 660, breakMinutes: 15 },
        supersedesId: first.id,
      }),
    );
    const ratingEdit = repo.log(
      me,
      session(node.id, {
        payload: { type: "study", startMinute: 540, endMinute: 660, breakMinutes: 0, rating: 3 },
        supersedesId: first.id,
      }),
    );

    expect(breakEdit).not.toBeNull();
    expect(ratingEdit).toBeNull();

    // The point of the guard: exactly one session stands, and the day's total
    // is the session's own length, not double it.
    expect(studySessions(repo.events(me))).toHaveLength(1);
    expect(focusedByDay(repo.events(me))["2026-08-10"]).toBe(105);
  });

  it("withdraws by tombstoning, never by removing", () => {
    const repo = build();
    const me = actor("me");
    const { node } = seed(repo, me);
    const first = repo.log(me, session(node.id))!;

    expect(repo.withdraw(me, first.id)).toBe(true);
    expect(repo.events(me)).toHaveLength(2);
    expect(effectiveEvents(repo.events(me))).toHaveLength(0);
  });

  it("refuses to withdraw an already-corrected event", () => {
    const repo = build();
    const me = actor("me");
    const { node } = seed(repo, me);
    const first = repo.log(me, session(node.id))!;
    repo.log(me, session(node.id, { supersedesId: first.id }));
    expect(repo.withdraw(me, first.id)).toBe(false);
  });

  it("refuses to withdraw another actor's session", () => {
    const repo = build();
    const me = actor("me");
    const them = actor("them");
    const theirs = seed(repo, them, "Chemistry");
    const logged = repo.log(them, session(theirs.node.id))!;
    expect(repo.withdraw(me, logged.id)).toBe(false);
  });

  it("keeps the sessions when the structure is archived", () => {
    const repo = build();
    const me = actor("me");
    const { subject, node } = seed(repo, me);
    repo.log(me, session(node.id));

    expect(repo.archiveSubject(me, subject.id)).toBe(true);
    expect(repo.subjects(me)).toEqual([]);
    expect(repo.nodes(me)).toEqual([]);
    // Historical study data is NEVER destroyed — the owner's explicit rule.
    expect(studySessions(repo.events(me))).toHaveLength(1);
  });

  it("archives a node's descendants with it", () => {
    const repo = build();
    const me = actor("me");
    const { subject, node } = seed(repo, me);
    const child = repo.createNode(me, {
      subjectId: subject.id,
      name: "Ch 4",
      parentId: node.id,
    })!;
    repo.createNode(me, { subjectId: subject.id, name: "Biot–Savart", parentId: child.id });

    repo.archiveNode(me, node.id);
    expect(repo.nodes(me)).toEqual([]);
  });
});

describe("ownership is never taken from input", () => {
  it("ignores an ownerId supplied by the caller", () => {
    const repo = build();
    const me = actor("me");
    const subject = repo.createSubject(me, { name: "Physics", ownerId: "victim" });
    expect(subject).not.toBeNull();
    // It landed under the ACTOR, so the victim cannot see it.
    expect(repo.subjects(actor("victim"))).toEqual([]);
    expect(repo.subjects(me)).toHaveLength(1);
  });

  it("denies everything to an actor holding no scopes", () => {
    const repo = build();
    const me = actor("me");
    const { node } = seed(repo, me);
    const scopeless = actor("me", { scopes: [] });

    expect(repo.subjects(scopeless)).toEqual([]);
    expect(repo.nodes(scopeless)).toEqual([]);
    expect(repo.createSubject(scopeless, { name: "x" })).toBeNull();
    expect(repo.log(scopeless, session(node.id))).toBeNull();
  });
});
