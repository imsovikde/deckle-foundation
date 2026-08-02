"use client";

import { motion, useReducedMotion } from "motion/react";
import { PALETTE } from "@/lib/palette";

/**
 * The fanned postage stamps in the hero.
 *
 * Five overlapping cards, each masked with `.stamp-edge` to punch the perforation,
 * carrying a small hand-drawn face. They settle in with a staggered drop and
 * lift slightly on hover.
 */

type Face = "glasses" | "bob" | "bun" | "smile" | "wink";

const swatch = (slug: string) => PALETTE.find((s) => s.slug === slug)!;

const STAMPS: { face: Face; color: string; x: number; y: number; rotate: number; z: number }[] = [
  { face: "glasses", color: "cream", x: -74, y: 2, rotate: -9, z: 1 },
  { face: "bob", color: "ink", x: -37, y: -4, rotate: -3, z: 2 },
  { face: "bun", color: "leaf", x: 0, y: 0, rotate: 2, z: 3 },
  { face: "smile", color: "plum", x: 37, y: -3, rotate: 7, z: 4 },
  { face: "wink", color: "rose", x: 74, y: 4, rotate: 12, z: 5 },
];

function FaceArt({ face, ink }: { face: Face; ink: string }) {
  const line = { stroke: ink, strokeWidth: 2, strokeLinecap: "round" as const, fill: "none" };
  return (
    <svg viewBox="0 0 60 74" className="h-full w-full" aria-hidden>
      {/* head */}
      <circle cx={30} cy={38} r={17} fill={ink} fillOpacity={0.14} />
      <circle cx={30} cy={38} r={17} {...line} />

      {face === "glasses" && (
        <>
          <path d="M13 30q6-9 17-9t17 9" {...line} />
          <circle cx={23} cy={39} r={5} {...line} />
          <circle cx={37} cy={39} r={5} {...line} />
          <path d="M28 39h4" {...line} />
          <path d="M30 46q3 2 5 0" {...line} />
        </>
      )}

      {face === "bob" && (
        <>
          <path d="M12 40q-2-22 18-22t18 22" fill={ink} fillOpacity={0.55} />
          <path d="M12 40q-2-22 18-22t18 22" {...line} />
          <circle cx={24} cy={39} r={1.9} fill={ink} />
          <circle cx={36} cy={39} r={1.9} fill={ink} />
          <path d="M27 46q3 2.5 6 0" {...line} />
        </>
      )}

      {face === "bun" && (
        <>
          <circle cx={30} cy={17} r={6} fill={ink} fillOpacity={0.55} />
          <circle cx={30} cy={17} r={6} {...line} />
          <path d="M15 32q6-9 15-9t15 9" {...line} />
          <circle cx={24} cy={39} r={1.9} fill={ink} />
          <circle cx={36} cy={39} r={1.9} fill={ink} />
          <path d="M27 46q3 2.5 6 0" {...line} />
        </>
      )}

      {face === "smile" && (
        <>
          <circle cx={23} cy={36} r={2} fill={ink} />
          <circle cx={37} cy={36} r={2} fill={ink} />
          <path d="M22 44q8 6 16 0" {...line} />
          <circle cx={16} cy={43} r={3} fill={ink} fillOpacity={0.25} />
          <circle cx={44} cy={43} r={3} fill={ink} fillOpacity={0.25} />
        </>
      )}

      {face === "wink" && (
        <>
          <path d="M19 36q4-3.5 8 0" {...line} />
          <circle cx={37} cy={36} r={2} fill={ink} />
          <path d="M24 45q6 4.5 12 0" {...line} />
        </>
      )}
    </svg>
  );
}

export function StampCluster({ className }: { className?: string }) {
  const reduce = useReducedMotion() ?? false;

  return (
    <div
      aria-hidden
      className={`pointer-events-none relative mx-auto h-[104px] w-[236px] max-sm:h-[82px] max-sm:w-[186px] ${className ?? ""}`}
    >
      {STAMPS.map((s, i) => {
        const sw = swatch(s.color);
        return (
          <motion.div
            key={s.face}
            className="absolute top-1/2 left-1/2"
            style={{ zIndex: s.z }}
            initial={reduce ? false : { opacity: 0, y: -18, rotate: s.rotate - 14, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, rotate: s.rotate, scale: 1 }}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", visualDuration: 0.55, bounce: 0.36, delay: 0.06 + i * 0.07 }
            }
          >
            <div
              className="stamp-edge relative grid h-[92px] w-[74px] place-items-center max-sm:h-[72px] max-sm:w-[58px]"
              style={{
                backgroundColor: sw.bg,
                transform: `translate(calc(-50% + ${s.x}px), calc(-50% + ${s.y}px))`,
              }}
            >
              <div className="h-[74%] w-[74%]">
                <FaceArt face={s.face} ink={sw.fg} />
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
