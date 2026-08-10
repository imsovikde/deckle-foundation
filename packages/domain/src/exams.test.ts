/**
 * Exams, scope, and the board table.
 *
 * The scope tests are the ones that matter. `P2-S-33`'s subset syllabus and
 * `P2-S-34`'s "nearest exam whose scope contains it" are what stop the planner
 * pulling a whole book forward for a pre-board that covers half of it, and both
 * are quiet failures — the plan looks plausible and revises the wrong chapters.
 */

import { describe, expect, it } from "vitest";
import {
  BOARD_PRESETS,
  addDays,
  boardById,
  clampTargetRetention,
  dayNumber,
  daysBetween,
  examCountdown,
  examCoversNode,
  governingExam,
  parentMap,
  programmeById,
  seedPlan,
  seedSize,
  upcomingExams,
  type Exam,
} from "./index.js";

const nodes = [
  { id: "book", parentId: null },
  { id: "ch1", parentId: "book" },
  { id: "ch2", parentId: "book" },
  { id: "sec1", parentId: "ch1" },
  { id: "loose", parentId: null },
];
const parents = parentMap(nodes);

const exam = (over: Partial<Exam>): Exam => ({
  id: "e1",
  subjectId: "physics",
  name: "Paper",
  date: "2027-03-01",
  startMinute: null,
  weight: 1,
  scope: { kind: "all" },
  goal: { targetRetention: 0.9, coverageBy: null, targetScore: null, maxScore: null },
  ...over,
});

describe("day arithmetic", () => {
  it("counts whole days across a month and a year boundary", () => {
    expect(daysBetween("2026-08-10", "2026-08-20")).toBe(10);
    expect(daysBetween("2026-12-25", "2027-01-05")).toBe(11);
    expect(daysBetween("2027-03-01", "2026-08-10")).toBe(-203);
  });

  it("survives a leap day, which a naive 365-day step does not", () => {
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
    expect(addDays("2028-02-28", 2)).toBe("2028-03-01");
  });

  it("round-trips a day through its number", () => {
    expect(addDays("2026-08-10", 0)).toBe("2026-08-10");
    expect(dayNumber("2026-08-10")).toBe(dayNumber("2026-08-09") + 1);
  });
});

describe("scope (P2-S-33)", () => {
  it("an `all` scope covers everything in the subject", () => {
    for (const n of nodes) expect(examCoversNode(exam({}), n.id, parents)).toBe(true);
  });

  it("naming a book puts every chapter inside it in scope, by inheritance", () => {
    const e = exam({ scope: { kind: "nodes", nodeIds: ["book"] } });
    expect(examCoversNode(e, "book", parents)).toBe(true);
    expect(examCoversNode(e, "ch1", parents)).toBe(true);
    expect(examCoversNode(e, "sec1", parents)).toBe(true);
    expect(examCoversNode(e, "loose", parents)).toBe(false);
  });

  it("naming one chapter does not pull in its siblings", () => {
    const e = exam({ scope: { kind: "nodes", nodeIds: ["ch1"] } });
    expect(examCoversNode(e, "ch1", parents)).toBe(true);
    expect(examCoversNode(e, "sec1", parents)).toBe(true);
    expect(examCoversNode(e, "ch2", parents)).toBe(false);
  });

  it("terminates on a corrupted parent cycle instead of hanging", () => {
    const cyclic = parentMap([
      { id: "a", parentId: "b" },
      { id: "b", parentId: "a" },
    ]);
    expect(examCoversNode(exam({ scope: { kind: "nodes", nodeIds: ["z"] } }), "a", cyclic)).toBe(
      false,
    );
  });
});

describe("governing exam (P2-S-34)", () => {
  const preBoard = exam({
    id: "pre",
    date: "2026-12-01",
    scope: { kind: "nodes", nodeIds: ["ch1"] },
  });
  const board = exam({ id: "board", date: "2027-03-01" });
  const past = exam({ id: "past", date: "2026-01-01" });
  const all = [past, board, preBoard];

  it("picks the nearest FUTURE exam whose scope contains the node", () => {
    expect(governingExam(all, "ch1", "physics", parents, "2026-08-10")?.id).toBe("pre");
  });

  it("does not pull a node forward for an exam that does not cover it", () => {
    expect(governingExam(all, "ch2", "physics", parents, "2026-08-10")?.id).toBe("board");
  });

  it("ignores a paper that has already been sat", () => {
    expect(governingExam([past], "ch1", "physics", parents, "2026-08-10")).toBeNull();
  });

  it("ignores another subject's papers entirely", () => {
    expect(governingExam(all, "ch1", "chemistry", parents, "2026-08-10")).toBeNull();
  });

  it("counts today's paper as still ahead", () => {
    expect(upcomingExams([exam({ date: "2026-08-10" })], "2026-08-10")).toHaveLength(1);
  });
});

describe("countdown (P2-S-35)", () => {
  it("reports days and coverage, and nothing that could become an alarm", () => {
    const c = examCountdown(exam({ date: "2026-09-09" }), "2026-08-10", 20, 5, 0.5);
    expect(c.daysRemaining).toBe(30);
    expect(c.coverage).toBe(0.25);
    // 15 chapters left at half a chapter a day = 30 more days.
    expect(c.projectedCoverageDate).toBe("2026-09-09");
    expect(Object.keys(c)).not.toContain("severity");
    expect(Object.keys(c)).not.toContain("urgency");
  });

  it("says nothing rather than guessing when there is no pace to project from", () => {
    expect(examCountdown(exam({}), "2026-08-10", 20, 5, null).projectedCoverageDate).toBeNull();
    expect(examCountdown(exam({}), "2026-08-10", 20, 5, 0).projectedCoverageDate).toBeNull();
  });

  it("reports `null` coverage for an empty scope rather than 0%", () => {
    expect(examCountdown(exam({}), "2026-08-10", 0, 0, null).coverage).toBeNull();
  });
});

describe("target retention (P2-S-14)", () => {
  it("clamps to the band and survives a non-number", () => {
    expect(clampTargetRetention(0.5)).toBe(0.7);
    expect(clampTargetRetention(0.99)).toBe(0.98);
    expect(clampTargetRetention(0.9)).toBe(0.9);
    expect(clampTargetRetention(Number.NaN)).toBe(0.9);
  });
});

describe("board presets (P2-S-05)", () => {
  it("ships every board the rule names, with Generic as the default", () => {
    const ids = BOARD_PRESETS.map((b) => b.id);
    expect(ids).toEqual(["generic", "cbse", "cisce", "wb", "maharashtra", "cambridge", "ib", "ap"]);
    expect(ids[0]).toBe("generic");
    expect(seedSize(BOARD_PRESETS[0]!.programmes[0]!).subjects).toBe(0);
  });

  it("has unique ids throughout, or `boardById` would silently pick one", () => {
    const boardIds = new Set<string>();
    for (const b of BOARD_PRESETS) {
      expect(boardIds.has(b.id)).toBe(false);
      boardIds.add(b.id);
      const programmeIds = new Set<string>();
      for (const p of b.programmes) {
        expect(programmeIds.has(p.id)).toBe(false);
        programmeIds.add(p.id);
        expect(programmeById(b.id, p.id)).toBe(p);
      }
    }
    expect(boardById("nope")).toBeUndefined();
  });

  it("seeds CBSE Class 9 to 12 with real chapters in every academic subject", () => {
    const cbse = boardById("cbse")!;
    const labels = cbse.programmes.map((p) => p.label);
    for (const grade of ["Class 9", "Class 10", "Class 11 · Science", "Class 12 · Science"]) {
      expect(labels).toContain(grade);
    }
    for (const p of cbse.programmes) {
      const size = seedSize(p);
      expect(size.subjects).toBeGreaterThan(3);
      expect(size.planningUnits).toBeGreaterThan(20);
    }
  });

  it("marks chapters as the planning unit, and books as structure (P2-S-04)", () => {
    const plan = seedPlan(programmeById("cbse", "cbse-10")!);
    const science = plan.find((s) => s.name === "Science")!;
    // Science is a flat chapter list — every node plans.
    expect(science.nodes.every((n) => n.planningUnit)).toBe(true);

    const social = plan.find((s) => s.name === "Social Science")!;
    expect(social.nodes.some((n) => n.kind === "book" && !n.planningUnit)).toBe(true);
    expect(social.nodes.filter((n) => n.planningUnit).every((n) => n.kind === "chapter")).toBe(
      true,
    );
  });

  it("falls back to the leaves where a syllabus has no chapters at all", () => {
    // Cambridge and IB describe units and themes, not chapters. Without the
    // fallback those subjects would seed with NOTHING loggable.
    for (const id of ["cambridge-igcse", "ib-dp", "ap-courses"]) {
      const board = BOARD_PRESETS.find((b) => b.programmes.some((p) => p.id === id))!;
      for (const s of seedPlan(programmeById(board.id, id)!)) {
        expect(s.nodes.some((n) => n.planningUnit)).toBe(true);
      }
    }
  });

  it("gives every child a parent that exists earlier in the flattened plan", () => {
    for (const b of BOARD_PRESETS) {
      for (const p of b.programmes) {
        for (const s of seedPlan(p)) {
          s.nodes.forEach((n, i) => {
            if (n.parentIndex === null) return;
            expect(n.parentIndex).toBeLessThan(i);
            expect(s.nodes[n.parentIndex]).toBeDefined();
          });
        }
      }
    }
  });

  it("holds IB's assessed core, which is the shape test (docs/P2.md §2.4)", () => {
    const dp = programmeById("ib", "ib-dp")!;
    const names = dp.subjects.map((s) => s.name);
    expect(names).toContain("Theory of Knowledge");
    expect(names).toContain("Extended Essay");
    expect(names).toContain("CAS");
  });
});
