# Anneal — Design Requirements Document: Motion, Gesture & Feedback

> **This file supersedes the transplant-era version of `motion.md`.** The physics is unchanged —
> it was correct then and it is inherited now. What changed: the provenance framing, the companion
> glyph (§7.2), the token colours the choreography references, the sound catalogue's
> pre-renderability constraint (§8.3), and the mid-tier-Android frame budget and degradation order
> (§11.1), which are new.

> **Inherited, and not to be re-derived.** Every spring constant, easing curve, gesture threshold,
> sound-synthesis parameter and reduced-motion idiom here comes from a shipped reference model by
> the same author and is reused **exactly**, so Anneal feels right in the hand from the first
> build. This is the largest single block of the inherited 70–90 %
> ([`README.md`](./README.md)). **Anneal's own:** the semantic event catalogue mapped onto habits,
> tasks, study review, freeze tokens, trash and partner grants; the companion glyph; the
> performance budget; and the choreography for surfaces the reference model did not have. That
> model is never named, and none of its product content transfers.

**Document set:** [`README.md`](./README.md) · [`design.md`](./design.md) ·
[`design-tokens.md`](./design-tokens.md) · **`motion.md`** (this file) ·
[`UI-UX.md`](./UI-UX.md) · [`data-visualization.md`](./data-visualization.md) ·
[`platform-parity.md`](./platform-parity.md)

**Subordinate to** `PRD_Anneal.md` and `TRD_Anneal.md`. Where a motion decision conflicts with a
`ZF-`, `F-`, `H-`, `V-`, `AR-` or `FE-` rule, the rule wins.

---

## Table of contents

1. [The governing constraint](#1-the-governing-constraint)
2. [Library](#2-library)
3. [Motion intent map](#3-motion-intent-map)
4. [The spring vocabulary](#4-the-spring-vocabulary)
5. [Choreography by component class](#5-choreography-by-component-class)
6. [Gesture](#6-gesture)
7. [The reward budget](#7-the-reward-budget)
8. [Sound & haptics](#8-sound--haptics)
9. [Reduced motion](#9-reduced-motion)
10. [Anti-patterns](#10-anti-patterns)
11. [Performance](#11-performance)
12. [Engineering failure modes](#12-engineering-failure-modes)
13. [Verification](#13-verification)

---

## 1. The governing constraint

`ZF-1`: completing a habit is **one interaction from Today — no confirmation, no modal, no
navigation.** `F-10`: audio never delays, blocks or gates the next interaction. `G0`: median
**≤ 3 seconds from app open to first recorded log.**

> **Motion may never sit between the user's intent and the recorded fact.**

1. A tap is acknowledged in **≤ 80 ms**, before any persistence work.
2. Completion animation is **non-blocking**. The row is done the instant it is tapped; the
   animation describes what already happened.
3. Anything firing more than once per session stays **≤ 200 ms**.
4. Every animation is **interruptible** and retargets from its current value. Tap five rows in a
   second and all five record — nothing queues, replays or drops input.
5. Entrance staggers are **capped in total**, not per item (§4.3).

There is a sixth constraint, and it is Anneal's own:

6. **Nothing animates at rest.** Not the ground, not a border, not an indicator. Every animation in
   this document is a *response* to something — a mount, a tap, a data change. This follows
   directly from the identity thesis ([`design.md`](./design.md) §1), and it is also what buys the
   frame budget in §11.1: an idle Anneal screen costs zero compositing work.

### 1.1 What constraint 6 does *not* mean — the liveness contract

Constraint 6 is a rule about **idle frames**, not a rule about how much life the interface has. It
is the single most misreadable line in this document, and misreading it produces a dead product:
an interface where nothing moves at rest *and* nothing moves interestingly on contact is not calm,
it is inert. The reference model buys its aliveness with a 24-second drifting aura that repaints
forever; **Anneal has to buy the same aliveness on contact instead, and therefore has to spend
more there, not less.**

The trade, stated as a budget:

| | Reference model | Anneal |
|---|---|---|
| Life at rest | Ambient — 3 drifting layers, permanent cost | **None.** Zero frames idle |
| Life on contact | Modest — the surface was already moving | **Richer, and it has to be.** Every touched element responds with material behaviour, not just a state swap |

**The liveness contract — three obligations that pay for the stillness:**

1. **Every interactive element has a physical response, not a colour change.** A press that only
   swaps a token is a dead press. Scale, translate, or settle — always via a spring from §4, always
   interruptible. A state change with no motion is permitted **only** where §5.5 says so (tooltips,
   pointer-tracked readouts).
2. **The response is proportional to the weight of the action.** A nav tap is 80 ms and barely
   moves. A log is the fill rise — the product's signature moment and its most-repeated one, so it
   gets the most carefully tuned spring in the vocabulary. A milestone is the one expressive
   moment (§7.1). **Anneal escalates by rarity, never by importance-as-asserted-by-the-designer.**
3. **The grain field is the only static surface that must still read as material.** It carries the
   whole material story when nothing is moving, and at the opacity specified in
   [`design.md`](./design.md) §10.1 it is close to the threshold of perception on a mid-tier
   Android in daylight. **This is a known risk and it is the first thing to check against a real
   screen** — see [`README.md`](./README.md) § What has not been verified. If it does not read,
   the correct fix is opacity and scale, never animation.

> **The honest position.** Removing three animated surfaces is a defensible trade — it is cheaper,
> it ports to React Native, and it fits the thesis. But **an absence is not automatically a
> decision.** Stillness only reads as *composure* if what happens on contact is unusually good; if
> the contact response is ordinary, the same stillness reads as *flat*. This document's job from
> §4 onward is to make the contact response good enough to carry that weight, and whether it
> succeeds is a question no specification can answer — only a rendered screen can.

---

## 2. Library

**`motion` (the React package) is the sole animation library** — the reference model's own choice,
retained.

| Job | Tool |
|---|---|
| Hover, focus, colour, simple reveals | **CSS** — see [`design-tokens.md`](./design-tokens.md) §2 |
| Springs, gesture, shared layout, presence | **`motion/react`** |
| Chart bar/rail entrances | **`motion/react`** on `height` / `width` (§11 note 1) |
| Procedural canvas textures | **One shared 30 fps ticker**, no library |
| The grain field | **Nothing.** It is a static masked layer and never animates |
| Scroll-linked storytelling | **none** |
| Smooth-scroll hijacking | **prohibited** |

**GSAP is evaluated and deliberately not adopted.** Anneal has no timeline-sequenced narrative
surface; Insights is a chart tool where animation delays the data the user came for (`V-ZF-01`,
`V-ZF-04`). A second animation runtime would cost bundle size and a second reduced-motion contract
for no product gain. Revisit only if such a surface is specified.

**The View Transitions API is not used** — no React Native equivalent (`AR-09`); `motion`'s
shared-layout animation covers the same continuity portably.

> ⚠ **Web adapter — RN equivalent needed (`AR-09`).** `motion/react` does not run on React Native.
> The Android client uses **Reanimated 3** + **Gesture Handler**;
> `withSpring({ stiffness, damping })` takes the same constants as §4. **This is why every spring
> is a named token and never an inline literal** — a component with `stiffness: 400` written
> inline is a portability defect. See [`platform-parity.md`](./platform-parity.md) §6.

---

## 3. Motion intent map

Every animation is registered here. **An animation not in this table does not ship.** If its job
cannot be named, delete it and use static hierarchy instead.

| # | Surface | Trigger | Job | Pattern | Token | Reduced-motion |
|---|---|---|---|---|---|---|
| 1 | Any interactive control | `pointerdown` | Feedback | `scale: 0.92` (icon) / `0.94` (disc) / `translateY` + `scale .97` (pill) | `press` | Instant tint change |
| 2 | Habit / task row | Tap to complete | Feedback | Day-cell fill rises + micro-strip step + row de-emphasis | `settle` | Instant state swap |
| 3 | List / card entrance | Mount | Orientation | `opacity 0→1`, `y +30→0`, capped stagger | `enter` | `initial={false}`, opacity only |
| 4 | Dock nav | Area change | Continuity | `layoutId="nav-dot"` ember dot slides | `control` | Dot jumps |
| 5 | Dock buttons | Hover / tap | Feedback | `scale 1.12` hover, `0.92` tap | `press` | No hover scale |
| 6 | Bottom sheet | Open / close | Continuity | `y: 100%→0` + scrim fade | `modal` | 150 ms opacity |
| 7 | Centred dialog | Open / close | Hierarchy | `opacity 0→1, y 10→0, scale .97→1` | `modal` | 150 ms opacity |
| 8 | Command palette | ⌘K | Orientation | `opacity 0→1, y −12→0, scale .98→1` | `palette` | 150 ms opacity |
| 9 | In-card panel | Open | Disclosure | `opacity` + `blur(4px)→0` | `panel` | Opacity only |
| 10 | Activity Grid cells | Mount | Orientation | Per-cell `opacity`+`y`, `delay 0.004 × i`, capped | `glyph` | `initial={false}` |
| 11 | Grid cell peek | Hover 120 ms / hold 350 ms / focus | Disclosure | Anchored popover from the cell edge | `panel` | Opacity only |
| 12 | Segmented scope | Selection | Continuity | Shared-layout pill | `control` | Jump |
| 13 | Hold-to-confirm | `pointerdown` held | Progress + safety | Radial stroke drains, 700 ms linear | linear | **Replaced** by arm/confirm |
| 14 | Undo strip | Deletion | Feedback | Rise above the dock + 10 s countdown rail | `modal` | No rise; **rail kept** |
| 15 | Chart bars | Mount / data change | Continuity | `height 0→pct` staggered | `chartSpring` | `initial={false}` |
| 16 | Chart series | Config change | Continuity | Path morph, axes hold | 220 ms `easeOut` | Instant redraw |
| 17 | Session progress | Item advance | Progress | Rail width | `settle` | Instant |
| 18 | Streak milestone | Milestone reached | Reward | The one expressive moment. §7.1 | custom | Static badge |
| 19 | Freeze notice | Next session after auto-freeze | Orientation | Banner `y +8→0` | `panel` | Opacity |
| 20 | Companion glyph | Idle / tap / all-clear | Delight | Slot loop + flourish. §7.2 | `companion` | Static, `peek` pose |
| 21 | Entity card | Hover | Affordance | `y: -8, scale: 1.03` + pointer tilt | `settle` | None |
| 22 | List reorder | Drag / keyboard move | Continuity | `layout` on siblings | `settle` | Instant reflow |
| 23 | Duration timer | Running | Progress | Wall-clock-derived fill, **seeked not replayed** (§5.7) | none | Numeral only |
| 24 | "Surprise me" shuffle | Tap | Delight | 10 steps, easing-out delays | `SHUFFLE_DELAYS` | One instant pick |
| 25 | Offline bar | Connectivity change | Trust | Height `0→24px` | 200 ms | Instant |

**Archetype:** a warm, tactile productivity instrument with a rationed reward layer. Tone:
*responsive, physical, calm — expressive at exactly one moment.*

**Note what is absent from this table** compared with the reference model: no ambient drift, no
spinning border, no idle animation of any kind. Rows 1–25 are all responses. See §11.1 for what
that buys.

---

## 4. The spring vocabulary

### 4.1 The house springs — inherited verbatim

| Token | Value | Where |
|---|---|---|
| `enter` | `{ visualDuration: 0.5, bounce: 0.3 }` | Entrances: cards, list items, chart bars |
| `settle` | `{ visualDuration: 0.4, bounce: 0.15 }` | Position/size settle, hover lift, reorder |
| `press` | `{ stiffness: 520, damping: 20 }` | Dock buttons, tap feedback |
| `control` | `{ stiffness: 420, damping: 32 }` | Sliding nav indicator (`layoutId`) |
| `picker` | `{ stiffness: 320, damping: 22 }` | Swatch and texture pickers, chips |
| `glyph` | `{ stiffness: 300, damping: 26 }` | Day cells, pointer tilt |
| `drag` | `{ stiffness: 300, damping: 30 }` | Drag-rotate return, radial reset |
| `companion` | `{ stiffness: 190, damping: 22 }` | Companion slot repositioning |
| `modal` | `{ visualDuration: 0.28, bounce: 0.18 }` | Centred dialogs |
| `palette` | `{ visualDuration: 0.25, bounce: 0.15 }` | Command palette |
| `panel` | `{ visualDuration: 0.2, bounce: 0.1 }` | In-card panels, popovers |
| `exit` | `{ visualDuration: 0.35, bounce: 0.1 }` | Card exit |
| `dragTransition` | `{ bounceStiffness: 300, bounceDamping: 24 }` | Any drag surface |

The `stiffness 320–520 / damping 20–28` band is the documented "snappy UI" range, and every value
above falls inside or just below it. **Do not widen the band.** These are the most load-bearing
inherited values in the system — they are what makes Anneal feel like a finished product on day
one, and changing one is overspending the originality budget on something no user asked for.

> `companion` was named `buddy` in the transplant-era document. Renamed with the element it drives
> (§7.2). **The constants are unchanged.**

### 4.2 Chart springs — inherited verbatim

| Chart | Spring | Stagger |
|---|---|---|
| 30-day activity bars | `{ visualDuration: 0.5, bounce: 0.2 }` | `i × 0.012` |
| 14-day forecast bars | `{ visualDuration: 0.5, bounce: 0.2 }` | `0.03 + i × 0.02` |
| Stacked composition bar | `{ visualDuration: 0.55, bounce: 0.15 }` | `i × 0.06` |
| Ranked breakdown bars | `{ visualDuration: 0.5, bounce: 0.18 }` | `i × 0.05` |

Zero-value bars animate to a **3 px stub** in `--border`, never to nothing — the axis stays legible
and the absence is visible. Non-zero bars floor at **6 %** of the plot height so a value of 1
against a max of 400 is still a visible mark. Both are inherited and both matter for `V-20` (a
chart never renders as a blank canvas).

### 4.3 Stagger, and the cap Anneal adds

The per-item step is inherited (`delay: 0.004 × i` on grid cells, `i × 0.012` on chart bars). At
Anneal's volumes an uncapped cascade becomes a wait:

```ts
const delayFor = (i: number, step: number) => Math.min(i * step, STAGGER_CAP_MS / 1000);
// CELL_STAGGER = 0.004, STAGGER_CAP_MS = 200
```

A 365-cell year view therefore resolves inside 200 ms instead of 1.46 s. Everything past the cap
shares one delay. **This changes a duration, not a feel.**

### 4.4 Easings

`easeOut` and `easeInOut` are used sparingly for keyframe sequences. Springs carry everything else.

**`transition: all` is banned** by lint. Always enumerate properties.

---

## 5. Choreography by component class

### 5.1 Rows and cards

```
enter    initial { opacity: 0, y: 30 }  →  animate  { opacity: 1, y: 0 }
         transition: { ...settle, x: {...enter, delay}, y: {...enter, delay},
                       opacity: { duration: 0.3, delay } }
exit     { opacity: 0, scale: 0.75, rotate: +8, filter: "blur(3px)" }   spring.exit
hover    whileHover { y: -8, scale: 1.03 }                              spring.settle
tilt     pointer-driven rotateX/rotateY, max 7° (3° when expanded),
         transformPerspective: 900, mouse pointers only
```

Tilt binds only when `e.pointerType === "mouse"` and is throttled to one `requestAnimationFrame`
per move — so it costs nothing on touch and nothing under reduced motion.

### 5.2 Row completion — the most important animation in the product

1. `0 ms` — the state has **already** changed. The day cell's fill begins rising.
2. `0–180 ms` — the fill animates to its new fraction; the control scales `0.9 → 1` (`settle`).
3. `+60 ms` — the row's 14-day micro-strip steps its today cell to the new value.
4. `0 ms` — sound and haptic fire, fire-and-forget (§8).
5. `+260 ms` — row text drops to `--foreground-weak` over 160 ms.
6. **The row does not move, collapse or leave the list.** Completed items stay in place with a
   changed state — removing the row would break `ZF-5` (un-completing must not require a hunt) and
   destroy scroll stability mid-list.

**The fill animates its height, not its colour**, so a completion reads as *filling up* rather than
*lighting up*. That is a small thing and it is the difference between an instrument and a toy.

### 5.3 Overlays

| Surface | Enter | Exit | Scrim |
|---|---|---|---|
| Centred dialog | `{ opacity: 0, y: 10, scale: 0.97 }` → `modal` | `{ opacity: 0, y: 6, scale: 0.98 }` | `bg-background/60 backdrop-blur-sm`, plain opacity |
| Command palette | `{ opacity: 0, y: -12, scale: 0.98 }` → `palette` | `{ opacity: 0, y: -8, scale: 0.98 }` | same |
| Bottom sheet | `{ y: "100%" }` → `modal` | `{ y: "100%" }`, 200 ms | same |
| In-card panel | `{ opacity: 0, filter: "blur(4px)" }` → `panel` | reverse | none |
| Popover / peek | `{ opacity: 0, y: 4, scale: 0.96 }` → `panel`, origin at anchor edge | `{ opacity: 0, y: 2 }`, 120 ms | none |
| Undo strip | `{ opacity: 0, y: 12 }` → `modal` | `{ opacity: 0, y: 6 }`, 160 ms | none |

Container is `fixed inset-0 z-[120]` with a plain `opacity` fade; the scrim and the panel are
**siblings, never parent/child** — nesting makes the scrim inherit the panel's transform and the
blur shears.

Palette container: `flex items-start justify-center px-4 pt-[12vh]`.
Dialog container: `flex items-center justify-center px-4`.

**Focus discipline:** focus moves in on open, returns to the invoker on close, `Escape` always
closes, and for a destructive confirmation initial focus lands on the **safe** control (`F-15`).

### 5.4 Shared-layout indicators

One `layoutId` per group, `spring.control`:

```tsx
{active && (
  <motion.span
    layoutId="nav-dot"
    className="absolute inset-x-0 -bottom-1 mx-auto size-[3px] rounded-full"
    style={{ backgroundColor: "var(--accent-ember)" }}
    transition={{ type: "spring", stiffness: 420, damping: 32 }}
  />
)}
```

**Constraint:** exactly one mounted element may hold a given `layoutId` at a time, or it teleports
between holders on every render.

### 5.5 Charts

- **Mount:** bars animate `height: 0 → pct` with `chartSpring` and their stagger — inherited, and
  see §11 note 1 on why `height` is acceptable here.
- **Series change:** path `d` morphs over 220 ms `easeOut`; **axes hold position**, only tick text
  crossfades. Morphing the axis makes the chart feel unstable.
- **Range change:** plot area crossfades 150 ms; the container never unmounts (`V-ZF-02` requires
  re-render in place with configuration and scroll intact).
- **Hover/tap readout** (`V-12`) is instantaneous, no spring. A lagging crosshair reads as a broken
  chart.

### 5.6 The Activity Grid

Full spec in [`UI-UX.md`](./UI-UX.md) §6. Motion contract:

- Cells **never move.** Range and scope changes crossfade fills over 160 ms.
- Mount uses `delay: 0.004 × i` under the §4.3 cap.
- Scope segment uses `spring.control`.
- The peek popover uses `spring.panel` with `transform-origin` at the anchoring cell's edge, so it
  grows *from* the cell — the continuity cue tying popover to source.
- Month ↔ year ↔ rolling is a **crossfade**, not a layout morph. Different cell counts and
  geometries; morphing between them is noise.
- **Fill height and fill strength animate; the mark alphabet does not.** State marks
  ([`design.md`](./design.md) §5.2) appear and disappear instantly. A `MISSED` rule that fades in
  suggests the day is still deciding.

### 5.7 The running duration timer

`H-ZF-08` and `ZF-6` require a running `DURATION` habit to survive refresh, sleep and
backgrounding **without visual discontinuity**. That is a motion problem, not just a state problem.

```
elapsed        ALWAYS derived: now - persistedStartedAt. Never an incremented counter.
numeral        font-serif text-2xl tabular-nums, updated on a 1 Hz interval
fill           the day cell's fill fraction = elapsed / target
on remount     the fill is SEEKED to its current value, never animated from 0
               initial={false} on the fill — this is the same idiom as reduced motion (§9.1)
on tab hidden  the 1 Hz interval is cleared; on visible, recompute and re-seek
```

**Animating the fill from 0 on every remount is the defect this section exists to prevent.** A user
who backgrounds the app for twenty minutes and returns must see the timer where it actually is,
immediately.

---

## 6. Gesture

### 6.1 Press

Every interactive element, handled once at the document level (§8.1). ≤ 80 ms.
`scale: 0.92` icons, `0.94` discs, `active:translate-y-0 active:scale-[0.97]` pills.

### 6.2 Sheet drag-to-dismiss

```tsx
drag="y"
dragConstraints={{ top: 0 }}
dragElastic={{ top: 0, bottom: 0.6 }}
dragTransition={{ bounceStiffness: 300, bounceDamping: 24 }}
onDragEnd={(_, info) => {
  if (info.offset.y > 96 || info.velocity.y > 500) close();
}}
```

Thresholds `96 px` / `500 px·s⁻¹` are inherited tuned constants. Grab area is a full-width 44 px
band containing a 36 × 4 px handle.

**`2.5.7` compliance:** the sheet also closes via its own button, via `Escape`, and via the scrim.
Drag is never the only path.

### 6.3 Drag rotate

```ts
dragRotate.set(Math.max(-6, Math.min(6, info.velocity.x / 250)));
// spring: { stiffness: 300, damping: 30 }
whileDrag={{ scale: 1.06, boxShadow: "0 18px 40px rgba(0,0,0,0.18)", cursor: "grabbing" }}
```

Inherited exactly, used on list reorder only. Drag is deliberately **not** a primary interaction
([`design.md`](./design.md) §2.2).

### 6.4 Press-and-hold to peek

Touch equivalent of desktop hover on Activity Grid cells: **350 ms**, a 10 ms haptic tick at the
threshold, popover persists until `pointerup` or an outside tap.

**Critical ordering:** a *short tap* on a cell is the `V-11` drill-down to that day's raw event
list. Hold is the cheaper peek. The primary action stays one tap (`ZF-1`); the peek is an addition,
never a toll.

The same 350 ms hold opens the inline numeric entry on a `QUANTITATIVE` row
([`UI-UX.md`](./UI-UX.md) §5.2). **One hold gesture, one meaning: "show me the detailed form of
this thing."**

### 6.5 Hold-to-confirm

Used where an action is destructive but a modal would be disproportionate: purging one Trash item,
discarding a draft, removing one log entry.

```
hold      700 ms, linear
ring      r = 13, circumference 2πr = 81.681, strokeDashoffset from a motion value,
          svg rotated -90°, track at strokeOpacity 0.2, width 2
during    control scales to 0.94; a label appears above
release   early → progress springs back to 0 (spring.drag); nothing happens
complete  action fires + `item.deleted` sound + undo strip
tint      var(--accent-forge)
```

**Reduced-motion and keyboard path** — inherited, and better than the primary one:

```
press / Enter   arms; label reads "press ⏎ again"; 3 s timeout
press / Enter   commits
Escape          disarms
```

No radial fill is drawn under reduced motion. `touch-none` and `onContextMenu → preventDefault` on
the control so a long press does not open the OS menu.

### 6.6 Explicitly absent

No swipe-to-delete on rows (destructive, accidental, invisible, no keyboard equivalent). No
pull-to-refresh (offline-first, `D-18` — nothing to pull). No pinch-zoom on charts; zoom is a
control so it works by keyboard and pointer. No long-press context menus beyond §6.4.

---

## 7. The reward budget

| Tier | Events | Motion | Frequency |
|---|---|---|---|
| **Acknowledge** | Every log, complete, skip, rate | Fill rise + strip step (§5.2) | Dozens/day |
| **Note** | Session complete, freeze auto-applied (`H-41`), grant accepted | Banner rise + subtle sound | A few/week |
| **Celebrate** | Streak milestone | The one expressive moment | Rare by construction |

### 7.1 The milestone moment

1. The dock progress disc scales `1 → 1.24 → 1` over 520 ms.
2. Its fill holds at full, and a 1 px `--accent-clay` ring appears outside it for 1.2 s.
3. The companion glyph (§7.2) plays its flourish.
4. A banner rises above the dock. Plain copy: `"30 days."` No exclamation mark, no illustration
   ([`design.md`](./design.md) §6.4).
5. `streak.milestone` sound + `[10, 40, 10]` haptic.

**Limits:** at most **one** celebrate-tier moment per session — several milestones landing together
merge into one banner listing all of them. It never blocks input, never covers the dock, and
dismisses on the next interaction.

**Never celebrated:** a partial log, a skip, a slip, an avoidance-habit day auto-resolving at day
close (`H-31` — the user did nothing; celebrating it is dishonest), a retroactive edit, an import,
or any partner-side activity (`F-03`).

### 7.2 The companion glyph

The reference model has a small character that peeks above the dock on a slot-based idle loop and
performs a flourish when tapped. **The choreography is inherited; the character is not.**

**Anneal's companion is a single grain — one irregular polygon lifted straight out of the grain
field** ([`design.md`](./design.md) §2.1). A fragment of the material the user is working. It has
no face, no eyes and no expression.

> **The facelessness is the design, and it is a tone decision.** A face implies expression;
> expression implies evaluation; and `H-34` and `F-01` forbid this product from appearing to judge.
> A fragment of material can be *present* — it can be startled, it can rock when touched, it can
> settle when everything is done — but it can never seem to approve or disapprove. A habit tracker
> holding health-adjacent data needs exactly one warm presence, and it must be one that cannot have
> an opinion about you.

```
form           a single closed polygon, 5–7 vertices, ~27px across
               fill var(--surface-raised), stroke var(--border-strong) 1px
               one interior line — a grain boundary — in var(--foreground-faint)
poses          down: y 30 · peek: y 12 · up: y 4 · flourish: y 1
slots          ["2px", "calc(50% - 14px)", "calc(100% - 29px)"]
idle loop      first appearance   2600 + 2600·random() ms
               peek → down        1800 + 1500·random() ms
               down → peek        3600 + 4200·random() ms
               on each descent, move to a random *different* slot
slot spring    spring.companion   (stiffness 190, damping 22)
pose spring    spring.glyph       (stiffness 300, damping 26)
tap            rotate  [0, -14, 12, -8, 8, -4, 0]
               y       [0, -8, 0, -6, 0, -3, 0]
               scaleY  [1, 0.9, 1.07, 0.95, 1.05, 1, 1]
               duration 1.15 s, easeInOut, times [0,.14,.3,.48,.66,.84,1], delay 0.12
               transformOrigin: "bottom center"; plays `ui.pop`
risen          holds the `up` pose when nothing is pending and the streak is alive
```

**A rocking polygon reads as a physical object, not a creature** — which is exactly right. The
choreography (shy, intermittent, delighted to be touched) supplies all the warmth; the form
supplies none of the judgement.

Rules: `pointer-events: none` on the wrapper, `auto` on the button; `aria-hidden` on the wrapper
with an `aria-label` on the button; gated behind `useMounted()` to avoid hydration mismatch; under
reduced motion it renders **statically in the `peek` pose** and the tap plays only a
`scale [1, 0.92, 1]` over 300 ms; a flourish already in flight is never re-triggered.

**This is the product's only purely delightful element, and it is deliberate.** It reacts to
*nothing but being touched* — it never celebrates, never scolds, and **never appears in a
partner's view.**

---

## 8. Sound & haptics

`PRD §11.1` fixes the rules (`F-01`–`F-13`). This section specifies the system.

### 8.1 Architecture — inherited exactly

```
semantic name → preset → layered voices → bus gain → [shimmer] → master
                                                                    ↓
                                       gain(4.5) → DynamicsCompressor
                                       threshold −1 · knee 0 · ratio 20
                                       attack 0.003 · release 0.08
```

- **No audio files exist on web.** Every sound is synthesised at play time from oscillators and
  filtered-noise buffers. Zero network bytes, nothing to cache, nothing a strict CSP (`FE-01`) must
  permit, no asset that can 404.
- **The master gain→compressor patch is not optional.** It is what guarantees no sound is ever
  startling in a quiet room or through headphones — a hard requirement in PRD §11.1.
- **Per-play jitter** (±5–7 % on frequency and level) so repeats never sound mechanical.
- **One lazily created `AudioContext`**, first user gesture only (`F-07`).
- Voices disconnect after `longest layer + shimmer tail + 50 ms`. No leak.

**Voice types.** `ToneLayer { waveform, frequency, offset?, detune?, glideTo?, glideTime?, attack,
decay, peak }` and `NoiseLayer { filterType, filterFrequency, filterQ?, offset?, attack, decay,
peak }`. Envelopes use `setValueAtTime(1e-4)` →
`exponentialRampToValueAtTime(peak, t + attack)` →
`exponentialRampToValueAtTime(1e-4, t + attack + decay)`. Shimmer is
`{ delay, feedback, wet, lowpass }` — a feedback delay line through a lowpass.

**Document-level tactile binder** — one listener pair, not per-component wiring:

```ts
const INTERACTIVE =
  'a,button,[role="button"],[role="gridcell"],input,textarea,select,summary,[data-tactile]';

// pointerdown → ui.press   (ui.commit for [type="submit"] / [data-tactile="commit"])
// pointerup / pointercancel → ui.release
// opt out with [data-no-tactile]  (drag surfaces, grid sweeps)
// keydown: if (e.repeat) return  — a held key must never machine-gun
// typing: only for single characters, Backspace, Enter
// modifiers (meta/ctrl/alt): ignored
```

This binder is also what guarantees [`design.md`](./design.md) §12's "every press produces a
visible response" — the same listener drives the press transform.

### 8.2 Binding rules (`F-01`–`F-10`)

| Rule | Implementation |
|---|---|
| `F-02` after the write | The play call sits in the store commit's success path, never in the click handler |
| `F-03` direct action only | Behind an `isUserInitiated` flag, cleared by imports, restores, bulk ops, background recompute, retroactive edits to days before today, and every partner-originated event |
| `F-04` ≤ 1 per 300 ms | Trailing debounce per category; a bulk sequence resolves to **one** summary sound |
| `F-05` controls | Global mute + per-category toggles: completion · skip · milestone · session · notification · error. Two interactions from anywhere (`ZF-7`) |
| `F-06` OS states | `prefers-reduced-motion` also softens audio; honour silent/DND where exposed |
| `F-07` never pre-gesture | Context not created until the first gesture; a blocked `resume()` fails **silently** — no error, no toast, no console noise |
| `F-09` never sole channel | Every row of §8.3 has a mandatory visual counterpart |
| `F-10` fire-and-forget | Never awaited, never in a promise chain that gates UI, never in a React render path |

### 8.3 Anneal's semantic catalogue

Frequencies in Hz; `A`/`D`/`P` are attack/decay/peak. The `ui.*` presets are the inherited
mechanical-switch voices, carried verbatim. The semantic presets are Anneal's, built in the same
idiom.

> ### The pre-renderability constraint — binding on every row below
>
> React Native has no Web Audio API. The recorded plan
> ([`platform-parity.md`](./platform-parity.md) §7) is to **pre-render each preset to short assets
> at build time** via `OfflineAudioContext` under Node, shipping **3–4 jittered variants per
> preset** cycled at play time to preserve the "never sounds mechanical" property.
>
> **Therefore: every preset must be a pure function of its own static parameters.** A preset whose
> parameters depend on live interaction state — velocity, elapsed time, a running count, a
> scroll position, the current streak length — **cannot ship to Android and must not be
> specified.** Every row below satisfies this: each is a fixed parameter set plus per-play jitter,
> and jitter is exactly what the 3–4 variants reproduce.
>
> Two consequences worth stating, because they are easy to violate later:
> - **`task.subtask` is its own preset**, not `task.completed` scaled at runtime. A runtime gain
>   multiplier is a live parameter; a separate pre-rendered preset is not.
> - **No preset may be pitched by a value.** A "higher note for a longer streak" would be
>   unshippable — and would also break `F-01`'s prohibition on encoding judgement into feedback.

| Event | Character | Voices | Visual counterpart (`F-09`) |
|---|---|---|---|
| `habit.completed` | Brief, warm, resolves up | Sine 587.33 (A .004 D .16 P .055) + sine 880 @+.06 (D .20 P .05); shimmer .10/.18/.12/4200 | Fill rise + strip step (§5.2) |
| `habit.partial` | Same family, **unresolved** | Sine 587.33 only (D .12 P .04); no second partial, no shimmer | Fill stops short + progress rail |
| `habit.skipped` | Neutral, **level** | Sine 523.25 flat (A .012 D .13 P .038) + lowpass noise 900 Q.7 (P .02) | Mid-line rule appears |
| `habit.slip` | Matte, pitchless | Lowpass noise 700 (A .02 D .14 P .045). **No tone** — nothing to read as a wrong note | Top-edge notch + slip counter |
| `habit.avoidance.clean` | **Silent.** No preset | — | Day closes filled. `H-31`: the user did nothing; sounding it is dishonest |
| `task.completed` | Crisp, distinct from habit | Bandpass noise 2800 Q1.8 (A .001 D .016 P .10) + sine 1174.66 (D .07 P .03) | Checkbox fill + strikethrough draw |
| `task.subtask` | Markedly subtler. **Its own preset** | Bandpass noise 2800 Q1.8 (A .001 D .016 P .045), **noise only**, gain .19 | Subtask tick + parent rail |
| `task.uncompleted` | Soft reversal | `task.completed` with the tone glided 1174.66 → 880 over .09 | Strikethrough retracts |
| `review.rated` | Extremely subtle. **Off by default** (`F-01`) | Sine 1318.51 (A .002 D .045 P .018), no shimmer | Interval chip with the next due date |
| `review.strong` | Quiet, higher | Sine 1318.51 (A .003 D .09 P .03) | Rating chip + interval |
| `review.weak` | Quiet, lower, **identical envelope and level** | Sine 987.77 (A .003 D .09 P .03) | Rating chip + interval. Never red, never a downward pair |
| `session.complete` | Gentle resolution, ~500 ms | Sines 587.33/739.99/880 @ 0/.07/.14 (D .12/.14/.24); shimmer .12/.22/.16/4500 | Session summary card rises |
| `streak.milestone` | Most expressive, still restrained | Sines 587.33/880/1174.66/1760 @ 0/.05/.10/.16 (D .14→.30); shimmer .09/.30/.20/6000 | The full §7.1 moment |
| `freeze.applied` | Cool, settling, non-punitive | Sine glide 900→620 over .16 (A .006 D .22 P .045) + lowpass noise 600 (P .02) | Banner naming the date + remaining balance (`H-42`) |
| `item.deleted` | Whisper, no pitch | Lowpass noise 1100 Q.7 (A .035 D .15 P .045) | Row collapses + undo strip |
| `item.restored` | Inverse of deletion | Bandpass noise 2400 @+.04 + sine 659.25 (A .008 D .12 P .035) | Row re-enters with a brief ember edge |
| `partner.granted` | Warm, clearly not a completion | Sines 659.25 + 987.77 @+.09 (D .18/.22); shimmer wet .14 | Grant row animates into the sharing summary |
| `partner.nudge` | A knock, not a chime | Bandpass noise 1900 + 2600 @ 0/.13 (P .05/.045) | Partner chip pulses; badge increments |
| `undo` | Short reversal | Sine glide 880 → 659.25 over .07 (D .09 P .04) | Restored row + strip dismisses |
| `error` | Quiet, informational, never alarming | Sine 440 (A .006 D .10 P .035) + lowpass noise 500 (P .02) | Inline message at the point of failure. **Never a modal** |
| `sync.reconnect` | Ambient, very quiet | Sines 523.25 → 783.99 @ 0/.08 (P .03) | Offline bar retracts |
| `ui.press` | Switch downstroke | Bandpass 3100 Q2.2 (A .0008 D .011 P .17) + lowpass 420 Q.9 (D .042 P .10) + sine 168 (D .052 P .036); gain .42, jitter .06 | The press transform |
| `ui.release` | Lighter upstroke, no body | Bandpass 4900 Q2 (A .0006 D .008 P .11) + lowpass 760 Q.8 (D .02 P .045); gain .32, jitter .07 | Release transform |
| `ui.commit` | Deeper, for committing actions | Bandpass 2400 Q1.9 (D .014 P .16) + lowpass 300 Q1 (D .06 P .13) + sine 124 (D .075 P .05); gain .46, jitter .05 | The press transform |
| `ui.pop` | Bright sparkle | Sines 1760/2217/2637/3520 @ 0/.045/.09/.135 (D .09–.12, P .045→.032); shimmer .07/.35/.22/6000 | Companion flourish, shuffle settle |

**Design notes worth preserving:**

- `habit.partial` is deliberately `habit.completed` **with its resolution removed** — same first
  partial, second absent. The relationship is audible: *the same thing, not finished.* This
  satisfies `F-01`'s four-way distinction while keeping the four legibly related.
- `review.strong` / `review.weak` have **identical envelopes and identical peak gain.** Only pitch
  differs. Making the weak rating quieter, harsher or shorter would encode a value judgement into a
  memory measurement, which `F-01` forbids.
- `habit.slip` and `freeze.applied` are the two most at risk of being designed as punishment. Both
  are pitchless or downward-*cooling* rather than downward-*failing*, and neither uses the error
  voice.
- **`habit.avoidance.clean` is deliberately silent**, and the silence is the design. An avoidance
  habit succeeding is the *absence* of an action; giving it a sound would reward the user for
  nothing they did, which `H-31` and `F-03` both rule out.
- The `ui.*` trio is the inherited mechanical-switch design: a bright near-instant stem click
  layered with a low case "thock", downstroke heavier than upstroke. **Keep the jitter** — without
  it a burst of clicks sounds like a machine, not a board.

### 8.4 Haptics (`F-08`)

Independent toggle, same catalogue, same `F-02`/`F-03`/`F-04` gating.

| Pattern | Events |
|---|---|
| `8 ms` | `ui.press`, `task.subtask` |
| `14 ms` | `habit.completed`, `task.completed`, `item.restored` |
| `[6, 30, 6]` | `freeze.applied` |
| `[10, 40, 10]` | `streak.milestone` |
| `10 ms` | Peek threshold reached (§6.4) |
| **none** | `review.rated`, `review.strong/weak` — these fire dozens of times per session; haptics there are physically unpleasant |

Web: `navigator.vibrate`, feature-detected, silent no-op when absent (iOS Safari does not support
it — degrade invisibly, never surface a message). `expo-haptics` covers this directly on Android
and is richer than the web API.

### 8.5 Muted-user parity — a release gate

A user with sound and haptics off must lose **no information**. Mute everything, perform every
event in §8.3, confirm each produced a visible change. `F-09`.

### 8.6 The portability problem, stated plainly

> ⚠ **Highest-risk item in the system (`AR-09`).** React Native has no Web Audio API and cannot
> synthesise these presets at play time.
>
> 1. **Pre-render** each preset at build time using the same synthesis code under an
>    `OfflineAudioContext`, ship as RN assets. Loses per-play jitter — mitigate by rendering 3–4
>    variants per preset and cycling. **Recommended, and §8.3's constraint is written to keep it
>    available.**
> 2. Native synthesis module per platform. Highest fidelity, highest cost.
> 3. Reduced catalogue on mobile. **Rejected** — breaks `F-01`'s four-way distinction on the
>    platform where most logging happens.
>
> **The preset table must live in a plain data module with no Web Audio types in its signature**
> (`packages/design/src/sound.ts`) so option 1 stays available. A table typed against
> `OscillatorType` / `BiquadFilterType` has already made the choice by accident. See
> [`platform-parity.md`](./platform-parity.md) §7.

---

## 9. Reduced motion

`prefers-reduced-motion: reduce` is **an alternate design**, not a speed adjustment.

### 9.1 The contract — inherited

```tsx
const reduce = useReducedMotion() ?? false;

transition={reduce ? { duration: 0 } : spring.enter}
initial={reduce ? false : { opacity: 0, y: 30 }}
```

Two halves, and the second is the one usually forgotten:

- `{ duration: 0 }` — the animation resolves instantly.
- `initial={false}` — **the element never renders in its "before" state.** Without this a
  reduced-motion user still sees a flash of `opacity: 0` before the zero-duration transition
  resolves.

**This pairing is the single most valuable idiom inherited from the reference model.** Shortening
durations is not compliance; a 120 ms bounce is still a bounce.

### 9.2 What changes

| Removed | Kept | Replaced |
|---|---|---|
| Translations > 4 px, all scale/rotate | Opacity crossfades ≤ 150 ms | Hold-to-confirm radial → arm/confirm (§6.5) |
| Entrance staggers, chart bar growth | Colour transitions | Milestone → static badge |
| Companion idle loop and flourish | Focus ring | Companion → static `peek` pose |
| Pointer tilt, hover lift | The **undo countdown rail** | Texture animation → one static frame at `t = seed % 10` |
| Row completion's fill rise | Every animation's **end state** | Row completion → instant state swap |

**Note how short this list is compared with the reference model's.** Anneal's ground does not
drift, no border spins and nothing pulses, so there is far less to switch off — the grain field
needs no reduced-motion branch at all because it never moved (§1, constraint 6). **Stillness by
default means the reduced-motion path is close to the default path**, which is the strongest form
of the accessibility guarantee: fewer branches, fewer places to get it wrong.

**The undo rail is deliberately retained.** `F-17` gives 10 seconds to undo; a user who cannot see
how much remains has lost functionality, not decoration. **Motion carrying information survives
reduced motion; motion carrying feeling does not.**

### 9.3 Related preferences

| Query | Effect |
|---|---|
| `prefers-reduced-transparency: reduce` | `backdrop-filter` off, opaque surfaces ([`design.md`](./design.md) §9.1) |
| `prefers-contrast: more` | `--border` steps to `--border-strong`; `--foreground-faint` → `--foreground-weak` |
| `forced-colors: active` | Decorative fills drop to `ButtonFace`/`Canvas`; **the mark alphabet ([`design.md`](./design.md) §5.2) carries the entire meaning** |

`forced-colors` is the proof that shape encoding was necessary rather than belt-and-braces: in
Windows High Contrast the accent family does not exist at all, and the grid still reads.

---

## 10. Anti-patterns

| Anti-pattern | Why prohibited here |
|---|---|
| Scroll hijacking / smooth-scroll libraries | Dense data tool. A user scanning 400 log entries needs native scroll velocity and native find-in-page |
| Scroll-triggered reveals in product surfaces | Delays data; breaks `Ctrl+F`; interacts badly with virtualised lists |
| Animating `top` / `left` / `margin` | Layout-thrashing. Use `transform`. (`height`/`width` on chart bars is the one audited exception — §11 note 1) |
| `transition: all` | Animates properties you did not intend, including ones added later |
| Spinners replacing existing content | Content that is already correct must stay ([`design.md`](./design.md) §12.1) |
| Celebration on routine actions | Users mute products that cheer for everything. §7 |
| **Anything animating at rest** | §1 constraint 6. An idle screen costs zero frames, and that is a design commitment, not an optimisation |
| More than one `.emphasis` per screen | The emphasis marker stops meaning "most important" the moment there are two |
| Hover-only reveals | Prohibited by the PRD responsive contract; enforced by the `hover-hover` variant |
| Modal on error | `F-11`/`F-12`. Errors render inline at the point of failure |
| Motion covering a slow operation | Fix the operation. A 900 ms "delightful" transition hiding a 900 ms query is a performance bug in a costume |
| Per-canvas `requestAnimationFrame` | One shared ticker. Non-negotiable |
| Replaying a timer's fill on remount | §5.7. The fill is seeked, never re-animated |

---

## 11. Performance

Budget from `V-ZF-04`: **a chart over 5 years of daily data renders within 2 s on a mid-range
mobile device.** Motion competes with that budget and loses every argument.

### 11.1 The frame budget, and the degradation order

**Target device class:** a **2022-era mid-tier Android** — Snapdragon 6-series / Dimensity 700-class
SoC, 60 Hz display, 4 GB RAM, Chrome on Android. Not a desktop browser, and not a flagship.

| Budget | Value |
|---|---|
| Frame | **16.6 ms**, 60 fps |
| Scripting per frame during scroll or a grid pointer sweep | **≤ 8 ms** |
| Today mount → first interactive | **≤ 400 ms** |
| Activity Grid year view (365 cells) mount | **≤ 400 ms**, entrance capped at 200 ms (§4.3) |
| Compositing cost at rest | **zero** |

That last row is the one Anneal buys deliberately. Because nothing animates at rest (§1
constraint 6), an idle screen produces no frames at all. The reference model's three drifting
aura layers and its spinning conic border repaint continuously for the life of the session;
removing them ([`design.md`](./design.md) §2.2) is worth more than any micro-optimisation available
later.

**The degradation order — ranked now, in writing, so it is a design decision rather than a panic
during optimisation.** Under sustained frame pressure, drop in this order:

| # | Drop | Cost recovered | Information lost |
|---|---|---|---|
| 1 | **The grain field** → `opacity: 0` | One composited layer | **None.** It is texture |
| 2 | **Backdrop blur** → opaque surfaces via `.chrome-blur` | The most expensive per-frame effect on mid-tier GPUs | None — the fallback already exists for `@supports` and `prefers-reduced-transparency` |
| 3 | **Entity canvas textures** → one static frame at `t = seed % 10` | The shared 30 fps ticker stops | None — entities still look different from each other. Reuses the reduced-motion path, so it costs no extra code |
| 4 | **Entrance staggers** → 0 | Scheduling churn on large mounts | None |
| 5 | **Shadows** → a single 1 px `--border` edge | Paint area | Minimal — ground and surface are 5.2 L\* apart by design, so cards still separate |
| — | **Never degraded** | — | Day-cell fills and the mark alphabet · the undo countdown rail · focus rings · `tabular-nums` · every state indicator. **These carry information, and information is not a performance lever.** |

### 11.2 Rules

1. **Compositor-only properties on hot paths** — `transform`, `opacity`, `filter`. Nothing else
   animates during scroll, drag, or a pointer sweep across the grid.

   > **Note 1 — the audited exception.** Chart bars animate `height` (and the stacked bar animates
   > `width`). This is inherited and retained because it is a **mount-only, bounded** animation on
   > ≤ 45 sibling elements inside a fixed-height flex container, so the layout invalidation is
   > contained and does not recur. It must **not** be used for continuously updating charts,
   > virtualised lists, or anything animating during scroll. Where a chart updates live, animate
   > `transform: scaleY()` from a bottom origin instead.

2. **`will-change` on interaction start, removed on end.** There is no standing exception — the
   grain field does not need one, because it never transforms.
3. **Never per-element `rAF`.** One shared 30 fps ticker, paused on `document.hidden`, gated per
   element by visibility.
4. **Virtualise above 100 rows.** Below that, `content-visibility: auto` + `contain-intrinsic-size`
   — and prefer it to `IntersectionObserver` inside any transformed or filtered subtree, where IO
   is unreliable (§12).
5. **Charts animate on mount and on change, never on scroll.**
6. **Cap simultaneous animated elements at ~45** outside the Activity Grid; the grid is exempt
   because its cells animate `opacity` and `background-color` only.
7. **The peek popover is one reused node**, repositioned — not 365 mounted popovers.
8. **Audio is fire-and-forget** (`F-10`), never in a render path.
9. **Nothing animates while the tab is hidden.** The undo countdown pauses and resumes with its
   remaining time intact; the duration timer's interval is cleared and re-seeked on visibility
   (§5.7).
10. **Measure, do not assume.** Every smoothness claim is verified with a real performance-panel
    trace on a throttled profile (§13) — never by describing a screenshot.

Cross-reference: the `vercel-react-best-practices` skill's render and bundle rules apply to every
animated component; its list-performance rules and `vercel-react-native-skills`'
`animation-gpu-properties` / `animation-derived-value` rules are the RN-side equivalents
([`platform-parity.md`](./platform-parity.md) §6).

---

## 12. Engineering failure modes

Each of these cost real debugging time in the reference implementation. Recorded so they are not
rediscovered.

| Symptom | Cause | Fix |
|---|---|---|
| Absolutely-positioned siblings drift apart by one element width | In a flex container each abspos child gets its own static position | Pin with `left: 50%`, bake the centring offset into the transform |
| An overlay's content never swaps | `AnimatePresence mode="wait"` nested inside another `AnimatePresence` — the inner exit blocks forever | Never nest them; hoist presence to one level |
| Hydration mismatch on animated nodes | Motion values rendered during SSR | Gate with `useMounted()` backed by `useSyncExternalStore` |
| `set-state-in-effect` lint **error** | React Compiler rules are errors, not warnings | Client-only values via `useSyncExternalStore`; react to a prop change **during render** (`if (last !== prop) { setLast(prop); … }`); assign refs in effects, never during render |
| A lazy list stays blank | `IntersectionObserver` inside a transformed/filtered subtree | `content-visibility: auto` + `contain-intrinsic-size` |
| A list renders but is empty after a mutation | Store mutated an array in place; `useMemo` never saw a new reference | Clone every collection on mutate — **including any added later** |
| Frame drops with many animated surfaces | Per-element rAF loops | One shared ticker, `document.hidden`-aware, visibility-gated |
| Shared-layout element teleports | Two mounted elements holding the same `layoutId` | Exactly one holder at a time |
| Held key machine-guns audio | `keydown` repeats | `if (e.repeat) return` |
| Text renders with a missing space | JSX drops whitespace across a line break after `{expr}` | Use a template literal |
| A callback ref goes stale inside a timer loop | Reading a ref during render to keep a callback fresh | Assign `latest.current = cb` in an effect; read it inside the timer |
| Bundler cache corruption, missing artefacts | Build cache directory deleted while the dev server was running | Stop the server first |
| A running timer jumps backwards after backgrounding | An incremented counter rather than a wall-clock derivation | §5.7 — always `now - persistedStartedAt`, and seek the fill |

---

## 13. Verification

Motion is felt, so "it compiles" proves nothing.

1. **Intent map** — every new animation has a §3 row, or it is deleted.
2. **Rest check** — load every screen, leave it idle for 30 s, record a performance trace.
   **Expect zero frames.** Any repaint at rest is a defect (§1 constraint 6).
3. **Reduced motion** — toggle the OS setting and walk every flow. Confirm **no flash of the
   pre-animation state** (§9.1) and that every state change is still perceivable.
4. **Keyboard** — every gesture has a keyboard path. Focus enters and returns correctly for every
   overlay. Focus visible at all times.
5. **Touch** — every `hover-hover` behaviour has a verified touch equivalent.
6. **Overflow** — `document.documentElement.scrollWidth <= window.innerWidth` at 320, 375, 768,
   1024, 1440, 2560 px, **including mid-animation** — an entrance translating 30 px can create
   transient overflow a static check misses.
7. **Trace on the target device class** (§11.1), not a desktop browser: Today mount, a completion
   tap, the Activity Grid year view mount, a grid pointer sweep, a chart range change. No long
   tasks attributable to animation.
8. **Degradation rehearsal** — force each level of §11.1's order and confirm no information is
   lost at levels 1–5.
9. **Interruptibility** — tap five rows in under a second. All five record; nothing queues,
   replays or drops.
10. **Timer continuity** — start a `DURATION` habit, background the app for 5 minutes, return.
    The numeral and the fill must both be correct **and must not animate from zero** (§5.7).
11. **Muted parity** — sound and haptics off; every §8.3 event still produces a visible change.
12. **Sound node counting** — patch `AudioContext.prototype.createOscillator` and
    `createBufferSource` and assert the node counts per preset match §8.3. This is how you test
    audio without listening to it.
13. **Pre-render dry run** — render every §8.3 preset through `OfflineAudioContext` under Node and
    confirm each produces a finite buffer with no dependency on live state (§8.3, §8.6).
14. **Assert numbers, not appearance.** Where screenshots are unavailable, read
    `getBoundingClientRect()` and computed transforms and compare against the tokens. **Never
    describe a visual result that was not measured.**
