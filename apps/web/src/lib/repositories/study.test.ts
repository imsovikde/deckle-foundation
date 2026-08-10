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
import {
  effectiveEvents,
  focusedByDay,
  liveMistakes,
  mistakes,
  practiceTests,
  studySessions,
} from "@anneal/domain";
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

/* ------------------------------------------------------------------ */
/* S8a — boards, and the promise that a preset only SEEDS              */
/* ------------------------------------------------------------------ */

describe("board presets (P2-S-02, P2-S-05)", () => {
  it("seeds CBSE Class 12 Science as ordinary, deletable nodes", () => {
    const repo = build();
    const me = actor("me");

    const created = repo.seedBoard(me, { boardId: "cbse", programmeId: "cbse-12-science" });
    expect(created.length).toBeGreaterThan(4);

    const physics = created.find((s) => s.name === "Physics")!;
    expect(physics).toBeDefined();

    const chapters = repo.nodes(me).filter((n) => n.subjectId === physics.id && n.planningUnit);
    expect(chapters.length).toBeGreaterThan(10);

    // Ordinary rows: loggable immediately, renameable, and deletable. Deleting
    // HALF of them leaves the rest untouched — the acceptance criterion this
    // exists to hold (`P2.md` §11.1).
    const first = chapters[0]!;
    expect(repo.log(me, session(first.id))).not.toBeNull();
    expect(repo.renameNode(me, first.id, "Renamed")?.name).toBe("Renamed");

    const doomed = chapters.slice(0, Math.floor(chapters.length / 2));
    for (const n of doomed) repo.archiveNode(me, n.id);

    const left = repo.nodes(me).filter((n) => n.subjectId === physics.id && n.planningUnit);
    expect(left).toHaveLength(chapters.length - doomed.length);
    // And the session survives its node being archived (`P2-S-32`).
    expect(studySessions(repo.events(me))).toHaveLength(1);
  });

  it("expresses the IB DP core, which is not a subject and not optional", () => {
    const repo = build();
    const me = actor("me");
    const created = repo.seedBoard(me, { boardId: "ib", programmeId: "ib-dp" });
    const names = created.map((s) => s.name);
    expect(names).toContain("Theory of Knowledge");
    expect(names).toContain("Extended Essay");
    expect(names).toContain("CAS");

    // Each is loggable on day one, which is the whole test: the core is held by
    // the same recursion as everything else, with no special case anywhere.
    for (const core of created.filter((s) => s.name === "CAS")) {
      const node = repo.nodes(me).find((n) => n.subjectId === core.id && n.planningUnit);
      expect(node).toBeDefined();
      expect(repo.log(me, session(node!.id))).not.toBeNull();
    }
  });

  it("preserves the book -> chapter parent chain a preset declares", () => {
    const repo = build();
    const me = actor("me");
    repo.seedBoard(me, { boardId: "cbse", programmeId: "cbse-10" });
    const nodes = repo.nodes(me);
    const books = nodes.filter((n) => n.kind === "book");
    expect(books.length).toBeGreaterThan(0);
    for (const b of books) {
      // A book is structure, not a planning unit — the chapters under it are.
      expect(b.planningUnit).toBe(false);
      expect(nodes.some((n) => n.parentId === b.id)).toBe(true);
    }
  });

  it("refuses an unknown board rather than creating something arbitrary", () => {
    const repo = build();
    const me = actor("me");
    expect(repo.seedBoard(me, { boardId: "nope", programmeId: "nope" })).toEqual([]);
    expect(repo.seedBoard(me, { boardId: "cbse", programmeId: "not-a-programme" })).toEqual([]);
    expect(repo.subjects(me)).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* S8a — exams                                                         */
/* ------------------------------------------------------------------ */

describe("exams (P2-S-33 … P2-S-35, P2-S-48 … P2-S-50)", () => {
  it("carries several papers per subject, each with its own syllabus", () => {
    const repo = build();
    const me = actor("me");
    const { subject, node } = seed(repo, me);
    const second = repo.createNode(me, { subjectId: subject.id, name: "Optics" })!;

    const preBoard = repo.createExam(me, {
      subjectId: subject.id,
      name: "Pre-board",
      date: "2026-12-01",
      scope: { kind: "nodes", nodeIds: [node.id] },
    })!;
    const board = repo.createExam(me, {
      subjectId: subject.id,
      name: "Board",
      date: "2027-03-01",
    })!;

    expect(repo.exams(me)).toHaveLength(2);
    expect(preBoard.scope).toEqual({ kind: "nodes", nodeIds: [node.id] });
    expect(board.scope).toEqual({ kind: "all" });
    // The subset is the point: `second` is outside the pre-board's syllabus.
    expect(preBoard.scope.kind === "nodes" && preBoard.scope.nodeIds).not.toContain(second.id);
  });

  it("refuses a scope naming a node the actor does not own (AZ-06)", () => {
    const repo = build();
    const me = actor("me");
    const them = actor("them");
    const mine = seed(repo, me);
    const theirs = seed(repo, them, "Chemistry");

    expect(
      repo.createExam(me, {
        subjectId: mine.subject.id,
        name: "Snoop",
        date: "2027-01-01",
        scope: { kind: "nodes", nodeIds: [theirs.node.id] },
      }),
    ).toBeNull();
    expect(repo.exams(me)).toEqual([]);
  });

  it("edits a goal forever, and stores the target score without scoring it", () => {
    const repo = build();
    const me = actor("me");
    const { subject } = seed(repo, me);
    const exam = repo.createExam(me, {
      subjectId: subject.id,
      name: "Board",
      date: "2027-03-01",
    })!;
    expect(exam.goal.targetRetention).toBe(0.9);
    expect(exam.goal.targetScore).toBeNull();

    const moved = repo.updateExam(me, exam.id, {
      date: "2027-02-17",
      goal: { targetScore: 95, maxScore: 100 },
    })!;
    expect(moved.date).toBe("2027-02-17");
    expect(moved.goal.targetScore).toBe(95);
    // `P2-S-50` — nothing derived from it. The DTO has no projected field, and
    // this assertion is what stops one being added without a deliberate change.
    expect(Object.keys(moved.goal).sort()).toEqual([
      "coverageBy",
      "maxScore",
      "targetRetention",
      "targetScore",
    ]);
  });

  it("clamps the target retention to the band, in the domain (P2-S-14)", () => {
    const repo = build();
    const me = actor("me");
    const { subject } = seed(repo, me);
    expect(repo.setTargetRetention(me, subject.id, 0.5)?.targetRetention).toBe(0.7);
    expect(repo.setTargetRetention(me, subject.id, 1.5)?.targetRetention).toBe(0.98);
    expect(repo.setTargetRetention(me, subject.id, 0.85)?.targetRetention).toBe(0.85);
  });

  it("keeps exams out of another actor's reach", () => {
    const repo = build();
    const me = actor("me");
    const them = actor("them");
    const { subject } = seed(repo, me);
    const exam = repo.createExam(me, {
      subjectId: subject.id,
      name: "Board",
      date: "2027-03-01",
    })!;
    expect(repo.exams(them)).toEqual([]);
    expect(repo.updateExam(them, exam.id, { name: "Hijacked" })).toBeNull();
    expect(repo.deleteExam(them, exam.id)).toBe(false);
    expect(repo.exams(me)[0]!.name).toBe("Board");
  });
});

/* ------------------------------------------------------------------ */
/* S8b — the record: past days, tests, mistakes                        */
/* ------------------------------------------------------------------ */

describe("past-day correction (P2-S-40)", () => {
  it("logs onto a past day and the correction appends rather than mutates", () => {
    const repo = build();
    const me = actor("me");
    const { node } = seed(repo, me);

    const first = repo.log(me, session(node.id, { attributedDay: "2026-07-04" }))!;
    expect(focusedByDay(repo.events(me))["2026-07-04"]).toBe(120);

    const amended = repo.log(
      me,
      session(node.id, {
        attributedDay: "2026-07-04",
        payload: { type: "study", startMinute: 540, endMinute: 660, breakMinutes: 30 },
        supersedesId: first.id,
      }),
    )!;
    expect(amended.id).not.toBe(first.id);
    // Both events are in the log; only the newer one stands.
    expect(repo.events(me).filter((e) => e.kind === "STUDY_LOGGED")).toHaveLength(2);
    expect(studySessions(repo.events(me))).toHaveLength(1);
    expect(focusedByDay(repo.events(me))["2026-07-04"]).toBe(90);
  });

  it("refuses a second correction to the same event, on a past day too", () => {
    const repo = build();
    const me = actor("me");
    const { node } = seed(repo, me);
    const first = repo.log(me, session(node.id, { attributedDay: "2026-07-04" }))!;
    expect(repo.log(me, session(node.id, { supersedesId: first.id }))).not.toBeNull();
    expect(repo.log(me, session(node.id, { supersedesId: first.id }))).toBeNull();
    expect(studySessions(repo.events(me))).toHaveLength(1);
  });

  it("keeps the optional fields through a correction (P2-S-31)", () => {
    const repo = build();
    const me = actor("me");
    const { node } = seed(repo, me);
    const e = repo.log(
      me,
      session(node.id, {
        payload: {
          type: "study",
          startMinute: 540,
          endMinute: 660,
          breakMinutes: 0,
          technique: "recall",
          focus: 4,
          distractions: 2,
          location: "library",
          note: "worked example 3",
        },
      }),
    )!;
    const p = e.payload as { technique?: string; focus?: number; location?: string };
    expect(p.technique).toBe("recall");
    expect(p.focus).toBe(4);
    expect(p.location).toBe("library");
  });
});

describe("practice tests and mistakes (P2-S-51, P2-S-52)", () => {
  it("records which nodes lost marks", () => {
    const repo = build();
    const me = actor("me");
    const { subject, node } = seed(repo, me);
    const second = repo.createNode(me, { subjectId: subject.id, name: "Optics" })!;

    const e = repo.logTest(me, {
      subjectId: subject.id,
      attributedDay: "2026-08-10",
      zone: "Asia/Kolkata",
      payload: {
        type: "test",
        name: "Sample paper 3",
        score: 62,
        maxScore: 70,
        durationMinutes: 180,
        lost: [
          { nodeId: node.id, lostMarks: 6, ofMarks: 20 },
          { nodeId: second.id, lostMarks: 2, ofMarks: 20 },
        ],
      },
    })!;
    expect(e.kind).toBe("STUDY_TEST_LOGGED");
    const stored = practiceTests(repo.events(me));
    expect(stored).toHaveLength(1);
    expect(stored[0]!.payload.lost).toHaveLength(2);
    expect(stored[0]!.id).toBe(e.id);
  });

  it("refuses a test naming another owner's node, and a score above the maximum", () => {
    const repo = build();
    const me = actor("me");
    const them = actor("them");
    const mine = seed(repo, me);
    const theirs = seed(repo, them, "Chemistry");

    const bad = {
      subjectId: mine.subject.id,
      attributedDay: "2026-08-10",
      zone: "Asia/Kolkata",
      payload: {
        type: "test",
        name: "Snoop",
        score: 10,
        maxScore: 20,
        durationMinutes: 60,
        lost: [{ nodeId: theirs.node.id, lostMarks: 1, ofMarks: 5 }],
      },
    };
    expect(repo.logTest(me, bad)).toBeNull();
    expect(
      repo.logTest(me, { ...bad, payload: { ...bad.payload, score: 30, lost: [] } }),
    ).toBeNull();
    expect(practiceTests(repo.events(me))).toHaveLength(0);
  });

  it("attaches a mistake to a node and retires it by later evidence, never deleting it", () => {
    const repo = build();
    const me = actor("me");
    const { node } = seed(repo, me);

    repo.logMistake(me, {
      nodeId: node.id,
      attributedDay: "2026-08-01",
      zone: "Asia/Kolkata",
      payload: { type: "mistake", what: "signs", source: "self" },
    });
    expect(liveMistakes(repo.events(me), node.id)).toHaveLength(1);

    repo.log(
      me,
      session(node.id, {
        attributedDay: "2026-08-05",
        payload: { type: "study", startMinute: 540, endMinute: 600, breakMinutes: 0, rating: 3 },
      }),
    );
    expect(liveMistakes(repo.events(me), node.id)).toHaveLength(0);
    // Retired, not removed — the record of what used to be weak survives.
    expect(mistakes(repo.events(me))).toHaveLength(1);
  });

  it("tombstones a test through the same withdraw path as a session", () => {
    const repo = build();
    const me = actor("me");
    const { subject } = seed(repo, me);
    const e = repo.logTest(me, {
      subjectId: subject.id,
      attributedDay: "2026-08-10",
      zone: "Asia/Kolkata",
      payload: { type: "test", name: "Mock", score: 1, maxScore: 2, durationMinutes: 10, lost: [] },
    })!;
    expect(repo.withdraw(me, e.id)).toBe(true);
    expect(practiceTests(repo.events(me))).toHaveLength(0);
    // The original is still in the log, with its tombstone beside it.
    expect(repo.events(me).filter((x) => x.kind === "STUDY_TEST_LOGGED")).toHaveLength(2);
  });
});
