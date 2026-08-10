/**
 * TIER 2 — the planning node's retention estimate. `P2-S-11` … `P2-S-14`,
 * `P2-S-46`, `docs/P2.md` §4.2 and §4.3.
 *
 * THIS IS NOT FSRS AND MUST NEVER BE CALLED FSRS — not in the code, not in the
 * UI, not in a comment. FSRS's twenty-one parameters are fitted to ATOMIC GRADED
 * RECALLS: one prompt, one answer, one of four grades. A chapter is not that.
 * Forty pages of thermodynamics does not decay on the curve of one cloze
 * deletion, and running card-fitted parameters over a chapter produces a
 * confident number with nothing underneath it. That was the first draft's
 * mistake and it is corrected, permanently (`docs/P2.md` §12).
 *
 * WHAT THIS IS INSTEAD: an aggregate over evidence, where each KIND of evidence
 * carries a stated strength, and the model reports how much it is resting on.
 * It CONSUMES tier 1 — a node with linked decks is estimated from the real
 * retrievability of its real cards, which is what makes §4.4's card bridge
 * load-bearing rather than decorative, and what makes `measured` a tier a node
 * can actually reach.
 *
 * WHAT IT SHARES WITH TIER 1: the SHAPE of the curve, and only that. A power law
 * rather than an exponential is a general property of human forgetting, not
 * something FSRS invented, and "stability = days until recall falls to 90%" is
 * the definition that makes the inversion in `P2-S-13` mean anything. The
 * CONSTANTS are this model's own, in one versioned block below.
 *
 * PURITY (AR-02 / AR-04). No clock, no randomness, no I/O. Every date is passed
 * in, so replaying the log to a past date is exact — which `P2-S-47` requires,
 * because historical mastery is produced by replay and never by a stored
 * snapshot.
 */

import { addDays, dayNumber, daysBetween } from "./exams.js";
import { retrievability as cardRetrievability, type Memory } from "./fsrs.js";
import {
  focusedMinutes,
  isMistake,
  isPracticeTest,
  isStudySession,
  type StudyRating,
  type StudyTechnique,
} from "./study.js";
import { effectiveEvents, type LoggedEvent } from "./event-log.js";

/* ------------------------------------------------------------------ */
/* The model's constants — one place, versioned (the P2-S-45 discipline) */
/* ------------------------------------------------------------------ */

/**
 * Every number this estimator uses, together, so tuning it is one reviewable
 * act rather than a hunt through call sites — the same discipline `P2-S-45`
 * imposes on the planner weights, applied here because the same argument holds.
 *
 * `version` is bumped whenever a value changes, so a chart drawn from a replay
 * can say which model produced it.
 */
export const NODE_MODEL = {
  version: 1,

  /**
   * The power-law exponent for aggregate material.
   *
   * Steeper than a single card's, and deliberately so: a chapter is many
   * overlapping facts, and the ones that go first take the chapter's usable
   * recall down with them well before the last of them is gone. Still a POWER
   * law — an exponential decays far too fast in the tail and would keep
   * resurfacing chapters a student genuinely still knows, which is the fastest
   * way to make a plan feel wrong.
   */
  decay: -0.2,

  /** Days of stability one passive reading session earns from nothing. */
  baseStability: 1.4,

  /**
   * Multiplicative stability gain per evidence event, before damping.
   *
   * The ORDER is `P2-S-11`'s evidence table and is not negotiable: a practice
   * test is retrieval under conditions closest to the thing being predicted,
   * graded cards are real recalls, a self-rating is honest but systematically
   * optimistic, a retrieval session is evidence of unknown size, and reading
   * alone is `low utility` (§2.1) — it moves coverage and barely moves
   * retention, and the model must not pretend otherwise.
   */
  gain: {
    test: 2.6,
    card: 2.2,
    rated: 1.8,
    retrieval: 1.55,
    passive: 1.15,
  },

  /**
   * How much credit a repeat earns when it comes too soon.
   *
   * THIS IS THE ANTI-CRAMMING TERM AND IT IS THE POINT OF THE WHOLE MODEL
   * (`P-6`). Massed practice produces strong short-term performance and poor
   * retention, which is exactly why it feels productive. Credit scales with the
   * gap as a fraction of the stability already earned, so a fourth hour on the
   * same chapter on the same day earns a tenth of what the first did — and the
   * product can then say "you have studied this for four hours today and you
   * will still fail it in March" and be right.
   */
  spacingFloor: 0.1,

  /** Minutes at which a session earns its full gain, and the band around it. */
  durationReference: 45,
  durationMin: 0.3,
  durationMax: 1.4,

  /** Self-rating -> quality. `Again` is not a small gain, it is a lapse. */
  ratingQuality: { 1: 0.15, 2: 0.6, 3: 1, 4: 1.2 } as Record<StudyRating, number>,

  /** Below this quality the evidence SHRINKS stability rather than raising it. */
  lapseThreshold: 0.35,
  /** A total wipe-out leaves this fraction of the stability that was there. */
  lapseFloor: 0.35,

  /** Graded linked cards at which card evidence fully governs the estimate. */
  cardCoverageFull: 12,

  /**
   * Half-width of the reported range, per confidence tier (`P2-S-23`).
   *
   * A precise-looking wrong number about an exam is worse than an honest wide
   * one. These are what turn that principle into something the UI can render.
   */
  band: { measured: 0.04, estimated: 0.1, assumed: 0.18, unknown: 0 },

  /**
   * How much a tier's estimate is allowed to influence the ranking
   * (`P2-S-46`). A low tier LOWERS the score's influence — it is never hidden
   * behind a confident number.
   */
  influence: { measured: 1, estimated: 0.8, assumed: 0.55, unknown: 0 },
} as const;

/** `FACTOR` such that `R(S, S) = 0.9` — the definition of stability. */
const NODE_FACTOR = Math.exp(Math.log(0.9) / NODE_MODEL.decay) - 1;

/** `R(t, S)` on the node curve. Same shape as tier 1, this model's constants. */
export const nodeRetrievability = (elapsedDays: number, stability: number): number =>
  stability <= 0
    ? 0
    : Math.pow(1 + (NODE_FACTOR * Math.max(0, elapsedDays)) / stability, NODE_MODEL.decay);

/**
 * `I(r, S)` on the node curve — days from a touch until recall falls to `r`.
 *
 * THE INVERSION `P2-S-13` IS BUILT ON. Requested retention is an input, so the
 * planner can ask "how long will this hold at 0.95?" instead of being told when
 * it drops to 0.9. Applied to THIS estimate, never to an FSRS state the node
 * does not have.
 */
export const nodeIntervalFor = (requestedRetention: number, stability: number): number =>
  (stability / NODE_FACTOR) *
  (Math.pow(Math.min(Math.max(requestedRetention, 0.0001), 1), 1 / NODE_MODEL.decay) - 1);

/* ------------------------------------------------------------------ */
/* Evidence                                                            */
/* ------------------------------------------------------------------ */

export type EvidenceKind = keyof typeof NODE_MODEL.gain;

export type Evidence = {
  readonly day: string;
  readonly kind: EvidenceKind;
  /** 0 … 1.2. How well it went. Below `lapseThreshold` this shrinks stability. */
  readonly quality: number;
  /** Focused minutes, for a session. Absent for a test or a card. */
  readonly minutes?: number;
};

export type ConfidenceTier = keyof typeof NODE_MODEL.band;

/**
 * A node's estimate — or the honest absence of one.
 *
 * `stability` and `retention` are `null` when the node is UNCOVERED (`P2-S-12`).
 * That is not "0% retained", it is a different condition entirely, and the
 * planner handles it through coverage rather than through forgetting. Every
 * consumer must branch on `covered` rather than treating `null` as zero — a
 * dashboard that renders an untouched chapter as a low score is lying about the
 * one thing the student most needs to be told plainly.
 */
export type NodeRetention = {
  readonly covered: boolean;
  readonly stability: number | null;
  readonly lastStudied: string | null;
  readonly evidenceCount: number;
  readonly confidence: ConfidenceTier;
  /** How much the ranking may lean on this (`P2-S-46`). */
  readonly influence: number;
  /** `R(at)`, or `null` when uncovered. */
  readonly retention: number | null;
  /** The honest interval around it (`P2-S-23`). `null` when uncovered. */
  readonly range: { readonly low: number; readonly high: number } | null;
  /** The day recall falls to the target if nothing else happens. */
  readonly decaysBy: string | null;
  /** Live mistakes counted against this node (`P2-S-52`). */
  readonly openMistakes: number;
};

/**
 * Turn the log into this node's evidence timeline, oldest first.
 *
 * Card evidence is passed in rather than read from the log because cards live in
 * a different store; `linkedCardReviews` is what the caller supplies from the
 * decks linked to this node (`P2-S-16`).
 */
export function evidenceForNode(
  log: readonly LoggedEvent[],
  nodeId: string,
  linkedCardReviews: readonly { day: string; quality: number }[] = [],
): readonly Evidence[] {
  const out: Evidence[] = [];

  for (const e of effectiveEvents(log)) {
    if (isStudySession(e) && e.subjectId === nodeId) {
      const minutes = focusedMinutes(e.payload);
      if (minutes <= 0) continue;
      const rating = e.payload.rating;
      out.push(
        rating !== undefined
          ? {
              day: e.attributedDay,
              kind: "rated",
              quality: NODE_MODEL.ratingQuality[rating],
              minutes,
            }
          : {
              day: e.attributedDay,
              kind: isRetrieval(e.payload.technique) ? "retrieval" : "passive",
              quality: 1,
              minutes,
            },
      );
      continue;
    }
    if (isPracticeTest(e)) {
      const entry = e.payload.lost.find((l) => l.nodeId === nodeId);
      if (!entry || entry.ofMarks <= 0) continue;
      // The fraction of the node's marks that were KEPT — a direct observation
      // of retention under exam conditions, which is why it outranks everything.
      out.push({
        day: e.attributedDay,
        kind: "test",
        quality: Math.max(0, Math.min(1.2, 1 - entry.lostMarks / entry.ofMarks)),
      });
    }
  }

  for (const review of linkedCardReviews) {
    out.push({ day: review.day, kind: "card", quality: review.quality });
  }

  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

const isRetrieval = (t: StudyTechnique | undefined): boolean => t === "recall" || t === "practice";

/**
 * Accumulate stability across an evidence timeline.
 *
 * Each event multiplies the stability already earned, damped by three things:
 * HOW LONG the gap was (the spacing effect — the anti-cramming term), HOW LONG
 * the session ran, and HOW WELL it went. Poor evidence does not merely fail to
 * help: below `lapseThreshold` it shrinks the estimate, because sitting a paper
 * and dropping most of the marks is information, and the information is bad.
 */
function accumulate(evidence: readonly Evidence[]): { stability: number; lastDay: string } | null {
  let stability = 0;
  let lastDay: string | null = null;

  for (const e of evidence) {
    const quality = Math.max(0, Math.min(1.2, e.quality));

    if (lastDay === null || stability <= 0) {
      // The first evidence establishes the estimate rather than multiplying it.
      stability = NODE_MODEL.baseStability * NODE_MODEL.gain[e.kind] * Math.max(0.25, quality);
      lastDay = e.day;
      continue;
    }

    if (quality < NODE_MODEL.lapseThreshold) {
      stability *= NODE_MODEL.lapseFloor + quality;
      lastDay = e.day;
      continue;
    }

    const gap = Math.max(0, daysBetween(lastDay, e.day));
    const spacing = Math.max(NODE_MODEL.spacingFloor, Math.min(1, gap / Math.max(1, stability)));
    const duration =
      e.minutes === undefined
        ? 1
        : Math.max(
            NODE_MODEL.durationMin,
            Math.min(NODE_MODEL.durationMax, e.minutes / NODE_MODEL.durationReference),
          );

    stability *= 1 + (NODE_MODEL.gain[e.kind] - 1) * spacing * duration * quality;
    lastDay = e.day;
  }

  return lastDay === null ? null : { stability, lastDay };
}

/**
 * The confidence tier (`P2-S-46`).
 *
 * The tier is a statement about the EVIDENCE, not about the number. A node with
 * a practice test or a decent bench of graded cards has been measured; one with
 * a self-rating has been estimated by someone who is systematically optimistic
 * about their own recall; one with nothing but logged hours is a guess and the
 * plan says so.
 */
function tierFor(evidence: readonly Evidence[]): ConfidenceTier {
  if (evidence.length === 0) return "unknown";
  const cards = evidence.filter((e) => e.kind === "card").length;
  if (evidence.some((e) => e.kind === "test")) return "measured";
  if (cards >= NODE_MODEL.cardCoverageFull / 2) return "measured";
  if (evidence.some((e) => e.kind === "rated") || cards > 0) return "estimated";
  return "assumed";
}

/**
 * The node's estimate at a given date.
 *
 * `at` is usually today, but is deliberately a parameter: `P2-S-47` produces a
 * mastery-over-time chart by REPLAYING the log to each past date rather than by
 * storing snapshots, and this is the function that replay calls. A stored
 * snapshot would be a second source of truth that rots the moment a past day is
 * corrected — and correcting past days is a headline feature here.
 */
export function nodeRetention(
  evidence: readonly Evidence[],
  at: string,
  targetRetention: number,
  openMistakes = 0,
): NodeRetention {
  const accumulated = accumulate(evidence);
  const confidence = tierFor(evidence);

  if (accumulated === null) {
    return {
      covered: false,
      stability: null,
      lastStudied: null,
      evidenceCount: 0,
      confidence: "unknown",
      influence: NODE_MODEL.influence.unknown,
      retention: null,
      range: null,
      decaysBy: null,
      openMistakes,
    };
  }

  const elapsed = Math.max(0, daysBetween(accumulated.lastDay, at));
  const retention = Math.max(0, Math.min(1, nodeRetrievability(elapsed, accumulated.stability)));
  const half = NODE_MODEL.band[confidence];

  return {
    covered: true,
    stability: accumulated.stability,
    lastStudied: accumulated.lastDay,
    evidenceCount: evidence.length,
    confidence,
    influence: NODE_MODEL.influence[confidence],
    retention,
    range: {
      low: Math.max(0, retention - half),
      high: Math.min(1, retention + half),
    },
    decaysBy: addDays(
      accumulated.lastDay,
      Math.round(nodeIntervalFor(targetRetention, accumulated.stability)),
    ),
    openMistakes,
  };
}

/* ------------------------------------------------------------------ */
/* The bridge to cards — P2-S-16, docs/P2.md §4.4                      */
/* ------------------------------------------------------------------ */

/**
 * Turn a linked deck's cards into card evidence.
 *
 * QUALITY IS THE CARD'S OWN RETRIEVABILITY AT THE ASSESSMENT DATE, from the real
 * FSRS state (tier 1). That is the whole of `P2-S-11`'s "consumes tier 1": a
 * node with linked decks rests on real graded recalls and reports `measured`,
 * and a node without them rests on self-report and says so. The difference is
 * visible on screen, which is the acceptance criterion.
 *
 * Cards never graded contribute nothing — a deck of untouched cards is not
 * evidence of anything, and counting it would let a student manufacture
 * confidence by typing questions.
 */
export function cardEvidence(
  cards: readonly {
    readonly memory: Memory | null;
    readonly reps: number;
    readonly lastReviewDay: string | null;
  }[],
  at: string,
  parameters?: readonly number[],
): readonly { day: string; quality: number }[] {
  const out: { day: string; quality: number }[] = [];
  for (const card of cards) {
    if (card.reps <= 0 || card.memory === null || card.lastReviewDay === null) continue;
    const elapsed = Math.max(0, daysBetween(card.lastReviewDay, at));
    out.push({
      day: card.lastReviewDay,
      quality: cardRetrievability(elapsed, card.memory.stability, parameters),
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Projection to the exam — P2-S-13                                    */
/* ------------------------------------------------------------------ */

export type ExamProjection = {
  /** `R(E)` if nothing else is done. `null` when the node is uncovered. */
  readonly projected: number | null;
  readonly range: { readonly low: number; readonly high: number } | null;
  readonly target: number;
  /** Does it clear the target on the day of the paper? `null` if uncovered. */
  readonly clears: boolean | null;
  /**
   * THE DEADLINE THE PLANNER SCHEDULES AGAINST (`P2-S-13`).
   *
   * The last day the node can be left alone and still be at or above target —
   * its own decay date, clipped to the exam, because there is nothing to
   * prepare for after the paper. `null` only when the node is uncovered.
   */
  readonly reviewBy: string | null;
  /**
   * Set when the decay date has ALREADY PASSED: the node is below target now.
   *
   * Kept separate from `reviewBy` rather than folded into it, because "revise by
   * the 22nd" and "you have been below target since the 22nd" are different
   * sentences and a UI that says the first when it means the second is telling
   * a student they still have time.
   */
  readonly overdueSince: string | null;
  /**
   * The earliest day ONE revision would hold all the way through the paper.
   *
   * This is the other half of the inversion and it is what makes revision
   * naturally tighten as the exam approaches: revise before this and you will
   * need another pass; revise on or after it and one is enough. `null` when a
   * single pass cannot span the remaining time.
   */
  readonly singlePassFrom: string | null;
  readonly daysToExam: number;
};

/**
 * `P2-S-13` — project to the day of the paper, not to today.
 *
 * A student does not want a flat 0.9 forever. They want maximum retention on ONE
 * SPECIFIC DAY, and a chapter finished in June and untouched is not "done" for a
 * February paper. Inverting the node curve for the target gives the date recall
 * crosses it; comparing that to the exam date is what makes revision tighten as
 * the paper approaches, which is the behaviour no other tool provides.
 */
export function projectToExam(
  state: NodeRetention,
  examDay: string,
  today: string,
  targetRetention: number,
): ExamProjection {
  const daysToExam = daysBetween(today, examDay);

  if (!state.covered || state.stability === null || state.lastStudied === null) {
    return {
      projected: null,
      range: null,
      target: targetRetention,
      clears: null,
      reviewBy: null,
      overdueSince: null,
      singlePassFrom: null,
      daysToExam,
    };
  }

  const elapsedAtExam = Math.max(0, daysBetween(state.lastStudied, examDay));
  const projected = Math.max(0, Math.min(1, nodeRetrievability(elapsedAtExam, state.stability)));
  const half = NODE_MODEL.band[state.confidence];

  /*
   * THE INVERSION, BOTH WAYS ROUND (`P2-S-13`).
   *
   * `decayDay` is when THIS state crosses the target if nothing is done. It is
   * the deadline — leave it later and the student is below target, and the only
   * remaining question is how far. Clipped to the exam, because there is nothing
   * to prepare for afterwards.
   *
   * `singlePassFrom` is the other end: revise on or after it and ONE pass holds
   * all the way to the paper. Revise before it and another pass will be needed.
   * That is the mechanism behind "revision naturally tightens as the exam
   * approaches" — the window opens later and later as the date closes in, and a
   * chapter finished in June is resurfaced at the right moment for a February
   * paper rather than at a fixed interval.
   */
  const decayDay = addDays(
    state.lastStudied,
    Math.round(nodeIntervalFor(targetRetention, state.stability)),
  );
  const reviewBy = dayNumber(decayDay) < dayNumber(examDay) ? decayDay : examDay;

  // A revision earns roughly a retrieval-strength pass. Deliberately the modest
  // assumption: promising a longer hold than one pass reliably buys is how a
  // plan quietly runs out of time.
  const afterRevision = state.stability * NODE_MODEL.gain.retrieval;
  const spanOfOnePass = Math.round(nodeIntervalFor(targetRetention, afterRevision));
  const from = addDays(examDay, -spanOfOnePass);

  return {
    projected,
    range: { low: Math.max(0, projected - half), high: Math.min(1, projected + half) },
    target: targetRetention,
    clears: projected >= targetRetention,
    reviewBy,
    overdueSince: dayNumber(decayDay) < dayNumber(today) ? decayDay : null,
    singlePassFrom: dayNumber(from) <= dayNumber(examDay) ? from : null,
    daysToExam,
  };
}

/**
 * `P2-S-14` — what a target costs, BEFORE the change commits.
 *
 * Simulates the revisions the plan would have to place to bring each node to the
 * target by its exam, and returns the hours. An invisible cost is how a student
 * ends up with an impossible plan, so this is computed and shown rather than
 * described in words.
 *
 * The simulation is deliberately optimistic in one direction and says so: it
 * assumes every revision goes well (quality 1, full duration credit), so the
 * figure is a FLOOR. Reporting a floor is honest; reporting a guess dressed as a
 * forecast is not.
 */
export function projectedHourCost(
  nodes: readonly { state: NodeRetention; examDay: string | null }[],
  today: string,
  targetRetention: number,
  sessionMinutes: number,
): number {
  const MAX_REVISIONS_PER_NODE = 40;
  let minutes = 0;

  for (const { state, examDay } of nodes) {
    if (examDay === null) continue;
    const horizon = daysBetween(today, examDay);
    if (horizon < 0) continue;

    // An uncovered node needs one pass to exist at all, then revision like any
    // other (`P2-S-12` — it is not a low score, it is a different condition).
    let stability = state.covered && state.stability !== null ? state.stability : 0;
    let cursor = state.covered && state.lastStudied !== null ? state.lastStudied : today;

    if (stability <= 0) {
      minutes += sessionMinutes;
      stability = NODE_MODEL.baseStability * NODE_MODEL.gain.retrieval;
      cursor = today;
    }

    for (let i = 0; i < MAX_REVISIONS_PER_NODE; i += 1) {
      const holdsUntil = addDays(cursor, Math.round(nodeIntervalFor(targetRetention, stability)));
      if (dayNumber(holdsUntil) >= dayNumber(examDay)) break;
      // Place the revision on the day it would otherwise fall below target.
      const gap = Math.max(0, daysBetween(cursor, holdsUntil));
      const spacing = Math.max(NODE_MODEL.spacingFloor, Math.min(1, gap / Math.max(1, stability)));
      stability *= 1 + (NODE_MODEL.gain.retrieval - 1) * spacing;
      cursor = holdsUntil;
      minutes += sessionMinutes;
    }
  }

  return minutes / 60;
}

/** Live mistakes on a node, for the estimate's `openMistakes` (`P2-S-52`). */
export const openMistakeCount = (log: readonly LoggedEvent[], nodeId: string): number =>
  effectiveEvents(log).filter((e) => isMistake(e) && e.subjectId === nodeId).length;
