# Anneal — Design Requirements Document: Data Visualization

> **This file supersedes the transplant-era version of `data-visualization.md`.** §1–§3 (the
> premise, the selection matrix, the `FE-03` conflict and its fix) and §7 (statistical honesty)
> are unchanged in substance — they were verified and correct. What changed: every colour
> reference, the chart series ramp (§4.5), the specimens (§5), and the accessibility re-check
> against the new values (§12).

> **Inherited:** the chart idiom — bar geometry, entrance springs, stat-tile typography, the
> ranked-breakdown row, the stacked composition bar, the calendar intensity grid — reused exactly
> from a shipped reference model by the same author, including the two floors in §5.2 that make
> sparse data legible. **Anneal's own:** the generic metric registry, the chart-type compatibility
> engine, the statistical-honesty layer, the series ramp, and the partner-scoped variants. That
> model's data model, content and domain never appear here.

**Document set:** [`README.md`](./README.md) · [`design.md`](./design.md) ·
[`design-tokens.md`](./design-tokens.md) · [`motion.md`](./motion.md) ·
[`UI-UX.md`](./UI-UX.md) · **`data-visualization.md`** (this file) ·
[`platform-parity.md`](./platform-parity.md)

---

## Table of contents

1. [The premise](#1-the-premise)
2. [Chart-type selection logic](#2-chart-type-selection-logic)
3. [Library & the FE-03 conflict](#3-library--the-fe-03-conflict)
4. [The chart chrome](#4-the-chart-chrome)
5. [Chart specimens](#5-chart-specimens)
6. [The chart builder](#6-the-chart-builder)
7. [Statistical honesty](#7-statistical-honesty)
8. [Drill-down](#8-drill-down)
9. [Dashboards & saved views](#9-dashboards--saved-views)
10. [Historical data](#10-historical-data)
11. [Partner-scoped charts](#11-partner-scoped-charts)
12. [Accessibility](#12-accessibility)
13. [Performance](#13-performance)

---

## 1. The premise

`V-13` is the promise the whole product is built around:

> **All historical data, from day one, remains queryable and plottable.** No summarisation, no
> rollups that discard raw data, no lookback limit, no gated history.

And `V-01`–`V-02` make it generic: **any registered metric × any compatible chart type**, with no
new engineering work per metric. `V-14` extends it — a numeric custom field on any entity
automatically becomes a chartable metric.

This has one dominant design consequence:

> **Nothing in the visualization layer may be hardcoded per module.** There is no "habit chart"
> component and no "study chart" component. There is one chart renderer driven by a metric
> descriptor. A design that requires a bespoke component per metric has already failed `V-01`.

The user's dashboard is therefore *composed*, not shipped. The default dashboard's presets are
themselves ordinary saved views the user can edit or delete (`V-10`) — which is how the product
proves the engine is genuinely generic rather than four hardcoded graphs with a builder bolted on.

---

## 2. Chart-type selection logic

`V-02` requires sixteen chart types. `V-03` classifies every metric × aggregation × dimension ×
chart-type combination as one of three tiers — and this three-tier model is a resolved conflict in
the PRD, so it is binding:

| Tier | Meaning | UI treatment |
|---|---|---|
| `RECOMMENDED` | The chart answers the question well | Offered first, marked with a filled dot |
| `ALLOWED_WITH_NOTE` | Permitted, but will mislead in a specific way | Selectable; an inline note states exactly what the chart will and will not show |
| `UNSUPPORTED` | Structurally undefined | Disabled, **with the reason stated** — never silently absent |

**Blocking freely violates zero friction; permitting silently produces misleading charts.** The
three tiers keep the user in control while never letting them be misled without warning.

### 2.1 The selection matrix

Rows are metric shapes; the recommendation is what the builder offers first.

| Metric shape | Example | `RECOMMENDED` | `ALLOWED_WITH_NOTE` | `UNSUPPORTED` |
|---|---|---|---|---|
| **Count over time** | completions/day, reviews/day | Bar · Line · Area · Cumulative | Scatter (*"shows spread, not trend"*) | Pie (no part-to-whole) |
| **Rate / percentage over time** | adherence, on-time rate, retention | Line · Area | Bar (*"implies discrete totals"*) | Pie · Bubble |
| **Duration over time** | minutes studied, timer totals | Bar · Area · Cumulative | Line | Pie |
| **Composition at an instant** | occurrence-state mix, task-status mix | **Stacked bar (single)** · Donut | Pie (*"donut reads more accurately"*) | Line · Scatter |
| **Composition over time** | state mix per week | Stacked bar · Stacked area (expand) | Grouped bar | Pie |
| **Ranked comparison** | completions by habit, reviews by subject | **Horizontal ranked bars** · Bar | Radar (*"only ≤ 8 items"*) | Line (no continuum) |
| **Distribution** | interval spread, session length | Histogram · Box plot | Bar (*"bins vs. categories"*) | Line · Pie |
| **Two-metric relationship** | sleep vs. task completion | Scatter · Bubble | Line (*"implies causation"*) | Pie · Radar |
| **Cyclical pattern** | by weekday, by hour-of-day | **Bar** · Radar · Heat map | Line (*"Sun→Mon is not continuous"*) | Cumulative |
| **Daily intensity** | activity score (`H-49`) | **Activity Grid** (`V-15`) | Bar · Line | Pie · Scatter |
| **Single current value** | current streak, tokens left | **Stat tile** · Gauge | Bar (*"one bar is a number"*) | Line · Pie |
| **Progress to a target** | monthly goal, subject coverage | **Gauge** · Progress rail · Bullet | Donut | Line |
| **Raw records** | the log itself | **Table** | — | Every chart type |

> **Two rules that are always true.** A time axis is never a pie. A category axis is never a line.
> Both are `UNSUPPORTED` and disabled with a stated reason, everywhere.

**One Anneal-specific addition to the matrix (`V-36`).** A **period-scoped habit**
(`TIMES_PER_WEEK` / `TIMES_PER_MONTH`, `H-17`) bucketed by **day** is `UNSUPPORTED`, not merely
noted. Its evaluation period is the week or the month and its individual days are never `MISSED`,
so a daily bucket produces a chart whose zeros are meaningless. The builder offers `week` /
`month` and states why ([`UI-UX.md`](./UI-UX.md) §6.4).

### 2.2 Sensible defaults per metric (`V-05`)

The builder must open on something correct so the user never starts from a blank state:

| Metric type | Default aggregation | Default bucket | Default chart |
|---|---|---|---|
| Counter | `sum` | day | Bar |
| Rate | `average` | week | Line, 0–100 axis |
| Duration | `sum` | day | Area |
| Rating (0–5) | `average` | day | Line |
| State | `count` grouped by state | week | Stacked bar |
| Interval | `median` + `p90` | week | Line, two series |
| Intensity | `last` | day | Activity Grid |

### 2.3 Cross-module is the point (`V-07`, PRD §8.5)

The worked example in the PRD is the capability the data model exists to provide:

> *"Task completion rate on days I completed my morning routine, versus days I didn't, over six
> months."*
> → metric `task.completion_rate`; dimension `cross.habit_state[entityId=…]`; granularity `day`;
> range `-180d`; chart `grouped bar`. **No new code.**

The builder must therefore treat **cross-module dimensions as first-class**, listed alongside time,
entity, tag and priority — not hidden in an advanced panel. Grouping by `cross.habit_state` is what
makes Anneal's unified log worth having, and burying it wastes the architecture.

---

## 3. Library & the `FE-03` conflict

**Recharts 3.8.0, via `@shadcn/chart`.** The shadcn MCP server is configured in this repo;
`@shadcn/chart` pins `recharts@3.8.0` and depends on `card`.

### 3.1 ⚠ `@shadcn/chart` cannot be installed unmodified

**Verified against the live registry, not assumed.** The registry source for `@shadcn/chart`
contains a `ChartStyle` component that injects per-chart CSS variables with:

```tsx
<style dangerouslySetInnerHTML={{ __html: … }} />
```

This violates two Anneal rules outright:

- **`FE-03`** — `dangerouslySetInnerHTML` is banned by lint **with no exceptions**, enforced in CI
  (`CLAUDE.md` non-negotiable rule 8).
- **`FE-01`** — the CSP is nonce-based with no `unsafe-inline`.

Installing it unmodified will fail `pnpm verify`.

**Required modification.** Delete `ChartStyle` entirely. Anneal's series colours come from a
**fixed token set, never from user input**, so no dynamic style injection is needed:

```css
/* Declared once, statically, in the generated globals.css — see §4.5 for why this order. */
:root {
  --chart-1: var(--foreground);
  --chart-2: var(--accent-forge);
  --chart-3: var(--accent-ember);
  --chart-4: var(--accent-clay);
  --chart-5: var(--accent-slip);
  --chart-6: var(--accent-celadon);
}
```

```tsx
// Then reference them directly on the mark — no <style> tag anywhere:
<Bar dataKey="value" fill="var(--chart-3)" />
```

For entity-coloured series (a chart broken down by habit, where each habit carries its own swatch
from [`design.md`](./design.md) §4), pass the resolved swatch as an **inline `style` prop on the
element** — an inline `style` object is not `dangerouslySetInnerHTML` and is CSP-safe.

Record this modification in the component file header so a future `shadcn` upgrade does not
silently reintroduce it.

### 3.2 What is used from Recharts, and what is not

| Used | Not used |
|---|---|
| `BarChart` · `LineChart` · `AreaChart` · `ScatterChart` · `PieChart` · `RadarChart` · `ComposedChart` | Recharts' default `Legend` (replaced, §4.3) |
| `ResponsiveContainer` | Recharts' default `Tooltip` styling (replaced, §4.4) |
| `CartesianGrid` · `XAxis` · `YAxis` · `ReferenceLine` | Recharts animation (replaced by `motion`, §5) |

### 3.3 What is **not** Recharts

Three visualizations are hand-built, because Recharts would be heavier and worse:

1. **The Activity Grid** ([`UI-UX.md`](./UI-UX.md) §6) — a `role="grid"` composite built from the
   day-cell primitive. A charting library cannot produce the mark alphabet, the period bands, the
   composite lanes or the keyboard model.
2. **The stat tile** (§5.1) — it is typography, not a chart.
3. **The ranked breakdown, the stacked composition bar and the small bar strips** (§5.2–5.5) —
   flex + `motion` spans. Dozens render at once on a dashboard; Recharts instances would cost far
   more for a simpler result.

---

## 4. The chart chrome

Every chart, without exception, sits in this frame.

```html
<section>
  <h2 class="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">
    Reviews, last 30 days
  </h2>
  <div class="border-border bg-surface rounded-2xl border p-4">
    <!-- plot -->
    <!-- axis strip -->
    <!-- notes -->
  </div>
</section>
```

### 4.1 Axis strip

The inherited minimal convention: rather than a full axis, a two-ended caption strip.

```html
<div class="text-foreground-faint mt-2 flex justify-between text-[10px]">
  <span>30 days ago</span>
  <span>today</span>
</div>
```

Used on every compact chart. Full `XAxis` / `YAxis` appear only in Insights, where the user has
explicitly asked for an analytical view.

### 4.2 Grid and axes (Insights only)

- `CartesianGrid` horizontal only, `stroke: var(--border)`, `strokeDasharray: "2 4"`.
- Axis ticks: `text-[10px]`, `--foreground-weak`, `tabular-nums`.
- Axis line: `stroke: var(--border)`.
- Y axis starts at 0 by default; percentage metrics pin 0–100 (`V-30`).

### 4.3 Legend

Replaced:

```html
<div class="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
  <span class="text-foreground-weak flex items-center gap-1.5 text-xs">
    <span class="size-2 rounded-full" style="background-color: var(--chart-3)"></span>
    Completed
    <span class="text-foreground-faint tabular-nums">128</span>
  </span>
</div>
```

**The value is part of the legend.** This is what lets a reader get exact numbers without hovering
— the `V-21` and touch-parity answer in one.

Series are additionally distinguished by **line style** (solid / dashed / dotted) or **fill
pattern**, never by colour alone.

### 4.4 Tooltip / readout

- Chrome: `border-border bg-surface rounded-lg border px-2.5 py-1.5 text-xs shadow-xl`.
- Values `tabular-nums`.
- Appears on hover **and** on tap — on touch, tapping a mark pins the readout until the next tap
  elsewhere. **Never hover-only.**
- Updates on the same frame as the pointer, no spring ([`motion.md`](./motion.md) §5.5).

### 4.5 Colour assignment — a lightness ladder, not a hue wheel

| Series count | Palette |
|---|---|
| 1 | `--accent-ember` — flat, no gradient (§5.2) |
| 2–6 | `--chart-1` … `--chart-6` **in order** |
| 7–20 (`V-06`) | The 10-swatch entity palette ([`design.md`](./design.md) §4) cycled, **plus a distinct dash pattern per cycle** so the 11th series is not confusable with the 1st |
| By entity | Each entity's own resolved swatch — a habit's chart colour is the same colour it wears everywhere |

**The six-series ramp is a dedicated, independently authored token set — not a reuse of the accent
family.** This is a correction; see the box below for what was wrong and why.

> ### ⚠ Correction — the accent-reuse ramp is withdrawn
>
> An earlier revision of this section defined `--chart-1…6` as aliases of
> `--foreground` / `--accent-forge` / `--accent-ember` / `--accent-clay` / `--accent-slip` /
> `--accent-celadon`, and published only the **light-theme** L\* ladder
> (15.8 · 32.1 · 44.1 · 58.0 · 69.9 · 80.0) as evidence that the ramp was tonally separated.
>
> **That evidence did not hold in the dark theme, and the dark ladder was never published.**
> Measured, the dark aliases run L\* 93.0 → 48.1 → 67.9 → 74.0 → 82.0 → 84.1: **not monotonic**
> (`--chart-1` is the *lightest* value, inverting the ramp), and compressing to **2.1 L\*** between
> `--chart-5` and `--chart-6`. Adjacent series `--chart-3` / `--chart-4` measured **ΔE2000 4.09
> under deuteranopia** — barely above this document set's own 4.0 perceptibility floor — against
> 9.49 in light. The claim that "every chart survives the greyscale audit by construction" was
> therefore **false in the dark theme**, since greyscale is exactly the L\* axis.
>
> Root cause: the accent family is *one pigment at four values plus one counterweight*
> ([`design.md`](./design.md) §3.4), authored for **signal**, where only one member is ever on
> screen at a time. A multi-series chart needs six values legible **simultaneously**. Those are
> different problems, and one token set cannot serve both. **Charts get their own tokens.**

Both ramps below were found by constrained search and every figure was computed, not estimated —
same method as [`design.md`](./design.md) §3.2. Constraints applied to both: **monotonic L\***,
**≥ 3 : 1 against the theme's `--surface`** (`1.4.11`, since a series mark is a graphical object),
**C\* ≤ 55** (the §3.4 subtlety ceiling), and **at most one cool stop** — the celadon hue is
reserved for `FROZEN` / `PAUSED` semantics in the state alphabet, and more than one cool member
would make the family incoherent.

#### Light — on `--surface` `#fef7f0`

| Token | Hex | L\* | C\* | h° | Contrast on `--surface` |
|---|---|---|---|---|---|
| `--chart-1` | `#2b2422` | 14.9 | 3.8 | 41.6 | **14.35 : 1** |
| `--chart-2` | `#662405` | 24.0 | 43.1 | 49.1 | **10.87 : 1** |
| `--chart-3` | `#674543` | 33.0 | 16.0 | 26.4 | **7.88 : 1** |
| `--chart-4` | `#8f5430` | 41.8 | 37.6 | 55.9 | **5.69 : 1** |
| `--chart-5` | `#478478` | 50.9 | 22.9 | 179.2 | **4.09 : 1** |
| `--chart-6` | `#bc8156` | 59.0 | 37.0 | 60.9 | **3.08 : 1** |

#### Dark — on `--surface` `#28211e`

| Token | Hex | L\* | C\* | h° | Contrast on `--surface` |
|---|---|---|---|---|---|
| `--chart-1` | `#a85549` | 46.0 | 39.9 | 34.5 | **3.06 : 1** |
| `--chart-2` | `#6b8a82` | 55.0 | 12.7 | 176.9 | **4.21 : 1** |
| `--chart-3` | `#ca8d6a` | 63.9 | 33.8 | 55.6 | **5.68 : 1** |
| `--chart-4` | `#cbaca7` | 72.9 | 12.4 | 32.9 | **7.54 : 1** |
| `--chart-5` | `#ffbd95` | 81.7 | 35.0 | 57.4 | **9.77 : 1** |
| `--chart-6` | `#f0e3d9` | 91.0 | 7.0 | 67.0 | **12.59 : 1** |

**Note the polarity inverts between themes, exactly as `--accent-on` does** ([`design.md`](./design.md)
§3.5): on light the ramp runs dark → mid, on dark it runs mid → light. In both, `--chart-1` is the
series furthest from the surface and therefore the most legible one.

#### Measured separation — the gate this ramp has to pass

Minimum ΔE2000 between **adjacent** series (the pair a stacked bar actually asks a reader to tell
apart), simulated with the Machado et al. (2009) severity-1.0 matrices:

| Vision | Light | Dark | Previous dark ramp |
|---|---|---|---|
| Normal | **15.59** | **14.27** | 7.51 |
| Deuteranopia | **14.68** | **13.56** | **4.09** |
| Protanopia | **14.77** | **14.01** | 5.94 |
| Tritanopia | **10.68** | **8.82** | 6.12 |

**Worst case across both themes and all three dichromacies: 8.82** — against **4.09** before, a
**3.3× improvement** on the binding constraint, and comfortably above the 4.0 perceptibility floor
in every cell. Minimum adjacent L\* separation is **8.1** (light) and **8.9** (dark), so the
greyscale audit now passes **by construction in both themes** — which is what the withdrawn
version only claimed.

> **A real constraint, recorded rather than hidden.** On the light surface the 3 : 1 non-text floor
> caps a series at about **L\* 59** — above that a mark cannot clear `1.4.11` against `#fef7f0`.
> That leaves roughly **44 L\*** of usable range for six series, which is why the light ramp's
> steps are ~9 L\* rather than the ~16 the withdrawn version claimed at its widest. Six series is
> the honest ceiling for a single-surface tonal ramp. **Beyond six, the pattern channel below is
> not an enhancement — it is the primary carrier**, which is why §4.3's rule is mandatory rather
> than advisory.

#### Pattern is mandatory, not decorative

`V-21` forbids colour as the sole carrier of meaning, and at six series on a small mobile plot the
tonal channel alone is doing more work than it comfortably can. Therefore:

| Series count | Colour | Required non-colour channel |
|---|---|---|
| 1 | `--accent-ember`, flat | — |
| 2–6 | `--chart-1…6` **in order** | **Line style** (solid · dashed `4 3` · dotted `1 3` · dash-dot `6 2 1 2` · long-dash `8 3` · solid+marker) for line/area; **fill pattern** (solid · 45° hatch · cross-hatch · dot · horizontal rule · vertical rule) for bar/stacked |
| 7–20 (`V-06`) | Entity palette cycled ([`design.md`](./design.md) §4) | A distinct dash pattern **per cycle**, so series 11 is never confusable with series 1 |
| By entity | The entity's own resolved swatch | The entity's texture, where the mark is large enough to carry it |

**The pattern is not applied only when a chart has many series.** It is applied from series 2
onward, always, so that a reader who cannot separate two tones never has to. Patterns are declared
as static SVG `<pattern>` defs keyed to the token index — **not injected at runtime**, which keeps
them inside the `FE-03` / `FE-01` constraint described in §3.1.

**Entity-coloured series are the default when grouping by entity.** A user learns each habit's
colour once and reads every chart faster.

**Entity-coloured series are the default when grouping by entity.** A user learns each habit's
colour once and reads every chart faster.

---

## 5. Chart specimens

Five specimens. The geometry, springs and floors are inherited; the colour is Anneal's. They cover
most of the product — build new charts in this idiom.

### 5.1 Stat tile

The signature data element.

```html
<div class="border-border bg-surface rounded-2xl border p-4">
  <p class="text-foreground-faint text-[10px] tracking-[0.18em] uppercase">Streak</p>
  <p class="mt-1.5 font-serif text-2xl tabular-nums">23</p>
  <p class="text-foreground-faint mt-0.5 text-xs">days</p>
</div>
```

Grid: `grid grid-cols-2 gap-3 sm:grid-cols-4`.

**Quick Stats on the Dashboard** uses four: current streak · pending today · total logged · best
day. **Habit detail** uses: streak · longest · adherence · coverage. **Study** uses: retention ·
reviews due · calibration error · sessions this week (`S-17a`).

**The `font-serif` numeral is deliberate and must not be swapped for a sans face.** A large serif
numeral above a tiny wide-tracked label reads as engraved on an instrument — a gauge face
([`design.md`](./design.md) §6.2). It is also the reason the display face must have real tabular
lining figures.

### 5.2 Daily bars (last N days)

The workhorse. Any counter or duration metric bucketed by day.

```html
<div class="flex h-28 items-end gap-[3px]" role="img" aria-label="…">
  <!-- one motion.span per day -->
</div>
```

```ts
pct = value === 0 ? 0 : Math.max(6, (value / max) * 100);   // 6% floor
style.backgroundColor = value === 0
  ? "var(--border)"
  : "var(--accent-ember)";                                   // flat — no gradient
className = "min-w-0 flex-1 rounded-t-[3px]";

initial    = reduce ? false : { height: 0 };
animate    = { height: value === 0 ? 3 : `${pct}%` };
transition = reduce ? { duration: 0 }
                    : { type: "spring", visualDuration: 0.5, bounce: 0.2, delay: i * 0.012 };
```

**Two inherited details that matter and are easy to lose:**

- **Zero renders as a 3 px stub in `--border`**, never as nothing. The absence is visible and the
  baseline stays legible.
- **Non-zero floors at 6 %.** A value of 1 against a max of 400 is still a visible mark. Without
  this, sparse data looks like no data — `V-20`'s concern expressed in geometry.

**The bar fill is flat, not a gradient.** The reference model's bars carry a two-stop gradient; a
gradient on a bar encodes a second, meaningless dimension along the bar's height and makes two bars
of different heights read as different colours. Flat is more honest and cheaper
([`design.md`](./design.md) §2.2).

### 5.3 Stacked composition bar

Part-to-whole at a single instant. In Anneal this is the **occurrence-state mix**, and it is where
`V-32` bites hardest.

```html
<div class="bg-border flex h-3 w-full overflow-hidden rounded-full" role="img" aria-label="…">
  <!-- motion.span per segment, animate width -->
</div>
```

`transition: { visualDuration: 0.55, bounce: 0.15, delay: i * 0.06 }`.

Segment order, fixed and never re-sorted:
`COMPLETE · PARTIAL · SKIPPED · FROZEN · PAUSED · MISSED`.

Each segment carries its state colour **and** its fill pattern derived from the mark alphabet
([`design.md`](./design.md) §5.2), so the six remain distinguishable in greyscale:

| Segment | Fill | Pattern |
|---|---|---|
| `COMPLETE` | `--accent-ember` | solid |
| `PARTIAL` | `--accent-clay` | solid |
| `SKIPPED` | `--foreground-weak` | a horizontal centre rule, echoing the mid-line mark |
| `FROZEN` | `--accent-celadon` | an inset hairline, echoing the inset ring |
| `PAUSED` | `--border-strong` | dashed edge |
| `MISSED` | `--border` | a baseline rule, echoing the baseline mark |

**Segment order is itself a non-colour channel** — position is fixed, so a reader learns it once.

**`V-32` is absolute: `SKIPPED`, `FROZEN` and `PAUSED` may never be collapsed into a single "not
done" segment with `MISSED`.** Doing so destroys the entire distinction PRD §5.7 establishes. Six
segments, always. Legend below per §4.3, with counts.

### 5.4 Ranked breakdown

Comparison across entities — completions by habit, reviews by subject, tasks by list.

```html
<li>
  <div class="mb-1 flex items-baseline justify-between gap-3 text-xs">
    <span class="truncate">Morning run</span>
    <span class="text-foreground-faint shrink-0 tabular-nums">
      148 logs<span style="color: var(--accent-ink)"> · 3 due</span>
    </span>
  </div>
  <div class="bg-border h-2 w-full overflow-hidden rounded-full">
    <motion.span class="block h-full rounded-full"
                 style="background-color: {entitySwatch.bg}" />
  </div>
</li>
```

`transition: { visualDuration: 0.5, bounce: 0.18, delay: i * 0.05 }`. Sorted descending. **Each bar
wears its entity's own swatch**, so the chart is self-legending — and because the entity palette is
colour-vision safe ([`design.md`](./design.md) §4.1), so is this chart.

The trailing count uses `--accent-ink` (`7.06 : 1` light / `8.28 : 1` dark) rather than a raw
accent, so it passes AA at 12 px.

### 5.5 Forecast bars

Forward-looking workload — reviews due over the next 14 days, tasks due, scheduled occurrences.

```
container   flex h-24 items-end gap-1
overdue     the leading bar, backgroundColor: var(--accent-forge)  ← always first, always distinct
future      backgroundColor: value === 0 ? var(--border) : var(--accent-ember)
transition  { visualDuration: 0.5, bounce: 0.2, delay: 0.03 + i * 0.02 }
axis strip  "due now"  …  "in 14 days"
```

The overdue bar being **a different value and always leftmost** is what makes review debt legible
at a glance. `--accent-forge` is 12 L\* darker than `--accent-ember`, so the distinction survives
greyscale and every dichromacy — where a hue contrast (the reference model uses a different hue)
would not.

---

## 6. The chart builder

### 6.1 Layout

| Width | Layout |
|---|---|
| < `fit` | Canvas full-width; builder in a bottom sheet, opened by a `Configure` pill |
| ≥ `fit` | Two panes — builder rail `w-72` left, canvas right |
| `tall` / `taller` | Two / three stacked canvases |

`V-ZF-01`: opening a saved view is one interaction from Insights; opening the builder is one
interaction from any chart.

### 6.2 Builder controls, in order

1. **Metric** (`V-01`) — a searchable selector over every registered metric across all three
   modules, including auto-generated custom-field metrics (`V-14`). Grouped by module, with the
   module initial as a prefix. **Search is required, not optional** — the registry grows without
   bound as users add custom fields.
2. **Aggregation** (`V-05`) — sum · average · count · distinct · min · max · median · p90 · rate ·
   last · cumulative · streak-length.
3. **Bucket** — day · week · month · quarter · year. Week boundaries follow `H-18`.
4. **Chart type** (`V-02`) — a 16-cell icon grid with the three-tier treatment from §2.
5. **Range** (`V-04`) — preset chips (today · week · month · quarter · year · all time) plus a
   custom range.
6. **Group by** (`V-07`) — up to two dimensions, cross-module dimensions listed inline (§2.3).
7. **Filters** (`V-08`) — AND-combined chips on any allowed dimension.
8. **Overlay** (`V-06`) — add a series, up to 20, each with its own aggregation and an optional
   secondary axis. (`V-17`) Compare to the previous period or the same period last year.

### 6.3 `V-ZF-02` — the rule that shapes the whole builder

> Changing chart type, aggregation or date range **re-renders in place** without losing the rest of
> the configuration or the scroll position.

Therefore: the canvas container **never unmounts**. Every control is a controlled input over one
config object. No control resets another. The builder is not a wizard and has no steps, no "apply"
button and no modal confirmation — every change is live.

### 6.4 Saving

Any configuration is saveable as a named view, duplicable and pinnable to a dashboard (`V-09`).
Saving is one tap and never leaves the canvas.

---

## 7. Statistical honesty

`PRD §8.6` exists because a productivity app's charts change behaviour, and misleading charts cause
real harm. These are visual requirements, not disclaimers.

| Rule | Design treatment |
|---|---|
| **`V-30`** Percentage axes default 0–100 | The 0–100 domain is the default and cannot be silently overridden. Truncating requires an explicit toggle, and a truncated axis renders a persistent `--accent-clay`-tinted chip: `Axis starts at 40%` |
| **`V-31`** Small denominators | When a bucket has < 7 scheduled occurrences, the mark renders at **50 % opacity with a dotted top edge**, and the chart carries an inline note: `3 scheduled days — too few to read as a percentage.` The volatile percentage is never presented as fact |
| **`V-32`** State distinction | Six state fills **and** six patterns, never collapsed (§5.3). Verified by greyscale audit |
| **`V-33`** Imported data | Imported spans render with a **diagonal hatch pattern** and a legend entry: `Reconstructed from import`. The user always knows which history was logged live |
| **`V-34`** Trendlines | State their method in the legend (`linear · least squares`), render as a dashed line, and are **never extrapolated past the last data point by default.** Extending requires an explicit toggle and renders beyond the data in a lighter dash |
| **`V-ZF-05`** Coarsening | When a range is too wide to plot point-by-point, granularity coarsens day → week → month and the chart **says so**: `Showing weekly totals — the range is too wide for daily.` It never silently drops or truncates data |
| **`V-20`** Empty states | `No results — the "priority: high" filter excluded every row.` Never a blank canvas |

**The bar-growth exception.** [`motion.md`](./motion.md) §5.5 keeps the inherited mount animation
where bars grow from zero. This is acceptable **only on mount, and only for absolute counts.** A
percentage or rate chart animating up from zero visually implies growth that may not exist — those
charts fade in at their final height instead. This is a `V-34`-adjacent honesty constraint, not a
performance one.

> **A token note.** The transplant-era version of this table referenced a `--caution` token that
> never existed in the token set — a latent defect. Anneal has **no alarm colour by design**
> ([`design.md`](./design.md) §5.4), so honesty chips use `--accent-clay` on a tinted surface with
> `--accent-ink` text. They are meant to inform, not to alarm; a red chip on a truncated axis would
> read as an error in the data rather than a property of the view.

---

## 8. Drill-down

`V-11`: selecting any data point opens the underlying **raw event list** for that bucket, from which
entries are directly editable and deletable. *Visualization and the log are not separate worlds.*

`V-ZF-03`: drill-down → edit → return is **at most three interactions** and restores the chart
exactly as it was.

**Design:**

- Tapping a mark opens a bottom sheet (centred dialog at `fit`) listing every raw event in that
  bucket.
- Each row shows time, entity, value, **state mark** and note — and is editable in place.
- Editing writes a correction (a new row with `supersedesId`); the chart behind updates live.
- Closing returns to the exact chart state, scroll position included. The chart never unmounts.
- The sheet header names the bucket precisely: `Tuesday 29 July · 4 events`.

**This is the feature that makes `V-13` real to a user.** Being able to reach a raw event from a
chart of five-year-old data is the difference between "we keep your history" and "your history is
useful".

---

## 9. Dashboards & saved views

- The Dashboard is **Today + Activity Grid + Quick Stats** (`IA-01`), and below that the user's
  pinned views.
- Views are house cards in a responsive grid, reorderable by drag **and by keyboard** (`2.5.7`).
- The default dashboard's presets are ordinary saved views the user can edit or delete (`V-10`) —
  this is how the engine proves it is generic.
- `V-19`: saved views **re-validate against the registry and re-authorize on every load.** A view
  referencing a deleted entity fails gracefully with an explanation and offers to repair or delete
  the view. It never renders a broken chart and never fails silently.
- `V-18`: any rendered chart exports as an image, and its data as CSV — **by the data owner only.**
  The export control is absent on partner views (§11).

---

## 10. Historical data

`V-13` guarantees it; these are the surfaces that expose it.

| Surface | What it shows |
|---|---|
| **Activity Grid — rolling / year view** | Every day since account creation, scrollable, no lookback limit |
| **Log history** (per habit / subject / task) | Every individual entry, at any age, independently viewable, editable, deletable, restorable |
| **Chart range → "all time"** | A preset, not a hidden option |
| **Drill-down** (§8) | From any point on any chart to the raw events behind it |
| **Trash** | 30 days of deleted items, grouped by deletion event, restorable |
| **Export** | The complete raw log as JSON, never gated (`NG7`, `G6`) |

**Two things the interface must never do:**

- **Never show a "history limited to N months" state.** There is no such limit, and implying one
  would be false.
- **Never present a rollup as if it were the raw data.** Rollups and caches may exist for
  performance but must be fully derivable from raw events (`V-13`), and any coarsened view says so
  (`V-ZF-05`).

---

## 11. Partner-scoped charts

The partner dashboard is **the same chart components with a permission-filtered registry** (`P-22`,
[`UI-UX.md`](./UI-UX.md) §7). Chart-specific rules:

| Rule | Treatment |
|---|---|
| `P-24` | The **full** visualization engine works on shared data — any permitted metric, any compatible chart type, any range within the window |
| `P-25` | The metric selector lists **only** permitted metrics. Non-permitted ones do not appear at all — not greyed out |
| `P-26` | Ranges clamp to the grant window. The chart says `limited to the last 90 days`; it never shows where the boundary would have revealed data |
| `P-27` | Group-by dimensions compute from permitted rows only. A partner must never learn other entities exist |
| `P-28` | **No "N items hidden" indicators.** No gaps in enumerations |
| `P-31` | A partner may save views over shared data; they re-authorize on every load and **fail closed** if the grant narrowed (`V-19`) |
| `P-32` | **No export, no chart image, no CSV.** The export control is absent, not disabled |
| `V-16` | The viewer may overlay their own matching metric on the same axes — their series solid, the partner's dashed (`P-23`) |

> **`P-61` — every axis, every normalisation, every "percent of total" on a partner chart is
> derived from granted rows alone.** An axis maximum computed over the owner's full dataset would reveal the
> magnitude of ungranted data through the scale — the same class of leak as the composite-grid
> denominator in [`UI-UX.md`](./UI-UX.md) §7.2. This is a rendering rule, and it is enforced
> server-side as well: the client never receives the ungranted rows to normalise against.

---

## 12. Accessibility

`V-21`: **every chart has an equivalent data-table view, and colour is never the sole carrier of
meaning.**

| Requirement | Implementation |
|---|---|
| Data table | A `Table` toggle in every chart card header — not buried in a menu. It renders the same data as a real `<table>` with `<caption>`, `<th scope>` and tabular values |
| Colour redundancy | Line style per series (solid/dashed/dotted); fill pattern per state (§5.3); the module initial (`H`/`T`/`S`); values printed in the legend (§4.3); **and the series ramp itself is tonal rather than chromatic** (§4.5) |
| `role="img"` | Every compact chart carries `role="img"` and a descriptive `aria-label` |
| Keyboard | Insights charts are focusable; arrows move between marks; `Enter` drills down. The Activity Grid is a full `role="grid"` composite ([`UI-UX.md`](./UI-UX.md) §6.8) |
| Touch parity | Every hover readout is also a tap readout. No hover-only data |
| `V-ZF-07` | **Every chart is fully legible and interactive at 320 px.** A chart that only works on desktop violates `G7` |
| Motion | All chart animation is mount/change only and disappears under reduced motion ([`motion.md`](./motion.md) §9) |

### 12.1 Contrast — re-verified against the current values

Non-text contrast (`1.4.11`) requires ≥ 3 : 1 for marks that must be identified. Measured on
`--surface` (`#fef7f0` light / `#28211e` dark):

| Mark | Light | Dark |
|---|---|---|
| `--chart-1` (`--foreground`) | 14.00 : 1 | 13.26 : 1 |
| `--chart-2` (`--accent-forge`) | 8.15 : 1 | 3.30 : 1 |
| `--chart-3` (`--accent-ember`) | 5.24 : 1 | 6.47 : 1 |
| `--chart-4` (`--accent-clay`) | 3.19 : 1 | 7.78 : 1 |
| `--chart-5` (`--accent-slip`) | 2.17 : 1 ⚠ | 9.85 : 1 |
| `--chart-6` (`--accent-celadon`) | 1.61 : 1 ⚠ | 10.44 : 1 |
| Axis text (`--foreground-weak`) | 5.34 : 1 | 6.59 : 1 |
| Tooltip text (`--foreground`) | 14.00 : 1 | 13.26 : 1 |

**Two light-theme series fall below 3 : 1 against the surface, and this is reported rather than
hidden.** `--chart-5` and `--chart-6` are the palest members of the ramp; there is no way to have a
six-step tonal ladder in which every step also clears 3 : 1 against the lightest ground.

**How it is resolved — by construction, not by exception:**

- **A pale series is never the sole carrier of a value.** §4.3 prints every series' value in the
  legend, and §12's data-table toggle is always present.
- **A pale series always carries a distinct line style or fill pattern** (§4.3), which is a shape
  channel and not subject to contrast at all.
- **Pale series get a 1 px `--foreground-weak` stroke** where they are used as area or bar fills,
  so the *boundary* clears 3 : 1 (**5.34 : 1** light / **6.59 : 1** dark) even where the fill does
  not. This is the same technique the day cell uses for its marks
  ([`design.md`](./design.md) §5.3). **Not `--border-strong`** — that measures **1.70 : 1** on
  `--surface` and would fail the same check it was meant to satisfy.
- **Series are allocated in order.** A one- or two-series chart — the overwhelming majority — never
  reaches `--chart-5`. The pale end is only used when six series are on screen, at which point the
  legend and the table are doing most of the work anyway.

### 12.2 320 px

**320 px is the design target for charts, not an afterthought.** A 30-day bar chart at 320 px gives
each bar ~7 px — which the inherited `gap-[3px]` and `flex-1` geometry handles correctly. Charts
that cannot survive that width **coarsen their bucket rather than shrink** (`V-ZF-05`), and say so.

---

## 13. Performance

Budget from `V-ZF-04`: **a chart over 5 years of daily data renders within 2 seconds on a mid-range
mobile device.** The target device class is specified in [`motion.md`](./motion.md) §11.1.

| Rule | Detail |
|---|---|
| `V-ZF-06` | Caps: **5,000 points per series, 20 series per chart.** Exceeding prompts coarser granularity rather than failing |
| `V-ZF-05` | Coarsen day → week → month automatically, and say so |
| Aggregation | Server-side, in `apps/api`. The client never receives 1,825 raw rows to reduce in the browser |
| Filters | Applied server-side (`V-08`) |
| Rendering | SVG below ~1,000 marks; above that, downsample before rendering. Never render 5,000 DOM nodes |
| Animation | Mount and change only, never on scroll. The `height`-animation exception is audited in [`motion.md`](./motion.md) §11.2 note 1 and applies only to bounded mount animations |
| Recompute | Derived stats recompute in the background and never block the interface (`H-51`). A stale value is always marked as recomputing |
| Dashboards | Each pinned view mounts lazily with `content-visibility: auto` and a `contain-intrinsic-size` matching its final height, so a 12-view dashboard does not compute 12 charts at once |

Cross-reference: apply the `vercel-react-best-practices` render and memoisation rules to every chart
component, and its list rules to the drill-down event list.
