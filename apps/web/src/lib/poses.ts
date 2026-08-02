/**
 * Layout geometry for the four library modes.
 *
 * The MECHANICS are unchanged: the same hand-tuned fan table, the same
 * column-fitting grid, the same circular stack and carousel, the same spring
 * choreography driving them. What changed is that the card SIZE is now derived
 * from the viewport instead of being fixed.
 *
 * WHY. The shipped constants were `cardW: 228` and `selW: 360`. A selected card
 * was therefore 40 px wider than a 320 px phone and could not be shown at all,
 * and `spreadLimit` went NEGATIVE below about 340 px — `(320 - 112) - 228 = -20`
 * — which flipped the sign of the fan and dealt the cards in reverse order. The
 * canvas was not merely cramped on a small screen; it was wrong.
 *
 * `compactCardScale` (in `@anneal/design`) is exactly `1` at and above 392 px,
 * so every desktop width is bit-identical to before. Below that it shrinks the
 * whole geometry together, which keeps every proportion the design depends on.
 */

import { bigScale as bigScaleToken, cardGeometry, cardGutter, cardMetrics } from "@anneal/design";

export type CardMetrics = ReturnType<typeof cardMetrics>;

/** Resolve the geometry for a viewport width. */
export const metricsFor = (vw: number): CardMetrics => cardMetrics(vw);

/**
 * The DESKTOP reference values, unchanged. Exported for anything that needs a
 * fixed frame of reference; layout code should use `metricsFor(vw)` instead.
 */
export const CARD_W = cardGeometry.cardW;
export const CARD_H = cardGeometry.cardH;
export const SEL_W = cardGeometry.selW;
export const SEL_H = cardGeometry.selH;
export const CARD_PAD = cardGeometry.cardPad;
export const TOP_PAD = cardGeometry.topPad;
export const GRID_GAP_X = cardGeometry.gridGapX;
export const GRID_GAP_Y = cardGeometry.gridGapY;
export const ROW_PITCH = cardGeometry.rowPitch;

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
export const bigScale = bigScaleToken;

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

/**
 * Horizontal margin the fan keeps clear. 56 px either side on a desktop, as
 * shipped, but never more than 6% of a narrow viewport — at 320 px the old
 * fixed 56 px consumed more than a third of the screen.
 */
const fanEdge = (vw: number) => Math.min(56, Math.max(cardGutter, vw * 0.06));

/**
 * Largest spread factor that still keeps the outermost card on screen.
 * Clamped at zero: a negative factor mirrors the fan and deals it backwards.
 */
const spreadLimit = (vw: number, maxAbsX: number, cardW: number, scale = 1) => {
  if (maxAbsX === 0) return Infinity;
  return Math.max(0, ((vw - 2 * fanEdge(vw)) / scale - cardW) / (2 * maxAbsX));
};

const rowY = (row: number, m: CardMetrics) => 60 + m.cardH / 2 + m.rowPitch * row;

export function fanPoses(count: number, vw: number): Pose[] {
  if (count <= 0) return [];
  const m = metricsFor(vw);
  const { xSpread, bigScale: big } = viewportMetrics(vw);
  const fit = (table: { x: number }[]) =>
    Math.min(xSpread, spreadLimit(vw, Math.max(...table.map((p) => Math.abs(p.x))), m.cardW, big));

  if (count <= 6) {
    // FAN_TABLE has an entry for every key 1..6, and count is in that range here.
    const table = FAN_TABLE[count];
    if (!table) return [];
    const k = fit(table);
    return table.map((p, i) => ({
      x: p.x * k,
      y: rowY(0, m) + p.y * m.scale,
      rotate: p.rotate,
      z: i + 1,
    }));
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
      out.push({
        x: p.x * k + nudge * m.scale,
        y: rowY(r, m) + p.y * m.scale,
        rotate: p.rotate,
        z: 10 * r + i + 1,
      });
    }
  }
  return out;
}

export const fanHeight = (count: number, vw: number) => {
  const m = metricsFor(vw);
  return (
    400 * m.scale + ((count <= 6 ? 1 : Math.max(1, Math.ceil(count / 5))) - 1) * m.rowPitch + 60
  );
};

/** Choose the column count that maximises the uniform scale. */
function gridFit(count: number, vw: number, vh: number, m: CardMetrics, autoFit = true) {
  if (count <= 0) return { cols: 1, fit: 1, contentH: 0 };
  const usableH = Math.max(120, vh - m.topPad - 16);

  let cols: number;
  if (autoFit) {
    let best = 1;
    let bestScale = -1;
    const maxCols = Math.min(Math.max(count, 1), 8);
    for (let c = 1; c <= maxCols; c++) {
      const rows = Math.ceil(count / c);
      const scale = Math.min(
        vw / (c * m.cardW + (c - 1) * m.gridGapX),
        usableH / (rows * m.cardH + (rows - 1) * m.gridGapY),
      );
      if (scale > bestScale) {
        bestScale = scale;
        best = c;
      }
    }
    cols = best;
  } else {
    cols = clamp(
      Math.floor((vw + m.gridGapX) / (m.cardW + m.gridGapX)),
      1,
      Math.min(Math.max(count, 1), 8),
    );
  }

  const rows = Math.ceil(count / cols);
  const contentW = cols * m.cardW + (cols - 1) * m.gridGapX;
  const rawH = rows * m.cardH + (rows - 1) * m.gridGapY;
  const fit = autoFit
    ? clamp(Math.min(vw / contentW, usableH / rawH), 0.5, bigScale(vw))
    : clamp(vw / contentW, 0.5, 1);

  return { cols, fit, contentH: rawH * fit };
}

export function gridPoses(count: number, vw: number, vh: number, autoFit = true): Pose[] {
  if (count <= 0) return [];
  const m = metricsFor(vw);
  const { cols, fit } = gridFit(count, vw, vh, m, autoFit);
  const stepX = (m.cardW + m.gridGapX) * fit;
  const stepY = (m.cardH + m.gridGapY) * fit;
  const out: Pose[] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const inRow = Math.min(cols, count - row * cols);
    out.push({
      x: (col - (inRow - 1) / 2) * stepX,
      y: m.topPad + (m.cardH * fit) / 2 + row * stepY,
      rotate: i % 2 === 0 ? -0.5 : 0.5,
      z: i + 1,
      scale: fit,
    });
  }
  return out;
}

export const gridHeight = (count: number, vw: number, vh: number, autoFit = true) => {
  const m = metricsFor(vw);
  return autoFit
    ? Math.max(vh, m.topPad + gridFit(count, vw, vh, m).contentH + 24)
    : m.topPad + gridFit(count, vw, vh, m, false).contentH + 24;
};

/** Positive modulo — circular distance helpers for stack / carousel. */
export const modDist = (i: number, active: number, n: number) => (((i - active) % n) + n) % n;

export const signedDist = (i: number, active: number, n: number) => {
  const d = modDist(i, active, n);
  return d > n / 2 ? d - n : d;
};

const STACK_SCALE = 1;
const CAROUSEL_SCALES = [1, 0.82, 0.64];

export function stackPoses(count: number, active: number, vw: number, scale = 1): Pose[] {
  const m = metricsFor(vw);
  const base = STACK_SCALE * scale;
  const top = m.topPad + m.cardH * base;
  return Array.from({ length: count }, (_, i) => {
    const depth = Math.min(modDist(i, active, count), 6);
    const s = base * Math.pow(0.97, depth);
    return {
      x: 0,
      y: top + 10 * scale * depth - (m.cardH * s) / 2,
      rotate: 0,
      z: Math.max(1, 40 - modDist(i, active, count)),
      scale: s,
    };
  });
}

export const stackHeight = (count: number, vw: number, scale = 1) => {
  const m = metricsFor(vw);
  return (m.cardH * STACK_SCALE + 10 * Math.min(Math.max(count - 1, 0), 6)) * scale;
};

export function carouselPoses(
  count: number,
  active: number,
  vw: number,
  vh: number,
  scale?: number,
): Pose[] {
  const m = metricsFor(vw);
  const big = scale ?? bigScale(vw);
  const unit = Math.min(200, 0.17 * vw);
  const offsets = [0, unit, 1.8 * unit];
  const fit = Math.min(big, (vh - m.topPad - 16) / m.cardH);
  const centerY = m.topPad + (m.cardH * fit) / 2;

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

/**
 * Scale for the expanded card, fitted to BOTH axes.
 *
 * The shipped version divided a height by a width — `(vh - 72) / SEL_W` — so it
 * never constrained the card horizontally at all, which is how a 360 px card
 * ended up on a 320 px screen. On desktop this returns exactly what it did:
 * `bigScale(vh)` capped at 1.2, because the fit terms are never the smallest.
 */
export const selectedScale = (vw: number, vh: number) => {
  const m = metricsFor(vw);
  const roomy = Math.min(1.2, bigScale(vh));
  const fitW = (vw - 2 * cardGutter) / m.selW;
  const fitH = (vh - 72) / m.selH;
  return clamp(Math.min(roomy, fitW, fitH), 0.5, 1.2);
};

export const isLayoutMode = (v: unknown): v is LayoutMode =>
  typeof v === "string" && (MODES as string[]).includes(v);

export const selectedPose = (scale = 1, vw: number, lifted = false): Pose => {
  const m = metricsFor(vw);
  return {
    x: 0,
    y: (lifted ? -28 : 28) + (m.selH * scale) / 2,
    rotate: 0,
    z: 100,
    scale,
  };
};
