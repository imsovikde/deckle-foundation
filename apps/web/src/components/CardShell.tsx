"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, type MotionStyle, type PanInfo } from "motion/react";
import { dragTransition, durations, springs } from "@anneal/design";
import { useSound } from "./providers";
import { useTilt } from "./primitives";
import type { CardMetrics, Pose } from "@/lib/poses";

export type CardState = "idle" | "selected" | "tucked";

export type Flight =
  | { kind: "deal"; delay: number }
  | { kind: "drop"; delay: number }
  | { kind: "mode"; delay: number; midRotate: number }
  | { kind: "snap" }
  | null;

const DEAL = springs.deal;
const SETTLE = springs.settle;

/**
 * The animated shell every library card lives in: absolute positioning from a
 * pose, spring layout transitions, drag, hover lift and pointer tilt.
 */
export function CardShell({
  metrics,
  pose,
  state,
  interactive,
  draggable = false,
  dragNav = false,
  onDragNav,
  focusable = true,
  inert = false,
  reduce,
  dealDelay,
  flight = null,
  onSelect,
  ariaLabel,
  style,
  className,
  children,
}: {
  /** Card geometry for the current viewport — see lib/poses.ts. */
  metrics: CardMetrics;
  pose: Pose;
  state: CardState;
  interactive: boolean;
  draggable?: boolean;
  dragNav?: boolean;
  onDragNav?: (dir: -1 | 1) => void;
  focusable?: boolean;
  inert?: boolean;
  reduce: boolean;
  dealDelay?: number;
  flight?: Flight;
  onSelect: () => void;
  ariaLabel?: string;
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
}) {
  const { play } = useSound();
  const selected = state === "selected";

  const w = selected ? metrics.selW : metrics.cardW;
  const h = selected ? metrics.selH : metrics.cardH;
  const scale = pose.scale ?? (state === "tucked" ? 0.7 : 1);

  const x = pose.x - w / 2;
  const y = pose.y - h / 2;

  const dragRotate = useMotionValue(0);
  const rotate = useSpring(dragRotate, springs.drag);
  const dragged = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);

  const tilt = useTilt({
    enabled: !reduce && (selected || (interactive && state === "idle" && !dragging)),
    max: selected ? 3 : 7,
  });

  const z = dragging ? 80 : Math.max(pose.z, hovered && interactive ? 60 : 0);

  const target = { opacity: 1, x, y, rotate: pose.rotate, scale, width: w, height: h };

  // Deterministic regardless of `reduce` — the server can't know the client's
  // media-query preference, so branching this on it would disagree with the
  // client's first paint. The reduced-motion outcome (no visible motion) comes
  // from `transition` collapsing to `duration: durations.none` below instead.
  const initial =
    flight?.kind === "drop"
      ? { opacity: 0, x: x - 340, y: y - 420, rotate: 30, scale }
      : { opacity: 0, x, y: y + 30, rotate: pose.rotate, scale };

  const animateTo =
    flight?.kind === "mode"
      ? { ...target, rotate: [null, pose.rotate + flight.midRotate, pose.rotate] as never }
      : flight?.kind === "snap"
        ? { ...target, opacity: [0, 1] as never }
        : target;

  const transition = reduce
    ? { duration: durations.none }
    : flight?.kind === "mode"
      ? {
          ...SETTLE,
          x: { ...springs.dealFast, delay: flight.delay },
          y: { ...springs.dealFast, delay: flight.delay },
          rotate: {
            duration: durations.long,
            ease: "easeOut",
            times: [0, 0.4, 1],
            delay: flight.delay,
          },
          scale: { ...SETTLE, delay: flight.delay },
        }
      : flight?.kind === "snap"
        ? {
            default: { duration: durations.none },
            opacity: { duration: durations.fast, delay: 0.05 },
          }
        : flight?.kind === "drop"
          ? {
              x: { ...springs.flight, delay: flight.delay },
              y: { ...springs.flight, delay: flight.delay },
              rotate: { ...springs.flightRotate, delay: flight.delay },
              scale: SETTLE,
              opacity: { duration: durations.base, delay: flight.delay },
            }
          : {
              ...SETTLE,
              x: { ...DEAL, delay: dealDelay },
              y: { ...DEAL, delay: dealDelay },
              opacity: { duration: durations.base, delay: dealDelay },
            };

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    dragRotate.set(0);
    setDragging(false);
    if (dragNav && onDragNav && (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500)) {
      onDragNav(info.offset.x < 0 ? -1 : 1);
    } else if (!dragNav && Math.hypot(info.velocity.x, info.velocity.y) > 800) {
      play("flip");
    }
    requestAnimationFrame(() => {
      dragged.current = false;
    });
  };

  return (
    <motion.div
      role={selected ? "group" : "button"}
      tabIndex={selected ? -1 : focusable ? 0 : -1}
      aria-label={ariaLabel}
      aria-expanded={selected}
      onClick={selected ? undefined : () => !dragged.current && onSelect()}
      onKeyDown={(e) => {
        if (!selected && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect();
        }
      }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      initial={initial}
      animate={animateTo}
      exit={
        reduce
          ? { opacity: 0, transition: { duration: durations.fast } }
          : {
              opacity: 0,
              scale: 0.75,
              rotate: pose.rotate + 8,
              filter: "blur(3px)",
              transition: springs.snapBack,
            }
      }
      transition={transition}
      style={{
        position: "absolute",
        left: "50%",
        top: 0,
        width: metrics.cardW,
        height: metrics.cardH,
        zIndex: z,
        pointerEvents: inert ? "none" : undefined,
      }}
    >
      <motion.div
        className={`h-full w-full ${className ?? ""}`}
        drag={state === "idle" && (dragNav ? "x" : draggable)}
        dragSnapToOrigin
        dragTransition={dragTransition}
        onDragStart={() => {
          dragged.current = true;
          setDragging(true);
        }}
        onDrag={(_, info) => dragRotate.set(Math.max(-6, Math.min(6, info.velocity.x / 250)))}
        onDragEnd={handleDragEnd}
        whileDrag={{
          scale: 1.06,
          boxShadow: "0 18px 40px rgba(0, 0, 0, 0.18)",
          cursor: "grabbing",
        }}
        {...(interactive ? { whileHover: { y: -8, scale: 1.03 } } : {})}
        initial={false}
        transition={reduce ? { duration: durations.none } : SETTLE}
        {...tilt.bind}
        style={{
          padding: metrics.cardPad,
          rotate,
          rotateX: tilt.rotateX,
          rotateY: tilt.rotateY,
          transformPerspective: 900,
          cursor: selected ? "default" : draggable || dragNav ? "grab" : "pointer",
          ...(style as MotionStyle | undefined),
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
