/**
 * The five animated canvas textures, ported 1:1 from bundle module 71108,
 * plus the shared 30fps scheduler from module 25176.
 */

export const TEX_W = 312;
export const TEX_H = 192;

/** mulberry32 */
export const makeRng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
};

const TAU = 2 * Math.PI;

const rgbCache = new Map<string, [number, number, number]>();
const rgba = (hex: string, a: number) => {
  let parsed = rgbCache.get(hex);
  if (!parsed) {
    const h = hex.replace("#", "");
    parsed = [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
    rgbCache.set(hex, parsed);
  }
  return `rgba(${parsed[0]}, ${parsed[1]}, ${parsed[2]}, ${a})`;
};

type Rng = () => number;

/**
 * Each texture owns its own state shape. Callers treat that state as opaque, so
 * the public type erases it to `unknown` and each renderer re-narrows internally.
 */
export type Texture = {
  init: (rng: Rng) => unknown;
  draw: (ctx: CanvasRenderingContext2D, t: number, state: never, ink: string) => void;
};

type TextureOf<S> = {
  init: (rng: Rng) => S;
  draw: (ctx: CanvasRenderingContext2D, t: number, state: S, ink: string) => void;
};

const defineTexture = <S>(texture: TextureOf<S>): Texture => texture as unknown as Texture;

const waveformBars = defineTexture<{ jitter: number; phase: number }[]>({
  init: (rng) =>
    Array.from({ length: 110 }, () => ({ jitter: 0.82 + 0.28 * rng(), phase: rng() * TAU })),
  draw: (ctx, t, bars, ink) => {
    const n = bars.length;
    const step = TEX_W / n;
    ctx.fillStyle = rgba(ink, 0.75);
    bars.forEach((bar, i) => {
      const envelope = Math.sin((Math.PI * i) / (n - 1)) ** 0.7;
      // 0.08 was inside the noise floor of the bars' own random jitter, so the
      // texture read as static however long you watched it. 0.22 is a waveform
      // moving; anything past that stops being a surface and starts being a
      // chart.
      const breathe = 1 + 0.22 * Math.sin(0.9 * t + bar.phase);
      const h = (0.22 + 0.78 * envelope) * (TEX_H - 8) * bar.jitter * breathe;
      ctx.fillRect(i * step, (TEX_H - h) / 2, 1.4, h);
    });
  },
});

const gridBlocks = defineTexture<{ c: number; r: number; phase: number; base: number }[]>({
  init: (rng) => {
    const cols = Math.ceil(TEX_W / 8.5);
    const rows = Math.ceil(TEX_H / 8.5);
    const cells: { c: number; r: number; phase: number; base: number }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rng() < 0.12) continue;
        const roll = rng();
        const base = roll < 0.55 ? 0.16 : roll < 0.85 ? 0.34 : 0.62;
        cells.push({ c, r, phase: rng() * TAU, base });
      }
    }
    return cells;
  },
  draw: (ctx, t, cells, ink) => {
    for (const cell of cells) {
      /*
       * The pulse was multiplicative on `base`, so the dimmest cells — 55% of
       * them, at base 0.16 — swung between alpha 0.136 and 0.184. That is a
       * change no display resolves and no eye notices.
       *
       * Making it ADDITIVE gives every cell the same absolute swing regardless
       * of its base, so the quiet majority of the grid animates as visibly as
       * the bright minority. Clamped because base 0.62 plus a full swing would
       * otherwise leave the 0..1 alpha range.
       */
      const pulse = 0.14 * Math.sin(1.1 * t + cell.phase);
      ctx.fillStyle = rgba(ink, Math.max(0.04, Math.min(0.9, cell.base + pulse)));
      ctx.fillRect(8.5 * cell.c, 8.5 * cell.r, 7, 7);
    }
  },
});

const noiseLines = defineTexture<{ phase: number; amp: number; freq: number }[]>({
  init: (rng) =>
    Array.from({ length: 54 }, () => ({
      phase: rng() * TAU,
      amp: 1.5 + 2.5 * rng(),
      freq: 0.015 + 0.012 * rng(),
    })),
  draw: (ctx, t, lines, ink) => {
    ctx.strokeStyle = rgba(ink, 0.5);
    ctx.lineWidth = 0.7;
    lines.forEach((line, i) => {
      const baseY = (i + 0.5) * (TEX_H / lines.length);
      ctx.beginPath();
      for (let x = 0; x <= TEX_W; x += 8) {
        const y =
          baseY +
          Math.sin(0.8 * t + x * line.freq + line.phase) * line.amp +
          Math.sin(0.5 * t + x * line.freq * 2.3 + 1.7 * line.phase) * (0.4 * line.amp);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  },
});

const FLUID_COLS = 78;
const FLUID_ROWS = 10;

const fluidGrid = defineTexture<{ phase: number }[]>({
  init: (rng) => Array.from({ length: FLUID_COLS * FLUID_ROWS }, () => ({ phase: 0.6 * rng() })),
  draw: (ctx, t, cells, ink) => {
    const cw = TEX_W / FLUID_COLS;
    const ch = TEX_H / FLUID_ROWS;
    ctx.fillStyle = rgba(ink, 0.65);
    for (let r = 0; r < FLUID_ROWS; r++) {
      for (let c = 0; c < FLUID_COLS; c++) {
        const cell = cells[FLUID_COLS * r + c];
        // cells has exactly FLUID_COLS * FLUID_ROWS entries, so this index is always in bounds.
        if (!cell) continue;
        const w = 0.7 + (0.5 + 0.5 * Math.sin(t + 0.22 * c + 1.1 * r + cell.phase)) * 2.1;
        const cx = c * cw + cw / 2;
        ctx.fillRect(cx - w / 2, r * ch + 2.5, w, ch - 5);
      }
    }
  },
});

const halftoneDots = defineTexture<{ cols: number; rows: number }>({
  init: () => ({ cols: Math.floor(TEX_W / 11), rows: Math.floor(TEX_H / 11) }),
  draw: (ctx, t, { cols, rows }, ink) => {
    const cw = TEX_W / cols;
    const ch = TEX_H / rows;
    ctx.fillStyle = rgba(ink, 0.65);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const radius = 0.6 + 2.6 * (0.5 + 0.5 * Math.sin(1.2 * t - (c + r) * 0.35));
        ctx.beginPath();
        ctx.arc(c * cw + cw / 2, r * ch + ch / 2, radius, 0, TAU);
        ctx.fill();
      }
    }
  },
});

/** Index order matches TEXTURE_SLUGS in palette.ts. */
export const TEXTURES: Texture[] = [waveformBars, gridBlocks, noiseLines, fluidGrid, halftoneDots];

/* ------------------------------------------------------------------ */
/* Shared 30fps ticker â€” one rAF loop for every canvas on the page.    */
/* ------------------------------------------------------------------ */

type Tick = (elapsed: number) => void;

const subscribers = new Set<Tick>();
const FRAME_MS = 1000 / 30;
let rafId: number | null = null;
let lastStamp: number | null = null;
let elapsed = 0;
let lastEmit = 0;
let visibilityBound = false;

const loop = (now: number) => {
  if (lastStamp === null) lastStamp = now;
  elapsed += (now - lastStamp) / 1000;
  lastStamp = now;
  if (now - lastEmit >= FRAME_MS) {
    lastEmit = now;
    for (const fn of subscribers) fn(elapsed);
  }
  rafId = requestAnimationFrame(loop);
};

const start = () => {
  if (rafId !== null || subscribers.size === 0) return;
  if (typeof document !== "undefined" && document.hidden) return;
  lastStamp = null;
  rafId = requestAnimationFrame(loop);
};

const stop = () => {
  if (rafId !== null) cancelAnimationFrame(rafId);
  rafId = null;
  lastStamp = null;
};

const onVisibility = () => (document.hidden ? stop() : start());

/** Subscribe to the shared ticker. Returns an unsubscribe function. */
export const subscribeFrame = (fn: Tick) => {
  if (!visibilityBound && typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
    visibilityBound = true;
  }
  subscribers.add(fn);
  start();
  return () => {
    subscribers.delete(fn);
    if (subscribers.size === 0) stop();
  };
};
