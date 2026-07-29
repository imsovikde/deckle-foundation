# Product rules

Condensed from `PRD_Anneal.md`. Read the PRD section before implementing anything in a module.

## Zero friction (PRD §1.3) — principle zero

> It outranks feature richness, analytical depth, and visual sophistication. Where any requirement conflicts with it, **escalate explicitly** — never resolve it silently in favour of the heavier option.

| ID | Rule |
|---|---|
| ZF-1 | **One-tap primary log.** Completing a habit, completing a task, and rating a review are each a single interaction from Today. No confirmation, no modal, no navigation. |
| ZF-2 | **Two-tap secondary log.** Skip, partial log, quantitative entry, start timer — at most two interactions from Today. |
| ZF-3 | **Never block on optional input.** Notes, ratings, reasons, tags, units are always optional and always addable after the fact. |
| ZF-4 | **Never block on correctness.** Retroactive, out-of-order, and against-archived logging are all permitted. Correct and explain afterwards; do not refuse up front. |
| ZF-5 | **Never confirm a reversible action.** Confirmation is reserved for destructive operations only. |
| ZF-6 | **Never lose in-progress work.** Drafts, running timers, half-finished review sessions persist continuously through refresh, crash, closed tab, backgrounded app. |
| ZF-7 | **Three-tap reachability.** Every feature area is reachable within three interactions from any other, at every viewport including 320px. |

Target: median time from app open to first recorded log **≤ 3 seconds**.

## The four principles most likely to be violated by accident

1. **The log is sacred.** Raw events are never destroyed, never aggregated away, never rewritten in place. Corrections create new versions; deletions create tombstones.
2. **Derived, not stored.** Streaks, scores, "overdue", retention, adherence are computed from the log. Never a column.
3. **Granular control over everything.** Every *individual log entry* — not merely every habit or task — is independently viewable, editable, deletable, restorable, at any age.
4. **Reward recovery, not just perfection.** Streak mechanics that punish a single miss cause abandonment. The worst outcome of a bad week is a smaller number, never lost progress.

## Information architecture (PRD §4)

Navigation is **flat by design**. Top-level areas: Dashboard (Today / Activity Grid / Quick Stats) · Habits · Tasks · Study · Insights · Partners · Trash · Settings.

- **IA-01** — Today is the default landing surface on every launch. It aggregates all three modules and every item on it completes in place.
- **IA-02** — Persistent primary navigation exposing all top-level areas at every viewport width, never behind more than one interaction on mobile.
- **IA-03** — Global quick-add from every screen: habit log, task, or study session without leaving context.
- **IA-05** — Deep navigation preserves scroll position, filter state, and expansion state on return.
- **IA-07** — No area, and no action within one, is more than three interactions from any other.

## Modules

| Module | Question it answers | Key spec |
|---|---|---|
| Habits | *Am I becoming the kind of person who does this consistently?* | PRD §5. Streak logic §5.7, grace handling §5.8. |
| Tasks | *What must get done, and did it?* | PRD §6. Historical stats must survive edits (§6.4). |
| Study | *Do I actually still know this?* | PRD §7. **FSRS** — a fitted memory model with a parameter optimiser, not an interval multiplier (§7.5). Calibration error target < 5pp. |
| Visualization | Any metric × any compatible chart type | PRD §8. Generic metric registry; nothing hardcoded, nothing discarded, nothing summarised away. §8.6 statistical honesty rules. |
| Partners | 1:1 consented accountability | PRD §9. Granular per-entity, per-tier, per-range grants. Mirrored dashboard. No feed, no groups, no stranger discovery. |

## Responsive contract (PRD G7, §16)

- **Mobile is the reference implementation**, not a scaled-down desktop.
- Fully functional and visually complete from **320px to 2560px+**.
- **No feature hidden, disabled, or degraded on any viewport.**
- Hover-only affordances are prohibited — they do not exist on touch.
- Every control operable by touch, mouse, and keyboard.
- Must remain fully usable with an on-screen keyboard open at 320px.
- Feature parity at 320px is verified in automated testing.

## Time (PRD §13.1)

All timestamps UTC ISO-8601 with a captured IANA timezone. Display conversion happens at the presentation layer only. `attributedDay` is **frozen at write** and never recomputed when the user travels or changes their home timezone.

## Explicitly out of scope

No visual design spec in the PRD (belongs to a DRD). No cloud sync in v1 — only forward-compatibility. No native app in v1 — only architectural readiness. No public feed, groups, or many-to-many sharing. **No monetisation, and data export must never sit behind a paywall.** No AI features, though the data model must not preclude them.
