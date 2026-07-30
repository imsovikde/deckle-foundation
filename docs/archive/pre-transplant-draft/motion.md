# Design Requirements Document — Motion, Sound & Haptics

> **Provenance.** The spring constants, easing curves, gesture patterns and
> procedural-audio architecture in this file are adapted from a prior local
> project by the same author. The tuned physics values are reused verbatim as a
> deliberate baseline — they are the product of real tuning against a shipped
> build and there is no reason to re-derive them. The event catalogue, the
> acoustic grammar, the haptic mapping and every product mechanic they attach to
> are Anneal-original throughout.

Read `design.md` first. This file is the physics applied to those tokens;
`UI-UX.md` assembles both into screens.

**The governing constraint for everything below is PRD §1.3.** Motion in Anneal
exists to make state changes legible and to make the interface feel like it has
mass. It never delays an interaction, never gates the next one, and never plays
where the user did not act. Where a motion idea conflicts with ZF-1, the motion
loses.

---

## 1. House library and the two-rule policy

| Decision | Value |
|---|---|
| Library | **`motion`** (`motion/react`) — same choice as the prior project, and the reason its constants transfer unchanged |
| Physics model | **Spring by default. Duration + easing only where a spring is wrong.** |
| Reduced motion | Branch on `useReducedMotion()` to `{ duration: 0 }` + `initial={false}`. See §9. |

**Rule 1 — springs for anything that moves, durations for anything that
fades or fills.** Position, scale, rotation and layout are spring-driven, because
those are the properties where the eye reads mass. Opacity, colour, blur and
progress fills are duration-driven, because a spring on opacity produces a
visible overshoot past 1 that reads as a flicker.

**Rule 2 — `visualDuration` + `bounce`, not `stiffness` + `damping`, for anything
a designer will tune.** `visualDuration` is the time to first arrival at target,
which is the number a designer can actually reason about; `bounce` is 0–1
overshoot. `stiffness`/`damping` is retained only for the small, snappy,
high-frequency controls in §2.2, where it was already tuned and where the
mass-normalised form is the more natural expression.

**GSAP is not the house library.** It is permitted for exactly one case: a
scroll-linked, timeline-sequenced reveal in Insights, if one is ever specified.
Nothing in this document requires it, and adding it for anything a spring can do
is a defect.

---

## 2. Spring constant tables

### 2.1 Named springs — the primary vocabulary

Adopted verbatim from the prior project's tuned set. Every entrance and layout
transition in Anneal uses one of these five; adding a sixth requires a reason
written into this table.

| Token | Definition | Feel | Applied to |
|---|---|---|---|
| `SPRING_ENTER` | `{ type: "spring", visualDuration: 0.5, bounce: 0.3 }` | Arrives with a visible settle | First-paint entrance of a list, sheet or grid |
| `SPRING_SETTLE` | `{ type: "spring", visualDuration: 0.4, bounce: 0.15 }` | Confident, barely overshoots | The default for everything not otherwise specified |
| `SPRING_MODAL` | `{ type: "spring", visualDuration: 0.25, bounce: 0.15 }` | Immediate, no bounce read | Command palette, popovers, top-anchored panels |
| `SPRING_PANEL` | `{ type: "spring", visualDuration: 0.28, bounce: 0.18 }` | Fractionally softer | Centre-anchored modals — Activity Grid, confirmations |
| `SPRING_EXIT` | `{ type: "spring", visualDuration: 0.35, bounce: 0.1 }` | Leaves without ringing | Every dismissal |

### 2.2 Stiffness/damping springs — small, fast controls

Also adopted verbatim. These are for elements small enough that overshoot is felt
as snap rather than seen as bounce.

| Token | Definition | Applied to |
|---|---|---|
| `SPRING_TAP` | `{ type: "spring", stiffness: 520, damping: 20 }` | Dock buttons, the primary orb, `whileTap` on any control |
| `SPRING_CONTROL` | `{ type: "spring", stiffness: 320, damping: 22 }` | Segmented controls, toggles, chips, swatches |
| `SPRING_GLYPH` | `{ type: "spring", stiffness: 300, damping: 26 }` | State-mark transitions, count roll-ups, small SVG parts |
| `SPRING_INDICATOR` | `{ type: "spring", stiffness: 420, damping: 32 }` | The shared-`layoutId` active indicator — critically damped so it never oscillates under the label |
| `SPRING_TRAVEL` | `{ type: "spring", stiffness: 190, damping: 22 }` | Longer positional travel where the journey should be readable |
| `SPRING_RETURN` | `{ type: "spring", stiffness: 300, damping: 30 }` | Return-to-origin after a cancelled gesture |
| `DRAG_BOUNCE` | `{ bounceStiffness: 300, bounceDamping: 24 }` | `dragTransition` on any constrained drag |

### 2.3 Durations and easings — the non-spring set

| Token | Value | Applied to |
|---|---|---|
| `DUR_INSTANT` | `100ms` | Colour and border transitions on hover/press |
| `DUR_FADE` | `150ms` | Opacity in |
| `DUR_FADE_OUT` | `120ms` | Opacity out — always shorter than in; a slow fade-out reads as lag |
| `DUR_CROSS` | `200ms` | Cross-fades, scrim in/out |
| `DUR_FILL` | `300ms` | Progress bars, ring fills that are not user-timed |
| `EASE_OUT` | `cubic-bezier(0.16, 1, 0.3, 1)` | Anything decelerating into place that is not a spring |
| `EASE_IN_OUT` | `cubic-bezier(0.65, 0, 0.35, 1)` | Keyframed sequences with a defined `times` array |
| `EASE_LINEAR` | `linear` | **User-timed fills only** — the hold-to-confirm ring (§6.2). Never eased: an eased progress ring lies about elapsed time. |

### 2.4 Stagger

| Context | Per-item delay | Cap |
|---|---|---|
| List rows (Today, Habits, Tasks) | `0.02s × i` | 8 items, then 0 |
| Grid cells (Activity Grid) | `0.004s × i` | 120 cells, then 0 |
| Dock cluster on first mount | `0.03s × i` | no cap (≤10 items) |
| Chart series | `0.06s × i` | 6 series, then 0 |

The 0.004s grid figure is adopted directly and is deliberately tiny: across 365
cells it produces a 1.46s sweep that reads as the grid *developing* rather than
as 365 separate animations. **The caps exist because stagger past ~200ms of total
delay stops reading as choreography and starts reading as slowness.** Beyond the
cap the remaining items appear with the section, not individually.

---

## 3. Choreography by component class

### 3.1 Route and view transitions

**None.** Anneal does not animate between top-level areas.

This is a deliberate refusal. IA-07 and ZF-7 require every area to be within
three interactions of every other, and the navigation is flat by design (PRD §4).
A user moving Today → Habits → Insights → Today several times per session must not
pay a transition each time. Content appears; the shared active indicator in the
dock slides (§3.2); scroll position, filter state and expansion state are restored
per IA-05. **Restoring the previous scroll position instantly is worth more than
any transition**, and the two are in direct tension because a transition on a
restored scroll position produces a visible jump.

### 3.2 The shared active indicator

The dock's active-area indicator is a single element with a shared `layoutId`
that slides between nav items — the pattern adopted from the prior project's
top-nav dot, applied to Anneal's eight-area navigation.

```
layoutId: "nav-active"
transition: SPRING_INDICATOR   // 420 / 32 — critically damped, no oscillation
```

The indicator is a 3px `--accent` dot beneath the active icon at <768px and a
`--accent-subtle` pill behind the active icon at ≥768px, with the same
`layoutId`. **Under reduced motion the shared layout animation is disabled
entirely** (`layout={false}`) and the indicator jumps — a sliding indicator is
precisely the kind of large-area translation that triggers vestibular symptoms.

### 3.3 Lists and rows

| Event | Motion |
|---|---|
| Section mounts | `opacity 0→1` over `DUR_FADE`, `y +8→0` on `SPRING_ENTER`, staggered per §2.4 |
| Row added (quick-add) | `height 0→auto` + `opacity 0→1` on `SPRING_SETTLE`; the row is inserted at its sorted position, never appended and re-sorted |
| Row completed (ZF-1) | **The row does not move.** See §3.4. |
| Row removed | `opacity→0` over `DUR_FADE_OUT`, then `height→0` on `SPRING_EXIT`. Sequenced, not simultaneous — collapsing height under a still-visible row reads as a glitch |
| Reorder | `layout` on `SPRING_SETTLE` |

### 3.4 The completion transition — the most important animation in the product

This is the ZF-1 path. It fires more than every other transition in Anneal
combined, and it has a hard budget: **the state mark must be visibly changed
within 100ms of `pointerdown`, and the whole sequence must be over in 400ms.**

```
t=0     pointerdown   → press spring (§5.1) + haptic (§8.5)
t=0     optimistic    → data-state flips to "completed"; no await, no spinner
t=0     mark fill     → scale 0.6→1 on SPRING_GLYPH (300/26), opacity over DUR_FADE
t=+40ms rim           → 1.5px --accent rim pulses opacity 0→0.5→0 over 260ms
t=+60ms row tint      → background to --accent-subtle over DUR_INSTANT, then back
                        to --surface over 240ms — a warmth that passes through
t=+80ms counters      → streak / adherence / due-count roll on SPRING_GLYPH
t=write-ack sound     → semantic sound fires AFTER the local write resolves (F-02)
```

Four constraints this encodes:

- **The row never moves, resorts, or disappears on completion.** ZF-1 permits
  exactly one interaction; if the row jumps, a user completing a second item taps
  the wrong one. Completed items settle into their final position on the next
  natural render — a navigation, a pull-to-refresh, or the day boundary.
- **The optimistic render does not wait for the write** — but the *sound* does
  (F-02: "sound plays after the data write succeeds, never before").
- **The rim pulse is the visual counterpart required by F-09.** Sound is never
  the sole channel; a muted user gets the identical rim.
- **Total ≤400ms** so a user clearing eight items in a burst is never animating
  behind their own taps.

Un-completion (`TASK_UNCOMPLETED`) runs the same sequence in reverse with the
mark scaling `1→0.6→0` and no rim pulse — a reversal is not an achievement.

### 3.5 Modals, sheets, popovers

| Surface | Enter | Exit | Spring |
|---|---|---|---|
| Command palette (⌘K) | `opacity 0→1`, `y −12→0`, `scale 0.98→1` | `y 0→−8`, `scale→0.98` | `SPRING_MODAL` |
| Centre modal (Activity Grid, confirmation) | `opacity 0→1`, `y +10→0`, `scale 0.97→1` | `y→+6`, `scale→0.98` | `SPRING_PANEL` |
| Bottom sheet (quick-add, mobile detail) | `y 100%→0` | `y 0→100%` | `SPRING_SETTLE`, or gesture-driven per §6.3 |
| Popover (grid cell preview, row menu) | `opacity 0→1`, `scale 0.96→1` from the anchor edge | `opacity→0`, `scale→0.98` | `SPRING_MODAL` |
| Scrim | `opacity 0→1` over `DUR_CROSS` | `opacity→0` over `DUR_CROSS` | duration |

**Direction encodes origin.** Top-anchored surfaces enter downward from above;
centre modals rise slightly; sheets rise from the edge they are attached to;
popovers scale from the anchor. A surface that enters from a direction unrelated
to where it came from costs the user a moment of re-orientation on every open.

**The exit is always faster than the entrance** and never bounces. `SPRING_EXIT`
has `bounce: 0.1` for exactly this reason: a dismissal that rings has not
finished when the user has already moved on.

**Filter-blur on entrance is permitted only on the icon/emoji picker class of
surface** (`blur(4px)→0` over `SPRING_MODAL` with `visualDuration: 0.2`). It is
expensive to composite and is not used on any surface that renders the user's
data.

> **Web adapter — RN equivalent needed later.** `backdrop-filter` on the scrim
> and `filter: blur()` on entrance are web-only. RN: a platform blur view for the
> scrim, and no entrance blur (drop to opacity + scale). See §10.

### 3.6 Toasts

The undo toast (F-17) is the highest-stakes transient in the product — it is the
only thing standing between a user and losing data for 30 days.

| Property | Value |
|---|---|
| Enter | `y +16→0`, `opacity 0→1`, `SPRING_SETTLE` |
| Position | Above the dock on mobile, bottom-right ≥768px; never over the dock |
| Duration | **10 seconds** (F-17), with a `--accent` progress hairline draining linearly |
| Pause | On hover, on focus within, and on any touch. The drain resumes on leave |
| Exit | `opacity→0` over `DUR_FADE_OUT`, `y→+8` on `SPRING_EXIT` |
| Stacking | Max 3; a 4th collapses the oldest two into "2 more" |
| **Blocking** | **Never.** `pointer-events` only on the toast itself; the surface beneath stays fully interactive (F-17, ZF-1) |

The 10-second timer is **wall-clock, not animation-frame driven.** A backgrounded
tab freezes rAF, and a toast that silently extends to five minutes because the
user switched tabs is a correctness bug in an undo affordance.

### 3.7 Charts

| Event | Motion |
|---|---|
| First render | Line/area paths draw left→right over 600ms `EASE_OUT`; bars grow from baseline on `SPRING_SETTLE` staggered per §2.4 |
| Re-render on config change (V-ZF-02) | `layout`-morph the existing series on `SPRING_SETTLE`. **No exit-then-enter** — the chart must visibly transform, so the user can see what their change did |
| Series toggled | `opacity` over `DUR_CROSS`; the axis re-scales on `SPRING_SETTLE` |
| Range change | Axis ticks cross-fade; data morphs |
| Drill-down (V-11) | The selected point scales to 1.4 on `SPRING_GLYPH` and stays scaled while the raw-event list is open, so the user never loses their place |

**Performance gate.** Above 400 rendered elements, entrance animation is
disabled outright and the chart appears with a single `DUR_FADE`. V-ZF-04 gives a
five-year daily chart two seconds on mid-range mobile, and V-ZF-06 permits 5,000
points per series; animating that is not a trade-off, it is a failure. The
threshold is a constant in the chart component, not a judgement call at each call
site.

---

## 4. Hover, and its touch equivalent

**PRD §16 and G7 prohibit hover-only affordances outright.** Every hover
behaviour below is paired with the touch and keyboard path that delivers the same
capability, and the pairing is the specification — the hover half alone is
incomplete.

| Hover behaviour | Values | Touch equivalent | Keyboard equivalent |
|---|---|---|---|
| Card lift | `y: −4`, `scale: 1.02`, elev `1→2`, `SPRING_SETTLE` | None needed — decorative only | Same on `:focus-visible` |
| Row action reveal | Actions fade in over `DUR_INSTANT` | **Actions are always visible on touch**, not revealed | Always visible on focus-within |
| Grid cell preview | Popover after 120ms intent delay | **Long-press 350ms** → same popover | Arrow-key focus → same popover |
| Chart point tooltip | Follows pointer | Tap → pinned tooltip with an explicit close | Arrow-key traversal → same tooltip |
| Dock button scale | `scale: 1.08`, `SPRING_TAP` | `whileTap: 0.94` | `:focus-visible` ring |

**Row actions are the one that gets silently broken.** Revealing edit/delete on
hover is the single most common way a desktop-designed list becomes unusable on a
phone. In Anneal row actions are present at all times on touch, and the layout is
designed at 320px *with them visible* — which is why row heights in `UI-UX.md`
budget for them rather than assuming the space is free.

### 4.1 Pointer tilt — evaluated and rejected

The prior project's `useTilt` hook (pointer-driven 3-D tilt, ±7° idle / ±3°
selected, `SPRING_GLYPH` on both axes, `transformPerspective: 900`, rAF-throttled,
`pointerType === "mouse"` only) is a well-built piece of engineering and is
**deliberately not adopted.**

Reasons, in order:

1. It is inherently mouse-only. The guard `pointerType !== "mouse"` is correct
   and unavoidable, which makes it a permanently desktop-only flourish — exactly
   the asymmetry PRD principle 7 rejects.
2. It requires `transform-style: preserve-3d` and a perspective ancestor, which
   creates a containing block that breaks `position: fixed` descendants and makes
   `IntersectionObserver` unreliable inside the subtree (§11.4).
3. It implies the object metaphor `design.md` §2 rejects.

The rAF-throttled pointer-tracking technique **is** retained, and reused for the
Activity Grid's pointer-position tracking in §6.4 — the mechanism was worth
keeping even where the effect was not.

---

## 5. Press, and the feeling of travel

### 5.1 The press spring

Every interactive element responds to `pointerdown` before anything else happens.

| Element class | `whileTap` | Spring |
|---|---|---|
| Dock buttons, icon controls | `scale: 0.94` | `SPRING_TAP` |
| Primary orb, primary buttons | `scale: 0.96`, `y: 1` | `SPRING_TAP` |
| List rows, cards | `scale: 0.985` | `SPRING_CONTROL` |
| Swatches, chips, small toggles | `scale: 0.90` | `SPRING_CONTROL` |
| Segmented control segments | `scale: 0.96` | `SPRING_CONTROL` |

Smaller targets take a proportionally deeper press. A 24px swatch at `scale: 0.985`
moves less than half a pixel and is invisible; a 48px orb at `0.90` looks broken.
The values above are size-normalised so the *apparent* travel is constant.

**The press state fires on `pointerdown`, not on `click`.** This is the entire
budget for perceived responsiveness — it is the only feedback available in the
window before the app has done anything, and it is why the completion sequence in
§3.4 can afford to be optimistic.

### 5.2 Hover lift

`y: −4`, `scale: 1.02`, elevation `--elev-1` → `--elev-2`, on `SPRING_SETTLE`.

Reduced from the prior project's `y: −8, scale: 1.03`. That value was tuned for
large draggable card objects; on a dense list row an 8px lift makes neighbouring
rows appear to shift, and Anneal's densest surfaces are lists.

---

## 6. Gestures

### 6.1 Drag — scoped narrowly

Drag exists in Anneal for **exactly two purposes**: reordering (habits, tasks,
saved views, dashboard tiles) and dismissing a bottom sheet. There is no
free-positioning drag, and no drag-to-throw.

| Property | Value |
|---|---|
| Activation | 8px movement threshold, or 200ms long-press on touch |
| Axis | Locked — `y` for reorder, `y` for sheet dismiss |
| While dragging | `scale: 1.03`, elevation `--elev-3`, `cursor: grabbing` |
| Rotation coupling | `clamp(velocity.x / 250, −6°, 6°)` on `SPRING_RETURN` — adopted, but applied only to sheet dismiss |
| Constraint bounce | `DRAG_BOUNCE` (`bounceStiffness: 300, bounceDamping: 24`) |
| Cancel | `dragSnapToOrigin` on `SPRING_RETURN` |
| Sound | **None during drag.** Drag surfaces are opted out of tactile feedback entirely |

**Every drag has a non-drag equivalent (G7).** Reorder is also available as
"Move up / Move down" in the row menu and as `Alt+↑/↓` on a focused row. Drag is
an accelerator, never the only path — a user with a motor impairment must be able
to reorder their habits.

### 6.2 Hold-to-confirm

The radial-progress hold control is adopted from the prior project essentially
unchanged, because it solves a problem Anneal has acutely: **F-11 bans native
dialogs and ZF-5 bans confirming reversible actions, which leaves destructive
actions needing a confirmation that is neither a browser dialog nor a friction
tax on everything else.**

| Property | Value |
|---|---|
| Hold duration | **700ms** |
| Ring geometry | `r = 13`, circumference `2π × 13 ≈ 81.68`, `strokeWidth: 2`, rotated −90° so fill starts at 12 o'clock |
| Fill easing | **`EASE_LINEAR`** — a user-timed progress indicator that eases is lying |
| Track | `currentColor` at `strokeOpacity: 0.2` |
| While holding | `scale: 0.94` |
| Cancel | On `pointerup` or `pointerleave` before completion → `animate(progress, 0, SPRING_RETURN)` |
| Commit | Fires the destructive action + `poof` sound (§8.3) + undo toast |
| `touch-action` | `none` on the control, so the hold does not scroll the page |
| Context menu | Suppressed on the control — a long-press must not open the OS menu |

**Keyboard and reduced-motion path — a two-press arm/confirm.** There is no such
thing as a keyboard "hold". `Enter`/`Space` arms the control; the label changes to
"press ⏎ again"; a second press within **3000ms** commits; `Escape` or the timeout
disarms. Under `prefers-reduced-motion` the pointer path uses this same
arm/confirm rather than the ring, because an animated ring is the animation.

This is used for: deleting a habit, task, list, subject, topic, review item,
session, or single log entry (Tier 1, PRD §11.2). **It is not sufficient for
Tier 2** — purge from Trash, account deletion, and `REPLACE`-mode import
additionally require a typed confirmation and step-up authentication (F-11 Tier 2,
TRD §7.6). See `UI-UX.md` §7.4.

### 6.3 Sheet dismiss

| Property | Value |
|---|---|
| Drag axis | `y`, downward only |
| Dismiss threshold | offset > 120px **or** velocity > 500px/s |
| Below threshold | Snap back on `SPRING_SETTLE` |
| Scrim opacity | Tracks drag offset linearly, `1 → 0` across the sheet height |
| Scroll conflict | The sheet only accepts drag when its internal scroll is at `scrollTop === 0` |
| Non-gesture path | A visible close control, always, plus `Escape` |

### 6.4 Grid cell preview — the pointer/touch/keyboard triad

The Activity Grid preview (specified in full in `UI-UX.md` §6.4) is the one place
Anneal deliberately goes beyond the pattern it inherited, so its interaction
budget is stated here in full.

| Input | Trigger | Cancel |
|---|---|---|
| Mouse | Pointer enters cell, **120ms intent delay**, then popover on `SPRING_MODAL` | Pointer leaves, **80ms grace**, then `SPRING_EXIT`. Grace prevents flicker when travelling across a 1px cell gap |
| Touch | **Long-press 350ms** → popover + `preview` haptic | Release, or 10px movement (which yields to scroll) |
| Keyboard | Roving `tabindex`; arrow keys move focus; the popover follows focus with **no delay** | Focus leaves, or `Escape` |

`touch-action: pan-y` on the grid container so vertical scroll always wins over
the long-press. Pointer position is tracked through the **rAF-throttled pattern
adopted from `useTilt`** — one `requestAnimationFrame` in flight at a time,
coalescing all intermediate `pointermove` events. A grid of 365 cells with an
un-throttled `pointermove` handler is a measurable jank source on mid-range
mobile.

The popover is **anchored, not modal**: no scrim, no focus trap, no scroll lock,
and the grid stays interactive underneath. This is what makes it one interaction
cheaper than opening the day itself — which is the entire justification for it
existing.

---

## 7. Ambient and expressive motion

### 7.1 The budget

Anneal permits **one** ambient (non-user-initiated, continuously running)
animation in the entire product, and it is off by default under reduced motion.
Everything else moves only in response to something the user did.

This is a direct consequence of P-58 (no engagement loops) and of the fact that
this application is open on a second monitor for hours. Ambient motion in a
tracker is a distraction the user did not consent to.

### 7.2 The one permitted ambient: the heat rim

The Today header carries a **heat rim** — a 1.5px conic-gradient border on the
day's activity summary, whose *arc length* is the day's activity score (H-49) and
whose colour is the corresponding heat step.

| Property | Value |
|---|---|
| Technique | `@property --rim-angle { syntax: "<angle>" }` + conic gradient, masked to the border via `mask-composite` |
| Rotation | **Only while the score changed in this session**, one 2.4s revolution, then static |
| Idle | Completely static |
| Reduced motion | Static always; the arc length still updates |
| Dark mode | Same geometry, heat ramp swaps per `design.md` §4.4 |

The `@property`-animated conic border and the `mask-composite: exclude` technique
are adopted from the prior project's animated beam border. **What is not adopted
is the infinite `3.2s linear infinite` rotation** — that was a marketing-page
attention device. In Anneal it fires once per change and stops, which converts it
from decoration into feedback.

> **Web adapter — RN equivalent needed later.** `@property`, conic gradients and
> `mask-composite` are all web-only. RN: an SVG `<Circle>` with `strokeDasharray`
> driven by `react-native-reanimated`, which produces the identical arc.

### 7.3 Explicitly rejected ambient motion

| Rejected | Reason |
|---|---|
| Drifting background aura blobs (`aura-drift`, 24–30s loops) | Three full-viewport gradient layers compositing forever, on a screen the user leaves open all day. Beautiful on a landing page; a battery and attention tax in a daily tool. |
| Per-item animated canvas textures | Rejected with the material metaphor (`design.md` §2.2). The shared-ticker architecture that drove them is retained in §11.5 for chart sparklines. |
| Looping hover-jelly micro-animations on primary controls | The `play-jelly` / `play-ping` idle flourishes read as playful once and as noisy on the four-hundredth review. Anneal's primary orb gets the press spring and nothing else. |

### 7.4 The mascot decision

The prior project has a small character that peeks above the dock on a randomised
loop and performs a click-triggered dance. **Anneal has no mascot.**

The choreography *technique* is worth naming, because it is genuinely good and
because a future contributor may want it: a **slot-based idle loop** — a small
element occupies one of N fixed positions, transitions between visibility poses
on a randomised timer (up for `1800 + 1500·rand` ms, down for `3600 + 4200·rand`
ms, first appearance at `2600 + 2600·rand` ms), moves to a *different* slot while
hidden so it never reappears where it left, and interrupts the loop for a
keyframed flourish on click.

Anneal declines it, and the tone check in `design.md` §2 is why. This product
mediates a relationship between two real people who have agreed to hold each
other accountable, and it holds `SENSITIVE` free text. A character that reacts to
the user's consistency is one small step from a character that is *disappointed*
in it, and P-56 forbids that destination absolutely. The safe version — a
character that is happy no matter what — is worse: it is a system that praises you
for nothing, which is the opposite of what an accountability product is for.

**What occupies that role instead:** the heat rim (§7.2). It is expressive, it
responds to real behaviour, it is incapable of expressing approval or
disappointment, and it degrades to a static arc under reduced motion.

### 7.5 Milestone celebration

P-41–P-45: milestones exist, are permanent, and are never revoked — and P-45
requires the celebration be dismissible, mutable, and never block the next action.

| Property | Value |
|---|---|
| Form | An inline card in the Today stream, in position. **Not** a modal, not full-screen, not confetti |
| Enter | `scale 0.94→1`, `opacity 0→1`, `SPRING_ENTER` (bounce 0.3 — the only place the loosest spring is used on a single element) |
| Heat | The card's heat rim completes one full revolution over 1.2s, then holds |
| Sound | `milestone` (§8.3), the most expressive sound in the set and still restrained |
| Duration | Persists until dismissed or until the next day boundary. Never auto-dismisses mid-read |
| Blocking | Never. The rest of Today stays fully interactive underneath |
| Comeback milestones (P-43) | **Identical treatment to streak milestones.** Not smaller, not quieter, not a lesser variant. If recovery is the behaviour that predicts long-term success, it gets the same celebration as perfection. |

That last row is a design requirement, not a nicety. A system that celebrates a
100-day streak with a full card and a 7-day comeback with a small grey chip has
told the user which one it actually values.

---

## 8. Sound and haptics

### 8.1 Engine architecture

Adopted wholesale from the prior project, which synthesises every sound at play
time. **Anneal ships zero audio files.** The reasons this matters here: no
asset-loading latency before the first confirmation sound (F-10 requires
fire-and-forget), no CDN font-of-audio problem under CSP `default-src 'none'`, and
the entire catalogue is a few hundred bytes of parameters rather than a megabyte
of samples.

**Voice model.** A preset is a `masterGain`, an optional `jitter`, an optional
`shimmer`, and an ordered list of layers. Two layer kinds:

```ts
type ToneLayer = {
  kind: "tone";
  waveform: OscillatorType;    // "sine" throughout Anneal — see §8.2
  frequency: number;           // Hz
  offset?: number;             // seconds after trigger
  detune?: number;             // cents
  glideTo?: number;            // exponential ramp target, Hz
  glideTime?: number;          // seconds
  attack: number; decay: number; peak: number;
};

type NoiseLayer = {
  kind: "noise";
  filterType: BiquadFilterType;
  filterFrequency: number;
  filterQ?: number;
  offset?: number;
  attack: number; decay: number; peak: number;
};
```

**Envelope.** Every layer: `setValueAtTime(1e-4, at)` →
`exponentialRampToValueAtTime(peak, at + attack)` →
`exponentialRampToValueAtTime(1e-4, at + attack + decay)`. Exponential throughout,
because a linear ramp to zero on a gain node produces an audible click at the tail
— which would violate §11.1's "no sharp transients."

**Shimmer** (optional per preset) is a feedback delay: `{ delay, feedback, wet,
lowpass }` wired `input → delay → lowpass → [feedback → delay] → wet → out`.

**Jitter** applies `±amount` to layer `frequency`/`filterFrequency` and
`±amount/2` to `masterGain` on every play, so repeated events never sound
identical. Retained and used on every repeated-action preset.

**Output patch.** A single `AudioContext` singleton, whose `destination` is
replaced by `gain(4.5) → DynamicsCompressor(threshold −1, knee 0, ratio 20,
attack 0.003, release 0.08) → real destination`. This is what allows every
individual layer peak to sit at 0.02–0.17 — genuinely quiet, per §11.1's "never
loud enough to be startling in a quiet room or through headphones" — while the
result is still audible over ambient noise. Without the compressor the choice is
between inaudible and startling.

**Teardown.** Nodes disconnect on a timer at
`(longest layer offset+attack+decay+0.05 + shimmerTail) × 1000` ms. Leaked
`AudioNode`s in a session that fires hundreds of sounds is a real memory issue,
not a theoretical one.

**Lifecycle, per F-07:** the context is created lazily, `resume()` is attempted
inside the first user gesture, and every failure path is a silent `catch`.
**A blocked sound never surfaces an error and never logs one.**

### 8.2 The acoustic grammar

The prior project's thirteen presets are **not** carried over. Anneal's catalogue
is built from a three-axis grammar instead, because F-01 demands that completion,
partial, skip and slip be *acoustically distinct* and a set of arbitrary noises
achieves that only by accident.

**Axis 1 — register encodes the module.** A user learns within a day which module
just fired without looking.

| Module | Root | Rationale |
|---|---|---|
| Habits | **A4 = 440 Hz** | Mid, warm, present |
| Tasks | **E5 = 659.25 Hz** | A fifth above habits — brighter, crisper, more "done" |
| Study | **A5 = 880 Hz** | An octave above habits, and the quietest register — this fires dozens of times per session |
| System | **A3 = 220 Hz** | Below everything the user did; never confusable with an action |

**Axis 2 — melodic motion encodes the outcome.**

| Motion | Meaning |
|---|---|
| Rising interval, arriving on the root or fifth | Resolved — completed |
| Single static tone | Neutral — skip, slip, pause |
| Rising interval that stops on the third and does not arrive | Unresolved — partial |
| Falling interval | Reversal — un-complete, undo, restore |
| Two adjacent tones, minor second | Informational dissonance — error |

**Axis 3 — texture encodes weight.** Filtered noise = physical commitment (a
thing changed on disk). Pure tone = informational. Both = a committing action with
a consequence.

`waveform` is `"sine"` for every tone layer in Anneal. Square and sawtooth carry
harmonics that read as electronic alert tones, which §11.1 rules out.

### 8.3 Anneal's sound catalogue

Every entry: sonic character, layer type, and — as F-09 requires without
exception — its visual counterpart. **A sound with no visual counterpart is not
shippable.**

| Event | Character | Layers | Required visual counterpart (F-09) |
|---|---|---|---|
| `habit.completed` | Warm rising minor third, brief | Tone 440 → 523.25 (+60ms), sine, atk 0.004 / dec 0.10, peak 0.06; shimmer `{0.10, 0.20, 0.14, 4000}` | Mark fill + accent rim pulse (§3.4) |
| `habit.partial` | Same family, softer, stops on the third and does not resolve | Tone 440 (peak 0.04) + 523.25 (+70ms, peak 0.035), longer decay 0.16, **no shimmer** | Mark fills to the logged fraction only |
| `habit.skipped` | One level tone. No rise, no fall | Single tone 440, atk 0.01 / dec 0.14, peak 0.045 | Outline + horizontal centre bar |
| `habit.slip` | Identical grammar to skip, one tone lower. **Deliberately not a "failure" sound** | Single tone 392 (G4), atk 0.012 / dec 0.15, peak 0.045 | Slip mark + "time since last slip" resets, no colour change |
| `task.completed` | Crisp, brighter, with a light noise transient | Noise bandpass 3200 Q1.8 atk 0.001 / dec 0.012 peak 0.09 + tone 659.25 → 830.61 (+50ms) peak 0.055 | Mark fill + rim pulse |
| `subtask.completed` | Markedly subtler — the transient alone | Noise bandpass 3400 Q2 atk 0.001 / dec 0.010 peak 0.05, `jitter: 0.06` | Checkbox fill + parent progress advances |
| `task.uncompleted` | Soft falling reversal | Tone 659.25 → 493.88 glide 0.12, peak 0.04 | Mark empties, row returns to rest |
| `task.skipped` | As `habit.skipped`, task register | Single tone 659.25, dec 0.13, peak 0.04 | Skip mark on the occurrence |
| `review.rated` | **Extremely subtle. Off by default; opt-in (§11.1)** | Single tone 880, atk 0.002 / dec 0.05, peak 0.018, `jitter: 0.05` | Card advances; queue counter decrements |
| `recall.strong` | Quiet, resolved | Tone 880 → 1108.73 (+40ms), peak 0.022 | Rating chip fills; next-due interval shown |
| `recall.weak` | Quiet, **neutral, never negative** — level, not falling | Single tone 880, dec 0.07, peak 0.022 | Rating chip fills; item returns to the learning step |
| `session.complete` | Gentle resolution, slightly longer | Tones 440 / 659.25 (+80ms) / 880 (+160ms), dec 0.20, peak 0.05; shimmer `{0.12, 0.22, 0.16, 4500}` | Session summary card enters |
| `streak.milestone` | The most expressive in the set, still restrained | Tones 440 / 659.25 (+90ms) / 880 (+180ms) / 1318.51 (+260ms), dec 0.24, peak 0.055; shimmer `{0.14, 0.28, 0.20, 5000}` | Milestone card + one heat-rim revolution (§7.5) |
| `freeze.applied` | **Cool, glassy, relieved — the quench.** The only cool sound in the set | Tone 1174.66 sine, atk **0.05** (slow, no transient) / dec 0.28, peak 0.035 + noise lowpass 900 Q0.7 atk 0.04 / dec 0.22 peak 0.03 | Frost mark + the freeze notice (H-42) with the token balance |
| `item.deleted` | Short, dry, downward. Physical | Noise lowpass 1200 Q0.7 atk 0.04 / dec 0.16 peak 0.05 + tone 220 → 165 glide 0.10 peak 0.03 | Row collapses + undo toast appears |
| `item.restored` | The delete, reversed and warmer | Tone 165 → 220 glide 0.12 peak 0.035 + noise lowpass 1400 atk 0.03 / dec 0.14 peak 0.04 | Row re-enters at its sorted position, highlighted for 1.2s |
| `undo` | Short falling reversal, system register | Tone 330 → 220 glide 0.09, peak 0.04 | The undone state visibly returns |
| `partner.grant.accepted` | Two-note open fifth. Warm, unhurried, mutual | Tones 293.66 (D4) + 440 (+70ms), atk 0.02 / dec 0.22, peak 0.045; shimmer `{0.12, 0.18, 0.12, 3500}` | Sharing Manager row appears with the exact grant scope in words |
| `partner.nudge` | Gentle notification, clearly not a completion | Tone 587.33 (D5), atk 0.03 / dec 0.18, peak 0.04 + noise lowpass 2000 peak 0.02 | Nudge card in Today with the sender's handle |
| `sync.reconnect` | Two rising quiet tones. Informational | Tones 220 / 293.66 (+70ms), peak 0.03 | Offline indicator clears from the top chrome |
| `error` | Quiet minor second. **Informational, never alarming** | Tones 220 + 233.08 simultaneous, atk 0.02 / dec 0.14, peak 0.03 | Inline error text at the point of failure — never a toast alone |

### 8.4 Playback rules — restating the binding constraints

| Rule | Implementation |
|---|---|
| **F-02** | Sound fires in the local-write success callback. Never optimistically, never before. |
| **F-03** | Sound fires only for an action the user took in this session, on this device. **Never** on: bulk operations, import, restore-all, background recompute, retroactive edits to any day older than today, partner activity, scheduled jobs, or hydration. |
| **F-04** | One sound per 300ms, enforced by a global debounce in the player, not per call site. A bulk sequence emits **one** summary sound. |
| **F-05** | Global mute + six category toggles: completion / skip / milestone / session / notification / error. Two interactions from anywhere. |
| **F-06** | Respects device silent, DND and reduced-motion where exposed. `prefers-reduced-motion: reduce` additionally **halves** every `peak` — a user asking for less sensory input has asked for less of all of it. |
| **F-07** | Nothing before first gesture. Every failure silently caught. |
| **F-09** | Every row of §8.3 has a visual counterpart. Enforced by a component test asserting the pairing. |
| **F-10** | `playSound()` returns `void` synchronously and is never awaited. Nothing downstream of a user action may depend on it. |

`review.rated`, `recall.strong` and `recall.weak` are **off by default** and
opt-in, per §11.1. They fire dozens of times per session, and the correct default
for a sound at that frequency is silence.

### 8.5 Haptics

F-08: haptics mirror the same catalogue, with an **independent** toggle, brief and
low-intensity.

| Class | Pattern | Events |
|---|---|---|
| `tick` | 8ms | Press on any control; grid-cell preview open |
| `confirm` | 14ms | `habit.completed`, `task.completed` |
| `soft` | 10ms | `habit.partial`, `subtask.completed`, `habit.skipped`, `task.skipped`, `habit.slip` |
| `reverse` | `[10, 40, 10]` | `task.uncompleted`, `undo`, `item.restored` |
| `commit` | 20ms | Hold-to-confirm completion, `item.deleted` |
| `arrive` | `[12, 60, 12, 60, 20]` | `streak.milestone`, `session.complete` |
| `cool` | 24ms, single long | `freeze.applied` |
| *(none)* | — | `error`, `review.rated`, `partner.*`, `sync.reconnect` |

`error` has **no haptic** deliberately. A buzz on failure is the single most
punitive signal a phone can produce, and it lands hardest on the user who is
already having a bad time.

> **Web adapter — RN equivalent needed later.** The Vibration API is
> Android-Chrome only; **iOS Safari does not support it at all**, so a large share
> of Anneal's mobile users get no haptics on the web at any setting. The haptic
> toggle must therefore be hidden — not shown-and-disabled — where
> `navigator.vibrate` is absent, so it never advertises a capability the device
> lacks. RN: map the table to `expo-haptics` `ImpactFeedbackStyle`
> (`Light`/`Medium`/`Heavy`) and `NotificationFeedbackType`, which is the point at
> which iOS users first get haptics. This is the clearest case in the product
> where the RN client is strictly better than the web one, and it should be listed
> as such in the mobile business case.

### 8.6 The document-level tactile layer — adapted, not adopted

The prior project binds mechanical-switch sounds at the document level:
`pointerdown` plays a downstroke, `pointerup` an upstroke, on everything matching
`a, button, [role="button"], input, textarea, select, summary, [data-tactile]`,
with `data-no-tactile` opt-out, `data-tactile="commit"` for a deeper switch, and
`e.repeat` guarded so held keys do not machine-gun.

**The binder pattern is adopted. The mechanical-keyboard identity is not, and
neither is per-keystroke audio.** F-04 caps Anneal at one sound per 300ms and
F-03 restricts sound to meaningful actions; a switch sound on every keystroke
violates both, and typing a note is not an event the user needs confirmed.

Anneal's binder:

- Listens at the document level in the capture phase for `pointerdown`, and
  fires **haptic `tick` only** — no audio — for anything matching the interactive
  selector.
- Honours `data-no-tactile` (drag surfaces, the Activity Grid, scroll containers,
  every text input).
- Plays **no** audio at all. All audio is dispatched from the semantic event
  layer, never from raw pointer traffic. This is the single change that keeps
  F-03 and F-04 satisfiable by construction rather than by discipline.
- Guards `e.repeat` on any keyboard path, retained from the source pattern.

---

## 9. The reduced-motion contract

**`prefers-reduced-motion: reduce` is not "the same animations, faster."** It is a
different, complete specification. The pattern adopted from the prior project —
branching to `{ duration: 0 }` and `initial={false}` rather than shortening
durations — is exactly right and is the house rule.

| Category | Reduced-motion behaviour |
|---|---|
| Transform (x, y, scale, rotate) | `{ duration: 0 }` — arrives at the target instantly |
| Entrance | `initial={false}` — mounts in its final state; no enter animation runs |
| Exit | `{ opacity: 0, transition: { duration: 0.12 } }` — a short fade is retained, because an element vanishing with zero frames reads as a rendering bug |
| Opacity cross-fade | Retained, capped at **120ms** |
| Colour / border | Retained at `DUR_INSTANT` — colour change is not vestibular |
| Layout / shared `layoutId` | Disabled (`layout={false}`); the indicator jumps |
| Stagger | All delays → 0; the section appears at once |
| Ambient (heat rim) | Static. The arc length still updates — it is data, not decoration |
| Skeleton pulse | Static at `opacity: 0.7` |
| Hold-to-confirm ring | Replaced by the two-press arm/confirm path (§6.2) |
| Drag | Fully retained. Direct manipulation is not the thing reduced-motion users are asking to be spared |
| Chart draw-on | Disabled; chart appears complete |
| Sound | Unaffected by the *motion* preference — but every `peak` is halved (§8.4, F-06) |

**Two mistakes this contract exists to prevent:**

1. **Reduced motion is not reduced information.** Every state change still has a
   visible result. The rim pulse becomes a static rim state change; the mark still
   fills; the counter still updates.
2. **`useReducedMotion()` is read once per component and passed down**, never
   called in a loop or per list item. In a 365-cell grid that is 365 media-query
   subscriptions.

---

## 10. React Native portability

`AR-03` and `AR-09` require the domain layer to build for RN from day one and
presentation to stay separable. Motion is presentation, so it will be
reimplemented — but a spec that assumes web primitives silently strands the
future client. Everything web-only in this document, in one place:

| Web primitive | Used for | RN equivalent when the client is built |
|---|---|---|
| `motion/react` springs | Everything | `react-native-reanimated` `withSpring`. **`visualDuration`/`bounce` have no direct Reanimated equivalent** — convert to `damping`/`stiffness`/`mass` at the boundary and keep the conversion in one shared constants module so both clients stay in sync |
| `backdrop-filter` | Dock, scrims | `expo-blur` / `UIVisualEffectView` / Android 12+ `RenderEffect`; below Android 12, the opaque fallback in `design.md` §5.5 |
| `filter: blur()` on entrance | Picker surfaces | Not available — drop to opacity + scale |
| `@property` + conic gradient + `mask-composite` | Heat rim (§7.2) | `react-native-svg` `<Circle>` with animated `strokeDasharray` |
| `prefers-reduced-motion` media query | §9 | `AccessibilityInfo.isReduceMotionEnabled()` + its change subscription |
| Web Audio API | The whole sound engine | `expo-av` with pre-rendered buffers, **or** port the synth to `react-native-audio-api`. The preset table in §8.3 is the portable artifact — it is data, not code |
| `navigator.vibrate` | Haptics | `expo-haptics` — and see §8.5, iOS gains haptics here |
| `IntersectionObserver` | Viewport gating | `FlatList`/`FlashList` `viewabilityConfig` + `onViewableItemsChanged` |
| `content-visibility: auto` | Long-list virtualisation (§11.4) | `FlatList` windowing — the native path is genuinely better |
| CSS `position: sticky` | Sticky section headers | `SectionList` `stickySectionHeadersEnabled` |
| Roving `tabindex` | Grid keyboard traversal (§6.4) | No keyboard on mobile; the long-press path (§6.4) is the primary interaction and already specified |

**The portable artifacts are the tables in §2 and §8.3.** Both are plain data.
They belong in a shared constants module consumed by both clients, so a spring
retuned on web is retuned on mobile — otherwise the two drift within weeks,
which is exactly the failure mode `AR-03` exists to prevent.

---

## 11. Engineering gotchas carried forward

These were paid for once in the prior project. They are recorded so Anneal does
not pay for them again.

### 11.1 Absolutely-positioned siblings inside a flex container

Absolutely-positioned siblings inside a flex container each resolve to their own
static position and **smear apart by one element width**. Pin them with
`left: 50%` and bake the centring offset into the transform rather than relying on
the flex container to centre them. Affects the dock cluster, any stacked-layer
composition, and the Activity Grid preview anchor.

### 11.2 Nested `AnimatePresence`

**Never nest `AnimatePresence mode="wait"` inside another `AnimatePresence`.** The
inner exit blocks and the content never swaps — a hang, not a visual glitch.
Anneal has three places this is tempting: modal-within-modal (the icon picker
inside a quick-add sheet), the chart type switcher inside the chart container, and
the Trash list inside the Trash modal. All three use a single `AnimatePresence` at
the outer boundary with `mode="popLayout"`.

### 11.3 `react-hooks/set-state-in-effect`

Treat as an **error**, not a warning. Never call `setState` synchronously in an
effect body. The three correct patterns:

- Client-only values (mount gate, viewport size, persisted preference) →
  `useSyncExternalStore`.
- Reacting to a prop change → adjust state **during render**:
  `if (last !== prop) { setLast(prop); … }`.
- Refs → assign in an effect, never during render.

This bites hardest on motion, because motion values derived from client-only
state are exactly the values that tempt an effect.

### 11.4 `IntersectionObserver` inside transformed or filtered subtrees

`IntersectionObserver` is unreliable inside a transformed or filtered subtree —
which is every animating container. For long lazy lists prefer CSS
`content-visibility: auto` with `contain-intrinsic-size`, which the browser
resolves without an observer.

Anneal uses this for: the icon/tag picker grid, the Trash list, the raw-event
drill-down list (V-11), and the year view of the Activity Grid.

### 11.5 One shared ticker, never per-element rAF

Any element needing a per-frame update subscribes to **one shared scheduler** that
pauses on `document.hidden`. Never give an element its own `requestAnimationFrame`
loop. Twelve Insights sparklines with twelve independent loops is twelve times the
scheduling overhead for one frame of work.

The shared 30fps ticker pattern is adopted directly. **30fps, not 60**, for
data-visual animation: it halves the work and is indistinguishable for anything
that is not tracking a pointer.

### 11.6 Hydration mismatch on motion values

Any `initial` derived from `window`, `localStorage`, `Date.now()`, or a media
query differs between server and client and throws a hydration error — which
`motion` surfaces as a mid-animation snap rather than as an obvious failure.
Either gate behind a mount check (`useSyncExternalStore`) or set
`initial={false}`. Anneal hits this on: the theme-dependent heat ramp, the
viewport-dependent grid column count, and the persisted dock composition.

**The theme case is solved differently and better** — server-side cookie read,
per `design.md` §8.1 — because the usual fix, an inline blocking script, is
banned by TRD FE-03.

### 11.7 Turbopack cache

Never delete `.next/` while the dev server is running; it corrupts the cache
database and every subsequent request fails opaquely. Stop the server first.

### 11.8 Performance rules that bind animation

Consistent with Vercel's React/Next performance guidance and with V-ZF-04's
two-second budget on mid-range mobile:

- Animate `transform` and `opacity` only. Never animate `width`, `height`, `top`,
  `left`, `margin`, or `box-shadow` — use `scale`, `translate`, and a pre-composed
  shadow layer whose opacity animates.
- `will-change` is applied on interaction start and **removed on completion**. A
  permanently promoted layer is a permanently held GPU buffer, and a list of them
  is a memory problem on the exact devices V-ZF-04 targets.
- No layout animation on a list longer than 50 items — cross-fade instead.
- Every animated component is `memo`'d on its motion inputs, so a parent re-render
  does not restart in-flight animations.
- Motion components are client components at the leaf, never at the section
  boundary — hoisting `"use client"` up a level to add one animation pulls the
  whole subtree out of the server render.
