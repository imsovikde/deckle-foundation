"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useMotionValue, useSpring, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { isDoodle } from "@/lib/doodles";
import { fnv1a } from "@/lib/palette";
import { TEXTURES, TEX_H, TEX_W, makeRng, subscribeFrame } from "@/lib/textures";

/* ------------------------------------------------------------------ */
/* Doodle — an SVG rendered as a mask so it inherits currentColor      */
/* ------------------------------------------------------------------ */

export function Doodle({
  slug,
  size = 18,
  className,
  style,
}: {
  slug: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const mask = `url(/doodles/${slug}.svg)`;
  return (
    <span
      aria-hidden
      className={cn("inline-block shrink-0 align-middle", className)}
      style={{
        width: size,
        height: size,
        backgroundColor: "currentColor",
        WebkitMaskImage: mask,
        maskImage: mask,
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        ...style,
      }}
    />
  );
}

/** Renders a doodle when the value is a known slug, otherwise treats it as an emoji. */
export function IconGlyph({
  value,
  size = 18,
  className,
}: {
  value: string;
  size?: number;
  className?: string;
}) {
  if (isDoodle(value))
    return <Doodle slug={value} size={size} {...(className !== undefined ? { className } : {})} />;
  return (
    <span className={className} style={{ fontSize: size, lineHeight: 1 }} aria-hidden>
      {value}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* TextureCanvas — animated, viewport-gated, 30fps shared ticker       */
/* ------------------------------------------------------------------ */

export function TextureCanvas({
  textureIndex,
  ink,
  seed,
  className,
  observe = true,
}: {
  textureIndex: number;
  ink: string;
  seed: number;
  className?: string;
  observe?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = TEX_W * dpr;
    canvas.height = TEX_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const texture = TEXTURES[textureIndex % TEXTURES.length];
    if (!texture) return;
    const state = texture.init(makeRng(seed)) as never;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, TEX_W, TEX_H);
      texture.draw(ctx, t, state, ink);
    };

    // Reduced motion: one static frame, offset so cards don't all look identical.
    if (reduce) {
      draw(seed % 10);
      return;
    }

    if (!observe) {
      draw(0);
      return subscribeFrame(draw);
    }

    draw(0);
    let unsubscribe: (() => void) | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !unsubscribe) unsubscribe = subscribeFrame(draw);
          else if (!entry.isIntersecting && unsubscribe) {
            unsubscribe();
            unsubscribe = null;
          }
        }
      },
      { rootMargin: "120px" },
    );
    io.observe(canvas);

    return () => {
      io.disconnect();
      unsubscribe?.();
    };
  }, [textureIndex, ink, seed, reduce, observe]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={className}
      style={{ display: "block", width: "100%", height: "100%" }}
    />
  );
}

export const textureSeed = (id: string) => 0x9e3779b9 ^ fnv1a(id);

export { useMounted } from "@/lib/client-state";

/* ------------------------------------------------------------------ */
/* useTilt — pointer-driven 3D tilt                                    */
/* ------------------------------------------------------------------ */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function useTilt({ enabled, max = 7 }: { enabled: boolean; max?: number }) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 300, damping: 26 });
  const rotateY = useSpring(ry, { stiffness: 300, damping: 26 });
  const frame = useRef(0);
  const point = useRef<{ px: number; py: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      rx.set(0);
      ry.set(0);
    }
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [enabled, rx, ry]);

  const apply = () => {
    frame.current = 0;
    const p = point.current;
    if (!p) return;
    rx.set(-(2 * p.py) * max);
    ry.set(2 * p.px * max);
  };

  return {
    rotateX,
    rotateY,
    bind: {
      onPointerMove: (e: React.PointerEvent) => {
        if (!enabled || e.pointerType !== "mouse") return;
        const rect = e.currentTarget.getBoundingClientRect();
        point.current = {
          px: clamp((e.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5),
          py: clamp((e.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5),
        };
        if (!frame.current) frame.current = requestAnimationFrame(apply);
      },
      onPointerLeave: () => {
        rx.set(0);
        ry.set(0);
      },
    },
  };
}
