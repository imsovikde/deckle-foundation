/**
 * TIER 1 — FSRS-6, for CARDS. `P2-S-10`, `P2-C-10`, `docs/P2.md` §4.2.
 *
 * THIS FILE IS FOR ATOMIC GRADED RECALLS AND NOTHING ELSE. One prompt, one
 * answer, one of four grades. FSRS's twenty-one parameters are FITTED to that
 * unit of analysis, and applying them to a chapter is a category error wearing
 * the costume of rigour — forty pages of thermodynamics does not decay on the
 * curve of one cloze deletion. Planning nodes have their own estimator in
 * `retention.ts`, which CONSUMES this one and is never labelled FSRS.
 *
 * That distinction is a correction to an earlier draft of the spec and it is not
 * to be re-litigated (`docs/P2.md` §12). If you find yourself importing
 * `scheduleCard` for something that is not a card, stop.
 *
 * THE THREE QUANTITIES:
 *   - STABILITY `S` — days until recall probability falls to 0.9.
 *   - DIFFICULTY `D` — 1 … 10, how hard the item is for this person.
 *   - RETRIEVABILITY `R` — probability of recall right now.
 *
 * THE HOOK THE PLANNER USES. `intervalForRetention` takes REQUESTED RETENTION as
 * an input rather than assuming 0.9. Inverting the forgetting curve for a chosen
 * target is what makes exam-anchored scheduling possible at all (`P2-S-13`), and
 * it is the load-bearing idea in this whole feature.
 *
 * PURITY (AR-02 / AR-04). No clock, no randomness, no I/O. Elapsed days are
 * passed in. There is no fuzz here: fuzz needs randomness, and a scheduler that
 * is not reproducible cannot be replayed, which `P2-S-47` requires of everything
 * derived.
 *
 * FIDELITY. This is the published FSRS-6 algorithm, not an approximation of it.
 * `fsrs.test.ts` cross-checks every function against `ts-fsrs` — the reference
 * implementation that already ships in `apps/web` — over a spread of grade
 * sequences, so a drift in either direction fails the build rather than quietly
 * mis-scheduling somebody's revision.
 */

/* ------------------------------------------------------------------ */
/* Parameters                                                          */
/* ------------------------------------------------------------------ */

/** Again / Hard / Good / Easy. The same four the session rating uses. */
export type Grade = 1 | 2 | 3 | 4;

export type CardState = "new" | "learning" | "review" | "relearning";

/** A card's memory state. `null` stability means it has never been graded. */
export type Memory = {
  readonly stability: number;
  readonly difficulty: number;
};

export const FSRS_PARAMETER_COUNT = 21;

/**
 * FSRS-6 defaults, as published. `w[20]` is the decay exponent, which FSRS-6
 * made learnable — FSRS-5 fixed it at 0.5.
 */
export const DEFAULT_FSRS_PARAMETERS: readonly number[] = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835,
  0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
];

/**
 * The FITTING bounds — the optimiser's search space, and NOT a runtime clamp.
 *
 * This is worth stating plainly because getting it wrong is silent and
 * expensive: the published default `w[17] = 0.5425` sits OUTSIDE its own listed
 * bound of `[0, 0.2]`, so a runtime clamp would quietly rewrite the shipped
 * defaults and every same-day interval with them. The parity test caught it
 * doing exactly that — a same-day Easy came out at 2.72 days instead of 3.95.
 *
 * These belong to a future refitter (`P2-S-53`) and nothing else evaluates
 * against them.
 */
export const FSRS_FITTING_BOUNDS: readonly (readonly [number, number])[] = [
  [0.001, 100],
  [0.001, 100],
  [0.001, 100],
  [0.001, 100],
  [1, 10],
  [0.001, 4],
  [0.001, 4],
  [0.001, 0.75],
  [0, 4.5],
  [0, 0.8],
  [0.001, 3.5],
  [0.001, 5],
  [0.001, 0.25],
  [0.001, 0.9],
  [0, 4],
  [0, 1],
  [1, 6],
  [0, 0.2],
  [0, 0.2],
  [0.01, 0.8],
  [0.1, 0.8],
];

export const S_MIN = 0.001;
export const S_MAX = 36_500;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/**
 * Round to 8 decimals at every step, exactly as the reference does.
 *
 * NOT COSMETIC. The reference rounds after each intermediate, so a chain that
 * rounds only at the end diverges after a few reviews. Matching it here is what
 * makes the cross-check in the test suite meaningful rather than approximate —
 * and the same discipline that stops SSR and the client disagreeing about a
 * trig-derived coordinate.
 */
const round8 = (n: number): number => Math.round(n * 1e8) / 1e8;

/**
 * A parameter vector that is safe to compute with.
 *
 * A short, long, or non-finite vector falls back to the defaults rather than
 * producing `NaN` intervals: this runs on values that may have been fitted on a
 * client and round-tripped through storage, and a scheduler that returns `NaN`
 * schedules nothing at all.
 *
 * A WELL-FORMED VECTOR IS USED AS GIVEN. See `FSRS_FITTING_BOUNDS` — clamping
 * here would rewrite the published defaults.
 */
export function normaliseParameters(w: readonly number[] | undefined): readonly number[] {
  return w && w.length === FSRS_PARAMETER_COUNT && w.every((n) => Number.isFinite(n))
    ? w
    : DEFAULT_FSRS_PARAMETERS;
}

/* ------------------------------------------------------------------ */
/* The forgetting curve                                                */
/* ------------------------------------------------------------------ */

/**
 * `DECAY = -w[20]`, `FACTOR = 0.9^(1/DECAY) - 1`.
 *
 * `FACTOR` is defined so that `R(S, S) = 0.9` exactly — which is what makes
 * "stability" mean "days until recall falls to 90%" rather than an arbitrary
 * scale constant.
 */
export function decayFactor(w: readonly number[]): { decay: number; factor: number } {
  const decay = -(w[20] ?? DEFAULT_FSRS_PARAMETERS[20]!);
  return { decay, factor: round8(Math.exp(Math.log(0.9) / decay) - 1) };
}

/**
 * `R(t, S) = (1 + FACTOR · t / S) ^ DECAY` — the power-law forgetting curve.
 *
 * A POWER LAW, NOT AN EXPONENTIAL, and the difference matters over the months
 * this product plans across: an exponential decays too fast in the tail and
 * would keep resurfacing chapters a student genuinely still knows.
 */
export function retrievability(
  elapsedDays: number,
  stability: number,
  w: readonly number[] = DEFAULT_FSRS_PARAMETERS,
): number {
  if (stability <= 0) return 0;
  const { decay, factor } = decayFactor(w);
  const t = Math.max(0, elapsedDays);
  return round8(Math.pow(1 + (factor * t) / stability, decay));
}

/**
 * `I(r, S) = (S / FACTOR) · (r ^ (1/DECAY) − 1)` — the curve, inverted.
 *
 * THE REQUESTED RETENTION IS AN INPUT. That is the whole hook: at `r = 0.9` this
 * returns `S`, and at any other target it returns the number of days until
 * recall falls to THAT value. `P2-S-13` uses it to work backwards from an exam
 * date instead of forwards from today.
 */
export function intervalForRetention(
  requestedRetention: number,
  stability: number,
  w: readonly number[] = DEFAULT_FSRS_PARAMETERS,
): number {
  return stability * retentionModifier(requestedRetention, w);
}

/**
 * `I(r, S) / S` — the target-dependent half of the inversion, on its own.
 *
 * Factored out and rounded HERE, before the multiply, because that is the order
 * the reference uses. Rounding after the multiply instead drifts by about a
 * microsecond per day of interval, which is harmless in itself and would make
 * the parity test meaningless — and the parity test is the only thing standing
 * between this file and a subtly mis-fitted scheduler.
 */
export function retentionModifier(
  requestedRetention: number,
  w: readonly number[] = DEFAULT_FSRS_PARAMETERS,
): number {
  const r = clamp(requestedRetention, 0.0001, 1);
  const { decay, factor } = decayFactor(w);
  return round8((Math.pow(r, 1 / decay) - 1) / factor);
}

/** The same, rounded to whole days and floored at one — the schedulable form. */
export function nextIntervalDays(
  requestedRetention: number,
  stability: number,
  w: readonly number[] = DEFAULT_FSRS_PARAMETERS,
  maximumInterval = S_MAX,
): number {
  return Math.min(
    Math.max(1, Math.round(intervalForRetention(requestedRetention, stability, w))),
    maximumInterval,
  );
}

/* ------------------------------------------------------------------ */
/* The state transitions                                               */
/* ------------------------------------------------------------------ */

/** `S₀(G) = w[G-1]`, floored at 0.1. */
export const initialStability = (grade: Grade, w: readonly number[]): number =>
  Math.max(w[grade - 1] ?? 0.1, 0.1);

/**
 * `D₀(G) = w[4] − e^((G−1)·w[5]) + 1`, DELIBERATELY UNCLAMPED.
 *
 * With the shipped defaults `D₀(Easy)` is about −4.77, and the mean reversion in
 * `nextDifficulty` uses that raw value as its anchor. Clamping here to the
 * documented 1 … 10 range pulls the anchor up to 1 and biases every subsequent
 * difficulty upward — a small, permanent, entirely invisible error. The clamp
 * belongs at the two places a difficulty is USED, and it is applied there.
 */
export const initialDifficulty = (grade: Grade, w: readonly number[]): number =>
  round8(w[4]! - Math.exp((grade - 1) * w[5]!) + 1);

/**
 * Difficulty after a review.
 *
 * `Δd = −w[6]·(G−3)`, LINEARLY DAMPED by `(10 − D)/9` so an already-hard item
 * cannot be driven past 10 by one bad grade, then reverted toward `D₀(Easy)`
 * with weight `w[7]`. The damping is what stops a run of lapses parking a card
 * at maximum difficulty forever.
 */
export function nextDifficulty(difficulty: number, grade: Grade, w: readonly number[]): number {
  const deltaD = -w[6]! * (grade - 3);
  const damped = round8((deltaD * (10 - difficulty)) / 9);
  const next = difficulty + damped;
  const reverted = round8(w[7]! * initialDifficulty(4, w) + (1 - w[7]!) * next);
  return clamp(reverted, 1, 10);
}

/**
 * Stability after a SUCCESSFUL recall.
 *
 * `S' = S · (1 + e^(w[8]) · (11 − D) · S^(−w[9]) · (e^(w[10]·(1−R)) − 1) · hard · easy)`
 *
 * Read it as: the gain is larger for easy items, smaller for already-stable
 * ones, and LARGEST when `R` was low — recalling something you had nearly
 * forgotten teaches you far more than recalling something you saw yesterday.
 * That is the spacing effect, and it is why massed practice is a poor deal.
 */
export function nextRecallStability(
  difficulty: number,
  stability: number,
  r: number,
  grade: Grade,
  w: readonly number[],
): number {
  const hardPenalty = grade === 2 ? w[15]! : 1;
  const easyBonus = grade === 4 ? w[16]! : 1;
  return round8(
    clamp(
      stability *
        (1 +
          Math.exp(w[8]!) *
            (11 - difficulty) *
            Math.pow(stability, -w[9]!) *
            (Math.exp((1 - r) * w[10]!) - 1) *
            hardPenalty *
            easyBonus),
      S_MIN,
      S_MAX,
    ),
  );
}

/** Stability after a LAPSE: `S'_f = w[11]·D^(−w[12])·((S+1)^w[13] − 1)·e^(w[14]·(1−R))`. */
export function nextForgetStability(
  difficulty: number,
  stability: number,
  r: number,
  w: readonly number[],
): number {
  return round8(
    clamp(
      w[11]! *
        Math.pow(difficulty, -w[12]!) *
        (Math.pow(stability + 1, w[13]!) - 1) *
        Math.exp((1 - r) * w[14]!),
      S_MIN,
      S_MAX,
    ),
  );
}

/**
 * Stability after a SAME-DAY review: `S' = S · S^(−w[19]) · e^(w[17]·(G−3+w[18]))`.
 *
 * Masked so a passing grade can never REDUCE stability — reviewing something
 * again an hour later and getting it right is not evidence you know it less.
 */
export function nextShortTermStability(
  stability: number,
  grade: Grade,
  w: readonly number[],
): number {
  const sinc = Math.pow(stability, -w[19]!) * Math.exp(w[17]! * (grade - 3 + w[18]!));
  const masked = grade >= 2 ? Math.max(sinc, 1) : sinc;
  return round8(clamp(stability * masked, S_MIN, S_MAX));
}

/**
 * One graded review. THE entry point — everything above is its parts.
 *
 * `memory` is `null` for a card that has never been graded. `elapsedDays` is
 * whole days since the last review; zero means the same day, which takes the
 * short-term branch.
 */
export function reviewCard(
  memory: Memory | null,
  elapsedDays: number,
  grade: Grade,
  parameters: readonly number[] = DEFAULT_FSRS_PARAMETERS,
): Memory {
  const w = normaliseParameters(parameters);

  if (memory === null || memory.stability <= 0) {
    return {
      stability: initialStability(grade, w),
      difficulty: clamp(initialDifficulty(grade, w), 1, 10),
    };
  }

  const t = Math.max(0, elapsedDays);
  const r = retrievability(t, memory.stability, w);

  let stability: number;
  if (t === 0) {
    stability = nextShortTermStability(memory.stability, grade, w);
  } else if (grade === 1) {
    const afterFail = nextForgetStability(memory.difficulty, memory.stability, r, w);
    // A lapse cannot leave stability HIGHER than the short-term floor allows;
    // the reference takes the smaller of the two, which is what stops a lapse on
    // a long interval reading as progress.
    const floor = memory.stability / Math.exp(w[17]! * w[18]!);
    stability = clamp(round8(floor), S_MIN, afterFail);
  } else {
    stability = nextRecallStability(memory.difficulty, memory.stability, r, grade, w);
  }

  return { stability, difficulty: nextDifficulty(memory.difficulty, grade, w) };
}

/* ------------------------------------------------------------------ */
/* Per-user refitting — P2-S-53                                        */
/* ------------------------------------------------------------------ */

/**
 * `P2-S-53` — how much history is needed before fitting is honest.
 *
 * FSRS's own guidance is that a fit below roughly this many reviews is worse
 * than the defaults. Fitting twenty-one parameters to nine reviews produces a
 * model that is CONFIDENTLY WRONG, which is a worse failure than one that is
 * honestly generic — and `P2-S-46` then has to report `assumed` while showing a
 * number that looks bespoke.
 */
export const MIN_REVIEWS_TO_REFIT = 400;

export type ReviewRecord = {
  /** Whole days since that card's previous review. `0` on the first. */
  readonly elapsedDays: number;
  readonly grade: Grade;
};

/**
 * May this history be fitted (`P2-S-53`)?
 *
 * Deliberately a predicate rather than a fit: below the threshold the answer is
 * "no, use the defaults and say `assumed`", and above it the fit is a numerical
 * optimisation that belongs behind a worker rather than in a render path. What
 * matters at this layer is that the THRESHOLD is one named constant, checked in
 * one place, so no caller can decide it locally.
 */
export const canRefit = (history: readonly ReviewRecord[]): boolean =>
  history.length >= MIN_REVIEWS_TO_REFIT;

/**
 * The mean of `(observed − predicted)` over a review history — the calibration
 * error of a parameter set on this student's own data.
 *
 * Positive means the model UNDER-estimates this student's recall (it is
 * scheduling them more often than they need); negative means the opposite.
 * This is what a fit would minimise, and reporting it is useful long before
 * there is enough history to fit: it is a measurement rather than a claim.
 */
export function calibrationError(
  history: readonly ReviewRecord[],
  parameters: readonly number[] = DEFAULT_FSRS_PARAMETERS,
): number | null {
  if (history.length === 0) return null;
  const w = normaliseParameters(parameters);
  let memory: Memory | null = null;
  let total = 0;
  let counted = 0;

  for (const record of history) {
    if (memory !== null) {
      const predicted = retrievability(record.elapsedDays, memory.stability, w);
      total += (record.grade === 1 ? 0 : 1) - predicted;
      counted += 1;
    }
    memory = reviewCard(memory, record.elapsedDays, record.grade, w);
  }
  return counted === 0 ? null : round8(total / counted);
}
