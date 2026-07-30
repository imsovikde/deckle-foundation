# Design Requirements Document — Experience Layer

> **Provenance.** The chrome composition patterns in this file — a floating
> pill-shaped bottom dock, a shared-`layoutId` active indicator, a
> backdrop-blurred command palette, an anchored calendar panel with a
> month↔year scope toggle, and a radial hold-to-confirm control — are adapted
> from a prior local project by the same author. The information architecture,
> every screen, every control's meaning, the state vocabulary, and the Activity
> Grid's interaction model are Anneal-original throughout.

**Read `design.md` and `motion.md` first.** This file references their tokens and
springs by name and does not restate them.

Precedence, unchanged: **TRD > PRD > this file.** Where a layout idea here
conflicts with a `ZF-`, `IA-`, `F-`, `V-`, `H-`, `P-`, `AR-` or `FE-` rule, the
rule wins.

---

## 1. The three-surface model

Every screen in Anneal is assembled from exactly three persistent pieces plus one
content region. There is no other chrome.

```
┌─────────────────────────────────────────────────┐
│  TOP CHROME    logo · [offline] ······· ⌘K ☾ ♪  │  fixed, z-50
├─────────────────────────────────────────────────┤
│                                                  │
│  CONTENT       scrolls. Owns the whole viewport   │
│                width. Bottom padding reserves     │
│                the dock's height + safe area.     │
│                                                  │
├─────────────────────────────────────────────────┤
│  DOCK       [nav]│[streak][due]│[＋][▶]          │  fixed, z-90
└─────────────────────────────────────────────────┘
   MODALS / SHEETS / POPOVERS                          z-120
```

**Why chrome is fixed rather than scrolling away.** IA-02 requires primary
navigation exposed at every viewport width, never behind more than one
interaction on mobile. Auto-hiding chrome on scroll converts a zero-interaction
affordance into a one-interaction one at exactly the moment the user is deepest
in a list — the moment ZF-7 is most likely to be violated. The dock costs 64px of
a 568px viewport; that is the correct trade.

---

## 2. The dock

The single most-used surface in the product. Composition mirrors the *structure*
adopted from the prior project — a floating, blurred, bordered pill with clusters
separated by hairline dividers — with Anneal's own controls.

### 2.1 Geometry

| Property | Value |
|---|---|
| Position | `fixed`, `inset-x-0`, centred, `pointer-events: none` on the wrapper / `auto` on the pill |
| Bottom offset | `24px` at ≥640px; `calc(env(safe-area-inset-bottom, 0px) + 8px)` below 640px |
| Fill | `--surface-raised` at 78% + `backdrop-filter: blur(20px) saturate(1.4)`; opaque fallback per `design.md` §5.5 |
| Border | 1px `--border` |
| Radius | `--radius-pill` |
| Elevation | `--elev-3` |
| Padding | `6px` |
| Control size | `36px` visual, `44px` hit area |
| z-index | `90` |

### 2.2 Composition

Left to right, with `│` marking a 1px `--border` divider:

```
[ nav cluster ] │ [ streak chip ] [ due count ] │ [ ＋ quick-add ] [ ▶ primary ]
```

| Cluster | Contents | Behaviour |
|---|---|---|
| **Nav** | Today · Habits · Tasks · Study · **More** at <768px; all eight areas at ≥768px | The shared `layoutId="nav-active"` indicator (`motion.md` §3.2). **More** opens a sheet listing Insights, Partners, Trash, Settings — one interaction, satisfying IA-02 |
| **Streak chip** | A heat dot at the current day's level + the streak count in Geist Mono | Opens the Activity Grid modal (§6). The dot is the day's heat, so the dock itself is a one-glyph activity readout |
| **Due count** | `{n} due` in `--fg-faint`, Geist Mono | Hidden below 640px — the primary orb already carries the same number in its `aria-label` and its enabled state |
| **＋ quick-add** | 36px outlined circle | Opens the quick-add sheet (§7.2). This is IA-03: global quick-add from every screen |
| **▶ primary** | 36px `--accent` filled circle | Starts the due review session. Disabled at `opacity: 0.45` with `aria-disabled` and the label "Nothing due" when the queue is empty |

**The sound toggle is not in the dock.** It lives in the top chrome only.
Duplicating it costs 44px of a 320px dock — the width that the fourth nav item
needs.

### 2.3 The 320px width budget — computed, not assumed

| Element | Width |
|---|---|
| Pill padding | 12 |
| 5 nav controls @ 36 + 4×2 gap | 188 |
| Divider + margins | 9 |
| Streak chip | 46 |
| Divider + margins | 9 |
| ＋ and ▶ @ 36 + 4 gap | 76 |
| **Total** | **340** |

**340 > 320 − 16 gutter = 304.** The dock does not fit at 320px in its full
composition, and this must be resolved by specification rather than by whatever
the browser does.

**Resolution — the `compact` dock, below 375px and under the `short` variant:**

| Element | Width |
|---|---|
| Pill padding | 12 |
| 5 nav controls @ 36, gap 0 | 180 |
| Divider | 5 |
| Streak chip, count only, no dot | 32 |
| ＋ and ▶ @ 36, gap 2 | 74 |
| **Total** | **303** ✅ |

**What is lost, and why it is not a feature loss under G7:** the streak heat dot
and the due-count text. Both are *duplicate surfacings* of information present
elsewhere on the same screen — Today's header carries the heat rim and the due
count in full. **No feature, control, or destination is removed at 320px**; two
redundant readouts are. That distinction is the whole of G7's "no feature hidden,
disabled, or degraded," and it is the line every future dock addition must clear.

### 2.4 Dock behaviour

- The dock never hides, never auto-collapses, and never animates on scroll.
- Content reserves `dock height + bottom offset + 16px` of bottom padding, so the
  last row of any list is always reachable above it.
- With the on-screen keyboard open the dock **anchors to the visual viewport**
  (`visualViewport` resize listener), sitting above the keyboard rather than
  behind it. This is what makes "fully usable with an on-screen keyboard open at
  320px" (PRD §16) true rather than aspirational.
- Under `short`, the dock uses the compact composition regardless of width.
- Every dock control has an `aria-label`; the nav cluster is `role="navigation"`
  with `aria-current="page"` on the active item.

---

## 3. Top chrome

| Slot | Contents | Notes |
|---|---|---|
| Left | Wordmark, 28px, links to Today | `aria-label="Anneal — Today"` |
| Left+1 | **Offline indicator** | Present only when offline. A `--caution` dot + "Offline" at ≥375px, dot only below. Reads "Offline — changes are saved locally", because D-18 makes offline the normal state, not an error |
| Right | `⌘K` search · theme · sound | 36px each, 44px hit area, `ghost` variant |

**Search is `⌘K` / `Ctrl+K` and also a visible control.** A keyboard shortcut with
no visible affordance does not exist on a phone (IA-04).

**Theme toggle** cycles system → light → dark → system, showing the resolved
state. It writes the `theme` cookie and updates the root class via CSSOM; the
server reads the cookie on the next render, so there is no flash and no inline
script (`design.md` §8.1, TRD FE-03).

**Sound toggle** is a global mute (F-05). Long-press or right-click opens the
per-category panel; it is also two interactions away via Settings → Sound.

Top chrome is `fixed`, `z-50`, transparent — controls carry their own hover fill.
It scrolls under nothing and hides at no viewport.

---

## 4. Dashboard — Today

**IA-01: Today is the default landing surface on every launch.** It is the only
screen where the ≤3-second-to-first-log target (G0) is measured.

### 4.1 Structure

```
Wednesday 29 July                         ← date, --text-title
[ heat rim summary ]  12 logged · 3 due    ← the day's H-49 score, motion.md §7.2

── Habits ──────────────────── 4 of 6 ──
  ▸ row · row · row · row · row · row

── Tasks ───────────────────── 2 of 5 ──
  ▸ row · row · row · row · row

── Study ──────────────── 18 due · 40m ──
  ▸ [ Start review ]  ← one tap into the session runner
  ▸ subject rows with per-subject due counts

── Freeze applied ──────────────────────  ← H-42, only when one fired
── Milestone ───────────────────────────  ← P-45, only when one landed
── Nudge from @handle ──────────────────  ← P-50, only when one arrived
```

Sections render in a fixed order and **never reorder** — a surface whose layout
changes daily cannot develop muscle memory, and muscle memory is what gets a log
down in three seconds. A module with nothing today collapses to a single line
("Habits — all done") rather than disappearing; a section that vanishes moves
everything below it.

### 4.2 The row — the ZF-1 surface

```
┌──────────────────────────────────────────────┐
│ [◉]  Morning run              7 ▸  [⋯]       │  56px
│  ↑    ↑                        ↑     ↑        │
│  │    name + optional tint     │     row menu │
│  │                             streak, mono   │
│  primary log control, 48×48                   │
└──────────────────────────────────────────────┘
```

| Element | Spec |
|---|---|
| Primary control | 48×48 (`design.md` §5.2). Renders the occurrence-state mark (§4.5 of `design.md`). **One tap completes — no confirmation, no modal, no navigation (ZF-1)** |
| Name | `--text-body`, truncates with an accessible full name; two lines maximum at 320px, then ellipsis |
| Streak | Geist Mono, `--text-readout-md`, `--fg-weak`. Present only when > 0 |
| Row menu `⋯` | 44×44. **Always visible on touch** (`motion.md` §4). Contains skip, partial, quantity, timer, notes, edit, history, delete |
| Row height | 56px, 64px when a second line of metadata is present |
| Whole row | Tapping outside the primary control opens the detail — a distinct target, never overlapping the 48px log control |

**ZF-2 secondary paths, each at most two interactions:** `⋯` → Skip · `⋯` →
Quantity (opens an inline stepper, not a screen) · `⋯` → Start timer · `⋯` → Note.

**ZF-3:** every one of those is optional and addable later. The quantity stepper
commits on change with no Save button; the note field autosaves and has no Save
button.

**ZF-6:** in-progress input — a half-typed note, a running timer, a partially
graded review session — persists continuously to the local store on every change,
not on blur. **F-13:** because nothing is lost, there is nothing to confirm on
exit, and Anneal therefore never registers a `beforeunload` handler. The absence
of that handler is a requirement, not an omission.

### 4.3 Quick Stats

A four-tile row: current streaks · 30-day adherence · review debt · task backlog.
Figures in Geist Mono at `--text-readout-lg`. Each tile is a link into the
matching saved view in Insights (V-10 — the defaults are ordinary saved views).

Adherence carries the **low-confidence marker** (V-31) when the denominator is
under 7 scheduled occurrences: a `--caution` hairline underline plus "few data
points" on tap. Any figure mid-recompute carries the stale treatment
(`design.md` §8.2, H-51).

### 4.4 Empty states

| Condition | Copy |
|---|---|
| Brand-new account | "Nothing here yet. Add a habit, a task, or a subject — start with one." + three primary buttons |
| All done today | "Everything's logged. Nothing due until tomorrow." + the Activity Grid inline |
| Module unused | Collapsed one-liner with an add affordance. **Never a marketing pitch for the module** |

Empty states never use an illustration, never use a mascot (`motion.md` §7.4),
and never guilt. "Everything's logged" is a complete thought and needs no
exclamation mark.

---

## 5. The other seven areas

Specified at the level that determines layout and interaction. Behavioural rules
live in the PRD sections cited.

### 5.1 Habits (PRD §5)

**List:** active habits, grouped by schedule (Today / This week / Other), with an
Archived section collapsed at the end. Each row carries the same primary log
control as Today — the row component is shared, not duplicated.

**Detail:** hero readout (current streak, Geist Mono `--text-readout-xl`) ·
longest streak, total completions, adherence and coverage (H-39 — **both**, side
by side, so the user cannot mislead themselves in either direction) · freeze token
balance (H-40, "2 of 2 this month") · the per-habit Activity Grid (§6) ·
completion-by-weekday and completion-by-hour distributions · log history opening
onto individual, editable entries (principle 4).

At `roomy` the detail is two columns: stats and grid left, log history right. At
320px it is one column with the grid first — the grid is the answer to "how am I
doing", which is why anyone opened the screen.

**The freeze notice (H-42) is non-negotiable and appears here and on Today:**
which date was frozen, how many tokens remain, and a decline control (H-43). Its
copy is flat and factual — *"29 July was frozen. 1 token left this month."* No
apology, no congratulation, no exclamation mark.

**Skip-abuse prompt (H-47)** is a dismissible inline card, `--caution` hairline,
never a modal, never surfaced to a partner, offering to edit the schedule.

### 5.2 Tasks (PRD §6)

**List:** Inbox plus user lists. Filters (priority, due, status, tag) are a
horizontally scrolling chip row that is **non-destructive and persists per area
across sessions** (IA-06). Filter state restores on return (IA-05).

**Row:** checkbox (48px), title, priority mark, due chip, subtask progress
(`3/5`, Geist Mono). Overdue is rendered in `--fg` with a `--caution` due chip —
**never `--danger`** (`design.md` §4.3). An overdue task is a fact, not an alarm.

**Detail:** a bottom sheet below `md`, a right panel at `roomy`. Subtasks are
reorderable by drag with the `Alt+↑/↓` and menu equivalents (`motion.md` §6.1).

**Historical integrity (§6.4):** editing a task never rewrites completed history.
The detail shows an "edited" marker with a link to the correction chain — the
append-only log made visible.

### 5.3 Study (PRD §7)

**Subjects → Topics → Review Items.** Breadcrumbs at ≥768px; a back affordance
plus title below.

**Review Queue → Session Runner in one tap (ZF-1).** The runner is the one
full-bleed surface in the product: chrome recedes to the wordmark and a close
control, the dock hides, and the item occupies the viewport. This is the only
place the dock is permitted to hide, because the runner is a modal task with an
explicit exit and the user is deliberately in it.

**Grading:** four targets, ≥64px tall, thumb-reachable at the bottom on mobile.
`1`–`4` on a keyboard. Each shows its resulting interval before it is pressed, so
the FSRS scheduler is legible rather than magic. `review.rated` sound is off by
default (§8.4 of `motion.md`).

**Session persistence (ZF-6):** a half-finished session survives a crash, a closed
tab and a backgrounded app, and resumes at the exact item.

**Retention (§7.7)** is shown with its **calibration** — predicted versus actual
recall — because a retention number without calibration is the exact "measures
effort, not retention" failure the product exists to fix (PRD §1.2).

### 5.4 Insights (PRD §8)

The chart builder is four stacked controls at 320px and a left rail at `roomy`:
**metric** (searchable, V-01) · **chart type** (V-02, 16 types) · **aggregation +
granularity** (V-05) · **range** (V-04).

| Requirement | Treatment |
|---|---|
| V-03 compatibility | Chart types render in three tiers: `RECOMMENDED` normal, `ALLOWED_WITH_NOTE` with a `--caution` dot and an inline note on selection, `UNSUPPORTED` disabled **with the reason stated in the disabled state** (`design.md` §8.2 — a disabled control always shows why) |
| V-ZF-02 | Changing type, aggregation or range **re-renders in place**; configuration and scroll position are preserved. `motion.md` §3.7 morphs rather than remounting |
| V-11 drill-down | Tapping a point opens the raw event list in a bottom sheet; entries are editable there; closing restores the chart exactly (V-ZF-03, ≤3 interactions) |
| V-20 | An empty result states **which filter excluded everything**, with a one-tap control to remove that filter. Never a blank canvas |
| V-21 | Every chart has a **Table** toggle. At `taller`, chart and table show together with no toggle |
| V-30 | Percentage axes default 0–100; truncation requires explicit action and is labelled |
| V-32 | `SKIPPED` / `FROZEN` / `PAUSED` render in their own marks in every series and grid — never collapsed into "not done" |
| V-33 | Imported data carries a `--caution` hatch overlay and a legend entry |
| V-34 | Trendlines state their method inline and are never extrapolated by default |
| V-ZF-05 | Coarsened granularity shows a persistent chip: "Showing weekly — the range is too large for daily." Never silent |
| V-ZF-07 | Every chart is legible and interactive at 320px. Legends move below the canvas; the series list collapses behind a toggle below `tall` |

**Saved Views and Dashboards** are reorderable tiles. The shipped defaults are
ordinary editable saved views (V-10). **V-19:** a view referencing a deleted
entity fails gracefully with an explanation and offers to repair or delete —
rendered inline in the tile, never as a dialog.

### 5.5 Partners (PRD §9)

**Four sub-surfaces:** Search · Requests · Active partners → Partner Dashboard ·
Sharing Manager.

**P-22 is the hardest constraint in this area and it is a component-architecture
requirement, not a styling one: the partner dashboard is the same components as
the owner's, with a different data source.** Any partner-specific component is a
defect, because it guarantees drift and P-22 forbids a "partner-lite" screen.

| Requirement | Treatment |
|---|---|
| P-23 attribution | A persistent header band: partner avatar, handle, "viewing @handle's shared data". `--frost-subtle` fill — the only non-`FROZEN` use of frost, chosen because it is the one hue that cannot be confused with the viewer's own accent |
| P-25 / P-27 / P-28 | Metrics and dimensions the grant excludes **do not appear**. No greyed entries, no counts, no "N hidden". A partner must never learn that other entities exist |
| P-26 clamped range | The range control's bounds are the grant's bounds. The message reads "Shared from 1 March onward" — never "data exists before this date" |
| P-32 no export | The export control is **absent**, not disabled. A disabled export control advertises that the data is exportable |
| P-33 honest consent | The grant flow states plainly that a partner can still screenshot or transcribe. Body text, not fine print |
| P-34 one screen | The Sharing Manager answers "what can each partner see?" item by item, tier by tier, range by range, in plain language, on one screen |
| P-35 stop everything | "Stop sharing with everyone" is one action from Settings. It is a Tier 1 hold-to-confirm (§7.3) — destructive to access, fully reversible as to data |
| P-48 | Head-to-head comparison is **off by default** and requires both partners to opt in. The control is absent until both have |
| P-52 | Side-by-side grids at `roomy`; stacked below. Both use §6's component |

**FE-11 is a hard interaction constraint:** partner data is never persisted
offline. When offline, the Partner area shows "Partner data needs a connection —
it is never stored on this device," which is a true and reassuring statement
rather than an error.

### 5.6 Trash (PRD §11.2–11.3)

Grouped by deletion event (`deletionBatchId`), newest first — because F-23
restores *exactly* the records sharing a batch id, so the batch is the unit the
user must be able to see and reason about. Each group shows what was deleted,
when, how many records, and days remaining of the 30 (F-18).

Restore is one tap per group. **F-26:** where restoring would create a conflict,
Anneal restores into a valid parent and says what it did, inline on the restored
row — it never fails and never refuses. **F-19** individual purge and Empty Trash
are Tier 2 (§7.4).

Trash is searchable (F-18) and uses `content-visibility: auto`
(`motion.md` §11.4).

### 5.7 Settings

Flat panels, one interaction from the dock's More sheet: Account & Username ·
Time · **Sound & Feedback** · **Accessibility** · Notifications · Import/Export ·
Data Management.

| Panel | Notes |
|---|---|
| Sound & Feedback | Global mute + six category toggles (F-05) + an independent haptic toggle (F-08), **hidden entirely where `navigator.vibrate` is absent** (`motion.md` §8.5) |
| Accessibility | Reduce motion (respects and can override the OS) · **High-contrast grid** (`design.md` §4.4) · Always show data tables (V-21) · Larger touch targets · Reduce sound intensity |
| Time | Home timezone, day boundary, week start. States plainly that `attributedDay` is frozen at write and is not recomputed when you travel (§13.1) |
| Import/Export | Export is prominent and unrestricted — **NG7: never behind a paywall**. Both paths are step-up authenticated (§12.2, TRD §7.6). `REPLACE`-mode import is Tier 2 |
| Data Management | Rebuild derived data (V-26) with a progress readout. Delete account, Tier 2 |

---

## 6. The Activity Grid

PRD **V-15**: a calendar grid where each cell is one logical day and intensity is
the H-49 activity score, available combined, per module, and per individual
habit/subject, **as an ordinary saved view — not a special case**.

This is the product's signature surface (`design.md` §1.3), and it appears in
four places from one component: inline on Today, on every entity detail, as a
modal from the dock's streak chip, and as a chart type in Insights.

### 6.1 Layout

| Viewport / variant | Form |
|---|---|
| 320px | **12 weeks**, cells 10px, gap 2px. Vertical months, horizontal weekdays |
| 375px | 16 weeks, cells 11px |
| 640px | 26 weeks, cells 12px |
| `tall` (≥860px height) | **53 weeks** — the full year |
| `taller` | 53 weeks + the per-month mini-summary strip |
| `short` | Forced to 12 weeks regardless of width |
| Year scope | 12 month blocks, 7-column each, cells 6px — adopted from the month↔year scope toggle pattern |

Scope toggle (`This month` ↔ `Whole year`) is a segmented control matching the
dock silhouette: pill container, `--accent-subtle` active fill, shared
`layoutId`, `SPRING_INDICATOR`.

View switching (V-15: combined / per-module / per-habit) is a second segmented
control: `All · Habits · Tasks · Study`, with a `⋯` opening a per-entity picker.
Same component as the scope toggle, same spring, stacked below it at 320px and
inline beside it at ≥640px.

### 6.2 Cell encoding

Fill is the heat step (`design.md` §4.4) resolved from `data-heat="0..5"` — **a
data attribute, not an inline style** (`design.md` §8.1). This is the CSP
requirement and it is also what makes a 365-cell grid cheap.

### 6.3 The mandatory second channel

`design.md` §4.4 measures the L0→L1 and L1→L2 separations at 1.35–1.40:1 and
requires a second, non-colour encoding. **This is that channel, and it is not
optional.**

Each cell renders its heat step as an **inset fill height** as well as a colour:
the coloured area occupies 20/40/60/80/100% of the cell from the bottom for
L1–L5, against the `--grid-empty` remainder. A user who cannot separate the
shades reads the ramp as a bar chart, which is unambiguous at any acuity.

**Occurrence-state marks override the heat fill entirely** when a per-entity grid
is shown, using the seven marks in `design.md` §4.5. This is what satisfies V-32
in the grid specifically: `SKIPPED` is a level bar, `FROZEN` is a frost asterisk,
`MISSED` is a dashed outline, and none of the three can be mistaken for another
at 10px.

Under **High-contrast grid** the ramp collapses to three steps with distinct
pattern fills (solid / 45° hatch / cross-hatch), raising every adjacent separation
above 2.5:1.

### 6.4 Cell preview — the deliberate enhancement

**This goes beyond the pattern it is adapted from.** The source calendar shows
intensity and nothing else; Anneal makes every cell inspectable without opening
it. The justification is ZF-7 arithmetic: opening a day costs one interaction and
loses the grid; a preview costs zero (hover), one (long-press) or one (arrow key)
and keeps it.

**Interaction triad** — full timings in `motion.md` §6.4:

| Input | Trigger | Cancel |
|---|---|---|
| Mouse | Enter cell → 120ms intent delay → popover | Leave → 80ms grace |
| Touch | **Long-press 350ms** → popover + `tick` haptic | Release, or 10px movement (scroll wins) |
| Keyboard | Roving `tabindex`, arrow keys → popover follows focus, no delay | Blur or `Escape` |

**The popover is anchored, never modal** — no scrim, no focus trap, no scroll
lock. That is the entire point: it is cheaper than opening the day.

**Contents:**

```
┌────────────────────────────────┐
│ Wed 12 March          score 34 │  ← date + H-49 score, mono
├────────────────────────────────┤
│ Habits    4 of 5      ▓▓▓▓░ 18 │  ← per-module contribution
│ Tasks     3           ▓▓░░░ 11 │
│ Study     22 reviews  ▓░░░░  5 │
├────────────────────────────────┤
│ ❄ 1 frozen  ⊟ 1 skipped        │  ← V-32 state chips, when present
│ ◇ includes imported history     │  ← V-33, when present
├────────────────────────────────┤
│ Open this day →                 │
└────────────────────────────────┘
```

| Rule | Source |
|---|---|
| Per-module contributions shown, and they sum to the score | H-49 — "the formula is transparent and inspectable by the user" |
| `FROZEN` and `SKIPPED` are named as chips, never folded into the number | V-32 |
| Imported days are marked | V-33 |
| Fewer than 7 scheduled occurrences in the window → low-confidence marker | V-31 |
| A day with no data reads "Nothing logged" — **never "0"** | V-27: conflating "no data" with "logged zero" is the most misleading defect in this category |
| Popover width capped at `min(280px, 100vw − 32px)`; flips above/below the cell to stay on screen | 320px |

**Accessibility.** The grid is `role="grid"` with `role="row"`/`role="gridcell"`.
Each cell's `aria-label` is the complete sentence — *"12 March, activity score 34:
4 of 5 habits, 3 tasks, 22 reviews. 1 day frozen."* — so a screen-reader user gets
the popover's full content without the popover. The grid is a single tab stop;
arrows move within it; `Home`/`End` jump to week bounds; `PageUp`/`PageDown` move
by month.

### 6.5 Legend

Always present, always beneath the grid: `Less ░▒▓█ More`, plus a chip for every
state present in the range. **The legend is never hover-only and never
collapsed** — it is the key to the only surface where colour carries a value.

---

## 7. The modal system — everything that replaces a native dialog

**F-11 / TRD FE-18:** `window.alert`, `window.confirm` and `window.prompt` are
prohibited everywhere, including error handling and edge-case fallbacks, enforced
by lint and CI. **F-12:** every confirmation, warning, error, input prompt and
transient notification is an in-app component controlled by application state —
keyboard-accessible, focus-trapped where modal, dismissible.

This section is the complete replacement set. **If a situation is not covered
here, it is a specification gap and must be added — not solved with a browser
dialog.**

### 7.1 Command palette (⌘K)

| Property | Value |
|---|---|
| Trigger | `⌘K` / `Ctrl+K`, or the top-chrome control |
| Anchor | Top-anchored, `12vh` from top, `max-width: 512px`, full width minus gutter below that |
| Motion | `SPRING_MODAL`, `y −12→0`, `scale 0.98→1` (`motion.md` §3.5) |
| Scrim | `--bg` at 60% + `blur(8px)`, opaque fallback |
| Contents | Global search across entity names, notes and tags (IA-04), plus commands: add habit/task/subject, go to any area, toggle theme, open Activity Grid |
| Keyboard | `↑`/`↓` navigate, `⏎` select, `Esc` close. `esc` hint rendered as a `kbd` chip |
| State | The panel only exists while open, so the query resets each launch |
| Empty | "Nothing matches *query*" — states the query back |
| Search scope | **Per-user only.** Free text is never indexed across users (TRD §11.2) |

### 7.2 Quick-add sheet (IA-03)

Bottom sheet on mobile, centre modal at `roomy`. Opens from the dock's `＋` on
every screen without leaving context.

Three tabs — Habit · Task · Study — with the type inferred from the current area
and overridable. **One required field: the name.** Everything else (schedule,
list, priority, due date, subject, tint, icon) is optional and addable later
(ZF-3). `⏎` commits and keeps the sheet open for a second entry; `⌘⏎` commits and
closes.

The draft persists if the sheet is dismissed mid-entry and is restored on reopen
(ZF-6).

### 7.3 Tier 1 — hold-to-confirm (reversible destruction)

**Applies to:** deleting a habit, task, list, subject, topic, review item,
session, or any single log entry. **Never to** completing, skipping, editing,
archiving, un-completing or reordering — those are reversible and ZF-5 forbids
confirming them.

The control is the 700ms radial hold specified in `motion.md` §6.2, with the
keyboard and reduced-motion arm/confirm path.

**F-14 — the consequence is stated concretely before the hold, never generically:**

> Delete "Morning run"
> **412 log entries** will be removed with it.
> Your current 34-day streak ends.
> **@sam can currently see this habit** and will lose access.
> Your other habits and their history are unaffected.
> Restorable from Trash for 30 days.

Four required elements, all four present above: the record count, the exact streak
impact, whether a partner currently sees it, and **what will not be removed**.

**F-15:** the destructive control is never the initial focus target. Focus lands
on Cancel.

Afterwards: the undo toast (`motion.md` §3.6), 10 seconds, non-blocking, restoring
the exact prior state with no further confirmation (F-17).

### 7.4 Tier 2 — typed confirmation + step-up auth (irreversible)

**Applies to:** permanent purge from Trash, account deletion, `REPLACE`-mode
import. Three things only.

Modal, focus-trapped, `SPRING_PANEL`. Requires the user to **type an exact string**
— the entity name, their username, or a stated phrase — and then to complete
step-up authentication (TRD §7.6). The commit control is disabled until the typed
value matches exactly; the disabled state states why (`design.md` §8.2).

Copy states plainly that this cannot be undone and that Trash will not hold it.
**No undo toast follows a Tier 2 action** — offering undo for something
irreversible would be a lie.

### 7.5 Transient notifications

| Type | Form | Duration | Blocking |
|---|---|---|---|
| Undo toast | Above the dock; `--accent` progress hairline | **10s** wall-clock (F-17) | Never |
| Success confirmation | **None.** The optimistic state change *is* the confirmation (`motion.md` §3.4) | — | — |
| Inline error | Text at the point of failure, `--danger`, with a retry control | Until resolved | Never |
| Freeze notice (H-42) | Inline card on Today and Habit detail | Until dismissed | Never |
| Milestone (P-45) | Inline card in the Today stream | Until dismissed or the day boundary | Never |
| Offline | Top-chrome indicator | While offline | Never |
| Recompute in flight (H-51) | `--caution` hairline on the figure + chip | While running | Never |

**There is no global toast for success.** A toast confirming something the user
just watched happen is noise, and F-04's 300ms debounce exists precisely because
a burst of eight completions must not produce eight of anything.

### 7.6 OS permission prompts (F-16)

Every OS-level request — notifications, audio autoplay, file picker, install — is
preceded by an in-app explanation stating what will be asked, why, and what
happens if the user declines. **The native prompt is never the user's first
context.** Declining is always a supported end state, never a blocked one.

### 7.7 Error rendering (FE-17)

**401, 403 and 404 render identically**: the same layout, the same copy, the same
controls. The interface must not reveal whether an object exists. Copy is
*"This isn't available"* plus a route home — never *"You don't have permission"*,
which would confirm existence.

---

## 8. Responsive behaviour, breakpoint by breakpoint

### 320px — the reference implementation

| Element | Behaviour |
|---|---|
| Gutter | 16px |
| Grid | Single column throughout |
| Dock | **Compact composition** (§2.3), 303px measured |
| Activity Grid | 12 weeks, 10px cells |
| Detail views | Full-screen bottom sheets |
| Row actions | **Visible, not hover-revealed** |
| Chart legends | Below the canvas; series list behind a toggle |
| Insights builder | Four stacked controls |
| Grading targets | Full-width, ≥64px tall, bottom-anchored |
| Keyboard open | Dock anchors to `visualViewport`; sheets cap at 90dvh with internal scroll |
| Verified | Zero horizontal overflow (D-7); every hit area ≥44px (D-6); full feature parity (G7) |

### 375px

Dock returns to full composition (heat dot restored). Activity Grid to 16 weeks.
Quick Stats from 2×2 to a 4-across row.

### 768px (`md`) — the first structural change

Dock exposes **all eight areas inline**; the More sheet disappears. Screen gutter
24px. Breadcrumbs appear in Study. Detail views become side panels rather than
full sheets, **where `roomy` also holds** (both dimensions — a 768×500 landscape
phone keeps sheets). Two-column Habit detail. `--text-title` steps to 24px;
`--text-readout-xl` to 60px.

### 1024px (`lg`)

Insights gains a persistent left rail for the builder; the chart canvas takes the
remainder. Partner comparison grids go side by side (P-52). Today gains a second
column at `roomy`: modules left, Activity Grid and Quick Stats right.

### 1440px (`xl`)

**Widening stops.** Content columns cap at 720px for reading and 1200px for chart
canvases; additional width becomes a third column or margin. Today: three columns
(Habits · Tasks · Study) with the grid spanning above. Dock stays centred at its
intrinsic width — it never stretches.

### 1920px (`2xl`) and 2560px (`3xl`)

No new layout. The grid is at its 53-week maximum; Insights may show two charts
side by side on a dashboard. **Type does not scale up.** A 15px row at 2560px is
correct; the user sits no closer to a large monitor than a small one, and
scaling type with viewport is the desktop-first habit PRD principle 7 rejects.

Maximum content width across the app is 1680px, centred. Beyond that the margins
grow — a 2560px-wide table row is unreadable, and G7 asks for *functional and
visually complete*, not *edge to edge*.

### Height, orthogonally

`short` · `tall` · `taller` · `roomy` per `design.md` §7.2. **`short` is checked
in the same automated suite as 320px width**, because the landscape-phone and
keyboard-open cases are where vertical layouts actually break.

---

## 9. PWA and installability

### 9.1 Scope, against NG5

PRD **NG5** — "no native mobile app in this phase" — refers to a Swift/Kotlin or
React Native binary. It does not preclude a standards-based web app manifest,
service worker and install flow, which are ordinary web-platform work for
`apps/web`, fully consistent with **D-18** (offline-first: fully functional after
initial load, all reads and writes against a local store) and deployable
unchanged to both Vercel and Cloudflare Workers.

**This is in scope from day one.** Anneal is a daily-use tracker; on Android an
installed PWA is the difference between a home-screen icon and a browser tab, and
that difference is measured directly by G0's three-second target.

### 9.2 Manifest

```jsonc
{
  "id": "/",
  "name": "Anneal",
  "short_name": "Anneal",
  "start_url": "/",              // IA-01 — Today is the landing surface
  "scope": "/",
  "display": "standalone",
  "display_override": ["standalone", "minimal-ui"],
  "orientation": "any",          // never locked — landscape is the `short` case
  "background_color": "#F4F4F5",
  "theme_color": "#F4F4F5",      // overridden per scheme by <meta name="theme-color">
  "categories": ["productivity", "education", "lifestyle"],
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icon-maskable-512.png", "sizes": "512x512",
      "type": "image/png", "purpose": "maskable" }
  ],
  "shortcuts": [
    { "name": "Start review",  "url": "/study/review" },
    { "name": "Add a task",    "url": "/tasks?add=1" },
    { "name": "Activity Grid", "url": "/?grid=1" }
  ]
}
```

`theme_color` is additionally emitted per colour scheme (`#F4F4F5` light,
`#0E0E10` dark) so the installed title bar matches the resolved theme.

**`start_url` and every shortcut carry no identifier and no content** —
TRD FE-15 prohibits identifiers in URLs, and a manifest URL is persisted by the OS
and appears in launcher metadata.

### 9.3 Service worker

| Cache | Policy |
|---|---|
| App shell, JS, CSS, fonts, icons | Precache, cache-first, versioned by build id |
| Navigation requests | Network-first with an app-shell fallback |
| **Any `apps/api` response** | **Never cached.** |
| **Any partner-scoped response** | **Never cached, never stored** — TRD FE-11: a local copy defeats instant revocation |

The last two are enforced by an explicit **deny-list checked before any cache
write**, not by an allow-list of things to cache. Deny-by-default (TRD §3.3 rule 5)
applies to the cache exactly as it applies to routes.

The user's own data lives in IndexedDB, scoped per user, encrypted at the
application layer, and **destroyed on logout and on user switch** (FE-10) — which
means logout also unregisters and purges the service-worker caches (FE-16:
client-only logout is prohibited).

### 9.4 Install prompt — never nag, never block

| Rule | Behaviour |
|---|---|
| Capture | `beforeinstallprompt` is captured and `preventDefault()`ed. The browser's own banner never fires |
| Where it lives | A permanent, quiet entry in **Settings → Account**: "Install Anneal" |
| Proactive surfacing | **At most one** inline, dismissible card, in the Today stream, after the user's **third separate day** of use |
| Once dismissed | Never shown again. No second chance, no "remind me later", no A/B re-prompt |
| Blocking | Never. It is a card in a list, not an interstitial |
| Preceded by | An in-app explanation before the native prompt (F-16) |
| After install | `appinstalled` hides the entry permanently |

Three separate days, not three sessions, and never again once dismissed. **P-58
prohibits engagement-bait; an install nag is engagement bait.** A user who wants
the app on their home screen will find one line in Settings.

### 9.5 Installed behaviour

| Platform | Behaviour |
|---|---|
| Android (standalone) | No browser chrome. Top chrome sits below the status bar via `env(safe-area-inset-top)`. Dock respects `env(safe-area-inset-bottom)`. Title bar takes the resolved `theme-color` |
| Desktop (Chrome/Edge) | Own window, no tab strip. The 1680px max width applies; the dock stays centred |
| iOS | Add to Home Screen only — no `beforeinstallprompt`. Settings shows the Share → Add to Home Screen instruction instead of a button, because a button that does nothing is worse than a sentence that works |
| All | `viewport-fit=cover`; every fixed surface uses safe-area insets. **No orientation lock** |

### 9.6 What the PWA deliberately does not do

No push notifications in v1 — PRD §11 specifies reminders as being about the
action, never the loss (P-60), and getting that wrong via a push channel is
harder to undo than not shipping it. No background sync (NG2 defers cloud sync).
No share target, no file handlers, no protocol handlers — each is an entry point
into an authenticated app and each needs a TRD threat model before it exists.

---

## 10. Accessibility acceptance criteria

Every item is testable and belongs in the same automated suite as the 320px
parity check (G7).

| # | Criterion |
|---|---|
| A-1 | Every text token meets its stated ratio in both themes (`design.md` §4.2, D-2) |
| A-2 | Every interactive element has a ≥44×44 hit area at 320px (D-6) |
| A-3 | No hover-only affordance anywhere — every hover behaviour has a touch and keyboard path (`motion.md` §4) |
| A-4 | Colour is never the sole carrier of meaning: seven occurrence states are distinguishable by shape, the heat ramp by fill height, every chart by its table view (V-21) |
| A-5 | The whole product is operable by keyboard alone, including reorder, grid traversal, hold-to-confirm, and every modal |
| A-6 | `:focus-visible` is never suppressed; the ring clears 3:1 against both adjacent surfaces in both themes |
| A-7 | Every modal traps focus, closes on `Escape`, and restores focus to its trigger (F-12) |
| A-8 | The destructive control is never the initial focus target (F-15) |
| A-9 | `prefers-reduced-motion` follows `motion.md` §9 in full, and no information is lost under it |
| A-10 | Every grid cell's `aria-label` is a complete sentence carrying the popover's full content (§6.4) |
| A-11 | Live regions announce state changes: `polite` for completions and counters, `assertive` for errors only |
| A-12 | Every icon-only control has an `aria-label`; every decorative icon is `aria-hidden` |
| A-13 | Heading order is sequential on every route, with no skipped levels |
| A-14 | The product is fully usable at 200% browser zoom at 1280px without horizontal scroll |
| A-15 | Every form control has a programmatically associated label; error text is linked via `aria-describedby` |
| A-16 | 401/403/404 render identically (FE-17, §7.7) |

---

## 11. Open questions for the product owner

1. **The primary orb's action when nothing is due.** It is currently disabled.
   The alternative — falling back to "log the next unlogged habit" — would make
   the highest-value target on the screen never dead, but it makes the button's
   meaning conditional, and a primary control whose action changes is a control
   users stop trusting. Worth testing; specified as disabled until it is.
2. **Whether the dock's More sheet should be ordered by use.** IA-05/IA-06
   support persistence, but a nav list that reorders itself destroys the muscle
   memory that §4.1 protects elsewhere. Currently fixed order.
3. **Partner comparison grid at 320px.** P-52 asks for side-by-side or overlaid.
   Side-by-side is impossible at 320px; the spec stacks them. If overlay is
   genuinely more useful, it needs its own encoding — two heat ramps in one cell
   is not legible, and this would be the fourth channel competing in that cell.
4. **Push notifications.** Deliberately deferred (§9.6). If reminders prove
   necessary for G1's adherence target, the copy rules in P-59/P-60 must be
   specified before the channel exists, not after.
