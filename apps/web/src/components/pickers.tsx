"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useSound } from "./providers";
import { Doodle, TextureCanvas } from "./primitives";
import { DOODLES, DOODLE_CATEGORIES, STARTER_ICONS } from "@/lib/doodles";
import { PALETTE, TEXTURE_SLUGS, findSwatch, findTextureIndex, mixHex } from "@/lib/palette";

const SPRING = { type: "spring", stiffness: 320, damping: 22 } as const;

/* ------------------------------------------------------------------ */
/* Hold-to-delete                                                      */
/* ------------------------------------------------------------------ */

const RING = 2 * Math.PI * 13;

export function HoldToDelete({
  onDelete,
  label,
  hint,
  holdMs = 700,
  size = 32,
  tint = "#c0442e",
}: {
  onDelete: () => void;
  label: string;
  hint?: string;
  holdMs?: number;
  size?: number;
  tint?: string;
}) {
  const { play } = useSound();
  const reduce = useReducedMotion();
  const progress = useMotionValue(0);
  const dashOffset = useTransform(progress, (v) => RING * (1 - v));
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef<number | null>(null);
  const run = useRef<{ stop: () => void } | null>(null);

  const clearTimer = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => clearTimer, []);

  const commit = useCallback(() => {
    play("poof");
    onDelete();
  }, [onDelete, play]);

  const cancel = () => {
    run.current?.stop();
    run.current = null;
    setHolding(false);
    animate(progress, 0, { type: "spring", stiffness: 300, damping: 30 });
  };

  const arm = () => {
    setArmed(true);
    clearTimer();
    timer.current = window.setTimeout(() => setArmed(false), 3000);
  };

  return (
    <span className="relative inline-flex items-center">
      <AnimatePresence>
        {(holding || armed) && (hint || armed) && (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute right-0 bottom-full mb-1.5 rounded-md px-1.5 py-0.5 text-[11px] whitespace-nowrap"
            style={{ color: tint, backgroundColor: "rgba(0,0,0,0.06)" }}
          >
            {armed ? "press ⏎ again" : hint}
          </motion.span>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label={`${label} - hold to confirm`}
        onPointerDown={(e) => {
          e.preventDefault();
          if (armed) {
            commit();
            return;
          }
          if (reduce) {
            arm();
            return;
          }
          setHolding(true);
          run.current = animate(progress, 1, {
            duration: holdMs / 1000,
            ease: "linear",
            onComplete: () => {
              setHolding(false);
              commit();
            },
          });
        }}
        onPointerUp={cancel}
        onPointerLeave={() => holding && cancel()}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (armed) commit();
            else arm();
          } else if (e.key === "Escape") {
            setArmed(false);
            clearTimer();
          }
        }}
        whileHover={{ scale: 1.1 }}
        animate={{ scale: holding ? 0.94 : 1 }}
        className="relative flex shrink-0 touch-none items-center justify-center rounded-full select-none"
        style={{ width: size, height: size, color: tint }}
      >
        <svg
          className="absolute inset-0 -rotate-90"
          viewBox="0 0 32 32"
          width={size}
          height={size}
          aria-hidden
        >
          <circle
            cx="16"
            cy="16"
            r={13}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.2}
            strokeWidth="2"
          />
          <motion.circle
            cx="16"
            cy="16"
            r={13}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={RING}
            style={{ strokeDashoffset: dashOffset }}
          />
        </svg>
        <Doodle slug="delete" size={0.5 * size} />
      </motion.button>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Look picker — colour + texture + surprise me                        */
/* ------------------------------------------------------------------ */

export type Look = { color: string | null; texture: string | null };

/** Shuffle cadence — eases out over 10 steps. */
const SHUFFLE_DELAYS = [50, 55, 60, 70, 85, 100, 120, 145, 175, 210];

// `list` is always one of the module's constant, non-empty arrays (PALETTE, TEXTURE_SLUGS,
// STARTER_ICONS), and `rng()` returns a value in [0, 1), so the computed index is always
// in bounds — the non-null assertion is safe.
const pick = <T,>(list: readonly T[], rng: () => number): T =>
  list[Math.floor(rng() * list.length)]!;

const randomLook = (rng: () => number) => ({
  color: pick(
    PALETTE.map((s) => s.slug),
    rng,
  ),
  texture: pick(TEXTURE_SLUGS, rng),
  icon: pick(STARTER_ICONS, rng),
});

/** Steps through random looks, never repeating the previous value. */
export function useSurprise(apply: (v: { color: string; texture: string; icon: string }) => void) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const [shuffling, setShuffling] = useState(false);
  const timer = useRef<number | null>(null);
  const latest = useRef(apply);

  // Keep the callback fresh without touching the ref during render.
  useEffect(() => {
    latest.current = apply;
  }, [apply]);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const shuffle = () => {
    if (shuffling) return;
    if (reduce) {
      latest.current(randomLook(Math.random));
      play("pop");
      return;
    }

    setShuffling(true);
    let prev: { color: string; texture: string; icon: string } | undefined;

    const step = (i: number) => {
      const next = (() => {
        const fresh = randomLook(Math.random);
        if (!prev) return fresh;
        const distinct = <T,>(list: readonly T[], value: T, before: T): T => {
          if (value !== before || list.length < 2) return value;
          let candidate = value;
          while (candidate === before) candidate = pick(list, Math.random);
          return candidate;
        };
        return {
          color: distinct(
            PALETTE.map((s) => s.slug),
            fresh.color,
            prev.color,
          ),
          texture: distinct(
            TEXTURE_SLUGS,
            fresh.texture as (typeof TEXTURE_SLUGS)[number],
            prev.texture as (typeof TEXTURE_SLUGS)[number],
          ),
          icon: distinct(STARTER_ICONS, fresh.icon, prev.icon),
        };
      })();

      prev = next;
      latest.current(next);

      if (i >= SHUFFLE_DELAYS.length - 1) {
        play("pop");
        setShuffling(false);
        timer.current = null;
        return;
      }
      play("flip");
      timer.current = window.setTimeout(() => step(i + 1), SHUFFLE_DELAYS[i]);
    };

    step(0);
  };

  return { shuffle, shuffling };
}

export function LookPicker({
  value,
  onChange,
  labelColor,
  onSurprise,
}: {
  value: Look;
  onChange: (next: Look) => void;
  labelColor?: string;
  onSurprise?: () => void;
}) {
  const { play } = useSound();
  const reduce = useReducedMotion();
  const [nonce, setNonce] = useState(0);

  const swatch = value.color ? findSwatch(value.color) : null;
  const ink = swatch ? mixHex(swatch.bg, swatch.fg) : "#8a8578";
  const labelStyle = labelColor ? { color: labelColor } : undefined;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between">
        <span
          className="text-foreground-weak text-[10px] tracking-wide uppercase"
          style={labelStyle}
        >
          colour
        </span>
        <motion.button
          key={nonce}
          type="button"
          onClick={() => {
            setNonce((n) => n + 1);
            if (onSurprise) {
              onSurprise();
              return;
            }
            play("flip");
            onChange({ color: null, texture: null });
          }}
          {...(reduce ? {} : { animate: { x: [0, -2, 2, 0] } })}
          transition={{ duration: 0.3 }}
          className="text-foreground-weak hover:text-foreground text-[10px] tracking-wide uppercase underline decoration-dashed underline-offset-2"
          {...(labelStyle ? { style: labelStyle } : {})}
        >
          {onSurprise || (value.color === null && value.texture === null)
            ? "✨ surprise me"
            : "surprise me instead"}
        </motion.button>
      </div>

      <div className="flex flex-wrap gap-2">
        {PALETTE.map((s) => {
          const active = value.color === s.slug;
          return (
            <motion.button
              key={s.slug}
              type="button"
              aria-label={`Colour ${s.name}`}
              title={s.name}
              aria-pressed={active}
              onClick={() => {
                play("click");
                onChange({ ...value, color: active ? null : s.slug });
              }}
              {...(reduce ? {} : { whileHover: { scale: 1.25 } })}
              whileTap={{ scale: 0.9 }}
              animate={
                active && !reduce ? { rotate: [0, -8, 8, 0], scale: 1.1 } : { rotate: 0, scale: 1 }
              }
              transition={{ ...SPRING, rotate: { duration: 0.35, ease: "easeInOut" } }}
              className="size-6 rounded-full"
              style={{
                backgroundColor: s.bg,
                border: `1px solid ${s.border}`,
                boxShadow: active ? `0 0 0 2px ${s.fg}` : undefined,
              }}
            />
          );
        })}
      </div>

      <span
        className="text-foreground-weak mt-1 text-[10px] tracking-wide uppercase"
        style={labelStyle}
      >
        texture
      </span>

      <div className="flex gap-2">
        {TEXTURE_SLUGS.map((slug, i) => {
          const active = value.texture === slug;
          return (
            <motion.button
              key={slug}
              type="button"
              aria-label={`Texture ${slug.replace("-", " ")}`}
              aria-pressed={active}
              onClick={() => {
                play("click");
                onChange({ ...value, texture: active ? null : slug });
              }}
              {...(reduce ? {} : { whileHover: { y: -2, scale: 1.05 } })}
              whileTap={{ scale: 0.95 }}
              animate={{ scale: active && !reduce ? 1.06 : 1 }}
              transition={SPRING}
              className="h-[34px] w-[56px] overflow-hidden rounded-md"
              style={{
                border: active ? `2px solid ${ink}` : "1px solid rgba(138, 133, 120, 0.35)",
              }}
            >
              <TextureCanvas textureIndex={i} ink={ink} seed={11 + i} observe={false} />
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export const lookTextureIndex = (slug: string | null) => findTextureIndex(slug);

/* ------------------------------------------------------------------ */
/* Icon picker                                                         */
/* ------------------------------------------------------------------ */

function IconButton({
  slug,
  onPick,
  reduce,
}: {
  slug: string;
  onPick: (s: string) => void;
  reduce: boolean;
}) {
  return (
    <motion.button
      type="button"
      aria-label={slug}
      title={slug}
      onClick={() => onPick(slug)}
      {...(reduce ? {} : { whileHover: { scale: 1.18 } })}
      whileTap={{ scale: 0.92 }}
      className="hover:bg-surface-raised flex size-9 items-center justify-center rounded-lg border border-transparent hover:border-border"
    >
      <Doodle slug={slug} size={20} />
    </motion.button>
  );
}

/**
 * A category block. `content-visibility: auto` lets the browser skip layout and
 * paint for off-screen rows on its own — more reliable than an IntersectionObserver
 * here, because this list lives inside a transformed, filtered card subtree.
 */
function CategoryBlock({
  category,
  slugs,
  onPick,
  reduce,
}: {
  category: string;
  slugs: string[];
  onPick: (s: string) => void;
  reduce: boolean;
}) {
  return (
    <div>
      <p className="mb-1 text-[10px] tracking-wide uppercase opacity-60">{category}</p>
      <div
        className="mb-3 flex flex-wrap gap-1"
        style={{
          contentVisibility: "auto",
          containIntrinsicSize: `auto ${40 * Math.ceil(slugs.length / 7)}px`,
        }}
      >
        {slugs.map((s) => (
          <IconButton key={s} slug={s} onPick={onPick} reduce={reduce} />
        ))}
      </div>
    </div>
  );
}

export function IconPicker({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (slug: string) => void;
}) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? DOODLES.filter((d) => d.slug.includes(q)).slice(0, 60) : null;
  }, [query]);

  const choose = (slug: string) => {
    play("click");
    onPick(slug);
    setQuery("");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, filter: "blur(4px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, filter: "blur(4px)" }}
          transition={{ type: "spring", visualDuration: 0.2, bounce: 0.1 }}
          className="border-border bg-surface text-foreground absolute inset-0 z-10 flex flex-col rounded-2xl border p-3 shadow-xl"
        >
          <div className="mb-2 flex items-center gap-2">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search icons…"
              aria-label="Search icons"
              className="border-border bg-background focus:border-border-strong min-w-0 flex-1 rounded-lg border px-3 py-1.5 text-sm outline-none"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  onClose();
                }
              }}
            />
            <button
              type="button"
              aria-label="Close icon picker"
              onClick={onClose}
              className="text-foreground-faint hover:text-foreground text-lg leading-none"
            >
              ×
            </button>
          </div>

          {/* Scrollable, but the bar itself is hidden — the grid stays the focus. */}
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
            {results ? (
              results.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {results.map((d) => (
                    <IconButton key={d.slug} slug={d.slug} onPick={choose} reduce={reduce} />
                  ))}
                </div>
              ) : (
                <p className="text-foreground-faint mt-4 text-center text-sm">
                  No doodles for “{query}”
                </p>
              )
            ) : (
              DOODLE_CATEGORIES.map((category) => (
                <CategoryBlock
                  key={category}
                  category={category}
                  slugs={DOODLES.filter((d) => d.category === category).map((d) => d.slug)}
                  onPick={choose}
                  reduce={reduce}
                />
              ))
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
