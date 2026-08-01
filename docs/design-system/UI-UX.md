# Anneal — Design Requirements Document: UI / UX

> **This file supersedes the transplant-era version of `UI-UX.md`.** The chrome, container widths,
> dock silhouette and overlay system are unchanged — they are inherited engineering and were
> correct. What changed: the five habit-row archetypes (§5.2), the Activity Grid's composite and
> period-scoped rendering (§6), the responsive contract (§9), and every token reference, because
> the colour system is now Anneal's own.

> **Inherited:** the shell, the z-index ladder, container widths, the house card, the dock's
> floating pill silhouette, the overlay chrome family, and the drag/dismiss thresholds — all from
> a shipped reference model by the same author, reused exactly. **Anneal's own:** the eight-area
> information architecture, the five habit-row archetypes, the occurrence-state vocabulary, the
> Activity Grid's composite and period modes, the peek, the partner mirror, and the responsive
> contract. That model's content, copy, domain and branding never appear.

> **Read [`design.md`](./design.md) and [`motion.md`](./motion.md) first.** This document
> references their tokens and springs rather than repeating them.

**Document set:** [`README.md`](./README.md) · [`design.md`](./design.md) ·
[`design-tokens.md`](./design-tokens.md) · [`motion.md`](./motion.md) · **`UI-UX.md`** (this
file) · [`data-visualization.md`](./data-visualization.md) ·
[`platform-parity.md`](./platform-parity.md)

---

## Table of contents

1. [The frictionless contract](#1-the-frictionless-contract)
2. [Global layout](#2-global-layout)
3. [The dock](#3-the-dock)
4. [Top chrome](#4-top-chrome)
5. [Screens](#5-screens)
6. [The Activity Grid](#6-the-activity-grid)
7. [Partners — the mirrored dashboard](#7-partners--the-mirrored-dashboard)
8. [The overlay system](#8-the-overlay-system)
9. [Responsive behaviour](#9-responsive-behaviour)
10. [Copy patterns](#10-copy-patterns)
11. [PWA & installability](#11-pwa--installability)
12. [Empty, loading, error, offline](#12-empty-loading-error-offline)

---

## 1. The frictionless contract

Every screen in this document is checked against these seven. A design that fails one is wrong,
however good it looks.

| Rule | What it means for layout |
|---|---|
| `ZF-1` | Completing a habit, a task, and rating a review are **one tap from Today.** The control is on the row. There is no intermediate screen, no confirm, no navigation |
| `ZF-2` | Skip, partial, quantitative entry, start timer are **≤ 2 taps from Today** |
| `ZF-3` | Notes, ratings, reasons, tags, units are **always optional**, always addable after. No field ever blocks a save |
| `ZF-4` | Retroactive, out-of-order, and against-archived logging all work. **Correct and explain afterwards; never refuse up front** |
| `ZF-5` | **Never confirm a reversible action.** Complete, skip, edit, archive, reorder, un-complete are never confirmed |
| `ZF-6` | Drafts, running timers, half-finished sessions **persist continuously.** There is nothing to lose, therefore nothing to confirm on exit (`F-13`) |
| `ZF-7` | **Every area is ≤ 3 interactions from every other, at 320 px.** This is what the dock exists to guarantee |

**The single most important layout consequence, and Anneal inverts the convention to get it:**

> **The row body *is* the primary action.** Tapping anywhere on a habit or task row logs it.
> Opening the detail view is a separate, smaller target: the entity swatch disc at the leading
> edge.

The conventional arrangement — row opens detail, a small button on the right logs — gives the
**largest** target to the action performed **least often** and the smallest to the one performed
twenty times a day. `ZF-1` promises one tap; a one-tap log users miss is not a one-tap log
([`design.md`](./design.md) §7.4). This inversion also solves the thumb-reach problem for free
(§9.2): a full-width target is reachable one-handed regardless of which hand is holding the phone.

The trailing action zone still exists — it is where the **state renders** and it is independently
tappable — but it is not the only way to log.

---

## 2. Global layout

### 2.1 The shell

```html
<body class="min-h-dvh antialiased">
  <div class="grain-field" aria-hidden></div>      <!-- fixed, z −1, static, every screen -->
  <TopChrome />                                    <!-- fixed, z 50 -->
  <main class="relative min-h-dvh w-full pt-14 pb-28 2xl:pt-16">
    <div class="mx-auto w-full max-w-5xl px-6">
      …
    </div>
  </main>
  <Dock />                                         <!-- fixed, z 90 -->
  <Overlays />                                     <!-- z 120 -->
</body>
```

| Layer | z-index |
|---|---|
| Grain field | `-1` |
| Content | auto |
| Top chrome | `50` |
| Dock | `90` |
| Overlays (scrim + panel) | `120` |

`pt-14` clears the chrome, `pb-28` clears the dock. **Both are mandatory on every scrollable
surface.** Omitting `pb-28` leaves the last row permanently under the dock — a defect class, not a
polish issue.

The grain field replaces the reference model's three drifting aura layers with one static masked
layer ([`design.md`](./design.md) §2.1). It never animates, so it needs no reduced-motion branch
and costs nothing at rest.

### 2.2 Container widths

| Surface | Container |
|---|---|
| Today, Habits, Tasks, Study, Partners, Trash | `max-w-5xl px-6` |
| Any detail view, Settings | `max-w-3xl px-6` |
| Review session runner | `max-w-2xl px-6` |
| Insights canvas | `max-w-7xl px-6` |

### 2.3 The universal screen header

Every non-root screen opens with the same back affordance:

```html
<a class="group text-foreground-faint hover:text-foreground inline-flex items-center gap-1.5
          text-sm transition-colors">
  <ChevronLeft size={14} class="transition-transform group-hover:-translate-x-0.5" />
  <span class="truncate">Habits</span>
</a>
<h1 class="font-serif text-3xl tracking-tight xl:text-4xl 2xl:text-5xl">Morning run</h1>
```

`IA-05`: returning restores scroll position, filter state and expansion state. The back affordance
is a real link, so browser back, gesture back and Android hardware back all behave identically.

### 2.4 The house card

```html
<div class="border-border bg-surface rounded-2xl border p-4">…</div>
```

Used for stat tiles, chart cards, settings rows, composers and modals. Reach for it before
inventing anything. Section labels above it:

```html
<h2 class="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">Section</h2>
```

---

## 3. The dock

The floating pill at the bottom is the product's signature control and its `ZF-7` guarantee. **The
silhouette is inherited; the composition is Anneal's** — eight areas rather than four layout modes.

### 3.1 Anatomy

```html
<div class="dock-bottom pointer-events-none fixed inset-x-0 z-[90] flex justify-center px-4 safe-x">
  <div class="border-border/50 bg-surface/70 pointer-events-auto relative flex items-center
              gap-1 rounded-full border p-1.5 text-xs shadow-lg shadow-black/[0.06]
              backdrop-blur-xl chrome-blur">
    <CompanionGlyph />                             <!-- absolute, above the pill -->
    …
  </div>
</div>
```

Offset: `bottom: 1.5rem`; below 640 px, `calc(env(safe-area-inset-bottom) + 0.25rem)`. `.safe-x`
adds the left/right insets, which are the non-zero ones in landscape (§9.3). The companion glyph
([`motion.md`](./motion.md) §7.2) sits in
`absolute inset-x-0 bottom-[calc(100%+4px)] h-[36px] overflow-hidden`.

### 3.2 Composition

Left → right:

| # | Element | Size | Behaviour |
|---|---|---|---|
| 1 | **Progress disc** | `size-9` | `.accent-disc` — a matte disc filling from the bottom with today's completion fraction, plus the streak count in `tabular-nums`. Tap → Activity Grid. Long-press → today's score peek |
| 2 | divider | `w-px h-5 bg-border mx-1` | |
| 3 | **Primary nav rail** | `size-8` each | Today · Habits · Tasks · Study · Insights · Partners · Trash. Active gets `bg-surface text-foreground shadow-sm` + the `layoutId="nav-dot"` ember dot |
| 4 | divider | | |
| 5 | **Sound toggle** | `size-8` | `F-05` global mute |
| 6 | **Quick-add** | `size-9` | `border-border rounded-full border`. `IA-03` — creates a habit log, task or study session from anywhere |
| 7 | **Primary action** | `size-9` | `.accent-fill rounded-full shadow-sm`. Disabled at `opacity-40` when nothing is pending |

Every `size-8` / `size-9` control carries `.tap-expand` for a 44 px hit area
([`design.md`](./design.md) §7.4).

**The progress disc does a job the reference model's ambient orb could not** — it reports today's
completion fraction rather than glowing decoratively, and it uses the same primitive as every grid
cell ([`design.md`](./design.md) §10.3).

### 3.3 The primary action

Its target is computed, and this is the heart of `ZF-1`:

| Condition | Action | Label |
|---|---|---|
| Study reviews due | Enter the review runner | `Review 12` |
| No reviews, habits pending | Focus Today's first pending habit and open its log control | `Log` |
| No reviews, no habits, tasks pending | Focus Today's first pending task | `Log` |
| Nothing pending | Disabled, `opacity-40` | `Nothing due` |

`whileHover={{ scale: 1.08 }}`, `whileTap={{ scale: 0.94 }}`, `spring.press`.

### 3.4 The 320 px problem — solved without hiding anything

`IA-02` requires the persistent primary navigation to expose **all** top-level areas at **every
viewport width**, never behind more than one interaction. Seven nav targets plus four fixed
controls do not fit in 320 px at 44 px each.

**Solution: the nav rail scrolls; the fixed controls do not.**

```html
<div class="rail no-scrollbar flex max-w-[52vw] items-center gap-0.5 overflow-x-auto
            xs:max-w-none xs:overflow-visible">
  <!-- seven nav buttons, scroll-snap-align: center -->
</div>
```

- Below 480 px the rail scrolls horizontally with snap; **the page never scrolls horizontally.**
- The active item is auto-scrolled into view on every route change.
- Every area is still exactly **one tap** — a swipe is not an interaction cost for reaching
  something already visible, and the active item is always visible.
- At ≥ 480 px the rail stops scrolling and all seven sit inline.
- **Settings** lives in the top chrome (§4), also one tap. All eight areas: one tap, every width.
- **The rail must not fight the Android back gesture** — see §9.4, which is a specification, not a
  browser default.

At ≥ 1024 px nav buttons gain visible text labels alongside their icons.

### 3.5 Dock rules

- The dock is **identical on every screen.** It never changes composition per area — that is what
  makes `ZF-7` legible.
- It is never covered by a sheet; a sheet stops at `bottom: calc(dock height + gap)`, except the
  full-height command palette which suppresses the dock's blur while open.
- The undo strip (`F-17`) appears **above** the dock, never over it.
- On Android standalone the dock sits above the gesture bar via `env(safe-area-inset-bottom)`.

---

## 4. Top chrome

```html
<div class="fixed top-4 left-4 z-50 safe-x safe-t">    <!-- wordmark → Today -->
<div class="fixed top-4 right-4 z-50 flex items-center gap-2 safe-x safe-t">
  <!-- search · theme · account -->
</div>
```

Chip class:

```
flex size-9 items-center justify-center rounded-full border backdrop-blur transition-colors
border-transparent bg-transparent text-foreground-faint
hover:border-border hover:bg-surface/80 hover:text-foreground
```

| Control | Behaviour |
|---|---|
| **Wordmark** | `active:scale-95`. Tap → Today. Colour resolves through tokens, never the SVG's own fills ([`design.md`](./design.md) §11.3) |
| **Search** | Opens the command palette. `⌘K` / `Ctrl+K`. `aria-label="Search (⌘K)"` |
| **Theme** | Sun / moon toggle. `<html class="dark">` is the source of truth |
| **Account** | Avatar chip → Settings. Carries a dot when a partner request is pending |

On scroll past 8 px the chrome gains a `.chrome-blur` bar with a hairline bottom border, faded in
over 280 ms.

**Sound lives in the dock, not here** — one home per control, no duplication.

---

## 5. Screens

### 5.1 Today — the default landing surface (`IA-01`)

The most important screen in the product. Everything on it completes in place.

```
┌─────────────────────────────────────────────┐
│  Wednesday 30 July            [🔍] [☾] [◎]  │   top chrome
│                                             │
│  Today                          ← font-serif text-3xl
│  4 of 9 done · 12 reviews due   ← text-foreground-weak text-sm
│                                             │
│  HABITS                    3/5  ← section label, 0.18em uppercase
│  ┌─────────────────────────────────────────┐│
│  │ ◕ Morning run        23  ▪▪▪▫▪▪▪   [█] ││ ← BINARY
│  │ ◕ Meditate          9/15 ▪▪▫▫▪▪▪   [▄] ││ ← QUANTITATIVE
│  │ ◕ Deep work        12:04 ▪▫▫▪▪▪▪   [▮] ││ ← DURATION, running
│  │ ◕ Evening routine    3/4 ▪▪▪▪▫▪▪   [▆] ││ ← CHECKLIST
│  │ ◕ No doomscrolling  clean ▪▪▪▪▪▪▪  [█] ││ ← AVOIDANCE, filled by default
│  └─────────────────────────────────────────┘│
│                                             │
│  STUDY                    12 due            │
│  ┌─────────────────────────────────────────┐│
│  │▏Organic chemistry · 12 due    [Review]  ││ ← .emphasis, the one per screen
│  └─────────────────────────────────────────┘│
│                                             │
│         ╭──────────────────────────────╮    │
│         │ ◕23 │ ⌂ ✱ ▸ ◈ ▤ ⚇ ⌫ │ ♪ ⊕ ▶ │    │   dock
│         ╰──────────────────────────────╯    │
└─────────────────────────────────────────────┘
```

**Row anatomy — one silhouette, five archetypes.** Every habit row is the same shape; only the
contents of the action zone differ (§5.2).

| Slot | Content | Width | Target |
|---|---|---|---|
| **Leading** | Entity swatch disc, 32 px, carrying the entity's colour + texture ([`design.md`](./design.md) §4) with `.grain-inset` | fixed | **Opens the detail view.** 44 px hit area |
| **Body** | Name (`text-sm`) + type-specific secondary line | `flex-1 min-w-0 truncate` | **Logs.** The whole body is the primary target |
| **Strip** | 14-day micro-strip of 10 px day cells | shrink-0, hidden below 360 px | Non-interactive; tap falls through to the body |
| **Action zone** | A 28 px day cell showing today's state, plus the type's control | shrink-0, 44 px | **Logs**, and shows the next state on press |

Row height: `56px` mobile / `64px` at `sm` and above.

**Interactions:**

| Gesture | Result |
|---|---|
| Tap the body or the action zone | `ZF-1` — logs. Fill rises, strip steps, sound fires, row de-emphasises. **Row stays in place** |
| Tap again | Un-logs. Never confirmed (`ZF-5`) |
| Tap the swatch disc | Opens the detail view |
| **Hold** the action zone (350 ms) | `ZF-2` — opens the type-specific secondary control **in place, not in a modal** (§5.2) |
| Keyboard | `Space`/`Enter` logs; `Shift+Enter` opens the secondary control; `Tab` reaches the swatch disc separately |

**Freeze notice** (`H-42`) appears as an `--accent-celadon`-tinted banner at the top of Today on
the first session after an auto-freeze:

> Tuesday was frozen for *Morning run*. 1 token left this month. **Undo** · **Why?**

Plain, non-guilt-framed, dismissible, never a modal.

### 5.2 Habits — the five row archetypes

`PRD` §5.2 defines five habit types. **They share one row silhouette so Today scans as a single
list**, while each affords its own one-tap primary (`ZF-1`) and two-tap secondary (`ZF-2`). The
action zone is a **constant 44 px slot in a constant position**; only what sits inside it changes.

#### `BINARY`

The base case. The action zone holds a 28 px day cell. Tap → fills. Tap again → empties.

Secondary line: the current streak, `tabular-nums`.

#### `QUANTITATIVE` — `H-ZF-03`

The action zone's day cell shows the fill fraction `value / target`.

- **Tap = increment by the configured step** (`+1`, or `+target` where the habit is
  all-or-nothing). One tap covers the common case.
- **Hold 350 ms = exact numeric entry, inline.** The row **expands in place** into a stepper and a
  numeric field. **No modal, no navigation** — `H-ZF-03` requires exact entry without one, and a
  sheet would also cost a dismissal.
- The expanded state persists until dismissed (`IA-05`), and typing is optional (`ZF-3`).

Secondary line: `9 / 15 min`, `tabular-nums`.

#### `DURATION` — `H-ZF-08`, `ZF-6`

The action zone holds a start/stop control. **Start and stop are one tap each.**

**The running state must be legible from across the room**, so it is not a badge:

- The secondary line is replaced by the elapsed time at `font-serif text-2xl tabular-nums` — the
  same treatment as a headline statistic.
- The row gains a 3 px `--accent-ember` rule on its leading edge.
- The action-zone cell fills continuously toward the target.

**Elapsed time is always derived as `now − persistedStartedAt`, never an incremented counter**, so
refresh, sleep and backgrounding all recompute correctly. On remount the fill is **seeked to its
current value, never animated from zero** ([`motion.md`](./motion.md) §5.7). A timer that
re-animates from empty after backgrounding is the specific defect this rule prevents.

#### `CHECKLIST`

The action zone's day cell fills to `done / total`, and **the `minRequired` partial-credit
threshold is drawn as a hairline notch on the cell's right edge at the threshold height.** The
rule the user is being measured against is visible in the primitive itself.

- **Tap = expands the row in place** to the item list. Tap an item → toggles it.
- Crossing `minRequired` moves the day from `PARTIAL` to `COMPLETE`; the notch is then below the
  fill line, which is the visual confirmation.

Secondary line: `3 of 4 · 2 needed`.

#### `AVOIDANCE` — the archetype that inverts

**Success is the default state. Only a slip requires an action.** Getting this right is the tell
that the design understood the product.

- **The day cell renders already full**, from the moment the day opens. The row must **never** look
  like an untouched to-do item, because doing nothing is the win.
- **There is no "complete" control.** The action zone instead holds a single **slip control**,
  drawn as a downward notch — the shape that removes material from the top of the fill
  ([`design.md`](./design.md) §5.2).
- Secondary line reads the current clean run — `clean 14 days` — never "not done".
- Tapping the slip control is **one tap and immediately undoable** via the standard 10 s undo strip
  (`F-17`). It is never confirmed: `ZF-5` forbids confirming a reversible action, and an accidental
  slip is exactly what undo is for.
- At day close, `H-31` auto-resolves the day. **This is never celebrated and never sounded**
  ([`motion.md`](./motion.md) §7.1, §8.3) — the user did nothing, and congratulating them for it
  would be dishonest.

#### Index and detail

Index at `max-w-5xl`. Each habit is a card carrying its entity swatch and texture, `.grain-inset`,
name, streak, adherence and a 14-day strip.

Sections: **Active** → **Paused** → **Archived** (collapsed). Archiving is not deletion — no
confirmation, no undo window, instantly reversible (`F-28`).

**Habit detail** (`max-w-3xl`): stat tiles (streak · longest · adherence · coverage), the per-habit
Activity Grid, completion-by-weekday and completion-by-hour charts, the freeze-token balance, and
the **log history** — every individual entry, independently editable and deletable at any age,
each one showing its state mark.

### 5.3 Tasks

Lists / Inbox at `max-w-5xl`. Rows carry priority (`!` / `!!` / `!!!` in `--accent-ink`), due chip,
subtask progress and tags. Same row-body-is-the-action inversion as habits.

Filters are non-destructive chips in a horizontal rail and persist per area across sessions
(`IA-06`). Saved filters appear as pinned chips. Completed tasks move to a collapsed **Completed**
group at the bottom of their list — still visible, still un-completable in one tap.

### 5.4 Study

Subjects → Topics → Review Items, all at `max-w-3xl` below the index.

**Review Queue** enters the session runner in one tap. **Session runner** at `max-w-2xl`:

```
progress rail   bg-border h-[3px] w-full overflow-hidden rounded-full
                fill: var(--accent-ember), width animated with spring.settle

item card       border-border bg-surface flex min-h-[16rem] w-full cursor-pointer
                flex-col items-center justify-center gap-4 rounded-2xl border p-8
                text-center shadow-lg shadow-black/[0.06] dark:shadow-black/40

separator       bg-border h-px w-16          ← between prompt and revealed answer

grade row       mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4
grade button    border-border bg-surface hover:border-border-strong
                flex flex-col items-center gap-0.5 rounded-xl border px-3 py-2.5
                whileHover={{ y: -3 }}  whileTap={{ scale: 0.95 }}
                label (text-sm) over predicted interval (text-xs tabular-nums)
```

Four FSRS grades, each showing its predicted next interval *before* the tap (`Again 10m` ·
`Hard 2d` · `Good 5d` · `Easy 12d`) — the user sees the consequence, which is what makes a one-tap
rating honest (`S-18`). Keyboard `1`–`4`, `Space` reveals.

**The four grade buttons are typographically identical.** No colour ramp from red to green, no size
difference, no weight difference. `F-01` forbids encoding a value judgement into a memory
measurement — a grading control that makes `Again` look like failure teaches the user to lie to the
scheduler, which corrupts the data the scheduler needs.

`ZF-6`: a half-finished session persists through refresh, crash or a closed tab. Returning resumes
at the exact item.

### 5.5 Insights

Full spec in [`data-visualization.md`](./data-visualization.md). Layout only:

- `max-w-7xl px-6`.
- Below `fit`: builder in a bottom sheet, canvas full-width.
- At `fit` and above: two panes — builder rail `w-72` left, canvas right.
- `tall` shows two stacked charts, `taller` three.
- Saved views are a grid of house cards; each is one tap to open (`V-ZF-01`).

### 5.6 Trash

Grouped by deletion event (`deletionBatchId`), showing what was deleted, when, and days remaining
of the 30 (`F-18`). Searchable. Each group restores as a batch in one tap (`F-23` — restoring a
group never resurrects entries deleted separately earlier).

Permanent purge of a single item uses hold-to-confirm ([`motion.md`](./motion.md) §6.5). **Empty
Trash** is Tier 2 — typed confirmation plus step-up authentication (`F-11`, TRD §7.6).

### 5.7 Settings

`max-w-3xl`, house-card rows:

Account & Username · Time (home timezone, day boundary, **week start**) · Sound & Feedback (global
mute + six category toggles + haptics toggle, `F-05`/`F-08`) · Notifications · Import / Export ·
Sharing ("Stop sharing with everyone", one action, `P-35`) · Data Management · Install (§11) ·
Delete account (Tier 2).

Export and import are prominent, never gated (`NG7`), and both trigger step-up authentication
(TRD §7.6). The export button is the primary pill:

```
bg-foreground text-background inline-flex items-center gap-2 rounded-full px-4 py-2.5
text-sm font-medium transition-transform duration-200
hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]
```

**Week start** (`H-18`, default Monday) is set here and must flow identically through grid columns,
the period bands in §6.4, weekly charts and digests. A grid that starts on Monday while a chart
starts on Sunday is a defect, not a preference.

---

## 6. The Activity Grid

`V-15`. The strongest single element in the product, and the one that goes furthest beyond its
reference model — which had a read-only calendar with one cell per day and no concept of a period,
a module, or a state.

**The mechanics are inherited in full** ([`design.md`](./design.md) §1.2): month ⇄ year scope,
the 7-column month grid, the year view as 12 mini-grids, the intensity formula, the today marker,
the per-cell entrance stagger. **What is Anneal's:** one primitive at every scale, the mark
alphabet, composite mode, period-scoped rendering, and the peek.

### 6.1 Structure

A cell is one logical day, rendered as the day-cell primitive
([`design.md`](./design.md) §5.1, [`design-tokens.md`](./design-tokens.md) §7). **The same
primitive at every scale** — which is what makes the rest of this section possible.

| View | Geometry |
|---|---|
| **Week** | A **matrix**, not a heatmap — 7 day columns × one row per entity in scope, plus a composite summary row. Cells at `28px`, `gap-1`, weekday header row, leading label column `flex-1 min-w-0 truncate` |
| **Month** | 7 columns, week start per `H-18`. Cells at `18px`, `gap-y-1`, weekday header row |
| **Year** | 12 month blocks, each a 7-column mini-grid at `8px`, `gap-[2px]`. 2-up at 320 px, 4-up at `md`, 6-up at `xl`, 12-up at `3xl` |
| **Rolling 53 weeks** | 53 × 7 strip. Cell `clamp(6px, …, 14px)`. **Scrolls inside its own container**, anchored to today. The page never scrolls horizontally |

#### 6.1.1 Week and Month are different pictures, on purpose

A week view that is merely a month view with fewer cells earns nothing — seven cells in a row
answers no question the month does not already answer better. **The two differ in what a cell
*is*:**

| | A cell is | Reads as | Answers |
|---|---|---|---|
| **Month** | one **day**, aggregated across everything in scope | a heatmap | *"how did my days go?"* |
| **Week** | one **(entity, day)** pair | a matrix | *"which habit carried the week, and which one is slipping?"* |

Month can only say a Tuesday was pale. **Week says *which* habit made it pale**, without the peek
and without leaving the surface. That is the whole reason it exists, and it is why it is a matrix.

Three things follow from the 28 px cell, and each of them is unavailable at month scale:

- **The full mark alphabet renders at fidelity** ([`design.md`](./design.md) §5.2). At `18px` the
  `FROZEN` inset ring and the *imported* corner notch are already tight; at `8px` §5.2.1 drops them
  entirely. At `28px` every state and all four modifiers draw as specified, so Week is the
  reference rendering of the alphabet and the natural surface for the greyscale audit
  ([`design.md`](./design.md) §15.3 gate 1).
- **Lane splitting is unnecessary in entity rows and correct in the summary row.** §6.5 splits a
  composite cell into per-module lanes at `≥ 16px`. An entity row is already one entity, so its
  cells never split; the composite summary row is `28px` and therefore **always** shows its lanes.
  Week is the only scope where the composite is legible as a composite without a peek.
- **A `TIMES_PER_WEEK` period band is exactly one row wide** (§6.4). In Week scope the evaluation
  period *is* the view, so the band spans the row edge to edge with its `N` notch in plain sight —
  the clearest rendering of `H-17` semantics anywhere in the product.

**Week is not the default.** `IA-01` lands the user on Today; the grid opens at Month, because the
month is the scope the streak and adherence numbers are quoted against. Week is one tap from there
(§6.6).

**Quantity is the fill; state is the mark.** The two channels never overlap
([`design.md`](./design.md) §5.1):

```ts
// The formula is INHERITED VERBATIM. Only the interpolation space is Anneal's.
// n and due are defined in design.md §3.7.1 — `due` is what was SCHEDULED AND LIVE
// that day, never "the most ever done in the visible range". NOT_SCHEDULED, PAUSED,
// FROZEN and SKIPPED are excluded from `due`; a skip must never darken a cell.
intensity = due === 0 || n === 0 ? 0 : Math.min(1, 0.25 + (n / due) * 0.75);

backgroundColor = n === 0
  ? "var(--border)"                                    // the well
  : `color-mix(in oklab, var(--accent-ember) ${intensity * 100}%, var(--border))`;
```

Blank cells — dates outside the rendered month — render as **nothing at all**. They are not
`NOT_SCHEDULED` dots. A blank means "this date is not in this month"; a dot means "this date exists
and carried no obligation". Conflating them is the same class of error as §6.3.

### 6.2 State marks

Every cell carries its mark from [`design.md`](./design.md) §5.2 **in addition to** its fill.

Two rules govern the grid specifically:

1. **No state is ever carried by the fill alone.** A faint fill means *a little*, not *a different
   state*. This is what lets the quantity ramp go pale at the low end without ambiguity.
2. **Marks are strokes on unfilled ground or notches cut out of the fill — never strokes over a
   fill.** `--foreground-weak` over a full ember fill measures **1.02 : 1** in both themes.

`V-32` and `H-45` require `SKIPPED`, `FROZEN` and `PAUSED` to be distinct from `MISSED` here
specifically. The greyscale audit ([`design.md`](./design.md) §15.3 gate 1) is the test, and
`forced-colors: active` is the proof it was necessary.

### 6.3 `NOT_SCHEDULED` is not `MISSED` — the lie naïve heatmaps tell

`V-35`.

A rest day and a failed day rendering identically is **a lie about the user's behaviour**, and it
is the single most common defect in habit-tracking heatmaps.

| | Renders as |
|---|---|
| `MISSED` — the day was scheduled and nothing was logged | A **well** plus a **baseline rule** |
| `NOT_SCHEDULED` — the day carried no obligation | **No well at all.** A single 2 px centred dot in `--foreground-faint` |

They are not adjacent states with different shading. **One has a cell and one does not.** A user
looking at a three-day-a-week habit must see four blank-ish days per week that are visibly *not
failures*.

### 6.4 Flexible schedules — where the calendar breaks, and how it is fixed

`V-36` binds the rendering; `H-17` binds the semantics. `H-17` is unambiguous: for
`TIMES_PER_WEEK` and `TIMES_PER_MONTH` habits **the evaluation period is
the week or the month, not the day, and individual days are never `MISSED`.** Streaks count
consecutive successful *periods*.

**A per-day grid cannot express this honestly.** Seven day cells with four of them marked `MISSED`
implies a daily obligation that does not exist, and it is the most likely place for an implementer
to silently produce a wrong picture of the data.

**The fix: period-scoped habits render as bands, not as day cells.**

```
Month scope, a TIMES_PER_WEEK habit (target 3):

  M  T  W  T  F  S  S
  █  ·  █  ·  ·  █  ·      ← day cells: COMPLETE where done, NOT_SCHEDULED elsewhere.
  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀╹▁▁▁      ← the WEEK BAND: filled to min(1, n/N), notch at the N threshold
                              period met → band full; period closed short → baseline rule
                              under the band; current period → ember top-rule on the band
```

Precisely:

- **Each grid row gains a band** — a 3 px rail spanning the row's full width, sitting below the day
  cells, filled to `min(1, n / N)` in `--accent-ember`.
- **The `N` threshold is a hairline notch** on the band, so the target is visible rather than
  implied.
- **Individual days render only two states: `COMPLETE` or `NOT_SCHEDULED`.** Never `MISSED`, never
  `PENDING`-then-`MISSED`. A day the habit was not done is not a failure — it was not an
  obligation.
- **The band carries the period's state, reusing the same mark alphabet at period scale:** met →
  band full; in progress → ember top-rule (the `TODAY` mark, at period scale); closed short →
  baseline rule beneath the band (the `MISSED` mark, at period scale).
- **`TIMES_PER_MONTH`** works identically with one band per month: below the grid in month scope,
  one per mini-grid in year scope.
- **In year scope**, a period-scoped habit replaces day cells with **week rows** — one band per
  week, ~52 bands for a year. That is a different and correct picture of a `TIMES_PER_WEEK` habit,
  and it is only expressible because the primitive scales (§6.1).

**Week boundaries follow `H-18`.** The band's extent, the grid's column order and every weekly
chart must use the same `weekStartsOn`.

### 6.5 Composite mode — how modules combine without drowning each other

`V-15` requires the grid combined, per-module and per-entity, and `V-37` fixes how the modules
combine. In combined mode one cell aggregates habits + tasks + study for that day.

```ts
// Normalise PER MODULE first — against that module's own max over the visible range.
s_m      = n_m === 0 ? 0 : Math.min(1, 0.25 + (n_m / max_m) * 0.75);
// Then average with EQUAL weight across the modules the user actually uses.
combined = sum(s_m for m in active) / active.length;
```

**Why per-module normalisation.** A user with 20 habits and 2 tasks would otherwise have tasks
drowned entirely — the tasks module could never move the cell. Normalising each module against its
own maximum means each contributes on its own terms.

**Why `active` excludes unused modules.** A user who does not use Study must not be permanently
penalised by a zero third series dragging every cell down.

**Lane splitting.** At cell sizes **≥ 16 px** the cell splits into one thin vertical lane per
active module, each filled to its own `s_m`. The composite is then legible *as* a composite — you
can see which module carried the day — while the overall fill still reads as one number. Below
16 px lanes collapse to the single `combined` fill and the peek breaks it apart (§6.7).

Lane order is fixed — habits, tasks, study — so lane position is itself a non-colour channel.

### 6.6 Scope and view controls

A segmented pill matching the dock silhouette:

```html
<div class="border-border bg-surface-raised inline-flex items-center gap-0.5 rounded-full
            border p-1">
  <!-- Combined · Habits · Tasks · Study -->
  <!-- active: bg-surface shadow-sm + layoutId="grid-scope" -->
</div>
```

Selecting a module reveals a second row: a searchable entity chip for per-habit / per-subject scope
(`V-15`). At 320 px both rows use `.rail`, with the §9.4 back-gesture guard.

The view control is a **four-way** segmented control — Week · Month · Year · Rolling — inline at
≥ 480 px. **Below 480 px it uses `.rail`, not cycling.** Four views behind a cycling button costs up
to three taps to reach the fourth, which spends the whole `ZF` interaction budget on changing a
view; the rail keeps every scope **one tap at every width**, and it is the same answer §3.4 already
gives for the dock's seven nav targets. The §9.4 back-gesture guard applies here too.

Transitions between views **crossfade** — they never morph ([`motion.md`](./motion.md) §5.6).
Week ⇄ Month is the one pair a reader will flip between repeatedly to compare *which habit* against
*which day*, so the crossfade holds the day columns in place: both views are 7-column and
`H-18`-aligned, and the columns must not reflow between them.

### 6.7 The peek — the deliberate enhancement

**A day's breakdown, one interaction cheaper than opening it.**

| Input | Trigger | Dismiss |
|---|---|---|
| **Pointer** (`hover-hover` only) | `pointerenter` + **120 ms dwell** — prevents flicker when sweeping | `pointerleave` + 80 ms grace |
| **Touch** (`coarse`) | **Press-and-hold 350 ms**, 10 ms haptic at threshold | `pointerup` or an outside tap |
| **Keyboard** | Focus + 120 ms | Blur or `Escape` |

**A short tap is *not* the peek — it is the `V-11` drill-down** to that day's raw event list. The
primary action stays one tap; the peek is an addition, never a toll. **The touch path is never more
expensive than the pointer path** — both are one gesture, and neither requires navigation.

**Popover content:**

```
┌──────────────────────────────────┐
│ Tuesday 29 July            0.72  │  ← date + score, tabular-nums
│ ────────────────────────────────  │
│ H ████████░░  4 of 5 habits      │  ← module initial + bar: position and letter,
│ T ██████░░░░  3 of 5 tasks       │     never colour alone
│ S ███░░░░░░░  18 reviews         │
│ ────────────────────────────────  │
│ ❄ Frozen — 1 token used          │  ← state chip, only when present
│ ↻ Reconstructed from import      │  ← V-33, only when present
│ ⚠ 3 scheduled — low confidence   │  ← V-31, only when < 7
│ ────────────────────────────────  │
│ ↵ open day                       │  ← kbd hint / "tap to open" on touch
└──────────────────────────────────┘
```

For a period-scoped habit (§6.4) the peek shows the **period**, not the day: `Week of 27 Jul —
2 of 3`.

Chrome: `max-w-[232px]`, never wider than `viewport − 16px`,
`border-border bg-surface rounded-2xl border p-3 shadow-xl`. Enters with `spring.panel`,
`transform-origin` at the anchoring cell's edge so it grows *from* the cell. Flips below the cell
within 96 px of the viewport top. `pointer-events: none` on pointer (so re-entry cannot loop);
interactive on touch and keyboard.

**Implementation:** one reused popover node, repositioned — never 365 mounted popovers
([`motion.md`](./motion.md) §11.2).

### 6.8 Keyboard and screen reader

The grid is a single composite: `role="grid"`, cells `role="gridcell"`, roving `tabindex`. Arrows
move by day, `Home`/`End` to week bounds, `PageUp`/`PageDown` by month, `Enter` drills down.

`aria-label` on each cell reads the date, the score **and the state in words** — which is also the
`V-21` text equivalent. A `NOT_SCHEDULED` cell reads *"Tuesday 29 July, not scheduled"*, never
*"Tuesday 29 July, 0"*. The distinction that §6.3 draws visually must exist in the accessible name
too, or the lie simply moves.

### 6.9 Where it appears

| Location | View | Scope |
|---|---|---|
| Today | 14-day micro-strip per row | That habit |
| Dashboard | Month, expandable to Year | Combined, switchable |
| Habit / subject detail | Month | That entity |
| Insights | Any, as a saved view | Any |
| Partner dashboard | Any permitted | Clamped to grant (`P-26`), and see §7.2 |
| Dock | Tap the progress disc → the grid modal | Combined |

---

## 7. Partners — the mirrored dashboard

`P-22` is unambiguous: a partner views shared data in **the same dashboard layout, the same chart
builder, and the same drill-down interface** the owner uses. Never a reduced "partner-lite" screen.

### 7.1 What this means for design

**The partner dashboard is the same components with a different data source.** Same house cards,
same stat tiles, same Activity Grid, same chart builder, same peek, same drill-down. Build it by
passing an `ownerId` and a permission-filtered metric registry into the *existing* dashboard —
never by writing a second dashboard.

**But it is composed from the grant set, not from the owner's layout with holes punched in it.**
Only granted sections are rendered, and the layout reflows. There is no placeholder, no disabled
card, no greyed affordance, no empty slot where something would have been. A gap is information.

### 7.2 What the interface must never reveal

| Rule | Design consequence |
|---|---|
| `P-25` | The metric selector shows **only** permitted metrics. Non-permitted metrics do not appear greyed out — they do not appear |
| `P-26` | Date ranges clamp silently to the grant window. The UI says "this view is limited to the last 90 days", never shows where the boundary would have revealed data |
| `P-27` | Group-by dimensions compute from permitted rows only. A partner must never learn other entities exist |
| `P-28` | **No "N items hidden" indicators, ever.** No gaps in enumerations, no hidden-item counts |
| `P-29` | Strictly read-only. Every log control is absent — not disabled. There is no "log it for them" affordance at any tier |
| `P-32` | No export, no chart-image download, no CSV on partner data. The export control is absent on a partner view |

> **The arithmetic leak, which is easy to miss (`P-61`).** §6.5 computes a composite cell as
> `sum(s_m) / active.length`. On a partner's mirrored grid, **`active` must be computed over
> granted modules only.** If the divisor counted the owner's ungranted modules, the composite fill
> would encode their existence — an inference leak through a denominator. The same applies to every
> normalisation, every "percent of total" and every axis maximum on a partner surface: **derive
> them from granted rows alone.**

### 7.3 Attribution — `P-23`

Shared data must never be confused with the viewer's own. Colour alone cannot carry this.

- A **2 px left rule** in `--accent-celadon` on every partner-owned surface — the family's one
  non-warm member, which is exactly why it reads as "not yours".
- A persistent `@handle` chip in the surface header, `--foreground-weak`.
- Every partner-owned chart series renders with a `4 2` dash pattern; the viewer's own series are
  always solid. Holds in greyscale, in print, and for a colour-blind viewer.
- Applied **per row**, because `P-30` requires the field mask to be per-row where tiers differ.

### 7.4 The sharing manager — `P-34`

**"What can each partner see?" is answerable on one screen**, in plain language, item by item, tier
by tier, range by range. Layout: one house card per partner, each listing every grant as a plain
sentence:

> **@priya** sees *Morning run* — full history, including notes — since 1 Jan 2026.

with an inline hold-to-confirm revoke on each. **"Stop sharing with everyone"** is one action from
Settings without navigating the grant tree (`P-35`).

### 7.5 Consent honesty — `P-33`

The sharing flow states plainly that a partner can still screenshot or transcribe what they see.
Overstating revocation would miscalibrate consent. This is body copy in the grant sheet, not a
footnote.

### 7.6 Partner requests

Incoming requests appear as a dot on the account chip and a card at the top of Partners. Accepting
a partnership **shares zero data** until an explicit grant — the accept screen says so in one line,
and lands the user directly on the grant builder.

---

## 8. The overlay system

`F-11`: **no native browser dialogs, anywhere, for any purpose** — `alert`, `confirm`, `prompt` are
prohibited including in error handling and edge-case fallbacks, enforced by lint and CI. `F-12`:
every confirmation, warning, error, input prompt and transient notification is an in-app component
controlled by application state.

Six surfaces cover every case. **This section is inherited and correct** — the chrome below is the
reference model's overlay family, reused exactly.

### 8.1 Command palette

`⌘K` / `Ctrl+K` / the search chip. `IA-04` — global search across entity names, notes and tags, all
three modules, one input, one interaction.

```
container   fixed inset-0 z-[120] flex items-start justify-center px-4 pt-[12vh]
scrim       bg-background/60 absolute inset-0 backdrop-blur-sm
panel       border-border bg-surface relative w-full max-w-lg overflow-hidden
            rounded-2xl border shadow-2xl
input row   border-border flex items-center gap-2 border-b px-4 py-3
            + <kbd class="text-foreground-faint border-border rounded border
                          px-1.5 py-0.5 text-[10px]">esc</kbd>
results     no-scrollbar max-h-[50vh] overflow-y-auto p-2
result row  hover:bg-surface-raised flex w-full items-center gap-3 rounded-lg
            px-3 py-2 text-left
```

**Below `md` it is a full-height sheet, not a centred panel** — because the on-screen keyboard takes
half the viewport, and a centred panel at 320 px with a keyboard open is unusable. It sizes to
`--vvh` rather than `dvh` (§9.1).

The panel only mounts while open, so its query state resets on every launch. Results are grouped by
module with a mono kind label. `Escape` closes; arrows navigate; `Enter` opens.

### 8.2 Bottom sheet

The default overlay on mobile: quick-add, filters, entity pickers, grant builder.

- `rounded-t-2xl`, `bg-surface`, `shadow-2xl`.
- 44 px grab band containing a `36 × 4` handle.
- Drag-to-dismiss at offset > 96 px or velocity > 500 ([`motion.md`](./motion.md) §6.2).
- Also closes via a button, the scrim and `Escape` (`2.5.7`).
- At `fit` and above it becomes a **centred dialog** — width alone is the wrong test, since a
  900 × 500 window still wants a sheet.

**Note what is *not* in this list: the habit secondary controls.** Quantitative exact entry and
checklist expansion happen **in place on the row** (§5.2), not in a sheet — a sheet would add a
dismissal to a `ZF-2` interaction.

### 8.3 Centred dialog

Activity Grid modal, chart detail, Tier-1 confirmations.

```
container   fixed inset-0 z-[120] flex items-center justify-center px-4
scrim       bg-background/60 absolute inset-0 backdrop-blur-sm  (a real <button>,
            aria-label="Close", so the scrim is keyboard-reachable)
panel       border-border bg-surface relative w-full max-w-md rounded-2xl border p-5
            shadow-2xl
```

Title `font-serif text-2xl`. Focus traps, `Escape` closes, focus returns to the invoker.

### 8.4 Anchored popover

Grid cell peek, metric info, state explanations. Non-modal, no scrim, no focus trap,
`spring.panel`.

### 8.5 The undo strip — `F-17`

Appears immediately after any deletion, **above the dock**, for **10 seconds**.

```
container   fixed inset-x-0 z-[100] flex justify-center px-4  pointer-events-none
            bottom: calc(dock offset + dock height + 8px)
strip       border-border bg-surface pointer-events-auto flex items-center gap-3
            rounded-full border px-4 py-2 text-sm shadow-lg shadow-black/[0.06]
rail        absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent-ember)]
            animated width 100% → 0 over 10s linear
```

- **Never blocks the next interaction** — `pointer-events: none` on the container, `auto` on the
  button.
- The countdown rail pauses on hover, on focus and on `document.hidden`.
- Stacks to a maximum of 3; older ones collapse to a `+n` chip.
- A **bulk operation produces one strip for the whole batch** (`F-20`), never one per record.
- **The rail survives reduced motion** — it carries information, not feeling
  ([`motion.md`](./motion.md) §9.2).

### 8.6 Confirmations, and Anneal's lack of an alarm colour

> **There is no red in Anneal's palette, and that is deliberate**
> ([`design.md`](./design.md) §5.4). Destructive confirmation therefore cannot lean on a
> danger colour, and it does not need to: **weight, copy and shape carry it.**
> The destructive control uses **`--accent-forge`** — the family's deepest, most serious value — as
> a **tinted surface with coloured text**, never a solid fill. A solid fill would read as the
> primary action, which is exactly backwards.

**Tier 1 — reversible destruction.** One in-app dialog stating the concrete consequence (`F-14`),
plus the undo strip afterwards:

> **Delete *Morning run*?**
> Removes 148 log entries. Your 23-day streak ends. @priya currently sees this habit and will lose
> access. Everything stays in Trash for 30 days.
>
> `[ Cancel ]`  `[ Delete ]`

- Real counts, real streak impact, real partner impact, and what will *not* be removed.
- **The destructive control is never the default focus target** (`F-15`). Focus lands on Cancel.
- The destructive button is
  `bg-[color-mix(in_oklab,var(--accent-forge)_12%,transparent)] text-[var(--accent-ink)]` with a
  `--accent-forge` hairline — a tinted surface with coloured text.

**Tier 2 — irreversible.** Permanent purge, account deletion, `REPLACE`-mode import. Typed
confirmation (the exact entity name or username, shown in mono) **plus** step-up authentication
(TRD §7.6). The confirm control stays disabled until the typed value matches exactly.

**Hold-to-confirm** sits between the two for single-item destruction where a dialog would be
disproportionate ([`motion.md`](./motion.md) §6.5).

### 8.7 What replaces the native "unsaved changes" dialog

`F-13`: nothing. The browser's `beforeunload` dialog cannot be replaced, so Anneal never needs it —
**all in-progress input persists continuously** (`ZF-6`): form drafts, running timers, partially
completed sessions, unsaved notes. There is nothing to confirm on exit because nothing is lost.
This is a design requirement on every input surface, not an optimisation.

### 8.8 OS permission prompts — `F-16`

Any native permission request (notifications, file picker) is preceded by an in-app explanation
sheet, so the OS prompt is never the user's first context. The explanation states what will be
asked, why, and what happens if they decline.

---

## 9. Responsive behaviour

**Mobile is the reference implementation, and mobile wins every trade-off.** Designed at 320 px,
expanded upward. Desktop must be complete — every need met — but where the two conflict, mobile
decides. No feature is hidden, disabled or degraded at any width (PRD `G7`, §16).

| Width | Layout |
|---|---|
| **320** | Single column. `px-6`. Dock nav rail scrolls; all seven areas one tap. Sheets full-width. Palette is a full-height sheet sized to `--vvh`. Grid month view fills 7 columns. Rolling view scrolls inside its container. Stat tiles `grid-cols-2`. Charts full-width, 140–180 px. UI sans narrows to `wdth 82`. The 14-day micro-strip hides |
| **360** | UI sans at `wdth 88`. Micro-strip appears |
| **375** | Reference device for review |
| **480** (`xs`) | Dock rail stops scrolling. Grid view toggle becomes a segmented control |
| **640** (`sm`) | Stat tiles `grid-cols-4`. Grade row `grid-cols-4`. Row height `64px`. Dock offset returns to `1.5rem` |
| **768** (`md` / `fit`) | Sheets become centred dialogs. Two-column sections. Insights splits into builder + canvas. Grid year view 4-up |
| **1024** (`lg`) | Dock nav gains visible labels. Habit detail shows charts two-up |
| **1280** (`xl`) | Screen titles step to `text-4xl`. Grid year view 6-up |
| **1536** (`2xl`) | `pt-16`. Titles `text-5xl`. Content caps at `max-w-5xl` / `max-w-7xl` |
| **1920** (`3xl`) | Grid year view 12-up, single row |
| **2560+** | Content stays capped and centred |

**Height-driven** ([`design.md`](./design.md) §13.2):

| Variant | Effect |
|---|---|
| `short` (≤ 667 px) | **Landscape phone, or portrait with the keyboard open.** Chart height floors at 140 px, grid legend collapses to a single ramp, section gaps drop one step, the micro-strip hides |
| `tall` (≥ 1000 px) | Insights shows two stacked charts |
| `taller` (≥ 1250 px) | Insights shows three; the grid sits beside Quick Stats rather than under it |

### 9.1 320 px with the on-screen keyboard open is a first-class layout

Not an edge case. It is the state the user is in whenever they name a habit, write a note, enter an
exact quantity or search.

- **`short` (≤ 667 px height) is the mechanism**, and every screen is audited against it — not just
  the ones with obvious forms.
- **`dvh` is not sufficient.** On Android Chrome the on-screen keyboard does not shrink `dvh`. Any
  surface that must stay above the keyboard sizes to **`--vvh`**, driven from the VisualViewport
  API ([`design-tokens.md`](./design-tokens.md) §3.1), with `dvh` as the fallback.
- **The focused input is scrolled into the visual viewport, not the layout viewport.**
- **The dock hides while a text input is focused below 480 px** and returns on blur. It is the one
  element allowed to leave, because with a keyboard open it would otherwise sit behind it —
  invisible and unreachable, which is worse than absent. Every dock destination remains reachable
  by dismissing the keyboard, which is one tap.
- **Release gate:** 200 % zoom, 320 px, keyboard open, no horizontal overflow, primary action
  reachable ([`design.md`](./design.md) §15.3 gate 6).

### 9.2 The thumb-zone map

Published, and asserted rather than assumed. For a **320–430 px** viewport held one-handed, with
the device's bottom edge at the palm:

| Zone | Region | What may live there |
|---|---|---|
| **Comfortable** | Bottom **45 %** of the viewport, within **~280 px** of the bottom edge | **Every `ZF-1` primary action.** The dock. The primary action control |
| **Stretch** | 45–72 % of viewport height | Secondary controls, filters, scope pills |
| **Hard** | Top **28 %** — the far corners especially | Navigation *back*, wordmark, theme, account. Nothing frequent, nothing destructive |

**The assertion:** every `ZF-1` primary action lands in the comfortable arc at every width from 320
to 430 px.

- **The dock satisfies this structurally** — it is pinned to the bottom.
- **Today's rows satisfy it because the row body is the target** (§1). A full-width target is
  reachable regardless of grip or handedness; a 44 px button pinned to the trailing edge is not —
  it is comfortable for a right-handed grip and a stretch for a left-handed one. This is the
  concrete ergonomic reason for the inversion, not just an interaction-count argument.
- **Rows below the comfortable zone** are reached by scrolling, which brings them into it. The
  requirement is that the *action within a row* is reachable once the row is, which full-width
  targeting guarantees.

Derived from published one-handed reach models, **not from user testing on Anneal's own layout** —
recorded as unverified in [`README.md`](./README.md).

### 9.3 All four safe-area insets, every orientation

The reference model handles `bottom`. Anneal handles four, because **landscape phone puts the
non-zero inset on the left or the right** — the notch or cutout side — and a dock inset only at the
bottom will sit under it.

| Inset | Applied to |
|---|---|
| `top` | Top chrome (`.safe-t`) |
| `bottom` | Dock offset, undo strip, bottom sheets |
| `left` / `right` | Top chrome, dock, `.rail` padding, any `fixed inset-x-0` surface (`.safe-x`) |

`viewportFit: "cover"` is mandatory or every inset reads as `0`
([`design-tokens.md`](./design-tokens.md) §3). Orientation is never locked (§11.1).

**Landscape phone is also `short`**, so it inherits §9.1's treatment as well.

### 9.4 Horizontal rails must not fight the Android back gesture

Below 480 px the dock nav is a horizontal rail, and Anneal has several others (scope pills, filter
chips). Android's back gesture is an edge swipe within roughly 24–48 px of the left or right screen
edge. **A rail that reaches the edge will swallow it.** This is specified, not left to the browser:

```css
.rail {
  overflow-x: auto;
  overscroll-behavior-x: contain;   /* never chain to page scroll or history navigation */
  touch-action: pan-x;
}
@media (max-width: 479px) {
  .rail {
    padding-inline: max(24px, env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px));
  }
}
```

- **A 24 px inline guard** keeps rail content out of the gesture strip, so an edge swipe lands on
  the page and navigates back.
- **`overscroll-behavior-x: contain`** stops a rail scrolled to its end from chaining into a
  page-level horizontal scroll or a browser history navigation.
- The guard is `max()`-ed with the safe-area insets, so in landscape it is at least the cutout
  width.
- **Verify by gesture, not by code review**: swipe from the exact screen edge over a rail and
  confirm the app navigates back; swipe from 32 px in and confirm the rail scrolls.

### 9.5 Frame budget

The target device class, the 60 fps budget and the **ranked degradation order** are specified in
[`motion.md`](./motion.md) §11.1. The ranking exists so that degradation is a design decision made
in advance rather than a panic during optimisation. Summarised: grain field → backdrop blur →
canvas textures → staggers → shadows, and **never** the day-cell fills, the mark alphabet, the undo
rail, focus rings or `tabular-nums`.

### 9.6 Zero horizontal page overflow — an automated gate

```
document.documentElement.scrollWidth <= window.innerWidth
```

at **320, 375, 768, 1024, 1440, 2560 px**, and **including mid-animation** — an entrance
translating 30 px can create transient overflow that a static check misses.

Wide content (the rolling grid strip, the scope rail, wide tables, the dock nav) scrolls **inside
its own container**. This is a release gate, automated ([`platform-parity.md`](./platform-parity.md)
§12).

### 9.7 Touch targets at 320 px

Every interactive control has a ≥ 44 px hit area via `.tap-expand`
([`design.md`](./design.md) §7.4). **Verified at 320 px with no overlap between adjacent expanded
areas** — an expanded hit area that overlaps its neighbour turns a 44 px target into a coin flip.

- Adjacent independent targets keep ≥ 8 px between hit areas.
- The dock's `size-8` buttons at `gap-0.5` would overlap when expanded; the rail's `gap` and
  scroll-snap spacing are set so they do not.
- **No destructive control is ever adjacent to a frequently used one.**

### 9.8 No hover-only affordance, anywhere

Enforced mechanically by the `hover-hover` variant ([`design.md`](./design.md) §13.2): **a hover
style outside `hover-hover` is a review failure**, and anything inside it must have a documented
touch and keyboard path that is **not more expensive**.

| Hover behaviour | Touch equivalent | Keyboard equivalent |
|---|---|---|
| Grid cell peek | Press-and-hold 350 ms | Focus + 120 ms |
| Chart crosshair readout | Tap and drag along the plot | Arrow keys along the series |
| Row hover-lift | — (affordance only, carries no information) | Focus ring |
| Tooltip | Tap the info affordance | Focus |
| Trash item purge | Hold-to-confirm | `Enter` to arm, `Enter` to commit |

---

## 10. Copy patterns

Sentence case. Warm and plain, never chirpy. Short. No exclamation marks.

| Situation | Write | Never write |
|---|---|---|
| Nothing due | `Nothing due` | `All caught up! 🎉` |
| A missed day | `No entry for Tuesday` | `You missed Tuesday!` |
| A skip | `Skipped — rest day` | `Skipped (excused)` |
| An unscheduled day | `Not scheduled` | `0` or a blank |
| A freeze | `Tuesday was frozen. 1 token left this month.` | `We saved your streak!` |
| An avoidance day | `Clean — 14 days` | `Great job resisting!` |
| A slip | `Slip recorded` | `You broke your streak` |
| A period-scoped week | `2 of 3 this week` | `4 missed days` |
| Empty habits | `No habits yet. Add one to start.` | `Your journey begins here` |
| Empty chart (`V-20`) | `No results — the "priority: high" filter excluded every row.` | *(a blank canvas)* |
| Low confidence (`V-31`) | `3 scheduled days — too few to read as a percentage.` | *(a volatile 33%)* |
| Truncated axis (`V-30`) | `Axis starts at 40%` | *(silent truncation)* |
| Coarsened data (`V-ZF-05`) | `Showing weekly totals — the range is too wide for daily.` | *(silent aggregation)* |
| Imported data (`V-33`) | `Reconstructed from an import on 4 Feb` | *(indistinguishable)* |
| Error | `Couldn't save that note. Your log was recorded.` | `Something went wrong` |
| Restore conflict (`F-26`) | `Restored to Inbox — the original list was purged.` | *(silent relocation)* |
| Skip abuse (`H-47`) | `You've skipped this 18 of the last 30 days. Want to change the schedule?` | `You're not committed enough` |

**Action names stay constant through a flow.** The button that says `Delete` produces a strip that
says `Deleted`. `F-14` counts are real numbers computed at render, never placeholders.

---

## 11. PWA & installability

`NG5` ("no native app in v1") refers to a Swift/Kotlin/React Native binary. It does **not** preclude
a standards-based manifest, service worker and install flow — ordinary web-platform work, fully
consistent with `D-18` (offline-first). This is in scope and specified here.

> **Note.** Android as a first-class target **from day one** goes beyond the PWA and is a separate,
> larger commitment specified in [`platform-parity.md`](./platform-parity.md) — **including an open
> conflict with `NG5` that this document set does not resolve.** The PWA below is the web-platform
> half and ships regardless.

### 11.1 Manifest

```jsonc
{
  "name": "Anneal",
  "short_name": "Anneal",
  "id": "/",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "display_override": ["window-controls-overlay", "standalone"],
  "background_color": "#f3e7e0",
  "theme_color": "#f3e7e0",
  "orientation": "any",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png",
      "purpose": "maskable" },
    { "src": "/icon-mono.svg", "type": "image/svg+xml", "purpose": "monochrome" }
  ],
  "shortcuts": [
    { "name": "Log a habit", "url": "/?quick=habit" },
    { "name": "Add a task",  "url": "/?quick=task" },
    { "name": "Start review","url": "/study/review" }
  ]
}
```

- `orientation: "any"` — **never lock.** A tablet user rotates, and landscape phone is a supported
  layout (§9.3).
- Maskable icon keeps its content inside the central 80 % circle
  ([`design.md`](./design.md) §11.3).
- Shortcut URLs carry **intent only, never identifiers** (`FE-15`).
- Dark theme colour comes from the `themeColor` media pair in `layout.tsx`; the manifest carries the
  light value.
- **The icons are provisional** and will be replaced with the mark
  ([`design.md`](./design.md) §11.3). Nothing in the layout depends on their shape.
- **`share_target` is deliberately omitted in v1** — it would accept arbitrary external content into
  a store the TRD classifies `SENSITIVE` (§10).

### 11.2 Install prompt UX — never nag

- Capture `beforeinstallprompt`, `preventDefault()`, store the event. **Never auto-show.**
- A permanent, quiet row in **Settings → Install Anneal**.
- **One** contextual offer, ever: a dismissible row in the Today header after the user's fifth
  logged day. Dismissing it hides it permanently.
- Never a modal, never an interstitial, never on first visit. This is the `ZF` spirit applied to a
  growth surface.

### 11.3 Installed behaviour

- `viewportFit: "cover"` so `env(safe-area-inset-*)` is non-zero. All fixed chrome respects all
  four (§9.3).
- **Android standalone:** the status bar takes `theme_color`; the dock clears the gesture bar via
  `env(safe-area-inset-bottom)`. Back gesture maps to router back, and the universal back
  affordance (§2.3) means it always has somewhere sensible to go. See §9.4 for the rail guard.
- **Desktop standalone:** `window-controls-overlay` is declared but the layout must not depend on it
  — the top chrome uses `env(titlebar-area-*)` with fallbacks.

### 11.4 Service worker — the security-critical part

- Precache the app shell and static assets, including `/grain-field.svg`. Stale-while-revalidate for
  the shell.
- **Never cache any partner-shared data** (`FE-11`). Partner data is instantly revocable and a local
  copy defeats that. The SW carries an **explicit denylist** for every partner and shared-data
  route, and those requests are always network-only.
- **Purge all caches and IndexedDB on logout and on user switch** (`FE-10`, `FE-16`).
- Never cache an authenticated API response beyond the session.

---

## 12. Empty, loading, error, offline

### 12.1 Empty states

Typographic and explanatory. No illustration. Always name the next action.

```
h2   font-serif text-2xl
p    text-foreground-weak mt-2 max-w-md text-sm leading-relaxed
cta  the primary pill
```

`V-20`: a chart with no results **states which filter excluded everything** — never a blank canvas.

### 12.2 First run

The first-run state is a design decision, not a placeholder. Anneal opens on Today with **no
onboarding tour, no modal, no carousel** — a single house card naming one action:

> **Nothing here yet.**
> Add a habit, a task, or a study subject. You can change anything later.
>
> `[ Add a habit ]`

`ZF-3` in spirit: the product never blocks on setup. A user who adds one habit and leaves has used
Anneal correctly.

### 12.3 Recovery — the state a habit tracker must get right

**This is where a behaviour-change product earns or loses its user**, and it is the state the
reference model had no equivalent for. A user returning after four missed days sees:

- The grid, honestly: four `MISSED` cells — a well and a baseline rule each. Neutral ink, no red,
  no alarm ([`design.md`](./design.md) §5.4).
- **No interstitial. No "welcome back!" No streak-loss animation.** The product does not comment on
  the gap.
- The streak reads what it is. If a freeze applied, the `H-42` banner states it factually.
- One quiet, dismissible offer where the data supports it (`H-47`):
  > `You've skipped this 18 of the last 30 days. Want to change the schedule?`

**The design principle: report, do not react.** An instrument that is patient with you does not
notice you were gone.

### 12.4 Loading

Per [`design.md`](./design.md) §12.1. The rule: content that is already correct stays on screen. No
spinner ever blocks a log action.

### 12.5 Errors

Inline, at the point of failure, in a `--accent-forge`-tinted container with `--accent-ink` text.
Never a modal (`F-11`). Never a toast for something the user can see. `FE-17`: 401, 403 and 404
render **uniformly** — the interface must not reveal whether an object exists.

### 12.6 Offline

A hairline bar under the top chrome, `--accent-celadon`, animating height `0 → 24px`:

> `offline — changes saved locally`

Never a modal, never blocking. Anneal is fully functional offline (`D-18`); this is information, not
an error. On reconnect it retracts and plays `sync.reconnect`.

**Partner data is the exception** and the UI must say so: partner views require the network
(`FE-11`), so on a partner screen while offline the surface shows
`partner data isn't available offline` rather than stale content.
