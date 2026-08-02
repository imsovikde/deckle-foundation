/**
 * Motion — CLAUDE.md rule 14, DRD `motion.md`.
 *
 * EXTRACTED, NOT AUTHORED. Every spring below was transcribed from a literal that
 * was inline in an `apps/web` component before this package existed. Names come
 * from the use site, so the intent that chose the numbers survives the move.
 *
 * The shipped product uses two spring notations and both are kept as they are:
 *
 *   - PHYSICAL  `{ stiffness, damping }` — Motion's classic form, used where the
 *     component drives a `useSpring` motion value directly.
 *   - PERCEPTUAL `{ visualDuration, bounce }` — Motion's duration-first form, used
 *     for entrances and layout settles.
 *
 * Converting one notation to the other would change the curve, so neither is
 * normalised away. `emit-native.ts` translates both for Reanimated.
 *
 * `type` is a literal so these objects satisfy Motion's `Transition` structurally
 * without this package importing Motion — it imports nothing at all.
 */

export type PhysicalSpring = {
  readonly type: "spring";
  readonly stiffness: number;
  readonly damping: number;
};

export type PerceptualSpring = {
  readonly type: "spring";
  readonly visualDuration: number;
  readonly bounce: number;
};

export type Spring = PhysicalSpring | PerceptualSpring;

const physical = (stiffness: number, damping: number): PhysicalSpring => ({
  type: "spring",
  stiffness,
  damping,
});

const perceptual = (visualDuration: number, bounce: number): PerceptualSpring => ({
  type: "spring",
  visualDuration,
  bounce,
});

export const springs = {
  /* -------- physical: `{ stiffness, damping }` -------- */

  /** Dock and bottom-bar controls. The snappiest thing in the product. */
  control: physical(520, 20),
  /** The sliding dot under the active top-nav link. */
  navDot: physical(420, 32),
  /** Documentation and settings cards arriving. */
  panel: physical(400, 28),
  /** Review rating chip filling. */
  chip: physical(400, 24),
  /** Icon, colour and texture pickers. */
  picker: physical(320, 22),
  /** Drag release — a card returning to its pose, a hold-to-delete unwinding. */
  drag: physical(300, 30),
  /** Pointer tilt on a card face, and the streak calendar's day cells. */
  tilt: physical(300, 26),
  /** Streak calendar month change — deliberately slower and heavier. */
  calendar: physical(190, 22),

  /* -------- perceptual: `{ visualDuration, bounce }` -------- */

  /** Cards dealt onto the canvas. */
  deal: perceptual(0.5, 0.3),
  /** The same deal, tightened for a mode change where every card moves at once. */
  dealFast: perceptual(0.42, 0.3),
  /** A card settling after a drag or a mode change. */
  settle: perceptual(0.4, 0.15),
  /** A card in flight between two poses, x/y. */
  flight: perceptual(0.5, 0.35),
  /** The same flight's rotation, tuned a touch tighter than its translation. */
  flightRotate: perceptual(0.5, 0.3),
  /** A dragged card snapping back when the gesture is abandoned. */
  snapBack: perceptual(0.35, 0.1),
  /** Marketing and long-page sections rising into place. */
  rise: perceptual(0.55, 0.18),
  /** The same rise where the content is denser and the bounce reads as noise. */
  riseSoft: perceptual(0.55, 0.15),
  /** Streak stamps landing on the card. */
  stamp: perceptual(0.55, 0.36),
  /** Hero preview cards — the loosest spring in the product. */
  hero: perceptual(0.6, 0.28),
  /** Dashboard statistic cards. */
  card: perceptual(0.5, 0.2),
  /** A deck row revealing its cards. */
  reveal: perceptual(0.3, 0.12),
  /** Small state pops — a copied token, an expanding disclosure. */
  pop: perceptual(0.3, 0.1),
  /** Overlays and the search palette. */
  overlay: perceptual(0.25, 0.15),
  /** The streak counter incrementing. */
  streakPop: perceptual(0.28, 0.18),
  /** A review card advancing to the next prompt. */
  review: perceptual(0.4, 0.18),
  /** The smallest acknowledgement — a swatch selecting. */
  tick: perceptual(0.2, 0.1),
} as const;

export type SpringName = keyof typeof springs;

/**
 * Tween durations in SECONDS, matching Motion's unit. `none` exists so a
 * reduced-motion branch reads as a token rather than a bare zero.
 */
export const durations = {
  none: 0,
  /** Cross-fades and opacity-only exits. */
  fast: 0.15,
  /** The default tween. */
  base: 0.3,
  /** A rotation flourish accompanying a spring. */
  flourish: 0.35,
  /** The longest single transition in the product. */
  long: 0.45,
  /** Ambient, repeating — the streak buddy's breath. */
  pulse: 1.15,
} as const;

export type DurationName = keyof typeof durations;

/** CSS transition durations in MILLISECONDS, for the generated stylesheet. */
export const cssDurations = {
  /** Colour and border transitions on interactive chrome. */
  colors: 200,
  /** Beam and glow opacity. */
  glow: 250,
  /** Card surface colour crossfade. */
  surface: 500,
} as const;

/**
 * Stagger steps in seconds. Each is a per-index delay multiplier with the cap
 * the shipped components applied, so a long list never delays past the cap.
 */
export const staggers = {
  deal: { step: 0.035, cap: 0.4 },
  flight: { step: 0.02, cap: 0.3 },
  grid: { step: 0.012, cap: 0.4 },
  row: { step: 0.02, cap: 0.4 },
  card: { step: 0.05, cap: 0.5 },
  section: { step: 0.06, cap: 0.6 },
  stamp: { step: 0.07, cap: 0.6 },
  hero: { step: 0.09, cap: 0.6 },
  day: { step: 0.04, cap: 0.5 },
} as const;

export type StaggerName = keyof typeof staggers;

/** `i`-th item's delay under a named stagger, capped. */
export const stagger = (name: StaggerName, i: number): number => {
  const s = staggers[name];
  return Math.min(i * s.step, s.cap);
};

/**
 * Motion's drag-release physics. Different key names from a spring because it
 * governs the rubber-band past a drag constraint, not a transition.
 */
export const dragTransition = {
  bounceStiffness: 300,
  bounceDamping: 24,
} as const;

/**
 * Scale factors for press and hover feedback. Every interactive element responds
 * with material behaviour rather than a colour swap (P1 quality gates).
 */
export const pressScale = {
  /** Small chrome buttons. */
  tap: 0.92,
  /** Larger primary actions. */
  tapSoft: 0.94,
  /** Whole-card press. */
  tapCard: 0.97,
  hover: 1.12,
  hoverSoft: 1.08,
} as const;
