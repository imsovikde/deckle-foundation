# Anneal — Design Requirements Document: UI / UX

> **Provenance.** Every chrome element, container width, card treatment, modal behaviour, and
> control silhouette here is transplanted from a prior local project by the same author, so
> Anneal looks and feels like a continuation of it. What is Anneal's own: the eight-area
> information architecture, the occurrence-state vocabulary, the chart builder, the partner
> mirror, and the Activity Grid peek. That project's content, copy, domain, and branding never
> appear.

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

**The single most important layout consequence:** the primary action for any row lives *on the
row*, at the leading or trailing edge, sized ≥ 44 px, and never behind a menu.

---

## 2. Global layout

### 2.1 The shell — exact

```html
<body class="min-h-dvh antialiased">
  <AccentAura />                                   <!-- fixed, z −1, every screen -->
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
| Aura | `-1` |
| Content | auto |
| Dock | `90` |
| Top chrome | `50` |
| Overlays (scrim + panel) | `120` |

`pt-14` clears the chrome, `pb-28` clears the dock. **Both are mandatory on every scrollable
surface.** Omitting `pb-28` leaves the last row permanently under the dock — a defect class,
not a polish issue.

### 2.2 Container widths

| Surface | Container |
|---|---|
| Today, Habits, Tasks, Study, Partners, Trash | `max-w-5xl px-6` |
| Any detail view, Settings | `max-w-3xl px-6` |
| Review session runner | `max-w-2xl px-6` |
| Insights canvas | `max-w-7xl px-6` |

### 2.3 The universal screen header

Every non-root screen opens with the same back affordance, carried exactly:

```html
<a class="group text-foreground-faint hover:text-foreground inline-flex items-center gap-1.5
          text-sm transition-colors">
  <ChevronLeft size={14} class="transition-transform group-hover:-translate-x-0.5" />
  <span class="truncate">Habits</span>
</a>
<h1 class="font-serif text-3xl tracking-tight xl:text-4xl 2xl:text-5xl">Morning run</h1>
```

`IA-05`: returning restores scroll position, filter state, and expansion state. The back
affordance is a real link, so browser back, gesture back, and Android hardware back all behave
identically.

### 2.4 The house card

```html
<div class="border-border bg-surface rounded-2xl border p-4">…</div>
```

Used for stat tiles, chart cards, settings rows, composers, and modals. Reach for it before
inventing anything. Section labels above it:

```html
<h2 class="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">Section</h2>
```

---

## 3. The dock

The floating pill at the bottom is the product's signature control and its `ZF-7` guarantee.

### 3.1 Anatomy — exact chrome

```html
<div class="dock-bottom pointer-events-none fixed inset-x-0 z-[90] flex justify-center px-4">
  <div class="border-border/50 bg-surface/70 pointer-events-auto relative flex items-center
              gap-1 rounded-full border p-1.5 text-xs shadow-lg shadow-black/[0.06]
              backdrop-blur-xl">
    <CompanionGlyph />                             <!-- absolute, above the pill -->
    …
  </div>
</div>
```

Offset: `bottom: 1.5rem`; below 640 px, `calc(env(safe-area-inset-bottom) + 0.25rem)`.
The companion glyph (`motion.md` §7.2) sits in
`absolute inset-x-0 bottom-[calc(100%+4px)] h-[36px] overflow-hidden`.

### 3.2 Composition

Left → right:

| # | Element | Size | Behaviour |
|---|---|---|---|
| 1 | **Streak / activity indicator** | `px-2 py-1` | `size-1.5` `--accent-orange` dot + `tabular-nums` streak. Tap → Activity Grid. Long-press → today's score peek |
| 2 | divider | `w-px h-5 bg-border mx-1` | |
| 3 | **Primary nav rail** | `size-8` each | Today · Habits · Tasks · Study · Insights · Partners · Trash. Active gets `bg-surface text-foreground shadow-sm` + the `layoutId="nav-dot"` accent dot |
| 4 | divider | | |
| 5 | **Sound toggle** | `size-8` | `F-05` global mute |
| 6 | **Quick-add** | `size-9` | `border-border rounded-full border`. `IA-03` — creates a habit log, task, or study session from anywhere |
| 7 | **Primary action orb** | `size-9` | `.accent-fill rounded-full shadow-sm ring-1 ring-white/25 ring-inset`, `.action-orb` with `.play-ping`. Disabled at `opacity-40` when nothing is pending |

Every `size-8` / `size-9` control carries `.tap-expand` for a 44 px hit area
(`design.md` §7.4).

### 3.3 The primary action orb

Its target is computed, and this is the heart of `ZF-1`:

| Condition | Orb action | Label |
|---|---|---|
| Study reviews due | Enter the review runner | `Review 12` |
| No reviews, habits pending | Focus Today's first pending habit and open its log control | `Log` |
| No reviews, no habits, tasks pending | Focus Today's first pending task | `Log` |
| Nothing pending | Disabled, `opacity-40` | `Nothing due` |

`whileHover={{ scale: 1.08 }}`, `whileTap={{ scale: 0.94 }}`, `spring.press`. Hovering plays
the `play-jelly` glyph squash and the `play-ping` ring expansion (`design-tokens.md` §1).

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
- **Settings** lives in the top chrome (§4), also one tap. All eight areas: one tap, every
  width.

At ≥ 1024 px nav buttons gain visible text labels alongside their icons.

### 3.5 Dock rules

- The dock is **identical on every screen.** It never changes composition per area — that is
  what makes `ZF-7` legible.
- It is never covered by a sheet; a sheet stops at `bottom: calc(dock height + gap)`, except
  the full-height command palette which suppresses the dock's blur while open.
- The undo strip (`F-17`) appears **above** the dock, never over it.
- On Android standalone the dock sits above the gesture bar via `env(safe-area-inset-bottom)`.

---

## 4. Top chrome

```html
<div class="fixed top-4 left-4 z-50">           <!-- wordmark → Today -->
<div class="fixed top-4 right-4 z-50 flex items-center gap-2">
  <!-- search · theme · account -->
</div>
```

Chip class, carried exactly:

```
flex size-9 items-center justify-center rounded-full border backdrop-blur transition-colors
border-transparent bg-transparent text-foreground-faint
hover:border-border hover:bg-surface/80 hover:text-foreground
```

| Control | Behaviour |
|---|---|
| **Wordmark** | `active:scale-95`. Tap → Today |
| **Search** | Opens the command palette. `⌘K` / `Ctrl+K`. `aria-label="Search (⌘K)"` |
| **Theme** | Sun / moon toggle. `<html class="dark">` is the source of truth |
| **Account** | Avatar chip → Settings. Carries a dot when a partner request is pending |

On scroll past 8 px the chrome gains a `.chrome-blur` bar with a hairline bottom border, faded
in over 280 ms.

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
│  ▓▓▓▒▒░░▓▓▓▓░▓                  ← 14-day strip (tall: only)
│                                             │
│  HABITS                    3/5  ← section label, 0.18em uppercase
│  ┌─────────────────────────────────────────┐│
│  │ ✱  Morning run          🔥 23    [ ○ ]  ││ ← one tap = done
│  │ ✱  Meditate 15m       ▓▓▓░ 9/15  [ ○ ]  ││
│  │ ✱  No doomscrolling     auto     [ ✓ ]  ││ ← AVOIDANCE, pre-resolved
│  └─────────────────────────────────────────┘│
│                                             │
│  TASKS                     1/3              │
│  ┌─────────────────────────────────────────┐│
│  │ ▸  Submit the form   !!  today   [ ○ ]  ││
│  └─────────────────────────────────────────┘│
│                                             │
│  STUDY                    12 due            │
│  ┌─────────────────────────────────────────┐│
│  │ Organic chemistry · 12 due    [Review]  ││ ← .beam-accent, the one per screen
│  └─────────────────────────────────────────┘│
│                                             │
│         ╭──────────────────────────────╮    │
│         │ ●23 │ ⌂ ✱ ▸ ◈ ▤ ⚇ ⌫ │ ♪ ⊕ ▶ │    │   dock
│         ╰──────────────────────────────╯    │
└─────────────────────────────────────────────┘
```

**Row anatomy** — the same for habits and tasks:

| Slot | Content | Width |
|---|---|---|
| Leading | Entity icon (doodle or emoji), 18 px | fixed |
| Body | Name (`text-sm`), optional inline progress rail for quantitative/checklist | `flex-1 min-w-0 truncate` |
| Trailing meta | Streak chip / due chip / interval chip, `tabular-nums`, `text-xs` | shrink-0 |
| **Action** | 44 px hit area, 24 px visual control | shrink-0 |

**Interactions:**

| Gesture | Result |
|---|---|
| Tap the action | `ZF-1` — completes. Glyph draws, strip steps, sound fires, row de-emphasises. **Row stays in place** |
| Tap the action again | Un-completes. Never confirmed (`ZF-5`) |
| Tap the row body | Opens the detail view |
| **Hold** the action (350 ms) | Opens the secondary sheet: skip · partial · quantity · start timer · add note · pick a different day (`ZF-2`, two interactions total) |
| Keyboard | `Space`/`Enter` completes; `Shift+Enter` opens the secondary sheet |

**Quantitative habits** show an inline segmented rail — tap a segment to log that amount
directly, still one tap (`ZF-1`). **Checklist habits** expand in place to their sub-items;
expansion state persists (`IA-05`).

**Avoidance habits** (`AVOIDANCE`) render pre-resolved with a muted `✓` and a small `auto`
chip, plus a single `Log a slip` control. Success is the default state; only failure requires
action. Nothing to tap on a good day.

**Freeze notice** (`H-42`) appears as a `--accent-lilac`-tinted banner at the top of Today on
the first session after an auto-freeze:

> Tuesday was frozen for *Morning run*. 1 token left this month. **Undo** · **Why?**

Plain, non-guilt-framed, dismissible, never a modal.

### 5.2 Habits

Index at `max-w-5xl`. Each habit is a card carrying its entity swatch and texture
(`design.md` §4), `.grain` overlay, name, streak, adherence, and a 14-day strip.

Sections: **Active** → **Paused** → **Archived** (collapsed). Archiving is not deletion —
no confirmation, no undo window, instantly reversible (`F-28`).

**Habit detail** (`max-w-3xl`): stat tiles (streak · longest · adherence · coverage), the
per-habit Activity Grid, completion-by-weekday and completion-by-hour charts, the freeze-token
balance, and the **log history** — every individual entry, independently editable and
deletable at any age (PRD principle 3), each one showing its state glyph.

### 5.3 Tasks

Lists / Inbox at `max-w-5xl`. Rows carry priority (`!` / `!!` / `!!!` in `--accent-ink`), due
chip, subtask progress, and tags.

Filters are non-destructive chips in a horizontal rail and persist per area across sessions
(`IA-06`). Saved filters appear as pinned chips. Completed tasks move to a collapsed
**Completed** group at the bottom of their list — still visible, still un-completable in one
tap.

### 5.4 Study

Subjects → Topics → Review Items, all at `max-w-3xl` below the index.

**Review Queue** enters the session runner in one tap. **Session runner** at `max-w-2xl`:

```
progress rail   bg-border h-[3px] w-full overflow-hidden rounded-full
                fill: .accent-fill, width animated with spring.settle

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

Four grades, each showing its predicted next interval *before* the tap (`Again 10m` ·
`Hard 2d` · `Good 5d` · `Easy 12d`) — the user sees the consequence, which is what makes a
one-tap rating honest. Keyboard `1`–`4`, `Space` reveals.

`ZF-6`: a half-finished session persists through refresh, crash, or a closed tab. Returning
resumes at the exact item.

### 5.5 Insights

Full spec in [`data-visualization.md`](./data-visualization.md). Layout only:

- `max-w-7xl px-6`.
- Below `fit`: builder in a bottom sheet, canvas full-width.
- At `fit` and above: two panes — builder rail `w-72` left, canvas right.
- `tall` shows two stacked charts, `taller` three.
- Saved views are a grid of house cards; each is one tap to open (`V-ZF-01`).

### 5.6 Trash

Grouped by deletion event (`deletionBatchId`), showing what was deleted, when, and days
remaining of the 30 (`F-18`). Searchable. Each group restores as a batch in one tap
(`F-23` — restoring a group never resurrects entries deleted separately earlier).

Permanent purge of a single item uses hold-to-confirm (`motion.md` §6.5). **Empty Trash** is
Tier 2 — typed confirmation plus step-up authentication (`F-11`, TRD §7.6).

### 5.7 Settings

`max-w-3xl`, house-card rows:

Account & Username · Time (home timezone, day boundary, **week start**) · Sound & Feedback
(global mute + six category toggles + haptics toggle, `F-05`/`F-08`) · Notifications ·
Import / Export · Sharing ("Stop sharing with everyone", one action, `P-35`) · Data Management
· Install (§11) · Delete account (Tier 2).

Export and import are prominent, never gated (`NG7`), and both trigger step-up authentication
(TRD §7.6). The export button is the primary pill:

```
bg-foreground text-background inline-flex items-center gap-2 rounded-full px-4 py-2.5
text-sm font-medium transition-transform duration-200
hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]
```

---

## 6. The Activity Grid

`V-15`. The strongest single element in the product and the one that goes furthest beyond the
source.

### 6.1 Structure

A cell is one logical day. Intensity is the activity score (`H-49`), normalised across the
visible range and bucketed. Three scopes, three views.

**Views:**

| View | Geometry |
|---|---|
| **Month** | 7 columns, Monday-first by default (configurable, `design-tokens.md` §7). Cell is the full streak glyph at `size 22` |
| **Year** | 12 month blocks, each a 7-column mini-grid of `aspect-square rounded-[2px]` cells with `gap-[2px]`. 2-up at 320 px, 4-up at `md`, 6-up at `xl`, 12-up at `3xl` |
| **Rolling 53 weeks** | 53 × 7 strip. Cell `clamp(6px, …, 14px)`. **Scrolls inside its own container**, anchored to today. The page never scrolls horizontally |

**Year-view intensity**, carried exactly from the source:

```ts
intensity = n === 0 ? 0 : Math.min(1, 0.25 + (n / maxCount) * 0.75);
backgroundColor = n === 0
  ? "var(--border)"
  : `color-mix(in srgb, var(--accent-orange) ${intensity * 100}%, transparent)`;
outline = iso === today ? "1px solid var(--foreground-weak)" : undefined;
```

Blank cells render `····` at `text-foreground-faint/40 text-xs`.

### 6.2 State overlays

Every cell carries the shape overlay from [`design.md`](./design.md) §5 in addition to its
intensity fill. `V-32` and `H-45` require `SKIPPED`, `FROZEN`, and `PAUSED` to be distinct from
`MISSED` here specifically, and the greyscale audit (`design.md` §15.3) is the test.

### 6.3 Scope control

A segmented pill matching the dock silhouette:

```html
<div class="border-border bg-surface-raised inline-flex items-center gap-0.5 rounded-full
            border p-1">
  <!-- Combined · Habits · Tasks · Study -->
  <!-- active: bg-surface shadow-sm + layoutId="grid-scope" -->
</div>
```

Selecting a module reveals a second row: a searchable entity chip for per-habit / per-subject
scope (`V-15`). At 320 px both rows use `.rail`.

### 6.4 View toggle

`Month ▾` text button at ≥ 480 px becomes a three-way segmented control; below that it cycles.
Transitions between views **crossfade** — they never morph (`motion.md` §5.6).

### 6.5 The peek — the deliberate enhancement

This is the piece that goes beyond the source. **A day's breakdown, one interaction cheaper
than opening it.**

| Input | Trigger | Dismiss |
|---|---|---|
| **Pointer** (`hover-hover` only) | `pointerenter` + **120 ms dwell** — prevents flicker when sweeping | `pointerleave` + 80 ms grace |
| **Touch** (`coarse`) | **Press-and-hold 350 ms**, 10 ms haptic at threshold | `pointerup` or an outside tap |
| **Keyboard** | Focus + 120 ms | Blur or `Escape` |

**A short tap is *not* the peek — it is the `V-11` drill-down** to that day's raw event list.
The primary action stays one tap; the peek is an addition, never a toll.

**Popover content:**

```
┌──────────────────────────────────┐
│ Tuesday 29 July            0.72  │  ← date + score, tabular-nums
│ ────────────────────────────────  │
│ H ████████░░  4 of 5 habits      │  ← module bar + mono initial
│ T ██████░░░░  3 of 5 tasks       │     (not colour alone)
│ S ███░░░░░░░  18 reviews         │
│ ────────────────────────────────  │
│ ❄ Frozen — 1 token used          │  ← state chip, only when present
│ ↻ Reconstructed from import      │  ← V-33, only when present
│ ⚠ 3 scheduled — low confidence   │  ← V-31, only when < 7
│ ────────────────────────────────  │
│ ↵ open day                       │  ← kbd hint / "tap to open" on touch
└──────────────────────────────────┘
```

Chrome: `max-w-[232px]`, never wider than `viewport − 16px`,
`border-border bg-surface rounded-2xl border p-3 shadow-xl`. Enters with `spring.panel`,
`transform-origin` at the anchoring cell's edge so it grows *from* the cell. Flips below the
cell within 96 px of the viewport top. `pointer-events: none` on pointer (so re-entry cannot
loop); interactive on touch and keyboard.

**Implementation:** one reused popover node, repositioned — never 365 mounted popovers.

### 6.6 Keyboard

The grid is a single composite: `role="grid"`, cells `role="gridcell"`, roving `tabindex`.
Arrows move by day, `Home`/`End` to week bounds, `PageUp`/`PageDown` by month, `Enter` drills
down. `aria-label` on each cell reads the date, score, and state in words — which is also the
`V-21` text equivalent.

### 6.7 Where it appears

| Location | View | Scope |
|---|---|---|
| Today | 14-day strip (`tall:` only) | Combined |
| Dashboard | Month, expandable to Year | Combined, switchable |
| Habit / subject detail | Month | That entity |
| Insights | Any, as a saved view | Any |
| Partner dashboard | Any permitted | Clamped to grant (`P-26`) |
| Dock | Tap the streak indicator → the grid modal | Combined |

---

## 7. Partners — the mirrored dashboard

`P-22` is unambiguous: a partner views shared data in **the same dashboard layout, the same
chart builder, and the same drill-down interface** the owner uses. Never a reduced
"partner-lite" screen.

### 7.1 What this means for design

**The partner dashboard is the same components with a different data source.** Same house
cards, same stat tiles, same Activity Grid, same chart builder, same peek, same drill-down.
Build it by passing an `ownerId` and a permission-filtered metric registry into the *existing*
dashboard — never by writing a second dashboard.

### 7.2 Attribution — `P-23`

Shared data must never be confused with the viewer's own. Colour alone cannot carry this.

- A **2 px left rule** in `--accent-lilac` on every partner-owned surface.
- A persistent `@handle` chip in the surface header, `tabular-nums`, `--foreground-weak`.
- Every partner-owned chart series renders with a `4 2` dash pattern; the viewer's own series
  are always solid. Holds in greyscale, in print, and for a colourblind viewer.
- Applied **per row**, because `P-30` requires the field mask to be per-row where tiers differ.

### 7.3 What the interface must never reveal

| Rule | Design consequence |
|---|---|
| `P-25` | The metric selector shows **only** permitted metrics. Non-permitted metrics do not appear greyed out — they do not appear |
| `P-26` | Date ranges clamp silently to the grant window. The UI says "this view is limited to the last 90 days", never shows where the boundary would have revealed data |
| `P-27` | Group-by dimensions compute from permitted rows only. A partner must never learn other entities exist |
| `P-28` | **No "N items hidden" indicators, ever.** No gaps in enumerations, no hidden-item counts |
| `P-29` | Strictly read-only. Every log control is absent — not disabled. There is no "log it for them" affordance at any tier |
| `P-32` | No export, no chart-image download, no CSV on partner data. The export control is absent on a partner view |

### 7.4 The sharing manager — `P-34`

**"What can each partner see?" is answerable on one screen**, in plain language, item by item,
tier by tier, range by range. Layout: one house card per partner, each listing every grant as a
plain sentence:

> **@priya** sees *Morning run* — full history, including notes — since 1 Jan 2026.

with an inline hold-to-confirm revoke on each. **"Stop sharing with everyone"** is one action
from Settings without navigating the grant tree (`P-35`).

### 7.5 Consent honesty — `P-33`

The sharing flow states plainly that a partner can still screenshot or transcribe what they
see. Overstating revocation would miscalibrate consent. This is body copy in the grant sheet,
not a footnote.

### 7.6 Partner requests

Incoming requests appear as a dot on the account chip and a card at the top of Partners.
Accepting a partnership **shares zero data** until an explicit grant (`P-` principle, TRD §15) —
the accept screen says so in one line, and lands the user directly on the grant builder.

---

## 8. The overlay system

`F-11`: **no native browser dialogs, anywhere, for any purpose** — `alert`, `confirm`, `prompt`
are prohibited including in error handling and edge-case fallbacks, enforced by lint and CI.
`F-12`: every confirmation, warning, error, input prompt, and transient notification is an
in-app component controlled by application state.

Six surfaces cover every case.

### 8.1 Command palette

`⌘K` / `Ctrl+K` / the search chip. `IA-04` — global search across entity names, notes, and
tags, all three modules, one input, one interaction.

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

**Below `md` it is a full-height sheet, not a centred panel** — because the on-screen keyboard
takes half the viewport, and a centred panel at 320 px with a keyboard open is unusable.

The panel only mounts while open, so its query state resets on every launch. Results are
grouped by module with a mono kind label. `Escape` closes; arrows navigate; `Enter` opens.

### 8.2 Bottom sheet

The default overlay on mobile: quick-add, the secondary log sheet, filters, entity pickers,
grant builder.

- `rounded-t-2xl`, `bg-surface`, `shadow-2xl`.
- 44 px grab band containing a `36 × 4` handle.
- Drag-to-dismiss at offset > 96 px or velocity > 500 (`motion.md` §6.2).
- Also closes via a button, the scrim, and `Escape` (`2.5.7`).
- At `fit` and above it becomes a **centred dialog** — width alone is the wrong test, since a
  900 × 500 window still wants a sheet.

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
rail        absolute inset-x-0 bottom-0 h-[2px] bg-accent-orange
            animated width 100% → 0 over 10s linear
```

- **Never blocks the next interaction** — `pointer-events: none` on the container, `auto` on
  the button.
- The countdown rail pauses on hover, on focus, and on `document.hidden`.
- Stacks to a maximum of 3; older ones collapse to a `+n` chip.
- A **bulk operation produces one strip for the whole batch** (`F-20`), never one per record.
- **The rail survives reduced motion** — it carries information, not feeling
  (`motion.md` §9.2).

### 8.6 Confirmations

**Tier 1 — reversible destruction.** One in-app dialog stating the concrete consequence
(`F-14`), plus the undo strip afterwards:

> **Delete *Morning run*?**
> Removes 148 log entries. Your 23-day streak ends. @priya currently sees this habit and will
> lose access. Everything stays in Trash for 30 days.
>
> `[ Cancel ]`  `[ Delete ]`

- Real counts, real streak impact, real partner impact, and what will *not* be removed.
- **The destructive control is never the default focus target** (`F-15`). Focus lands on
  Cancel.
- The destructive button is `bg-danger/10 text-danger`, a **tinted surface with coloured text**
  — never a solid red fill, which would read as the primary action.

**Tier 2 — irreversible.** Permanent purge, account deletion, `REPLACE`-mode import. Typed
confirmation (the exact entity name or username, shown in mono) **plus** step-up authentication
(TRD §7.6). The confirm control stays disabled until the typed value matches exactly.

**Hold-to-confirm** sits between the two for single-item destruction where a dialog would be
disproportionate (`motion.md` §6.5).

### 8.7 What replaces the native "unsaved changes" dialog

`F-13`: nothing. The browser's `beforeunload` dialog cannot be replaced, so Anneal never needs
it — **all in-progress input persists continuously** (`ZF-6`): form drafts, running timers,
partially completed sessions, unsaved notes. There is nothing to confirm on exit because
nothing is lost. This is a design requirement on every input surface, not an optimisation.

### 8.8 OS permission prompts — `F-16`

Any native permission request (notifications, file picker) is preceded by an in-app explanation
sheet, so the OS prompt is never the user's first context. The explanation states what will be
asked, why, and what happens if they decline.

---

## 9. Responsive behaviour

**Mobile is the reference implementation.** Designed at 320 px, expanded upward. No feature is
hidden, disabled, or degraded at any width (PRD `G7`, §16).

| Width | Layout |
|---|---|
| **320** | Single column. `px-6`. Dock nav rail scrolls; all seven areas one tap. Sheets are full-width. Palette is a full-height sheet. Grid month view: cells fill 7 columns. Grid rolling view scrolls inside its container. Stat tiles `grid-cols-2`. Charts full-width, height 140–180 px |
| **375** | Same, more comfortable. Reference device for review |
| **480** (`xs`) | Dock rail stops scrolling. Grid view toggle becomes a segmented control |
| **640** (`sm`) | Stat tiles `grid-cols-4`. Grade row `grid-cols-4`. Dock shows the due count inline. Dock offset returns to `1.5rem` |
| **768** (`md` / `fit`) | Sheets become centred dialogs. Two-column sections. Insights splits into builder + canvas. Grid year view 4-up |
| **1024** (`lg`) | Dock nav gains visible labels. Habit detail shows charts two-up |
| **1280** (`xl`) | Screen titles step to `text-4xl`. Grid year view 6-up |
| **1536** (`2xl`) | `pt-16`. Titles `text-5xl`. Content caps at `max-w-5xl` / `max-w-7xl` |
| **1920** (`3xl`) | Grid year view 12-up, single row |
| **2560+** | Content stays capped and centred. The aura scales with `vmax` and still reads |

**Height-driven** (`design.md` §13.2):

| Variant | Effect |
|---|---|
| `short` (≤ 667 px) | **Landscape phone, or portrait with the keyboard open.** Chart height floors at 140 px, grid legend collapses to a single ramp, section gaps drop one step, the 14-day strip hides. This is what makes the "usable at 320 px with an on-screen keyboard" requirement pass |
| `tall` (≥ 1000 px) | Today shows the inline 14-day strip; Insights shows two stacked charts |
| `taller` (≥ 1250 px) | Insights shows three; the grid sits beside Quick Stats rather than under it |

**Non-negotiables at every width:**

- `document.documentElement.scrollWidth <= window.innerWidth`. Wide content (the rolling grid
  strip, the scope rail, wide tables, the dock nav) scrolls **inside its own container**.
- Every control operable by touch, mouse, and keyboard.
- Every chart legible and interactive at 320 px (`V-ZF-07`).
- No hover-only affordance. Enforced by the `hover-hover` variant.

---

## 10. Copy patterns

Sentence case. Warm and plain, never chirpy. Short. No exclamation marks.

| Situation | Write | Never write |
|---|---|---|
| Nothing due | `Nothing due` | `All caught up! 🎉` |
| A missed day | `No entry for Tuesday` | `You missed Tuesday!` |
| A skip | `Skipped — rest day` | `Skipped (excused)` |
| A freeze | `Tuesday was frozen. 1 token left this month.` | `We saved your streak!` |
| Empty habits | `No habits yet. Add one to start.` | `Your journey begins here` |
| Empty chart (`V-20`) | `No results — the "priority: high" filter excluded every row.` | *(a blank canvas)* |
| Low confidence (`V-31`) | `3 scheduled days — too few to read as a percentage.` | *(a volatile 33%)* |
| Truncated axis (`V-30`) | `Axis starts at 40%` | *(silent truncation)* |
| Coarsened data (`V-ZF-05`) | `Showing weekly totals — the range is too wide for daily.` | *(silent aggregation)* |
| Imported data (`V-33`) | `Reconstructed from an import on 4 Feb` | *(indistinguishable)* |
| Error | `Couldn't save that note. Your log was recorded.` | `Something went wrong` |
| Restore conflict (`F-26`) | `Restored to Inbox — the original list was purged.` | *(silent relocation)* |
| Skip abuse (`H-47`) | `You've skipped this 18 of the last 30 days. Want to change the schedule?` | `You're not committed enough` |

**Action names stay constant through a flow.** The button that says `Delete` produces a strip
that says `Deleted`. `F-14` counts are real numbers computed at render, never placeholders.

---

## 11. PWA & installability

`NG5` ("no native app in v1") refers to a Swift/Kotlin/React Native binary. It does **not**
preclude a standards-based manifest, service worker, and install flow — ordinary web-platform
work, fully consistent with `D-18` (offline-first). This is in scope and specified here.

> **Note.** The user has also asked that Android be a first-class target **from day one**,
> which goes beyond the PWA. That is a separate, larger commitment specified in
> [`platform-parity.md`](./platform-parity.md). The PWA below is the web-platform half and
> ships regardless.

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
  "background_color": "#f7f6f2",
  "theme_color": "#f7f6f2",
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

- `orientation: "any"` — **never lock.** A tablet user rotates.
- Maskable icon keeps its content inside the 40 % safe zone.
- Shortcut URLs carry **intent only, never identifiers** (`FE-15`).
- Dark theme colour comes from the `themeColor` media pair in `layout.tsx`
  (`design-tokens.md` §2); the manifest carries the light value.
- **`share_target` is deliberately omitted in v1** — it would accept arbitrary external content
  into a store the TRD classifies `SENSITIVE` (§10).

### 11.2 Install prompt UX — never nag

- Capture `beforeinstallprompt`, `preventDefault()`, store the event. **Never auto-show.**
- A permanent, quiet row in **Settings → Install Anneal**.
- **One** contextual offer, ever: a dismissible row in the Today header after the user's fifth
  logged day. Dismissing it hides it permanently.
- Never a modal, never an interstitial, never on first visit. This is the `ZF` spirit applied
  to a growth surface.

### 11.3 Installed behaviour

- `viewportFit: "cover"` so `env(safe-area-inset-*)` is non-zero. All fixed chrome respects it.
- **Android standalone:** the status bar takes `theme_color`; the dock clears the gesture bar
  via `env(safe-area-inset-bottom)`. Back gesture maps to router back, and the universal back
  affordance (§2.3) means it always has somewhere sensible to go.
- **Desktop standalone:** `window-controls-overlay` is declared but the layout must not depend
  on it — the top chrome uses `env(titlebar-area-*)` with fallbacks.

### 11.4 Service worker — the security-critical part

- Precache the app shell and static assets. Stale-while-revalidate for the shell.
- **Never cache any partner-shared data** (`FE-11`). Partner data is instantly revocable and a
  local copy defeats that. The SW carries an **explicit denylist** for every partner and
  shared-data route, and those requests are always network-only.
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

`V-20`: a chart with no results **states which filter excluded everything** — never a blank
canvas.

### 12.2 Loading

Per [`design.md`](./design.md) §12.1. The rule: content that is already correct stays on
screen. No spinner ever blocks a log action.

### 12.3 Errors

Inline, at the point of failure, in an `--danger`-tinted container. Never a modal (`F-11`).
Never a toast for something the user can see. `FE-17`: 401, 403, and 404 render **uniformly** —
the interface must not reveal whether an object exists.

### 12.4 Offline

A hairline bar under the top chrome, `--accent-lilac`, animating height `0 → 24px`:

> `offline — changes saved locally`

Never a modal, never blocking. Anneal is fully functional offline (`D-18`); this is
information, not an error. On reconnect it retracts and plays `sync.reconnect`.

**Partner data is the exception** and the UI must say so: partner views require the network
(`FE-11`), so on a partner screen while offline the surface shows
`partner data isn't available offline` rather than stale content.
