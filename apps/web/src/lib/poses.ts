/** Layout geometry for the four library modes. Ported from bundle module 2428. */

export const CARD_W = 228;
export const CARD_H = 288;
export const SEL_W = 360;
export const SEL_H = 464;
export const CARD_PAD = 20;
export const TOP_PAD = 24;

export const GRID_GAP_X = 40;
export const GRID_GAP_Y = 44;
export const ROW_PITCH = 332;

export type Pose = { x: number; y: number; rotate: number; z: number; scale?: number };
export type LayoutMode = "fan" | "grid" | "stack" | "carousel";
export const MODES: LayoutMode[] = ["fan", "grid", "stack", "carousel"];

/** Hand-tuned fan arrangements for 1..6 cards. */
const FAN_TABLE: Record<number, { x: number; y: number; rotate: number }[]> = {
  1: [{ x: 0, y: -10, rotate: -2 }],
  2: [
    { x: -96, y: 8, rotate: -4 },
    { x: 96, y: -8, rotate: 3 },
  ],
  3: [
    { x: -160, y: -8, rotate: -6 },
    { x: 0, y: -30, rotate: -1 },
    { x: 160, y: 6, rotate: 4 },
  ],
  4: [
    { x: -232, y: -8, rotate: -7 },
    { x: -78, y: 16, rotate: 3 },
    { x: 78, y: -24, rotate: -2 },
    { x: 232, y: 10, rotate: 5 },
  ],
  5: [
    { x: -306, y: -10, rotate: -8 },
    { x: -151, y: 20, rotate: 4 },
    { x: 0, y: -41, rotate: -2 },
    { x: 147, y: 16, rotate: 1 },
    { x: 310, y: -19, rotate: 5 },
  ],
  6: [
    { x: -380, y: -12, rotate: -8 },
    { x: -228, y: 16, rotate: 4 },
    { x: -76, y: -32, rotate: -2 },
    { x: 76, y: 18, rotate: 1 },
    { x: 228, y: -22, rotate: 3 },
    { x: 380, y: 8, rotate: 6 },
  ],
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Cards grow up to 1.3x on very wide displays. */
export const bigScale = (vw: number) => 1 + 0.3 * ((clamp(vw, 1440, 2400) - 1440) / 960);

export const viewportMetrics = (vw: number) => {
  const t = (clamp(vw, 400, 1080) - 400) / 680;
  const wide = (clamp(vw, 1080, 1680) - 1080) / 600;
  const big = bigScale(vw);
  return {
    t,
    xSpread: (0.4 + 0.6 * t) * (1 + 0.45 * wide),
    bigScale: big,
    clusterScale: (0.8 + 0.2 * t) * big,
  };
};

/** Largest spread factor that still keeps the outermost card on screen. */
const spreadLimit = (vw: number, maxAbsX: number, scale = 1) =>
  maxAbsX === 0 ? Infinity : ((vw - 112) / scale - CARD_W) / (2 * maxAbsX);

const rowY = (row: number) => 60 + CARD_H / 2 + ROW_PITCH * row;

export function fanPoses(count: number, vw: number): Pose[] {
  if (count <= 0) return [];
  const { xSpread, bigScale: big } = viewportMetrics(vw);
  const fit = (table: { x: number }[]) =>
    Math.min(xSpread, spreadLimit(vw, Math.max(...table.map((p) => Math.abs(p.x))), big));

  if (count <= 6) {
    // FAN_TABLE has an entry for every key 1..6, and count is in that range here.
    const table = FAN_TABLE[count];
    if (!table) return [];
    const k = fit(table);
    return table.map((p, i) => ({ x: p.x * k, y: rowY(0) + p.y, rotate: p.rotate, z: i + 1 }));
  }

  const rows = Math.ceil(count / 5);
  const out: Pose[] = [];
  for (let r = 0; r < rows; r++) {
    const inRow = Math.min(5, count - 5 * r);
    // inRow is always in 1..5, which FAN_TABLE covers.
    const table = FAN_TABLE[inRow];
    if (!table) continue;
    const k = fit(table);
    const nudge = r === 0 ? 0 : r % 2 === 1 ? 26 : -26;
    for (let i = 0; i < inRow; i++) {
      const p = table[i];
      if (!p) continue;
      out.push({ x: p.x * k + nudge, y: rowY(r) + p.y, rotate: p.rotate, z: 10 * r + i + 1 });
    }
  }
  return out;
}

export const fanHeight = (count: number) =>
  400 + ((count <= 6 ? 1 : Math.max(1, Math.ceil(count / 5))) - 1) * ROW_PITCH;

/** Choose the column count that maximises the uniform scale. */
function gridFit(count: number, vw: number, vh: number, autoFit = true) {
  if (count <= 0) return { cols: 1, fit: 1, contentH: 0 };
  const usableH = Math.max(120, vh - TOP_PAD - 16);

  let cols: number;
  if (autoFit) {
    let best = 1;
    let bestScale = -1;
    const maxCols = Math.min(Math.max(count, 1), 8);
    for (let c = 1; c <= maxCols; c++) {
      const rows = Math.ceil(count / c);
      const scale = Math.min(
        vw / (c * CARD_W + (c - 1) * GRID_GAP_X),
        usableH / (rows * CARD_H + (rows - 1) * GRID_GAP_Y),
      );
      if (scale > bestScale) {
        bestScale = scale;
        best = c;
      }
    }
    cols = best;
  } else {
    cols = clamp(
      Math.floor((vw + GRID_GAP_X) / (CARD_W + GRID_GAP_X)),
      1,
      Math.min(Math.max(count, 1), 8),
    );
  }

  const rows = Math.ceil(count / cols);
  const contentW = cols * CARD_W + (cols - 1) * GRID_GAP_X;
  const rawH = rows * CARD_H + (rows - 1) * GRID_GAP_Y;
  const fit = autoFit
    ? clamp(Math.min(vw / contentW, usableH / rawH), 0.5, bigScale(vw))
    : clamp(vw / contentW, 0.5, 1);

  return { cols, fit, contentH: rawH * fit };
}

export function gridPoses(count: number, vw: number, vh: number, autoFit = true): Pose[] {
  if (count <= 0) return [];
  const { cols, fit } = gridFit(count, vw, vh, autoFit);
  const stepX = (CARD_W + GRID_GAP_X) * fit;
  const stepY = (CARD_H + GRID_GAP_Y) * fit;
  const out: Pose[] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const inRow = Math.min(cols, count - row * cols);
    out.push({
      x: (col - (inRow - 1) / 2) * stepX,
      y: TOP_PAD + (CARD_H * fit) / 2 + row * stepY,
      rotate: i % 2 === 0 ? -0.5 : 0.5,
      z: i + 1,
      scale: fit,
    });
  }
  return out;
}

export const gridHeight = (count: number, vw: number, vh: number, autoFit = true) =>
  autoFit
    ? Math.max(vh, TOP_PAD + gridFit(count, vw, vh).contentH + 24)
    : TOP_PAD + gridFit(count, vw, vh, false).contentH + 24;

/** Positive modulo — circular distance helpers for stack / carousel. */
export const modDist = (i: number, active: number, n: number) => (((i - active) % n) + n) % n;

export const signedDist = (i: number, active: number, n: number) => {
  const d = modDist(i, active, n);
  return d > n / 2 ? d - n : d;
};

const STACK_SCALE = 1;
const CAROUSEL_SCALES = [1, 0.82, 0.64];

export function stackPoses(count: number, active: number, scale = 1): Pose[] {
  const base = STACK_SCALE * scale;
  const top = TOP_PAD + CARD_H * base;
  return Array.from({ length: count }, (_, i) => {
    const depth = Math.min(modDist(i, active, count), 6);
    const s = base * Math.pow(0.97, depth);
    return {
      x: 0,
      y: top + 10 * scale * depth - (CARD_H * s) / 2,
      rotate: 0,
      z: Math.max(1, 40 - modDist(i, active, count)),
      scale: s,
    };
  });
}

export const stackHeight = (count: number, scale = 1) =>
  (CARD_H * STACK_SCALE + 10 * Math.min(Math.max(count - 1, 0), 6)) * scale;

export function carouselPoses(
  count: number,
  active: number,
  vw: number,
  vh: number,
  scale?: number,
): Pose[] {
  const big = scale ?? bigScale(vw);
  const unit = Math.min(200, 0.17 * vw);
  const offsets = [0, unit, 1.8 * unit];
  const fit = Math.min(big, (vh - TOP_PAD - 16) / CARD_H);
  const centerY = TOP_PAD + (CARD_H * fit) / 2;

  return Array.from({ length: count }, (_, i) => {
    const d = signedDist(i, active, count);
    // tier is clamped to 0..2, which both offsets and CAROUSEL_SCALES cover; the `?? 0`
    // / `?? 1` fallbacks are inert.
    const tier = Math.min(Math.abs(d), 2);
    return {
      x: Math.sign(d) * (offsets[tier] ?? 0) * fit,
      y: centerY + 8 * tier * fit,
      rotate: 0,
      z: Math.max(1, 30 - Math.abs(d)),
      scale: (CAROUSEL_SCALES[tier] ?? 1) * fit,
    };
  });
}

/** Scale for the expanded/selected card. */
export const selectedScale = (vh: number, compact = false) =>
  compact ? clamp((vh - 72) / SEL_W, 0.72, 1) : Math.min(1.2, bigScale(vh));

export const isLayoutMode = (v: unknown): v is LayoutMode =>
  typeof v === "string" && (MODES as string[]).includes(v);

export const selectedPose = (scale = 1, lifted = false): Pose => ({
  x: 0,
  y: (lifted ? -28 : 28) + (SEL_H * scale) / 2,
  rotate: 0,
  z: 100,
  scale,
});
