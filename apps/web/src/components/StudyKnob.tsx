"use client";

import { useCallback, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MINUTES_PER_DAY, SNAP_MINUTES } from "@anneal/domain";
import { durations, springs } from "@anneal/design";
import { playDetent, playSound } from "@/lib/sound";
import { formatClock, formatMinutes } from "@/lib/study-client";
import { useTilt } from "./primitives";
import { cn } from "@/lib/utils";

/**
 * The 24-hour dial — `docs/P2.md` §5, `P2-S-25` … `P2-S-27`, `PRD` §7.7.1.
 *
 * Midnight at the top, clockwise, one full turn is one day. The student presses
 * where they started and drags to where they finished: ONE GESTURE PRODUCES
 * START, END AND DURATION, which is three fields for the cost of none. That is
 * the whole argument for a dial over two time inputs, and it is why this is the
 * primary surface (`P-4`: a log that costs a form is a log that does not get
 * filled in).
 *
 * IT IS NEVER THE ONLY WAY IN (`P2-S-26`). Numeric entry and a live timer exist
 * beside it and write identical records. Here that obligation is met twice: the
 * two handles are real `slider` roles, focusable and arrow-key driven, so the
 * dial itself is operable without ever seeing it.
 *
 * WHY A DIAL IS HONEST HERE AND A SLIDER WOULD NOT BE: a day is a cycle, and a
 * session that runs 22:00 → 01:00 is a continuous arc across midnight rather
 * than a negative number. The geometry matches the quantity. Everywhere else in
 * this product a spatial control would be decoration; this is the one place it
 * is the correct representation.
 */

const SIZE = 240;
const C = SIZE / 2;
/** The track's radius. Handles and ticks are placed relative to it. */
const R = 92;
const TRACK_WIDTH = 20;

const TAU = Math.PI * 2;
const wrap = (m: number) => ((m % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;

/**
 * Every trig-derived coordinate is rounded to three decimals, and it MUST be.
 *
 * `Math.sin`/`Math.cos` are not required to be correctly rounded, so Node and
 * the browser can disagree in the last unit in the last place — 164.73896203538158
 * on the server against 164.7389620353816 on the client. React compares the
 * serialised attribute, sees two different strings, and reports a hydration
 * mismatch for the whole tree; this dial draws 120 such lines, so it reported one
 * on every single load until this existed.
 *
 * Three decimals is far finer than a 240-unit viewBox can render and is the same
 * on both sides, so the mismatch cannot recur. This applies to ANY geometry
 * computed at render time from a transcendental function.
 */
const round = (n: number) => Math.round(n * 1000) / 1000;

/** Minute of day -> a point on a circle of radius `r`. Midnight at 12 o'clock. */
function point(minute: number, r: number) {
  const angle = (wrap(minute) / MINUTES_PER_DAY) * TAU - Math.PI / 2;
  return { x: round(C + r * Math.cos(angle)), y: round(C + r * Math.sin(angle)) };
}

/** The inverse, for a pointer position in viewBox coordinates. */
function minuteAt(x: number, y: number) {
  const angle = Math.atan2(y - C, x - C) + Math.PI / 2;
  return wrap((angle / TAU) * MINUTES_PER_DAY);
}

/** Clockwise distance from `a` to `b`. Zero stays zero — see `elapsedMinutes`. */
const sweep = (a: number, b: number) => {
  const d = wrap(b) - wrap(a);
  return d === 0 ? 0 : d > 0 ? d : d + MINUTES_PER_DAY;
};

const snapTo = (m: number) => wrap(Math.round(m / SNAP_MINUTES) * SNAP_MINUTES);

/** The arc from `start` clockwise to `end`. */
function arcPath(start: number, end: number) {
  const length = sweep(start, end);
  if (length === 0) return "";
  const a = point(start, R);
  const b = point(end, R);
  // A sweep past twelve hours is more than half the circle, so the renderer has
  // to be told to take the long way round.
  const largeArc = length > MINUTES_PER_DAY / 2 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${R} ${R} 0 ${largeArc} 1 ${b.x} ${b.y}`;
}

type Grab = "start" | "end" | "sweep";

export function StudyKnob({
  start,
  end,
  onChange,
  disabled = false,
  className,
}: {
  /** Minutes from midnight, 0..1439. */
  start: number;
  end: number;
  onChange: (next: { start: number; end: number }) => void;
  disabled?: boolean;
  className?: string;
}) {
  const gradientId = useId();
  const rimId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const grab = useRef<Grab | null>(null);
  const lastDetent = useRef(end);
  const [dragging, setDragging] = useState(false);
  const reduce = useReducedMotion() ?? false;
  const tilt = useTilt({ enabled: !disabled && !reduce, max: 4 });

  const duration = sweep(start, end);

  /** Pointer coordinates -> viewBox coordinates, independent of rendered size. */
  const toViewBox = (e: React.PointerEvent) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * SIZE,
      y: ((e.clientY - rect.top) / rect.height) * SIZE,
    };
  };

  /** A detent per crossed step, never one per pointer event. */
  const detent = useCallback((minute: number) => {
    if (minute === lastDetent.current) return;
    lastDetent.current = minute;
    playDetent(minute / MINUTES_PER_DAY);
  }, []);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    const p = toViewBox(e);
    if (!p) return;
    const at = snapTo(minuteAt(p.x, p.y));

    /*
     * Which handle did the thumb mean?
     *
     * Proximity in MINUTES rather than pixels, so the answer does not change
     * with the rendered size of the dial. Forty minutes is roughly the width of
     * a fingertip on the track at 320 px — close enough to grab, far enough
     * apart that a three-hour session's two handles stay independently
     * targetable.
     */
    const grabbed: Grab =
      Math.min(sweep(at, start), sweep(start, at)) <= 40
        ? "start"
        : Math.min(sweep(at, end), sweep(end, at)) <= 40
          ? "end"
          : "sweep";

    grab.current = grabbed;
    lastDetent.current = at;
    setDragging(true);
    playSound("knobGrip");
    e.currentTarget.setPointerCapture(e.pointerId);

    // A press on empty track begins a NEW arc rather than stretching the old
    // one: the commonest correction is "no, the whole thing was later", and
    // that should not require clearing anything first.
    if (grabbed === "sweep") onChange({ start: at, end: at });
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!grab.current || disabled) return;
    const p = toViewBox(e);
    if (!p) return;
    const at = snapTo(minuteAt(p.x, p.y));
    detent(at);
    if (grab.current === "start") onChange({ start: at, end });
    else onChange({ start, end: at });
  };

  const release = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!grab.current) return;
    grab.current = null;
    setDragging(false);
    playSound("knobRelease");
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  };

  /** Arrow keys move one step; Page keys move an hour. `P2-S-26`. */
  const onHandleKey = (which: "start" | "end") => (e: React.KeyboardEvent) => {
    const step =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? SNAP_MINUTES
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? -SNAP_MINUTES
          : e.key === "PageUp"
            ? 60
            : e.key === "PageDown"
              ? -60
              : 0;
    if (step === 0) return;
    e.preventDefault();
    const next = wrap((which === "start" ? start : end) + step);
    detent(next);
    onChange(which === "start" ? { start: next, end } : { start, end: next });
  };

  const startPoint = point(start, R);
  const endPoint = point(end, R);

  return (
    <motion.div
      className={cn("relative mx-auto w-full max-w-[280px] select-none", className)}
      /*
       * The same tilt the card faces use, at half the amplitude. It is mouse-only
       * by construction — on a thumb the finger is already on the object, so the
       * cue is redundant and the branch inside `useTilt` skips it.
       *
       * This transform makes the wrapper a containing block for any
       * `position: fixed` descendant. There are none here, and none may be added:
       * a fixed element inside a transformed ancestor anchors to the ancestor,
       * which is how the dock and the top chrome were dragged off-viewport once
       * already (see `PageTransition.tsx`).
       */
      style={{
        rotateX: tilt.rotateX,
        rotateY: tilt.rotateY,
        transformPerspective: 900,
      }}
      animate={{ scale: dragging ? 0.985 : 1 }}
      transition={reduce ? { duration: durations.none } : springs.drag}
      {...(disabled ? {} : tilt.bind)}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="knob-face w-full touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        role="group"
        aria-label="Session times"
      >
        <defs>
          {/*
           * The same three stops, in the same order, as `.sunset-fill` in
           * globals.css. The arc is the one saturated thing on this screen and
           * it must be the product's own gradient, not a near-miss.
           */}
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--sunset-amber)" />
            <stop offset="0.55" stopColor="var(--sunset-orange)" />
            <stop offset="1" stopColor="var(--sunset-pink)" />
          </linearGradient>
          {/* Light from the top-left, as everything else in this product is. */}
          <linearGradient id={rimId} x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0" stopColor="var(--surface-raised)" />
            <stop offset="1" stopColor="var(--border-strong)" />
          </linearGradient>
        </defs>

        {/* The machined face */}
        <circle cx={C} cy={C} r={R + TRACK_WIDTH / 2 + 6} fill="var(--surface)" />
        <circle
          cx={C}
          cy={C}
          r={R + TRACK_WIDTH / 2 + 5}
          fill="none"
          stroke={`url(#${rimId})`}
          strokeWidth={2}
        />

        {/*
         * Turning marks. Fine radial lines are what a machined face actually
         * carries, and they are drawn in the same ink family as the doodles so
         * the dial reads as the same hand rather than a borrowed widget.
         */}
        <g stroke="var(--border)" strokeWidth={0.5} opacity={0.5} aria-hidden>
          {Array.from({ length: 72 }, (_, i) => {
            const a = (i / 72) * TAU;
            const inner = R - TRACK_WIDTH / 2 - 4;
            const outer = R + TRACK_WIDTH / 2 + 4;
            return (
              <line
                key={i}
                x1={round(C + inner * Math.cos(a))}
                y1={round(C + inner * Math.sin(a))}
                x2={round(C + outer * Math.cos(a))}
                y2={round(C + outer * Math.sin(a))}
              />
            );
          })}
        </g>

        {/* The track */}
        <circle
          cx={C}
          cy={C}
          r={R}
          fill="none"
          stroke="var(--border)"
          strokeWidth={TRACK_WIDTH}
          opacity={0.55}
        />

        {/* Detent ticks — 24 major at the hours, minor between */}
        <g aria-hidden>
          {Array.from({ length: 48 }, (_, i) => {
            const major = i % 2 === 0;
            const a = (i / 48) * TAU - Math.PI / 2;
            const inner = R + (major ? 3 : 6);
            const outer = R + TRACK_WIDTH / 2 + (major ? 3 : 1);
            return (
              <line
                key={i}
                x1={round(C + inner * Math.cos(a))}
                y1={round(C + inner * Math.sin(a))}
                x2={round(C + outer * Math.cos(a))}
                y2={round(C + outer * Math.sin(a))}
                stroke={major ? "var(--border-strong)" : "var(--border)"}
                strokeWidth={major ? 1.4 : 0.9}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* Hour labels. Four, not twenty-four — more is noise at 320 px. */}
        <g fill="var(--foreground-faint)" fontSize={9} textAnchor="middle" aria-hidden>
          {[0, 6, 12, 18].map((h) => {
            const p = point(h * 60, R - TRACK_WIDTH / 2 - 11);
            return (
              <text key={h} x={p.x} y={p.y + 3}>
                {h}
              </text>
            );
          })}
        </g>

        {/* The session */}
        {duration > 0 && (
          <path
            d={arcPath(start, end)}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={TRACK_WIDTH}
            strokeLinecap="round"
          />
        )}

        {/* Handles. Each is a real slider, so the dial works from a keyboard. */}
        {(
          [
            ["start", startPoint, start, "Session start"],
            ["end", endPoint, end, "Session end"],
          ] as const
        ).map(([which, p, value, label]) => (
          <g
            key={which}
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={MINUTES_PER_DAY - SNAP_MINUTES}
            aria-valuenow={value}
            aria-valuetext={formatClock(value)}
            className="knob-handle"
            onKeyDown={onHandleKey(which)}
          >
            {/* A 44 px target under an 18 px dot (WCAG 2.5.8). */}
            <circle cx={p.x} cy={p.y} r={21} fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={9}
              fill="var(--surface-raised)"
              stroke="var(--foreground)"
              strokeWidth={1.6}
            />
          </g>
        ))}

        {/* The well */}
        <circle cx={C} cy={C} r={R - TRACK_WIDTH / 2 - 6} fill="var(--background)" />
        <circle
          cx={C}
          cy={C}
          r={R - TRACK_WIDTH / 2 - 6}
          fill="none"
          stroke="var(--border)"
          strokeWidth={1}
        />
      </svg>

      {/*
       * The readout sits over the well as HTML rather than SVG text so it takes
       * the product's real type ramp — the serif face and tabular figures the
       * streak count already uses — instead of an approximation of it.
       */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="font-serif text-3xl tabular-nums" aria-live="polite">
          {formatMinutes(duration)}
        </p>
        <p className="text-foreground-weak mt-0.5 text-xs tabular-nums">
          {formatClock(start)} – {formatClock(end)}
        </p>
        {sweep(start, end) > 0 && end < start && (
          <p className="text-foreground-faint mt-1 text-[10px]">crosses midnight</p>
        )}
      </div>
    </motion.div>
  );
}

export { sweep as knobSweep };
