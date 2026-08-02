"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { pressScale, springs } from "@anneal/design";
import { useSound } from "./providers";
import { StreakBuddy } from "./Streak";
import {
  MODE_ICONS,
  MODE_LABELS,
  PlayIcon,
  PlusIcon,
  ProfileIcon,
  SoundOffIcon,
  SoundOnIcon,
} from "./icons";
import { MODES, type LayoutMode } from "@/lib/poses";

const SPRING = springs.control;

export function Dock({
  mode,
  onMode,
  onNew,
  onReview,
  onStreak,
  activeIndex,
  total,
  dueCount,
  streak,
  profileHref,
}: {
  mode: LayoutMode;
  onMode: (m: LayoutMode) => void;
  onNew: () => void;
  onReview: () => void;
  onStreak: () => void;
  activeIndex: number;
  total: number;
  dueCount: number;
  streak: number;
  /** Omitted on the demo, where there is no account to profile. */
  profileHref?: string;
}) {
  const { play, muted, toggleMuted, mounted } = useSound();
  const reduce = useReducedMotion() ?? false;
  const showCounter = (mode === "stack" || mode === "carousel") && total > 0;

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="dock-bottom pointer-events-none fixed inset-x-0 z-[90] flex justify-center px-4">
      <div className="border-border/50 bg-surface/70 pointer-events-auto relative flex items-center gap-1 rounded-full border p-1.5 text-xs shadow-lg shadow-black/[0.06] backdrop-blur-xl">
        <StreakBuddy risen={dueCount === 0 && streak > 0} />

        {showCounter && (
          <span className="text-foreground-faint px-2 tabular-nums">
            {pad(activeIndex + 1)}/{pad(total)}
          </span>
        )}

        {/* mode switcher */}
        <div className="flex items-center gap-0.5">
          {MODES.map((m) => {
            const Icon = MODE_ICONS[m];
            const active = mode === m;
            return (
              <motion.button
                key={m}
                type="button"
                aria-label={MODE_LABELS[m]}
                title={MODE_LABELS[m]}
                aria-pressed={active}
                onClick={() => {
                  play("click");
                  onMode(m);
                }}
                {...(reduce ? {} : { whileHover: { scale: pressScale.hover } })}
                whileTap={{ scale: pressScale.tap }}
                transition={SPRING}
                className={`flex size-8 items-center justify-center rounded-full transition-colors ${
                  active
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-foreground-faint hover:text-foreground"
                }`}
              >
                <Icon size={18} />
              </motion.button>
            );
          })}
        </div>

        <span className="bg-border mx-1 h-5 w-px" />

        <button
          type="button"
          aria-label={muted ? "Unmute sounds" : "Mute sounds"}
          onClick={toggleMuted}
          className="text-foreground-faint hover:text-foreground flex size-8 items-center justify-center rounded-full transition-colors"
        >
          {mounted && muted ? <SoundOffIcon size={16} /> : <SoundOnIcon size={16} />}
        </button>

        <button
          type="button"
          aria-label="Streak calendar"
          onClick={() => {
            play("click");
            onStreak();
          }}
          className="text-foreground-weak hover:text-foreground flex items-center gap-1.5 rounded-full px-2 py-1 transition-colors"
        >
          <span className="bg-token-sunset-orange size-1.5 rounded-full" />
          <span className="tabular-nums">{streak}</span>
        </button>

        <span className="text-foreground-faint tabular-nums max-sm:hidden">{dueCount} due</span>

        {profileHref && (
          <Link
            href={profileHref}
            aria-label="Profile and data"
            className="text-foreground-faint hover:text-foreground flex size-8 items-center justify-center rounded-full transition-colors"
          >
            <ProfileIcon size={17} />
          </Link>
        )}

        <span className="bg-border mx-1 h-5 w-px" />

        <motion.button
          type="button"
          aria-label="New folder"
          onClick={() => {
            play("click");
            onNew();
          }}
          {...(reduce ? {} : { whileHover: { scale: pressScale.hoverSoft } })}
          whileTap={{ scale: pressScale.tapSoft }}
          transition={SPRING}
          className="border-border text-foreground-weak hover:text-foreground flex size-9 items-center justify-center rounded-full border"
        >
          <PlusIcon size={17} />
        </motion.button>

        <motion.button
          type="button"
          aria-label={dueCount > 0 ? `Review ${dueCount} due` : "Nothing due"}
          onClick={() => {
            if (dueCount === 0) return;
            play("click");
            onReview();
          }}
          {...(reduce ? {} : { whileHover: { scale: pressScale.hoverSoft } })}
          whileTap={{ scale: pressScale.tapSoft }}
          transition={SPRING}
          className="review-orb sunset-fill relative flex size-9 items-center justify-center rounded-full shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
          disabled={dueCount === 0}
        >
          <span className="play-ping" />
          <PlayIcon size={16} className="play-glyph" />
        </motion.button>
      </div>
    </div>
  );
}
