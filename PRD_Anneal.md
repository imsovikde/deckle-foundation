# Product Requirements Document (PRD) — Anneal

**Version:** 2.0 (Merged)
**Date:** 2026-07-24
**Status:** Draft — Awaiting Stakeholder Approval
**Audience:** Product, Engineering, Design, QA

**Companion document:** Technical Requirements Document (TRD), maintained separately. Where this document and the TRD disagree on any security-relevant point, **the TRD governs** and this document must be amended.

**Scope of this document:** product vision, user problems, functional requirements, business logic, data rules, user flows, edge cases, and success metrics.

**Explicitly out of scope:** all visual design — colours, typography, layout, component styling, iconography, motion, and UI aesthetics of any kind. Also out of scope: framework and library selection, security implementation, and infrastructure design.

> **Naming:** the product is named **Anneal**. It is referred to throughout this document as **Anneal**.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Goals & Non-Goals](#2-goals--non-goals)
3. [User Personas](#3-user-personas)
4. [Information Architecture](#4-information-architecture)
5. [Module 1 — Habit Tracker](#5-module-1--habit-tracker)
6. [Module 2 — To-Do List Tracker](#6-module-2--to-do-list-tracker)
7. [Module 3 — Study Tracker](#7-module-3--study-tracker)
8. [Cross-Module: Universal Data Visualization Engine](#8-cross-module-universal-data-visualization-engine)
9. [Accountability Partner System](#9-accountability-partner-system)
10. [Username & Account Lifecycle](#10-username--account-lifecycle)
11. [Interaction & Feedback Logic](#11-interaction--feedback-logic)
12. [Import / Export](#12-import--export)
13. [Data & Logic Rules](#13-data--logic-rules)
14. [Edge Cases](#14-edge-cases)
15. [Success Metrics](#15-success-metrics)
16. [Technical Constraints & Architectural Guardrails](#16-technical-constraints--architectural-guardrails)
17. [Future Considerations](#17-future-considerations)
18. [Assumptions, Resolved Conflicts & Open Questions](#18-assumptions-resolved-conflicts--open-questions)

---

## 1. Overview

### 1.1 Product summary

Anneal is a single-account personal operating system for **doing, finishing, and remembering**. It unifies three modules that most people currently split across three separate applications:

| Module | Question it answers | Time horizon |
|---|---|---|
| **Habit Tracker** | *Am I becoming the kind of person who does this consistently?* | Repeating, indefinite |
| **To-Do List Tracker** | *What must get done, and did it?* | Discrete, finite |
| **Study Tracker** | *Do I actually still know this?* | Repeating, scheduled by forgetting rather than by calendar |

The three modules are **separate in purpose but unified in substrate**: one account, one dashboard, one event log, one visualization engine, one export file, one sharing system. An **Accountability Partner System** layers consented, granular social motivation across all three.

Two capabilities differentiate Anneal from the crowded habit-tracker market:

1. **A universal visualization engine.** Every data point, from any module, from day one, is a first-class queryable metric. The user picks *any* metric and *any* chart type. Nothing is hardcoded, nothing is discarded, nothing is summarised away.
2. **Granular accountability partnerships.** Not a social feed, and not an all-or-nothing "share my profile" switch. The user chooses precisely which habits, which subjects, which task lists, at what depth, over what historical range, are visible to each partner — and the partner sees that data in the *same* dashboard and chart interface the owner uses.

### 1.2 Problem statement

| Problem | Consequence for the user |
|---|---|
| **Fragmentation.** Habits, tasks, and revision live in separate apps with separate data. | The user cannot answer cross-cutting questions such as "do I complete more tasks in weeks when I hit my sleep habit every day?" |
| **Locked, shallow analytics.** Apps ship a fixed set of charts and aggregate history into monthly rollups, discarding the raw log. | The user's data becomes *less* valuable the longer they use the product — the opposite of what should happen. |
| **All-or-nothing social.** Sharing means either a public profile or nothing at all. | The users who would benefit most from accountability refuse it, because sharing a fitness habit should not require sharing a mental-health habit. |
| **Study tools that measure effort, not retention.** Most "study trackers" are stopwatches. | The user logs 40 hours and still fails, because time-on-page is a poor proxy for recall. |
| **Friction.** Logging takes too many taps, navigation buries the thing the user opened the app to do, and confirmation dialogs interrupt every action. | The user stops logging. A tracker that is not used is worth nothing, however good its analytics are. |

### 1.3 Governing principle: ZERO FRICTION

> **Zero friction is the single most important principle in this document. It outranks feature richness, analytical depth, and visual sophistication. Where any requirement in this PRD conflicts with zero friction, the conflict must be escalated and resolved explicitly — never resolved silently in favour of the heavier option.**

Zero friction has two distinct halves, and both are binding:

**A. Zero friction entering data.**
Logging a habit, completing a task, logging a study session, and rating a recall must each be achievable in **one interaction from the primary surface**, with no intermediate screen, no mandatory field beyond the one being logged, no confirmation step, and no blocking dialog. Data entry is the product's heartbeat; every tap between the user's intent and the recorded fact is a tap at which the user gives up.

**B. Zero friction navigating.**
Moving between and within every feature area — habits, tasks, study, the visualization engine, the accountability system, and settings — must be direct and predictable. No feature may be reachable only through a chain of three or more navigations. No feature may exist on desktop but not mobile. No common action may require the user to leave their current context and lose their place.

**The seven concrete rules that make this checkable:**

| ID | Rule |
|---|---|
| **ZF-1** | **One-tap primary log.** Completing a habit, completing a task, and rating a review are each a single interaction from the Today view. No confirmation, no modal, no navigation. |
| **ZF-2** | **Two-tap secondary log.** Skipping, partial-logging, quantitative entry, and starting a timer are each at most two interactions from the Today view. |
| **ZF-3** | **Never block on optional input.** Notes, ratings, reasons, tags, and units are always optional and always addable *after* the fact. A log entry is never rejected for missing an optional field. |
| **ZF-4** | **Never block on correctness.** Retroactive logging, out-of-order logging, and logging against an archived or out-of-schedule entity are all permitted. Anneal corrects and explains afterwards; it does not refuse up front. |
| **ZF-5** | **Never confirm a reversible action.** Confirmation is reserved for destructive operations (§11.2). Completing, skipping, editing, archiving, and reordering are never confirmed. |
| **ZF-6** | **Never lose in-progress work.** All partial input — drafts, running timers, half-finished review sessions — persists continuously. Nothing is lost to a refresh, a crash, a closed tab, or a backgrounded app. |
| **ZF-7** | **Three-tap reachability.** Every feature area is reachable within three interactions from any other feature area, on every viewport width including 320 px. |

Each module's functional requirements below carries an explicit **Zero-Friction Requirements** subsection restating these rules in that module's concrete terms. They are testable, and §15.5 defines the metrics that detect when they are being violated in production.

### 1.4 Product principles

These are binding. Where a requirement is ambiguous, resolve it in favour of the principle.

1. **Zero friction first.** See §1.3. This is principle zero and it outranks the rest.
2. **The log is sacred.** Raw event data is never destroyed, never aggregated away, never rewritten in place. Corrections create new versions; deletions create tombstones.
3. **Derived, not stored.** Streaks, scores, "overdue", retention, and adherence are *computed from* the log and are never the source of truth. Any correction to history produces a fully consistent recomputation.
4. **Granular control over everything.** Every individual log entry — not merely every habit, task, or subject — is independently viewable, editable, deletable, and restorable, at any age.
5. **Privacy is opt-in, granular, and revocable.** Nothing is shared by default. Accepting a partnership shares zero data until an explicit grant is made.
6. **Reward recovery, not just perfection.** Streak mechanics that punish a single miss cause abandonment. The worst outcome of a bad week is a smaller number, never lost progress.
7. **Mobile-first, fully responsive.** Mobile is the primary design target and the reference implementation. Desktop is a full-fidelity expansion of it, never a superset with mobile-only omissions.
8. **Local-first, sync-ready.** Anneal is fully usable with no network. Every schema decision must nonetheless remain forward-compatible with a future sync engine.
9. **One codebase, two form factors, three modules.** Business logic is shared, never duplicated.

---

## 2. Goals & Non-Goals

### 2.1 Goals

| # | Goal | Success signal |
|---|---|---|
| **G0** | **Make logging and navigation effectively frictionless.** | Median time from app open to first recorded log ≤ 3 seconds; ZF-1 through ZF-7 all pass automated verification. |
| G1 | Deliver a habit tracking system with retroactive editing, honest streak logic, grace handling, and per-entry CRUD. | Median 30-day adherence ≥ 65% among active users. |
| G2 | Deliver a task management system with priorities, subtasks, recurring tasks, and historical statistics that survive edits. | On-time completion rate ≥ 60%. |
| G3 | Deliver a science-based study tracker implementing active recall and the **FSRS** scheduler — a fitted memory model, not an interval multiplier — that converts effort into measured, calibrated retention. | Rising rolling retention score, and scheduler calibration error (predicted vs. actual recall) < 5 pp, among users with ≥ 30 scheduled reviews. |
| G4 | Build a universal visualization engine that can chart ANY tracked metric in ANY compatible chart type without new engineering work. | ≥ 40% of week-4 retained users have built or opened a custom chart. |
| G5 | Build a 1:1 accountability partner system with granular sharing, username search, mirrored dashboards, and gamification. | ≥ 30% of week-4 users have ≥ 1 accepted partnership; < 2% of partnerships end in a block. |
| G6 | Guarantee permanent, lossless personal data ownership via full JSON import/export with conflict resolution. | Export round-trips with zero data loss; 100% of day-1 raw events remain queryable. |
| G7 | Be 100% responsive from 320 px to 2560 px+, mobile-first, with no feature hidden or disabled on any viewport. | Full feature parity verified at 320 px in automated testing. |
| G8 | Keep the architecture ready for a future React Native Android/iOS client via a shared, platform-agnostic TypeScript business logic layer. | The shared logic package builds and passes its full test suite for the React Native target in CI, from day one. |
| G9 | Prove that partnership measurably improves consistency. | Partnered users show ≥ 15 percentage points higher 30-day adherence than matched solo users. |

### 2.2 Non-Goals

| # | Non-Goal | Rationale |
|---|---|---|
| NG1 | No visual design specification — colours, typography, layout, component styling, motion. | Belongs in the Design Requirements Document. |
| NG2 | No cloud sync design or implementation. | ~~Deferred. Only forward-compatibility constraints are specified (§12.4).~~ **SUPERSEDED 2026-07-31 — see §2.3 and D-19.** |
| NG3 | No security implementation detail — auth mechanics, encryption, data isolation enforcement. | Belongs in the TRD. Product-level rules are stated here; technical enforcement is specified there. |
| NG4 | No framework, library, or third-party dependency selection. | ~~Implementation decision.~~ **SUPERSEDED 2026-07-31 — see §2.3.** |
| NG5 | No native mobile app in this phase. | ~~v1 is a responsive web application (G7). Architecture must not preclude it (G8).~~ **SUPERSEDED 2026-07-31 — see §2.3 and AR-11.** |
| NG6 | No public social feed, groups, many-to-many sharing, or discovery among strangers. | Partnerships are pairwise and consented. Directly conflicts with Principle 5. |
| NG7 | No monetisation, billing, plan tiers, entitlements, or premium-gated features. | Nothing in this document assumes a paywall. **Data export must never sit behind one.** |
| NG8 | No AI features (auto-generated review items, coaching, summarisation). | Out of scope. The data model must not preclude it. |
| NG9 | No wearable, calendar, or third-party integrations. | The JSON export is the only interoperability surface in v1. |
| NG10 | No rich text, file attachments, or image uploads in notes. | Notes are plain text in v1, keeping the export schema portable. |
| NG11 | No localisation. English-only v1. | Data model stores stable enum codes, never user-facing English strings, so i18n remains possible. |

### 2.3 Superseded non-goals — amendment of 2026-07-31

> **Why this amendment exists.** `NG1`–`NG11` were written to bound a *first* release before any
> implementation existed. Three of them now block the production roadmap (`docs/roadmap.md`) and
> are withdrawn. **The rows above are retained, never deleted** — `NG7` and `NG8` are cited by live
> rules (`H-46`, `IE-10`, `TRD:DC-04`) and removing an ID other rules reference is how a
> requirement set silently rots. Only the *position* changes.

| Non-goal | Status | Replaced by | Reason |
|---|---|---|---|
| **`NG2`** — no cloud sync | **Withdrawn** | **`D-19`**, **`D-20`** | Real-time propagation is now a v1 requirement. §12.5 (`IE-30`–`IE-36`) already made the schema ready; only the prohibition was in the way. §17.1 is promoted from "future" to `D-19` |
| **`NG4`** — no framework selection | **Withdrawn** | `TRD:C-1`–`C-5`, `CLAUDE.md` Stack | Factually obsolete. The stack is chosen: TypeScript 5.9, Node 22, Next.js 16 / React 19, PostgreSQL 15+ (Supabase-hosted), Zod, Vitest |
| **`NG5`** — no native mobile app | **Withdrawn** | **`AR-11`** | Resolves the open conflict recorded in `docs/design-system/platform-parity.md` §1. `apps/mobile` is a v1 target, not a v2 plan |

**Non-goals that remain binding, and what depends on them.** These were reviewed in the same
amendment and deliberately kept:

| Non-goal | Why it stays |
|---|---|
| `NG1`, `NG3` | Correct delegations to the DRD and TRD. Neither constrains implementation |
| **`NG6`** — no public feed, groups, many-to-many, stranger discovery | Partnerships are pairwise by design. Every `P-01`–`P-61` rule assumes it, and it is the product-level control behind threat profiles `TRD:AT-3` and `TRD:AT-9` |
| **`NG7`** — no monetisation | Reaffirmed by the product owner on 2026-07-31. `H-46` (freeze tokens are never premium) and `IE-10` (export never gated) both cite it |
| **`NG8`** — no AI features | `TRD:DC-04` cites it directly: no feature may mine, index, classify or derive metrics from SENSITIVE free text |
| **`NG10`** — plain-text notes only | `TRD:FE-04`, `TRD:IM-14` and `TRD:OS-07` all depend on it. Relaxing it requires a rich-text/upload threat model that does not exist |
| `NG9`, `NG11` | Not blocking. Tracked in `docs/roadmap.md` under Deferred |

---

## 3. User Personas

### P1 — The Habit Builder *(primary)*

Mid-20s knowledge worker or recent graduate. Has started and abandoned four habit apps. Owns a gym membership used about 40% of the time.

- **Goal:** build consistent daily routines — exercise, reading, sleep.
- **Pain point:** existing apps feel punishing. One missed day resets a 60-day streak, and the motivation goes with it.
- **Needs:** one-tap logging, retroactive logging (they forget to *log*, not to *do*), a non-judgemental skip, grace for genuine misses, and a long-run trend that outweighs short-run guilt.
- **Failure mode to design against:** streak break → abandonment. Hence day boundaries, skips, auto-applied freezes, and comeback recognition (§9.5).

### P2 — The Serious Student *(primary)*

Exam candidate or self-learner carrying 4–8 subjects over 6–18 months. Currently uses a stopwatch app plus a flashcard app plus a paper revision timetable.

- **Goal:** know what to revise today, and know whether it is sticking.
- **Pain point:** logs 40 hours a week and still cannot predict exam performance.
- **Needs:** subject/topic hierarchy, a due-review queue, confidence ratings that adjust scheduling, both timer and manual session entry, retention trend per subject.
- **Failure mode to design against:** the review-debt avalanche after a break — the single most common reason people quit spaced repetition. Hence load caps and the recovery plan (§7.6).

### P3 — Annealivity Juggler *(primary)*

Early-30s freelancer or operator. 40+ open tasks, many recurring admin items, plus personal habits and a learning goal.

- **Goal:** stop things falling through the cracks, and see one unified picture.
- **Pain point:** runs three separate apps and cannot correlate them.
- **Needs:** due dates, priorities, subtasks, recurring tasks, and a carry-over metric that most task apps refuse to show.

### P4 — The Accountability Pair *(relationship persona)*

Two users — friends, a couple, a study duo, or a coach and coachee — who opt into mutual visibility. Often long-distance.

- **Goal:** hold each other accountable without surveillance.
- **Pain point:** screenshotting habit apps at each other is awkward, lossy, and unsustainable.
- **Needs:** per-item sharing (share the gym habit, not the journaling habit), asymmetric grants, mirrored dashboards, low-friction positive nudges, and immediate total revocation.
- **Failure mode to design against:** the coach/coachee dynamic degrading into surveillance or shaming. Hence rate-limited nudges, cooperative rather than competitive streaks, and no punitive comparison (§9.6).

### P5 — The Quantified-Self Tinkerer *(secondary, high-advocacy)*

Wants the raw data. Will export it. Will build a chart of "average study session length on days I completed my morning habit."

- **Goal:** never be locked in; slice anything by anything.
- **Needs:** the generic event model (§8.3), the chart builder (§8.2), and the complete JSON export (§12.1).
- **Why they matter:** this persona is the reason the universal data model exists, and is the product's word-of-mouth engine.

---

## 4. Information Architecture

Navigation is **flat by design** (ZF-7). Every top-level area is one interaction away from every other on all viewports.

```
Account
├── Dashboard  ....................... default landing surface
│   ├── Today          — every habit occurrence, task, and review due today,
│   │                    across all three modules, each completable in place (ZF-1)
│   ├── Activity Grid  — calendar-style intensity view (combined or per-module)
│   └── Quick Stats    — streaks, adherence, review debt, backlog
├── Habits
│   ├── Active list  →  Habit detail  →  Log history  →  Individual entry edit
│   └── Archived
├── Tasks
│   ├── Lists / Inbox  →  Task detail  →  Subtasks
│   ├── Filters (priority, due, status, tag) — non-destructive, shareable as saved filters
│   └── Completed archive
├── Study
│   ├── Subjects  →  Subject detail  →  Topics  →  Review Items
│   ├── Review Queue (due today)      — enters the session runner in one tap
│   ├── Session Runner (active recall)
│   └── Manual Session Logger
├── Insights
│   ├── Chart Builder (any metric × any compatible chart type)
│   ├── Saved Views
│   └── Dashboards (user-composed collections of saved views)
├── Partners
│   ├── Search
│   ├── Requests (incoming / outgoing)
│   ├── Active partners  →  Partner Dashboard (mirrored view of shared data)
│   └── Sharing Manager ("what can each partner see?" — one screen, §9.4)
├── Trash  ............................ soft-deleted items, restorable
└── Settings
    ├── Account & Username
    ├── Time (home timezone, day boundary, week start)
    ├── Sound & Feedback
    ├── Notifications & Reminders
    ├── Import / Export
    └── Data Management (rebuild derived data, delete account)
```

### 4.1 Navigation requirements

| ID | Requirement | Priority |
|---|---|---|
| IA-01 | **Today is the default landing surface** on every launch. It aggregates all three modules and every item on it is completable in place without navigation. | Must |
| IA-02 | A persistent primary navigation affordance exposes all top-level areas (Dashboard, Habits, Tasks, Study, Insights, Partners, Settings) at every viewport width. It is never collapsed behind more than one interaction on mobile. | Must |
| IA-03 | A **global quick-add** is available from every screen and can create a habit log, a task, or a study session without leaving the current context. | Must |
| IA-04 | **Global search** covers entity names, notes, and tags across all three modules from one input, reachable in one interaction. | Should |
| IA-05 | Deep navigation preserves context: returning from a detail view restores the previous scroll position, filter state, and expansion state. | Must |
| IA-06 | Filters, sorts, and date ranges persist per area across sessions, so the user does not reconfigure their view on every visit. | Should |
| IA-07 | No feature area, and no action within one, may require more than three interactions to reach from any other area (ZF-7). | Must |

---

## 5. Module 1 — Habit Tracker

### 5.1 Model

A **Habit** is a recurring commitment evaluated per period. It produces **Occurrences** (one per scheduled period), each of which resolves to exactly one **Occurrence State**. Streaks and adherence are derived from the sequence of states — never stored as authoritative facts.

**Occurrence States:** `PENDING`, `COMPLETED`, `PARTIAL`, `SKIPPED`, `FROZEN`, `MISSED`, `PAUSED`, `NOT_SCHEDULED`.

### 5.2 Habit types

| Type | Definition | Success condition | Example |
|---|---|---|---|
| `BINARY` | Done / not done | One completion event exists for the occurrence | *Make the bed* |
| `QUANTITATIVE` | Numeric target with a direction | `sum(value) >= target` (build) or `<= target` (limit) | *Drink 8 glasses*; *≤ 30 min social media* |
| `DURATION` | Time target, by timer or manual entry | `sum(minutes) >= target` or `<= target` | *Meditate 15 min* |
| `CHECKLIST` | Composite of N sub-items | All required sub-items done, or `>= minRequired` | *Morning routine: water, stretch, journal* |
| `AVOIDANCE` | A habit of **not** doing something | Occurrence **auto-resolves to `COMPLETED`** at day close unless the user logs a slip | *No smoking*; *No doomscrolling in bed* |

> **Merged decision — `AVOIDANCE` is a first-class type.** Modelling "quit" habits as binary habits the user must affirmatively tick every day inverts the natural interaction: success is the default state and only failure requires action. Requiring a daily tap to record *not* doing something is friction with no informational value (ZF-1). This type is the single largest habit category absent from most trackers.

> **Merged decision — comparator direction is explicit.** Every `QUANTITATIVE` and `DURATION` habit declares `>=` (build) or `<=` (limit). Without it, "keep social media under 30 minutes" is unrepresentable and every numeric habit is implicitly a build habit.

### 5.3 Functional Requirements — CRUD & lifecycle

| ID | Requirement | Priority |
|---|---|---|
| **H-01** | **Create Habit.** Name (required, ≤ 100 chars), description (optional, ≤ 500 chars), type + type config (target, unit, comparator, checklist items), schedule, tags, custom fields, start date (default today), optional end date, optional reminders. **Only the name and type are required**; every other field has a working default (ZF-3). | Must |
| **H-02** | **Quick-create.** A habit can be created from a name alone, from the global quick-add, in one interaction. Type defaults to `BINARY`, schedule to `DAILY`, start date to today. All defaults are editable later without data loss. | Must |
| **H-03** | **Edit Habit.** Every field is editable at any time, including after months of history. Edits never destroy history. | Must |
| **H-04** | **Effective-dated definition changes.** Editing a habit's schedule, type, target, or comparator creates a new **definition version** with an `effectiveFrom` date (default: start of the current logical day, user-adjustable). Historical occurrences are always evaluated against the version in force on that date. **Editing a habit must never rewrite the past.** The habit detail view indicates that a definition change occurred on date X, so a step change in the adherence trend is explicable. | Must |
| **H-05** | **Archive Habit.** Stops generating occurrences from the archive date; removed from active lists and adherence; retains all history; remains fully chartable; unarchivable at any time. Archiving is non-destructive, requires **no confirmation**, and has no undo window (ZF-5). | Must |
| **H-06** | **Delete Habit.** Soft delete, confirmed once, reversible (§11.2). Cascade-soft-deletes the habit's log entries under a shared `deletionBatchId`. | Must |
| **H-07** | **Log Entry CRUD.** Every individual log entry, past or present, is independently **viewable, editable, and deletable** — value, unit, note, rating, checklist sub-item states, and the attributed date/time. Editing a past entry recalculates streaks and statistics retroactively and deterministically. | Must |
| **H-08** | **Retroactive Logging.** Users can log for any past date, with no limit on how far back, including dates before the habit's start date — in which case Anneal offers to extend the start date rather than rejecting the entry (ZF-4). | Must |
| **H-09** | **Bulk Operations.** Select a date range or multiple dates to mark complete, skip, or delete in one action. Shows a preview of exactly how many occurrences will be affected; undoable as a **single batch**. | Should |
| **H-10** | **Duplicate Habit** (configuration only, not history). | Could |
| **H-11** | Habit names need not be unique. A duplicate name surfaces a non-blocking notice offering to open the existing habit; it never prevents creation (ZF-4). | Should |
| **H-12** | Manual reordering is supported and the order is stored per user, not derived from creation date. | Should |
| **H-13** | `QUANTITATIVE` habits carry a free-text unit label stored **with each log entry**, so units are never ambiguous in historical charts even if the habit's unit is later changed. | Must |
| **H-14** | `CHECKLIST` habits support per-item required/optional flags and a `minRequired` count for partial credit. | Should |
| **H-15** | `AVOIDANCE` habits record slips as first-class events with optional count, note, and trigger tag, making "slips per week" and "time since last slip" chartable metrics. | Must |

### 5.4 Zero-Friction Requirements — Habits

| ID | Requirement | Verification |
|---|---|---|
| **H-ZF-01** | Completing a `BINARY` habit from the Today view is **one interaction**. No modal, no confirmation, no navigation, no toast that blocks the next action. | Interaction-count test at 320 px |
| **H-ZF-02** | Skipping is **at most two interactions** (skip → optional reason, where the reason is dismissible and the skip is already recorded before the reason is offered). | Interaction-count test |
| **H-ZF-03** | Logging a `QUANTITATIVE` habit offers a one-tap increment for the common case (+1, or +target) alongside exact numeric entry. | Interaction-count test |
| **H-ZF-04** | Starting and stopping a `DURATION` timer is one interaction each, from the Today view. | Interaction-count test |
| **H-ZF-05** | Retroactive logging for "yesterday" is reachable in two interactions from the habit row without opening a date picker. | Interaction-count test |
| **H-ZF-06** | Notes, mood/difficulty ratings, and skip reasons are **never required** and are always addable after the entry exists (ZF-3). | Schema + UI test |
| **H-ZF-07** | No completion, skip, edit, or archive action shows a confirmation step (ZF-5). Only deletion does. | Automated UI assertion |
| **H-ZF-08** | A running timer survives refresh, tab close, device sleep, and app backgrounding, because elapsed time is computed from a persisted start timestamp and wall-clock, never from an in-memory counter (ZF-6). | Integration test |

### 5.5 Scheduling & recurrence

| ID | Requirement | Priority |
|---|---|---|
| **H-16** | Supported schedule types: `DAILY`; `SPECIFIC_WEEKDAYS`; `INTERVAL` (every N days from an anchor); `TIMES_PER_WEEK` (flexible); `TIMES_PER_MONTH` (flexible); `MONTHLY_BY_DATE`; `CUSTOM` (combination of the above). | Must |
| **H-17** | For flexible schedules (`TIMES_PER_WEEK`, `TIMES_PER_MONTH`) the **evaluation period is the week or month, not the day**. Individual days are never `MISSED`; only the period succeeds or fails. Streaks count consecutive successful *periods*. | Must |
| **H-18** | Week start day is a user preference (default Monday), applied consistently to flexible evaluation, weekly charts, and weekly digests. | Must |
| **H-19** | Schedules are **versioned** with `effectiveFrom` (see H-04). Statistics must be correct for a habit whose schedule changed mid-history. | Must |
| **H-20** | A habit may be **paused** for a date range ("vacation mode"). Paused ranges generate no occurrences, are streak-neutral, and are visually distinct from both skips and misses. | Should |
| **H-21** | `MONTHLY_BY_DATE` targeting day 29/30/31 resolves to the **last day of the month** in shorter months, never skipping the month. | Must |
| **H-22** | Custom intervals of 0 or negative days are rejected at input validation with inline, non-blocking feedback. Minimum interval: 1 day. | Must |
| **H-23** | A habit with an end date generates no occurrences after it and is auto-**archived** (never deleted) the following day. | Should |

### 5.6 Logging

| ID | Requirement | Priority |
|---|---|---|
| **H-24** | A log entry records: habit ID, `occurredAt` (attributed moment), `attributedDay` (resolved logical day), `recordedAt` (write moment), timezone, value, unit, checklist sub-item states, optional note (≤ 2000 chars), optional mood/difficulty rating (1–5), and `source` (`manual`, `timer`, `bulk`, `import`, `restore`). | Must |
| **H-25** | Editing a log entry **never mutates the original row**. A new version is written with `supersedesId` set; the full edit chain is retained, exposed through an entry-level history affordance, and included in the export. | Must |
| **H-26** | `BINARY` habits accept exactly one completion per occurrence. A second attempt is a no-op with inline feedback — never an error dialog, never a silent overwrite. | Must |
| **H-27** | `QUANTITATIVE`, `DURATION`, and `AVOIDANCE` habits accept multiple entries per occurrence, which accumulate (e.g. 3 glasses at breakfast, 4 at lunch). | Must |
| **H-28** | Timer logging persists its start timestamp; elapsed time is wall-clock-derived (H-ZF-08). | Must |
| **H-29** | A running timer exceeding 12 hours prompts for confirmation before saving, with the proposed value editable. This is the one place a confirmation is justified on a non-destructive action, because the alternative is silently poisoning the user's duration statistics. | Should |
| **H-30** | Duplicate submissions — identical habit, attributed day, value, and source within 2 seconds — are deduplicated. | Must |

### 5.7 Streak logic — the core behavioural specification

This table is the single source of truth for the module. Every engineer implements against it.

| State | Trigger | Streak effect | Adherence effect | Reversible |
|---|---|---|---|---|
| **`COMPLETED`** | Logged and target met | **Extends** the streak | Numerator + denominator | Yes |
| **`PARTIAL`** | Quantitative/checklist logged below target | **Neutral** — does not extend, does not break | Denominator only; tracked separately as partial-rate | Yes |
| **`SKIPPED`** | User explicitly marks the occurrence skipped | **Neutral — freezes the streak.** Neither increments nor resets | **Excluded from both numerator and denominator** | Yes |
| **`FROZEN`** | A freeze token was applied to a would-be miss (§5.8) | **Neutral** — passes through | Excluded from both | Yes (token refunded) |
| **`PAUSED`** | Occurrence falls in a paused range | Neutral | Excluded from both | Yes |
| **`MISSED`** | Logical day closed with no entry, no skip, and no freeze available | **Breaks** the streak | Denominator only | Yes — a retroactive log converts it |
| **`NOT_SCHEDULED`** | No occurrence that day | None | Not counted | n/a |

| ID | Requirement | Priority |
|---|---|---|
| **H-31** | **Auto-resolution.** When a logical day closes with no entry and no manual skip, the occurrence resolves to `MISSED`. This resolution is **lazy and derived** — computed on read, never written as a row — so a retroactive log silently converts the state with no compensating write. | Must |
| **H-32** | **Manual skip.** Any occurrence — past, present, or future-scheduled — may be marked `SKIPPED` with an optional reason from a preset list (`rest day`, `unwell`, `travel`, `not applicable`, `other`) plus free text. A skip is a real, editable, deletable, chartable event. **Rationale: a conscious decision not to do something is categorically different from forgetting, and must not be penalised identically.** | Must |
| **H-33** | Manual skips **may be created for future dates** (e.g. a planned holiday). Completions may not. | Must |
| **H-34** | The skip/miss distinction is stated plainly in-product at the moment of use. Skipping is never framed as cheating. | Must |
| **H-35** | **Current streak** counts consecutive evaluation periods backwards from the most recent *closed* period in which the state was `COMPLETED`, with `SKIPPED`/`FROZEN`/`PAUSED` passing through without incrementing. **The current, still-open period never breaks a streak** — an unlogged today never shows the user a zero. | Must |
| **H-36** | **Longest streak** is computed over all history and recomputed whenever history changes. It is a derived cache, never a stored fact. | Must |
| **H-37** | Any retroactive edit, deletion, restore, import, definition-version change, or freeze application triggers **deterministic recomputation** of all affected statistics. Given an identical event log, identical statistics must always result. | Must |
| **H-38** | **Streak recovery.** After a break, the new streak begins from the next completed period. The previous streak is preserved in history and remains chartable. | Must |
| **H-39** | **Adherence rate** = `COMPLETED / (COMPLETED + PARTIAL + MISSED)`. `SKIPPED`, `FROZEN`, `PAUSED`, and `NOT_SCHEDULED` are excluded from the denominator. Both the skip-excluded rate ("adherence") and the skip-included rate ("coverage") are available as separate metrics, so the user cannot mislead themselves in either direction. | Must |

### 5.8 Grace handling — resolved conflict

> **Merged decision.** The two source documents specified incompatible grace mechanisms: an *automatic* grace day (one per rolling 7-day window, applied without user action) and a *manual* freeze token (2 per habit per month, applied by the user within 7 days of the miss). Keeping both would produce two overlapping forgiveness systems and an unexplainable streak number. The merged rule takes the **frictionless application** of the first and the **transparent accounting** of the second.

| ID | Requirement | Priority |
|---|---|---|
| **H-40** | **Freeze tokens.** Each habit accrues **2 freeze tokens per calendar month**. Tokens do not stack or roll over; the balance is capped at 2. | Must |
| **H-41** | **Automatic application (zero friction).** When a logical day closes as a would-be `MISSED` and the habit has a token available, the system **automatically consumes one token** and resolves the occurrence to `FROZEN`. The user takes no action and the streak survives. | Must |
| **H-42** | **Transparency.** Automatic freezes are never silent. The habit detail view and the Today view show the current token balance, and every automatic freeze is surfaced on the user's next session as a plain, non-guilt-framed notice: which date was frozen, and how many tokens remain. | Must |
| **H-43** | **Reversibility.** The user may decline an automatic freeze (returning the day to `MISSED` and refunding the token) or manually apply a token to any `MISSED` day within the last **7 days**, if a token is available. | Should |
| **H-44** | Tokens cannot be applied to future dates, nor to days already `COMPLETED`, `SKIPPED`, or `PAUSED`. | Must |
| **H-45** | `FROZEN` days are visually and statistically distinct from `SKIPPED` and `MISSED` days everywhere they appear, including charts (§8.6) and partner views. | Must |
| **H-46** | **No premium gating.** Freeze tokens are a core behavioural mechanic available to every user. They are not a monetisation hook and no field, flag, or reserved capacity in the data model implies one (NG7). | Must |
| **H-47** | **Skip-abuse guard.** If skips exceed 50% of scheduled occurrences over a rolling 30-day window for a given habit, Anneal shows a non-blocking, non-judgemental prompt suggesting the schedule may be unrealistic and offering to edit it. It never blocks skipping, never revokes a streak retroactively, and never surfaces this to a partner. | Should |

### 5.9 Statistics

| ID | Requirement | Priority |
|---|---|---|
| **H-48** | Per-habit statistics: current streak, longest streak, total completions, skips, freezes, misses; adherence rate and coverage rate (7/30/90/365-day rolling and all-time); completion-by-weekday distribution; completion-by-hour distribution; average value; best day; longest gap; time since last completion; current-period progress for flexible schedules; slip count and time-since-last-slip for avoidance habits. | Must |
| **H-49** | A **daily activity intensity score** is computed per user per logical day, combining weighted contributions from all three modules to drive calendar-style visualizations. Weighting is normalised so that tracking more habits does not inflate the score, and each module's contribution is capped per day so one marathon session cannot dominate the grid. The formula is transparent and inspectable by the user. | Must |
| **H-50** | Statistics remain correct for habits whose definition changed, that were paused, or that were archived and unarchived — evaluated version by version. | Must |
| **H-51** | Derived statistics recompute in the background after each relevant write and never block the interface (ZF-1). Stale values are never shown without an indication that a recompute is in flight. | Must |

### 5.10 Habit data model (logical)

```typescript
type HabitType = 'BINARY' | 'QUANTITATIVE' | 'DURATION' | 'CHECKLIST' | 'AVOIDANCE';
type Comparator = 'AT_LEAST' | 'AT_MOST';
type ScheduleType =
  | 'DAILY' | 'SPECIFIC_WEEKDAYS' | 'INTERVAL'
  | 'TIMES_PER_WEEK' | 'TIMES_PER_MONTH' | 'MONTHLY_BY_DATE' | 'CUSTOM';

interface Habit {
  id: UUID;                       // client-generatable, v7
  ownerId: UUID;
  name: string;                   // 1–100
  description: string | null;     // ≤ 500
  type: HabitType;

  // type configuration
  target: number | null;          // QUANTITATIVE / DURATION / CHECKLIST(minRequired)
  comparator: Comparator | null;  // AT_LEAST (build) | AT_MOST (limit)
  unit: string | null;            // "glasses", "pages", "minutes"
  checklistItems: ChecklistItem[] | null;

  // scheduling — current version; history in definitionVersions
  schedule: ScheduleSpec;
  definitionVersions: DefinitionVersion[];   // effective-dated audit trail (H-04)
  pausedRanges: DateRange[];

  startDate: Date;
  endDate: Date | null;
  tags: UUID[];                   // global tag namespace, shared across modules
  customFields: CustomFieldValue[];
  reminders: ReminderSpec[];

  freezeTokens: { balance: number; lastAccruedMonth: string };  // §5.8, never premium
  sortOrder: number;
  status: 'ACTIVE' | 'ARCHIVED';

  createdAt: Timestamp;  updatedAt: Timestamp;
  deletedAt: Timestamp | null;
  deletionBatchId: UUID | null;   // groups cascade deletes for exact restore
  revision: number;               // monotonic; supports future sync
  schemaVersion: number;
}

interface DefinitionVersion {
  effectiveFrom: Date;
  type: HabitType;
  target: number | null;
  comparator: Comparator | null;
  schedule: ScheduleSpec;
  changedAt: Timestamp;
}

interface ChecklistItem { id: UUID; label: string; required: boolean; sortOrder: number; }

interface ScheduleSpec {
  type: ScheduleType;
  weekdays: number[] | null;      // 0–6, for SPECIFIC_WEEKDAYS
  intervalDays: number | null;    // for INTERVAL, ≥ 1
  flexibleTarget: number | null;  // for TIMES_PER_WEEK / TIMES_PER_MONTH
  monthDays: number[] | null;     // for MONTHLY_BY_DATE
}
```

**Habit log entries are not a separate table.** Every habit log is an `Event` in the single unified event log (§8.3) with `entityType: 'HABIT'`. Occurrence states are derived from that log plus the schedule version in force — never stored.

---

## 6. Module 2 — To-Do List Tracker

### 6.1 Model

A **Task** is a discrete unit of work with a terminal state. Tasks belong to a **List** (project), may have **Subtasks**, and may recur via a **Task Template** that produces **Task Instances**.

**Task states:** `PENDING` → `IN_PROGRESS` → `COMPLETED`, plus `CANCELLED` (deliberate non-completion) and `SKIPPED` (recurring instances only). **`OVERDUE` is not a stored state** — it is derived: `dueAt < now AND status NOT IN (COMPLETED, CANCELLED)`.

### 6.2 Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| **T-01** | **Create Task.** Title (required, ≤ 200 chars), description (optional, ≤ 2000 chars), list, due date, due time, start/defer date, priority, tags, custom fields, estimated duration, subtasks, recurrence rule, reminders. **Only the title is required** (ZF-3). | Must |
| **T-02** | **Quick-create.** A task is creatable from a title alone, from the global quick-add, in one interaction, landing in Inbox with priority `NONE` and no due date. | Must |
| **T-03** | **Priority levels:** `NONE` (default), `LOW`, `MEDIUM`, `HIGH`, `URGENT`, stored as stable ordinals so sorting and charting are language-independent. | Must |
| **T-04** | **Due dates** are optional. Tasks without due dates appear in an "Unscheduled" grouping, are never overdue, and are excluded from on-time-rate calculations but included in backlog metrics. | Must |
| **T-05** | **Due time** is optional and independent of due date. A due time without a due date is invalid and produces inline validation, not a blocking error. | Must |
| **T-06** | **Start/defer date** hides the task from Today until that date. A start date later than the due date is rejected with inline validation. | Should |
| **T-07** | **Recurring Tasks.** A Task Template plus a recurrence rule generates Task Instances, each with its own ID, state, completion timestamp, and notes. Every instance is preserved as historical data forever. | Must |
| **T-08** | **Recurrence rules** support: daily, every N days, specific weekdays, monthly by date, monthly by ordinal weekday ("3rd Friday"), yearly, and custom intervals; with optional end-after-N-occurrences or end-by-date. | Must |
| **T-09** | **Two recurrence modes**, chosen per task: <br>• **Fixed schedule** — the next instance is due on the next scheduled date regardless of when the previous was completed (e.g. rent). <br>• **From completion** — the next instance is due N days after the previous was *actually* completed (e.g. "water plants every 3 days"). | Must |
| **T-10** | Only a bounded set of future instances is materialised (the next instance, plus any falling within 60 days). Instances are generated lazily, preventing unbounded row growth for a ten-year daily recurrence. | Must |
| **T-11** | **Subtasks / Checklist.** A task may contain an ordered list of subtasks, each independently completable with its own timestamp. The parent shows progress (e.g. "3/7 done"). | Must |
| **T-12** | **Subtask depth is one level.** Structure is provided by List → Task → Subtask. *Merged decision: deeper nesting produces ambiguous completion semantics and an unusable interaction model at 320 px (ZF-7). A user needing more depth uses Lists.* | Must |
| **T-13** | Completing a parent task **auto-completes** its remaining subtasks, with timestamps recorded. Un-completing the parent restores each subtask to its exact pre-auto-complete state. | Must |
| **T-14** | Completing **all** subtasks does **not** auto-complete the parent, but surfaces a non-blocking, one-tap prompt to do so. *Rationale: the parent frequently contains work not represented in the checklist.* | Should |
| **T-15** | Deleting a subtask updates the parent's progress indicator and never auto-completes the parent, even if all remaining subtasks are done. | Must |
| **T-16** | **Edit Task.** All fields editable at any time. Editing a completed task's details does not un-complete it. | Must |
| **T-17** | **Editing a recurring task** asks — in a custom in-app control — whether the change applies to **this instance only**, **this and all future**, or **all instances including past** (with the last clearly marked as altering historical records). Default: this and future. | Must |
| **T-18** | **Delete Task.** Soft delete, confirmed once, reversible (§11.2). Deleting a parent cascade-soft-deletes its subtasks under one `deletionBatchId`. | Must |
| **T-19** | **Deleting a Task Template** soft-deletes future unmaterialised occurrences but **retains all completed historical instances**, which remain queryable and chartable. Stopping a recurrence never erases what was done. | Must |
| **T-20** | **Lists** support name, description, archive, ordering, and a default priority/tag for new tasks. Deleting a list offers three choices in one confirmation step: delete tasks with it, move tasks to another list, or move tasks to Inbox. | Must |
| **T-21** | An implicit **Inbox** list exists, cannot be deleted, and receives tasks created without a list. | Must |
| **T-22** | **Bulk operations** — complete, reschedule, change priority, move list, delete — are supported and undoable as a single batch. | Should |
| **T-23** | **Sorting & filtering** by due date, priority, status, creation date, list, and tags, with multiple simultaneous filters. Filter state persists per list across sessions (IA-06). | Must |
| **T-24** | **Skip** is a distinct action from complete, cancel, or delete for recurring instances, producing a `SKIPPED` instance excluded from on-time metrics but retained in history. | Should |

### 6.3 Zero-Friction Requirements — Tasks

| ID | Requirement |
|---|---|
| **T-ZF-01** | Completing a task from Today or any list is **one interaction**, with no confirmation and no navigation. |
| **T-ZF-02** | Creating a task requires **only a title**; the create action is available from every screen (IA-03). |
| **T-ZF-03** | Rescheduling to a common target ("tomorrow", "next week") is one interaction; an exact date is two. |
| **T-ZF-04** | Checking a subtask is one interaction and never navigates away from the parent. |
| **T-ZF-05** | Changing priority and moving between lists are each at most two interactions from the task row. |
| **T-ZF-06** | Un-completing a task is one interaction and is never confirmed (ZF-5). |
| **T-ZF-07** | Task drafts persist continuously; a half-typed task survives a refresh or a backgrounded app (ZF-6). |

### 6.4 Historical data treatment

| State | Treatment |
|---|---|
| **Completed** | Preserved indefinitely with `completedAt`. Counts toward completion statistics. Moves to the Completed archive but remains fully queryable and chartable. |
| **Cancelled** | Preserved with `cancelledAt` and an optional reason. **Excluded from both numerator and denominator** of completion rate; counted separately as an "abandoned" metric. |
| **Overdue, then completed** | Preserved with both the original due date and the actual completion date. `wasOverdueAtCompletion` and `daysLateOrEarly` are computed **at the moment of completion** and stored, so a later due-date edit cannot retroactively rewrite whether it was on time. |
| **Overdue, still pending** | Remains in the active view indefinitely with an overdue indicator. **Never** auto-completed, auto-cancelled, or auto-deleted. Contributes to backlog-size and backlog-age metrics. |
| **Skipped** | Retained; excluded from on-time metrics; counted separately. |
| **Deleted** | Soft-deleted for 30 days (restorable), then purged. Excluded from statistics while soft-deleted. |

| ID | Requirement | Priority |
|---|---|---|
| **T-25** | Un-completing a task writes a distinct `TASK_UNCOMPLETED` event and restores the previous state. The completion event is superseded, never erased. Repeated complete/uncomplete cycles are all retained. | Must |
| **T-26** | **Carry-over tracking.** Each time a task's due date is moved later, a carry-over event records the old and new dates. `carryOverCount` and total days deferred are first-class chartable metrics. *This is the module's most differentiating statistic — it makes procrastination visible without moralising about it.* | Must |
| **T-27** | Required statistics: created/completed counts by period; on-time completion rate; mean and median time-to-completion; average lateness; overdue backlog size over time; backlog age distribution; completion by weekday and hour; carry-over distribution; per-list and per-priority breakdowns; cancelled/abandoned rate; estimated vs. actual duration accuracy. | Must |
| **T-28** | Tasks completed on the same logical day they were created are distinguishable in metrics ("same-day tasks"), since they otherwise distort time-to-completion averages. | Should |
| **T-29** | A task's contribution to the daily activity intensity score (H-49) is weighted by priority and capped per day, so completing many trivial tasks cannot dominate the visualization. | Must |

### 6.5 Task data model (logical)

```typescript
type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'SKIPPED';
type Priority = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

interface Task {
  id: UUID;
  ownerId: UUID;
  listId: UUID;                       // Inbox by default
  title: string;                      // 1–200
  description: string | null;         // ≤ 2000
  status: TaskStatus;
  priority: Priority;

  dueDate: Date | null;
  dueTime: Time | null;
  startDate: Date | null;             // defer-until
  estimatedMinutes: number | null;

  completedAt: Timestamp | null;
  cancelledAt: Timestamp | null;
  cancelReason: string | null;
  wasOverdueAtCompletion: boolean | null;   // frozen at completion time
  daysLateOrEarly: number | null;           // signed, frozen at completion time
  carryOverCount: number;                   // derived cache of deferral events

  parentTaskId: UUID | null;          // subtask → parent; one level only (T-12)
  sortOrder: number;

  templateId: UUID | null;            // set on instances of a recurring template
  tags: UUID[];
  customFields: CustomFieldValue[];
  reminders: ReminderSpec[];

  createdAt: Timestamp;  updatedAt: Timestamp;
  deletedAt: Timestamp | null;
  deletionBatchId: UUID | null;
  revision: number;  schemaVersion: number;
}

interface TaskTemplate {
  id: UUID;  ownerId: UUID;  listId: UUID;
  title: string;  description: string | null;  priority: Priority;
  recurrence: RecurrenceRule;
  recurrenceMode: 'FIXED_SCHEDULE' | 'FROM_COMPLETION';   // T-09
  subtaskTemplates: { label: string; sortOrder: number }[];
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: Timestamp;  updatedAt: Timestamp;  deletedAt: Timestamp | null;
}

interface RecurrenceRule {
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY_BY_DATE' | 'MONTHLY_BY_WEEKDAY' | 'YEARLY' | 'CUSTOM';
  interval: number;                   // every N frequency-units
  weekdays: number[] | null;
  monthDay: number | null;
  ordinalWeekday: { ordinal: number; weekday: number } | null;
  endAfterOccurrences: number | null;
  endByDate: Date | null;
}

interface TaskList {
  id: UUID;  ownerId: UUID;  name: string;  description: string | null;
  defaultPriority: Priority | null;  defaultTagIds: UUID[];
  isInbox: boolean;                   // exactly one per user, undeletable
  sortOrder: number;  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: Timestamp;  updatedAt: Timestamp;  deletedAt: Timestamp | null;
}
```

**Status transitions, completions, cancellations, deferrals, and subtask checks are all `Event` rows in the unified log (§8.3)** with `entityType: 'TASK'`. The `Task` record above is the current-state projection; the log is the history.

---

## 7. Module 3 — Study Tracker

### 7.1 Core concepts

| Concept | Definition |
|---|---|
| **Subject** | A top-level study area ("Organic Chemistry", "System Design"). Contains topics and sessions. |
| **Topic** | A reviewable unit within a subject ("SN1 / SN2 mechanisms", "CAP theorem"). |
| **Review Item** | **The unit that spaced repetition schedules.** Each carries its own FSRS memory state — stability, difficulty, and due date (§7.5). |
| **Study Session** | A block of study activity, timer-based or manually logged. |
| **Active Recall Session** | A self-quiz run over due Review Items in which the user rates recall confidence. |
| **Review Queue** | The set of Review Items due today, ordered by the prioritisation rule (S-25). |
| **Review Debt** | Count of items whose due date has passed and which remain unreviewed. |

> **Merged decision — the scheduling unit.** The two sources disagreed: one scheduled at Topic level, the other at Review Item level. Topic-level scheduling is simpler but too coarse — a topic has many facts with genuinely different difficulty, and a single stability/difficulty pair across all of them makes the memory model's output meaningless. Item-level scheduling is correct but imposes flashcard-authoring friction on casual users (ZF-1).
>
> **Resolution:** the Review Item is the scheduling unit, and **creating a Topic automatically creates one default Review Item covering the whole topic**. A user who never thinks about items gets exactly the topic-level experience; a user who wants granularity splits the topic into many items. One scheduling engine, two experiences, zero added friction for the simple case.

### 7.2 Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| **S-01** | **Create Subject.** Name (required, ≤ 100), description (≤ 1000), tags, custom fields (≤ 10 key/value pairs), optional weekly target hours, optional exam/target date, priority. Only the name is required (ZF-3). | Must |
| **S-02** | **Create Topic.** Name (required), parent subject, notes (plain text), self-assessed difficulty (1–5), custom fields, optional source reference ("Chapter 4"), status. **Creating a topic auto-creates one default Review Item** (§7.1). | Must |
| **S-03** | **Create Review Item.** Prompt (required, plain text), answer / expected-recall (optional — self-assessment without a stored answer is valid), parent topic, item type (`QA`, `SELF_ASSESS`, `CLOZE`). **No memory state is assigned at creation** — FSRS derives initial stability and difficulty from the *first* grade the item receives (§7.5). | Must |
| **S-04** | **Topic status:** `NOT_STARTED`, `LEARNING`, `CONSOLIDATING`, `MASTERED`, `NEEDS_REWORK`. Auto-suggested from performance (e.g. `MASTERED` when every item's **stability** exceeds 60 days and the last 3 reviews were successes) but always user-overridable, with the override recorded as an explicit event. | Should |
| **S-05** | **Item scheduling states:** `NEW`, `LEARNING`, `REVIEW`, `RELEARNING`, `SUSPENDED`, `BURIED`. Additionally, an item with **stability ≥ 21 days** is reported as **mature** (a derived label, not a stored state — and derived from stability rather than from the issued interval, so fuzz and interval caps cannot distort it). | Must |
| **S-06** | **Edit Subject / Topic / Item.** All fields editable at any time. Editing **does not** reset FSRS memory state by default; Anneal offers an explicit "this is materially different — reset scheduling" option, since a rewritten prompt is effectively a new item. | Must |
| **S-07** | **Suspend / Resume Item.** Suspending removes it from all queues and from review-debt counts and freezes its scheduling state. Resuming restores that exact state; if overdue, the recovery plan (S-26) applies. | Must |
| **S-08** | **Delete Subject.** Soft delete, confirmed, reversible. Cascade-soft-deletes topics, items, and review events under one `deletionBatchId` — but **must not delete Study Sessions** logged against it. Sessions are retained and re-parented to an orphaned-sessions bucket so logged hours are never lost. The confirmation states exactly what will and will not be removed. | Must |
| **S-09** | **Subject metrics.** Syllabus completion (topics not `NOT_STARTED` ÷ total) and mastery percentage (topics `MASTERED` ÷ total), both chartable over time. | Should |

### 7.3 Zero-Friction Requirements — Study

| ID | Requirement |
|---|---|
| **S-ZF-01** | Starting the day's review session is **one interaction** from Today — tapping the due-count opens the session runner with exactly the due items. |
| **S-ZF-02** | Within a session, reveal is one interaction and rating is one interaction. **Two taps per item, total.** No confirmation, no intermediate screen, no navigation between items. |
| **S-ZF-03** | A 4-button rating mode (`Again / Hard / Good / Easy`) is the **default** on mobile; the full 0–5 scale is available as a preference. Both write to the same 0–5 field (S-12). |
| **S-ZF-04** | Starting and stopping a study timer is one interaction each; a manual session needs only subject + duration. |
| **S-ZF-05** | An interrupted session loses nothing: every submitted rating is already persisted, and the session resumes exactly where it stopped (ZF-6). |
| **S-ZF-06** | Creating a topic requires only a name; the user is never forced into authoring review items to begin studying (§7.1). |
| **S-ZF-07** | Session notes, focus ratings, and technique tags are always optional and addable afterwards. |

### 7.4 Active recall

| ID | Requirement | Priority |
|---|---|---|
| **S-10** | The primary study interaction is a **Review Session**: the prompt is shown, the user attempts recall, then **explicitly reveals**, then rates. The answer must never be visible alongside the prompt — reveal is always a deliberate user action. | Must |
| **S-11** | Session entry points: "Review All Due" across subjects, or a single subject's queue. Both are one interaction from their surface. | Must |
| **S-12** | **Rating scale 0–5**, with explicit meanings: `0 Blackout` · `1 Wrong, familiar on reveal` · `2 Wrong, seemed easy after seeing it` · `3 Correct with serious difficulty` · `4 Correct after hesitation` · `5 Instant and effortless`. Ratings ≥ 3 are **successes**; < 3 are **lapses**. | Must |
| **S-13** | The simplified 4-button mode maps `Again → 1`, `Hard → 3`, `Good → 4`, `Easy → 5`. It is the mobile default (S-ZF-03). | Must |
| **S-14** | Each review writes an immutable **Review Event** recording: item ID, timestamp, the raw 0–5 rating **and** the FSRS grade it mapped to (S-18), response time (ms), elapsed days since the last review, the **retrievability `R` computed at review time**, `stability` / `difficulty` / `intervalDays` / `state` **before**, `stability` / `difficulty` / `intervalDays` / `dueAt` / `state` **after**, the FSRS **algorithm version and parameter-set ID** in force (S-17a), and the session ID. Storing pre- and post-state plus the parameters is what makes the scheduler auditable, replayable (S-34), and — critically — what makes **per-user parameter optimisation possible at all**, since the optimiser is fitted against exactly this log. | Must |
| **S-15** | A user may **bury** an item mid-session, deferring it to the next day without recording a grade or altering its memory state. | Should |
| **S-16** | Review Events are never deleted by the scheduler. A user may delete one, which triggers a **replay recomputation** of that item's scheduling state from its full remaining event history (S-31). | Must |

### 7.5 Spaced repetition algorithm — FSRS

**The scheduler is FSRS (Free Spaced Repetition Scheduler). SM-2 and every SM-2 derivative are explicitly rejected.**

> **Superseded decision.** An earlier draft of this document specified a *modified SM-2* scheduler. It is withdrawn in full, along with its pseudocode, its `easeFactor` field, and its four hand-tuned correction rules. "We chose the newer algorithm" is not a justification an engineer can act on, so the reasoning is stated below in full.

**Why SM-2 is the wrong scheduler for Anneal**

| SM-2 limitation | Consequence for Anneal specifically |
|---|---|
| **One state variable.** `easeFactor` carries everything the scheduler knows about an item. | It cannot separate *"this fact is intrinsically hard"* from *"this fact is currently weak in memory."* Those two conditions require opposite responses — steady short intervals versus one short interval then normal growth — and SM-2 gives them the same one. |
| **No model of forgetting.** The next interval is a multiplication, not a prediction. | Anneal cannot answer the only question persona P2 actually has: *"how likely am I to still know this?"* §7.7 promises retention metrics; SM-2 has no principled way to produce them, so they would be descriptive statistics dressed as predictions — a direct violation of the statistical honesty rules (§8.6). |
| **Not fittable to the person.** The constants are universal and frozen. | Two users with identical review logs receive identical schedules forever, even when one demonstrably forgets faster. Anneal's entire premise is that the log is valuable; SM-2 cannot learn from it. |
| **No dial for how much you want to remember.** | The only lever is an opaque global `intervalModifier`. A student six weeks from an exam and a hobbyist learning Greek myth need different targets, and neither can express that in a number they understand. |
| **Every real-world behaviour must be patched with a hand-tuned constant.** | The withdrawn draft carried four such patches: a `stabilityDays` hack for partial-credit relearning, an `elapsedDays × 0.8` overdue bonus, a proportional early-review rule, and a `1.3` ease floor. Each is an ad-hoc approximation of something FSRS derives from one model. Four tuned constants are four things to get wrong, and none of them is testable against ground truth. |

FSRS is not a marginal improvement on SM-2 — it replaces the multiplier with a fitted statistical model of memory, and in doing so **eliminates all four patches**. That elimination is the point: fewer moving parts, each one meaningful.

---

**The DSR memory model**

FSRS describes every Review Item with three quantities.

| Symbol | Name | Range | Meaning |
|---|---|---|---|
| **S** | **Stability** | `> 0` days | The number of days over which recall probability decays to **90%**. This is memory strength expressed in days. It is a real quantity with a real interpretation, not bookkeeping. |
| **D** | **Difficulty** | `1 – 10` | The item's intrinsic resistance to *gaining* stability. Orthogonal to S: an item can be hard and well-known, or easy and freshly forgotten. |
| **R** | **Retrievability** | `0 – 1` | The probability of successful recall **right now**, given S and the days elapsed since the last review. **Always computed at read time, never stored as truth** (Principle 3). |

**Forgetting curve**

```
R(t, S) = ( 1 + FACTOR · t / S ) ^ DECAY

DECAY  = −0.5                            # FSRS-5 fixed value; FSRS-6 learns it as w20
FACTOR = 0.9 ^ (1 / DECAY) − 1 = 19/81 ≈ 0.234568
```

**Interval from the model**

```
I = ( S / FACTOR ) · ( r ^ (1 / DECAY) − 1 )       # r = desired retention (S-23)
```

At the default `r = 0.90` this reduces exactly to `I = S`. That identity is why stability is directly legible in the UI and in charts: *an item's stability is the number of days until you are 90% likely to forget it.*

---

**Grades**

FSRS is natively **four-grade**: `Again (1)` · `Hard (2)` · `Good (3)` · `Easy (4)`. Anneal's 0–5 rating scale (S-12) is retained as an **input affordance only** and maps onto FSRS grades by the fixed table in S-18. No FSRS formula ever sees a 0–5 value.

**State update — the shape the implementation must satisfy**

The formulas below fix the structure of the model and, more importantly, fix **exactly which values Anneal must persist**. They are stated in the FSRS-5 form for concreteness. They are *not* a frozen specification: S-17 binds the implementation to the published `open-spaced-repetition` reference, which is the authority on weight defaults and on version-to-version changes.

```
# ---- first review of an item ---------------------------------------------
S₀(G) = w[G−1]                                    # G ∈ {1,2,3,4}
D₀(G) = w4 − e^( w5 · (G−1) ) + 1                 → clamp [1, 10]

# ---- difficulty update (every subsequent review) -------------------------
ΔD    = −w6 · (G − 3)
D'    = D + ΔD · (10 − D) / 9                     # linear damping near the ceiling
D''   = w7 · D₀(4) + (1 − w7) · D'                # mean reversion toward "easy"
                                                  → clamp [1, 10]

# ---- stability after a SUCCESS (G ≥ Hard) --------------------------------
S' = S · ( 1 + e^(w8) · (11 − D) · S^(−w9) · ( e^( w10 · (1 − R) ) − 1 ) · h · b )
        where h = w15 if G = Hard  else 1         # hard penalty
              b = w16 if G = Easy  else 1         # easy bonus

# ---- stability after a LAPSE (G = Again) ---------------------------------
S'_f = w11 · D^(−w12) · ( (S + 1)^w13 − 1 ) · e^( w14 · (1 − R) )
S'   = min( S'_f, S )                             # post-lapse stability, NOT zero

# ---- same-day / learning-step review -------------------------------------
S' = S · e^( w17 · (G − 3 + w18) )                # FSRS-6 adds · S^(−w19)

# ---- schedule ------------------------------------------------------------
I = (S' / FACTOR) · ( r ^ (1/DECAY) − 1 )
I = clamp(I, minIntervalDays, maxIntervalDays)    # 1 … 365 default (S-23)
I = applyFuzz(I, seed = itemId)                   # ±5%, deterministic (S-20)
dueAt = logicalDayOf(now) + round(I)
```

**Read the `(1 − R)` terms.** They appear in both the success and the lapse branch, and they are the whole reason three of the withdrawn SM-2 patches are unnecessary. `R` is computed from the *actual* elapsed days, not the scheduled ones:

- Review an item **late** and succeed → `R` was low → `e^(w10·(1−R))` is large → stability jumps. The overdue bonus is *derived*, not bolted on (S-21).
- Review an item **early** → `R` is still high → the same term is near zero → stability barely moves. The early-review rule is *derived* (S-22).
- **Lapse** → post-lapse stability is a function of the difficulty and stability you had already accumulated, so a long-known item relearns faster than a new one. Partial-credit relearning is *derived*; the `stabilityDays` hack is deleted (S-19).

---

**Per-item persisted fields**

| Field | Type | Initial | Meaning |
|---|---|---|---|
| `state` | enum | `NEW` | `NEW` / `LEARNING` / `REVIEW` / `RELEARNING` / `SUSPENDED` / `BURIED` |
| `stability` | float \| null | `null` | **S** — days to 90% recall. `null` until the first review, which is when FSRS assigns initial state |
| `difficulty` | float \| null | `null` | **D**, 1–10. `null` until the first review |
| `intervalDays` | float | `0` | The scheduled interval actually issued, **after** clamping and fuzz. Stored because it is what the user experienced; it is *not* the model |
| `reps` | int | `0` | Lifetime review count |
| `lapses` | int | `0` | Lifetime count of `Again` grades while in `REVIEW` |
| `dueAt` | date | creation date | Next scheduled review (logical day) |
| `lastReviewedAt` | timestamp | `null` | Anchor for computing **R** |
| `retentionScore` | float \| null | `null` | Rolling share of the last 10 reviews graded ≥ `Hard` — a descriptive statistic, kept separate from model-predicted retrievability and never conflated with it |

> **R is deliberately absent from this table.** Retrievability is a pure function of `stability`, `lastReviewedAt`, and `now`. Storing it would create a value that is stale the moment it is written — exactly the failure mode Principle 3 exists to prevent.

---

| ID | Requirement | Priority |
|---|---|---|
| **S-17** | **FSRS is the scheduler.** The implementation targets **FSRS-6 (21 parameters)** and tracks the published `open-spaced-repetition` reference specification, which is the authority on formulas and default weights; this PRD does not restate weight defaults, because they change between algorithm versions and a copy here would silently rot. The scheduler lives in the shared platform-agnostic package (§16), is a **pure function** of `(memory state, grade, elapsed days, parameters)`, and injects time and randomness rather than reading them ambiently — so it is identically executable in the browser, on the server, and in a future React Native client. The active algorithm version and parameter set are recorded on every Review Event (S-14). | Must |
| **S-17a** | **Per-user parameter optimisation.** Once a user has accumulated a sufficient review history (**≥ 400 reviews** in a scope, per the reference implementation's guidance), Anneal re-fits the 21 FSRS weights against **that user's own review log** by minimising log-loss on observed recall outcomes. Optimisation runs **locally**, on the client, as a background task that never blocks any interaction (ZF-1, ZF-6), and is **applied automatically** rather than hidden behind a settings page the user will never open. Each optimisation writes an event recording the previous and new parameter sets, so the discontinuity is visible and explainable in charts (mirrors P-39: an unexplained change in scheduling produces anxiety). **Re-optimisation changes only future scheduling; it never rewrites a stored Review Event and never retroactively alters history.** A user may pin their parameters or revert to defaults at any time. | Must |
| **S-18** | **Grade model.** FSRS's four grades are canonical. The 0–5 scale (S-12) is an input affordance and maps by this fixed table: `0, 1, 2 → Again` · `3 → Hard` · `4 → Good` · `5 → Easy`. This preserves the existing success/lapse boundary exactly — ratings ≥ 3 remain successes, < 3 remain lapses (S-12) — so no existing requirement, metric, or chart definition changes meaning. Both scales are persisted on the Review Event: the raw 0–5 value the user entered **and** the FSRS grade the scheduler consumed. *Merged decision: the withdrawn draft applied the SM-2 ease formula across the full 0–5 range. FSRS is not defined on a six-point scale, and inventing an interpolation would be fabricating a model the algorithm was never fitted for. Mapping is honest; interpolation would not be.* | Must |
| **S-19** | **Lapses never destroy progress — by construction, not by patch.** On a lapse the item enters `RELEARNING` and its new stability is computed by the post-lapse formula from its existing `D` and `S`. Post-lapse stability is therefore always **> 0** and scales with what the user had already built. The `stabilityDays` field and its `max(1, stability × 0.20)` rule are **deleted**; they were an approximation of this formula. *Resetting an item to `NEW` on a lapse is explicitly prohibited — it is the single most abandonment-inducing behaviour a scheduler can exhibit and it directly contradicts Principle 6.* | Must |
| **S-20** | **Interval fuzz** of ±5% (minimum ±1 day above 7-day intervals) prevents items created together from permanently arriving in the same batch. Fuzz is applied to the **issued interval only, never to `stability` or `difficulty`** — the memory model must stay clean. Fuzz is **deterministic per item** (seeded by item ID), so re-running the scheduler on identical data yields identical results — a prerequisite for replay (S-34) and reproducible imports. | Must |
| **S-21** | **Delay is information, and the model already uses it.** An item reviewed long after its due date and recalled successfully receives a large stability increase automatically, because `R` at review time was low. **No overdue-credit rule, bonus multiplier, or cap may be added on top.** The withdrawn `max(intervalDays, elapsedDays × 0.8)` rule is deleted. *This is a prohibition: layering a heuristic over a fitted model degrades it and makes the output unattributable.* | Must |
| **S-22** | **Early review is permitted and self-correcting.** Reviewing before due yields a high `R`, so the stability gain is proportionately small — no separate rule is required, and **none may be added**. The withdrawn proportional-growth rule is deleted. The session indicates the item is not yet due; it never blocks the review (ZF-4). | Must |
| **S-23** | **Desired retention is the user-facing dial.** A single number, **default `0.90`**, adjustable in the range **`0.80 – 0.97`**, settable globally and overridable per subject. It is stated in plain language — *"aim to remember about 90% of what's due"* — and Anneal shows the consequence of moving it (higher retention → more reviews per day → a shown estimate of the change in daily load) **before** the change is applied. This replaces the opaque `intervalModifier` entirely. Minimum interval **1 day**, maximum interval **365 days**, both configurable; no sub-day scheduled intervals. Same-day learning steps are the sole exception and use the short-term stability formula. | Must |
| **S-24** | **Leech detection.** An item reaching **8 cumulative lapses**, or sitting at **`difficulty ≥ 9.5` while continuing to lapse**, is flagged as a leech with three offered actions: rewrite the prompt, split into smaller items, or suspend. **Leeches are never auto-suspended and never auto-deleted** — the user decides. *(The withdrawn "persisting at the 1.3 ease floor" condition is replaced by the difficulty ceiling, which is its direct FSRS analogue.)* | Should |
| **S-25** | **Daily caps.** A daily new-item limit (default 20) and daily review limit (default 200), configurable per subject. Items over the cap roll to the next day. The queue is ordered by **(1) lowest current retrievability `R`** — the items closest to being forgotten come first, which is the correct ordering and is only computable because FSRS models forgetting — then **(2) highest difficulty**, then **(3) highest subject priority**. **The full backlog is never presented at once.** | Must |
| **S-26** | **Recovery plan.** After an absence of ≥ 7 days, Anneal offers to spread the accumulated backlog over N days (user-chosen, default 7) by temporarily raising the daily cap, rather than demanding a single catch-up session. The same applies after an import (§14.5) or an unsuspend. *FSRS makes the backlog materially less punishing than SM-2 would: overdue successes are rewarded rather than merely tolerated (S-21), so clearing debt visibly advances the schedule instead of just clearing a queue.* | Should |
| **S-27** | Anneal never auto-deletes, auto-suspends, or auto-rates overdue items. Debt is surfaced, never silently resolved. | Must |
| **S-28** | The user may **manually override** an item's due date, or reset its memory state to `NEW`. Both are recorded as events so charts can explain the discontinuity. Overriding a due date **does not** alter `stability` or `difficulty` — the model's belief about the user's memory is not changed by the user rescheduling a card. | Should |

**Migration note.** No production data exists at the time of writing, so no SM-2 → FSRS migration path is specified. Should any pre-FSRS data exist at implementation time, it is migrated by **replay** (S-34) rather than by translating `easeFactor` into `difficulty`: the Review Events are the source of truth, they store the grade and the timestamp, and FSRS can be run over them from initial defaults. There is no defensible arithmetic conversion between an SM-2 ease factor and an FSRS memory state, and none may be invented.

### 7.6 Sessions & time tracking

| ID | Requirement | Priority |
|---|---|---|
| **S-29** | A **Study Session** is logged either by **timer** (start/pause/resume/stop, wall-clock-derived and resilient to refresh and sleep) or by **manual entry** (date, optional start time, duration). | Must |
| **S-30** | Session fields: subject (required), topics (optional, multi-select), duration, start/end timestamps, technique (`ACTIVE_RECALL`, `PRACTICE_PROBLEMS`, `READING`, `NOTE_MAKING`, `LECTURE`, `TEACHING_BACK`, `OTHER`), focus rating (1–5), distraction count, notes, tags, custom fields. Only subject and duration are required. | Must |
| **S-31** | Completing a review session **auto-creates** a Study Session with technique `ACTIVE_RECALL`, duration derived from the session, and links to its Review Events. **The user never logs time twice** (ZF-1). | Must |
| **S-32** | Manual sessions **do not** alter spaced-repetition scheduling unless recall ratings are attached. Time logged is not evidence of retention and the model must not pretend otherwise. This is stated in-product where a user logs a passive session against a subject with due reviews. | Must |
| **S-33** | Every session, past or present, is individually editable and deletable on the same terms as habit log entries (H-07). | Must |
| **S-34** | Deleting a Review Event triggers a **replay**: the item's scheduling state is recomputed by replaying its remaining Review Events chronologically from initial defaults. This is possible only because every review stores pre- and post-state (S-14) and fuzz is deterministic (S-20). | Must |
| **S-35** | Overlapping sessions are detected and flagged with an inline warning offering to adjust, but are **never blocked** — retrospective logging legitimately produces them (ZF-4). | Should |
| **S-36** | Sessions longer than 6 hours or shorter than 1 minute prompt for confirmation before saving, with the value editable. | Should |

### 7.7 Retention & performance metrics

| Metric | Definition |
|---|---|
| **Retention rate (strict)** | Share of reviews rated ≥ 3 **among items in `REVIEW` state only** — excludes `LEARNING` and `RELEARNING`, which would otherwise depress the figure misleadingly |
| **Retention rate (inclusive)** | Share of reviews rated ≥ 3 across **all** reviews, any state |
| **Per-topic / per-subject retention** | The above, scoped and averaged |
| **Mature rate** | Items with **stability ≥ 21 days** ÷ total active items |
| **Average stability** and **stability distribution** | Across active items, per subject. Anneal's best single answer to *"how much do I actually know?"* — it is measured in days of durable memory, not in cards counted |
| **Average difficulty** and **difficulty distribution** | Across active items, per subject. A right-shifted distribution identifies material that needs rewriting, not more repetition |
| **Average interval** and **interval distribution** | Across active items — the *issued* schedule, reported separately from stability so the effect of interval caps and fuzz stays visible |
| **Scheduler calibration** | **Predicted recall probability `R` vs. observed success rate**, bucketed by predicted `R` in deciles. A perfectly calibrated scheduler puts every bucket on the diagonal. This metric is only possible because FSRS makes a falsifiable prediction before each review (S-14) — SM-2 makes none — and it is the honest test of whether the study module works (§8.6) |
| **True retention** | Observed success rate on items in `REVIEW` state, compared against the user's configured **desired retention** (S-23). The gap between target and actual is what tells a user to move the dial |
| **Review debt** | Items with `dueAt < today` in `REVIEW` / `RELEARNING` / `LEARNING` |
| **Reviews due vs. reviews cleared** | Daily and weekly |
| **Review forecast** | Projected due-count per day for the next 30 days, from current scheduling state |
| **Lapse rate** | Lapses ÷ total reviews |
| **Total study hours** | By subject, topic, technique, and period |
| **Average session length**, **session count** | Per subject and overall |
| **Most productive hour** | Hour-of-day with the highest average focus rating |
| **Response time trend** | Median recall latency over time — an early indicator of fluency |
| **Study streak** | Consecutive days with ≥ 1 study session |

| ID | Requirement | Priority |
|---|---|---|
| **S-37** | **Both** the strict and inclusive retention variants are available as separate, clearly labelled metrics. Neither is presented alone as "retention". | Must |
| **S-38** | The review forecast projects 30 days ahead so users can plan around exams. | Should |
| **S-39** | Study contribution to the daily activity intensity score is based jointly on review count and session duration, with a per-day cap (H-49). | Must |

#### 7.7.1 Study tracking extensions — P2

Added 2026-08-10. `S-01`–`S-39` above specify study as **subject → topic with spaced review**. That
is necessary and it is not sufficient for the product the owner has specified: a **complete study
tracker**, organised the way a school student's work is actually organised, planned against a real
exam date.

These rules close that gap. **The normative statement of each is here; the reasoning, the research
behind it, the algorithm and the acceptance criteria are in [`docs/P2.md`](./docs/P2.md).** Where
the two differ, this table wins.

| ID | Requirement | Priority |
|---|---|---|
| **P2-S-01** | Every level of the study hierarchy is optional except Subject and Chapter. Subject → Chapter with no board, grade or book must be reachable and loggable in ≤ 3 interactions (ZF-1). | Must |
| **P2-S-02** | An education board is a **preset that seeds** editable entities, never a schema that constrains. Everything it creates is renameable, reorderable and deletable afterwards. | Must |
| **P2-S-03** | A **Book** is a real entity, not free text. A subject may have several books; chapter numbering is per-book. Supersedes the free-text `sourceRef` on Topic as the way a chapter is identified. | Must |
| **P2-S-04** | One node per branch is the **planning unit**, defaulting to the chapter. Sessions, coverage, retention projection and the daily plan all attach to it. | Must |
| **P2-S-06** | Everything below Subject is **one recursive node type** with a `kind` label (book/unit/chapter/section/topic), nesting to arbitrary depth. `kind` carries display and defaults, never structure. Amends P2-S-01/03/04: a fixed ladder of named levels cannot fit every book, and the same tree serves P2-C-01's card folders. | Must |
| **P2-S-07** | The planning unit is a **flag on a node**, not a fixed depth, and is changeable at any time without rewriting history. | Must |
| **P2-S-08** | A subject created with no structure gets one implicit planning node and is immediately loggable. Splitting a node later **preserves every session already logged** against it. | Must |
| **P2-S-05** | Board presets shipped at P2: CBSE (priority), CISCE (ICSE/ISC), WBBSE/WBCHSE, Maharashtra, Cambridge (IGCSE + A-Level), IB (MYP + DP incl. core), AP, and Generic (default). Presets are **data**, so adding a board is never a code release. | Must |
| **P2-S-10** | **Cards** use FSRS-6 (stability, difficulty, retrievability) — the atomic-recall scheduler, one pure implementation in `packages/domain`. | Must |
| **P2-S-11** | **Planning nodes carry a separate retention estimate that consumes tier 1 and is never labelled FSRS.** Evidence by descending strength: practice test, linked-card performance, self-rated recall, retrieval session, reading session. Corrects the earlier draft: FSRS parameters are fitted to atomic items and applying them to a chapter is a category error. | Must |
| **P2-S-12** | A node never studied has **no** state. It is *uncovered*, not "0% retained", and must never render as a low retention score. | Must |
| **P2-S-13** | Where a subject has an exam date `E`, the scheduler targets **`R(E) ≥ target`**, not `R(today) ≥ 0.9`. Revision is placed so retention lands on the day of the paper. | Must |
| **P2-S-14** | `target` defaults to **0.9** and is per-subject adjustable within 0.7–0.98. Raising it **must show its projected hour cost before the change commits** — an invisible cost is how a student ends up with an impossible plan. | Must |
| **P2-S-15** | Chapters are weighted by marks/weightage where known, and by user priority otherwise. | Should |
| **P2-S-16** | A deck may be **linked to a planning node**. Where it is, the node's retention estimate is informed by its cards' observed retrievability, and a card review may satisfy part of the node's revision requirement. | Should |
| **P2-S-17** | The deck↔node link is **optional and non-destructive in both directions**: unlinking never deletes cards, deleting a node never deletes its decks. | Must |
| **P2-S-18** | The Study destination opens on a **ranked daily plan**, each entry carrying its duration and a reason drawn from a closed set. | Must |
| **P2-S-18b** | The plan proposes the **next best action**, not the oldest due item. `overdue` is one term inside the score, never the sort key. | Must |
| **P2-S-19** | The plan fits the student's **stated available hours** for the day, defaulting to their trailing median actual hours when nothing is stated. | Must |
| **P2-S-20** | Each entry carries a suggested **technique**, biased to the two high-utility ones (retrieval practice, spaced revision). Rereading is suggested only for material that is *uncovered*, never as revision. | Should |
| **P2-S-21** | The plan is a suggestion. Nothing is locked or hidden because it is not on it; dismissing costs one tap. ZF outranks the algorithm. | Must |
| **P2-S-22** | Every recommendation is explainable in one tap, showing the numbers behind it. | Must |
| **P2-S-23** | Projections made on thin evidence are shown as a range with a stated confidence, never a single confident number. | Must |
| **P2-S-24** | The product never predicts a mark or a grade. It predicts retention of logged material only. | Must |
| **P2-S-44** | Ranking is **one weighted score** over named, normalised terms: forgettingRisk, coverageDebt, examUrgency, weight, weakness, mistakeRate, overdue, interleave. A reason label is the name of the highest-contributing term, never hand-written. | Must |
| **P2-S-45** | The weights are versioned constants in **one** place, read by both the ranker and the explanation view so the two cannot drift. | Must |
| **P2-S-46** | Every score carries a displayed **confidence tier** — `measured` / `estimated` / `assumed` / `unknown`. A low tier reduces the score's influence; it is never hidden behind a confident number. | Must |
| **P2-S-47** | **No derived value is ever stored** — explicitly including mastery snapshots. Historical mastery is produced by replaying the log to a past date, which the pure deterministic domain makes exact. | Must |
| **P2-S-48** | An exam carries a stored **goal**: date, target retention, target coverage date, and the student's stated target score. | Should |
| **P2-S-49** | Goals are editable forever, and an edit visibly moves the plan; the change must be explainable. | Must |
| **P2-S-50** | A target score is an **aim**, never a prediction. Storing it never licenses displaying a projected mark, grade, or likelihood of hitting it (see P2-S-24). | Must |
| **P2-S-51** | A **practice test** is its own evidence type, recording score, duration, and **which nodes lost marks**. It is the strongest evidence in P2-S-11. | Should |
| **P2-S-52** | Mistakes attach to nodes, feed `mistakeRate`, and are **retired by later evidence rather than deleted**. | Should |
| **P2-S-53** | Parameters are refitted from the student's own history only above a stated minimum; below it, shipped defaults are used and confidence reports `assumed`. | Should |
| **P2-S-54** | The **minimum viable session record is node + duration**. Every other field is optional or inferred. This is the figure ZF-1 is measured against. | Must |
| **P2-S-25** | The 24-hour dial is the primary session-logging surface: one drag sets start, end and duration together. | Must |
| **P2-S-26** | The dial is never the only path. Numeric duration entry and a start/stop timer must exist and write identical records (rule 2, accessibility). | Must |
| **P2-S-27** | The arc snaps to **5 minutes** by default, with fine drag available. Precision beyond that is false precision on a self-reported figure. | Must |
| **P2-S-28** | Breaks are recorded and subtracted. Records store **elapsed** and **focused** separately; every headline figure is focused unless labelled otherwise. Adding a break happens after the session is saved and can never block the log. | Must |
| **P2-S-29** | One session, one node by default, with **multi-node sessions supported by splitting the arc** into contiguous segments that each write their own record. Attribution to a node is what makes the planner possible. | Must |
| **P2-S-30** | The end-of-session recall rating is one tap (Again/Hard/Good/Easy) and is skippable. | Must |
| **P2-S-31** | Sessions additionally capture, **all optional**: technique, focus rating, distraction count, location, and a free note. | Should |
| **P2-S-32** | Study sessions are append-only. Edits write `supersedesId`; deletes tombstone. Historical study data is never destroyed or silently rewritten (non-negotiable rule 3). | Must |
| **P2-S-33** | A subject may carry several exam events (unit test, pre-board, P1/P2/P3), each with a date, a weight and a **syllabus scope** that may be a subset of chapters. | Must |
| **P2-S-34** | The **nearest exam whose scope contains a node** supplies the `E` used for that node in P2-S-13. Nodes outside a near exam's scope are not pulled forward for it. | Must |
| **P2-S-35** | Exam countdowns are readouts, not pressure devices. No alarm colour, iconography or escalating language. | Must |
| **P2-S-36** | Habits, Study and Cards each have **their own** activity calendar. They are never merged into one grid — they measure incomparable quantities. | Must |
| **P2-S-37** | Each calendar uses the **existing** Activity Grid component and intensity formula (`design.md`; not re-derived). Only the driving metric differs: completions, focused hours, cards reviewed. | Must |
| **P2-S-38** | Each activity calendar supports year, month and week views. | Must |
| **P2-S-39** | Tapping a day opens that day's full detail **in place**, on the same page. Past days are editable from that view through the append-only path. | Must |
| **P2-S-40** | A past day's entries are **editable from the day-detail view**, writing corrections through P2-S-32's append-only path, and a session may be logged onto a past day. | Must |
| **P2-S-41** | Study has a charts surface: hours per subject over time, coverage vs. time remaining, projected `R(E)` per chapter, focused-vs-elapsed ratio, technique mix, time-of-day distribution. | Must |
| **P2-S-42** | Charts are built on the Recharts composition beneath `@shadcn/chart` with `ChartStyle` removed — `dangerouslySetInnerHTML` is banned by FE-03 and the injected style element is blocked by the CSP (FE-01) regardless. See `data-visualization.md` §3.1. | Must |
| **P2-S-43** | Every chart obeys `data-visualization.md`'s statistical-honesty section: no truncated y-axis on a magnitude comparison, no trend line through too few points, and projections carry their interval (P2-S-23). | Must |
| **P2-C-01** | Card folders nest to arbitrary depth; decks may sit at any level. | Must |
| **P2-C-02** | Folder and deck creation happens **inline, in the shape of the thing being created** — the form is itself a card wearing the chosen colour and texture. No modal, no separate route. | Must |
| **P2-C-03** | Folders render as the **fan**: overlapping rotated cards with the focused card raised, spreading on entry. The product's signature surface. | Must |
| **P2-C-04** | Deck detail: breadcrumb, serif title with icon, `N cards · N due`, an **inline** add-card form collapsing to a single `+ Add a card` line, then the card list with per-card edit and delete. | Must |
| **P2-C-05** | Review: deck name in letterspaced caps, `N to review`, the card centred, tap to flip, a bottom pill carrying the remaining count, and an `All caught up.` empty state routing back to the deck. | Must |
| **P2-C-06** | A card with a 600-character answer renders correctly at 320 px: it scrolls within the card and never overflows, clips, or displaces the chrome. | Must |
| **P2-C-07** | The loading state is the **soft blurred sunset orb**, centred, and nothing else. | Should |
| **P2-C-08** | Textures animate **wherever they are drawn**. Canvas textures stay `IntersectionObserver`-gated and share the one existing ticker; a second animation loop is a defect. | Must |
| **P2-C-09** | The texture set is extended in the existing generated idiom — printed, halftoned, hand-worked, procedural — never bitmaps. | Should |
| **P2-C-10** | Cards use FSRS-6, the same implementation as P2-S-10, with per-user parameter optimisation once history allows. | Must |

### 7.8 Study data model (logical)

```typescript
interface Subject {
  id: UUID;  ownerId: UUID;
  name: string;  description: string | null;
  tags: UUID[];  customFields: CustomFieldValue[];   // ≤ 10
  weeklyTargetMinutes: number | null;
  targetDate: Date | null;                            // exam date
  priority: Priority;
  dailyNewLimit: number;    // default 20
  dailyReviewLimit: number; // default 200
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt; updatedAt; deletedAt; deletionBatchId; revision; schemaVersion;
}

interface Topic {
  id: UUID;  subjectId: UUID;  ownerId: UUID;
  name: string;  notes: string | null;
  difficulty: number;                                  // 1–5, self-assessed
  status: 'NOT_STARTED' | 'LEARNING' | 'CONSOLIDATING' | 'MASTERED' | 'NEEDS_REWORK';
  statusIsUserOverridden: boolean;
  sourceRef: string | null;                            // "Chapter 4"
  customFields: CustomFieldValue[];
  createdAt; updatedAt; deletedAt; deletionBatchId; revision; schemaVersion;
}

interface ReviewItem {
  id: UUID;  topicId: UUID;  ownerId: UUID;
  itemType: 'QA' | 'SELF_ASSESS' | 'CLOZE';
  prompt: string;                     // required
  answer: string | null;              // optional — self-assessment is valid
  isDefaultForTopic: boolean;         // auto-created with the topic (§7.1)

  // ---- FSRS memory state (§7.5). Null until the first review. ----
  state: 'NEW' | 'LEARNING' | 'REVIEW' | 'RELEARNING' | 'SUSPENDED' | 'BURIED';
  stability: number | null;           // S — days to 90% recall
  difficulty: number | null;          // D — 1–10
  intervalDays: number;               // issued interval, AFTER clamp + fuzz. Not the model.
  reps: number;
  lapses: number;
  dueAt: Date | null;
  lastReviewedAt: Timestamp | null;   // anchor for computing R
  isLeech: boolean;

  // Retrievability R is NEVER stored: it is a pure function of
  // (stability, lastReviewedAt, now) and would be stale on write (Principle 3).
  suspendedAt: Timestamp | null;
  createdAt; updatedAt; deletedAt; deletionBatchId; revision; schemaVersion;
}

interface StudySession {
  id: UUID;  ownerId: UUID;  subjectId: UUID;
  topicIds: UUID[];
  technique: 'ACTIVE_RECALL' | 'PRACTICE_PROBLEMS' | 'READING'
           | 'NOTE_MAKING' | 'LECTURE' | 'TEACHING_BACK' | 'OTHER';
  startTime: Timestamp | null;  endTime: Timestamp | null;
  durationMinutes: number;
  focusRating: number | null;         // 1–5
  distractionCount: number | null;
  notes: string | null;
  source: 'TIMER' | 'MANUAL' | 'AUTO_FROM_REVIEW';    // S-31
  linkedReviewEventIds: UUID[];
  createdAt; updatedAt; deletedAt; deletionBatchId; revision; schemaVersion;
}
```

**Review Events are `Event` rows in the unified log (§8.3)** with `entityType: 'REVIEW_ITEM'` and a payload carrying pre-/post-scheduling state (S-14). The `ReviewItem.state` fields above are the current-state projection, fully rebuildable by replay.

---

## 8. Cross-Module: Universal Data Visualization Engine

### 8.1 Design philosophy

The visualization engine must be **generic and schema-driven, never hardcoded per module**. Any data point logged anywhere must be chartable without new engineering work. This is achieved through a unified event log plus a metric registry that all modules share.

### 8.2 Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| **V-01** | **Metric Selector.** A searchable selector listing every registered metric across all three modules, including metrics generated automatically from user-defined custom fields (V-14). | Must |
| **V-02** | **Chart Type Selector.** Line, area, bar, grouped bar, stacked bar, cumulative/step, scatter, bubble, histogram, box plot, pie/donut, radar, calendar intensity grid, table, single-value stat, gauge. | Must |
| **V-03** | **Compatibility guidance, not prohibition.** Each metric × aggregation × dimension × chart-type combination is classified as **`RECOMMENDED`**, **`ALLOWED_WITH_NOTE`** (permitted, with an inline explanation of what the chart will and will not show), or **`UNSUPPORTED`** (structurally undefined — e.g. a pie chart of a time series with negative values). `UNSUPPORTED` combinations are disabled with a stated reason; everything else remains the user's choice. <br>*Merged decision: one source blocked invalid combinations, the other explicitly let the user choose anything. Blocking freely violates zero friction; permitting silently produces misleading charts. The three-tier model keeps the user in control while never letting them be misled without warning.* | Must |
| **V-04** | **Date Range.** Presets (today, this week, this month, this quarter, this year, all time) plus custom range. Minimum resolution 1 day. | Must |
| **V-05** | **Aggregation Controls.** Sum, average, count, distinct count, min, max, median, p90, rate, last, cumulative, streak-length — per time bucket (day / week / month / quarter / year). Sensible defaults per metric: sum-per-day for counters, average-per-day for ratings. | Must |
| **V-06** | **Multi-Metric Overlay.** Up to **20 series** on one chart, including metrics from different modules, with independent aggregations and an optional secondary axis. | Must |
| **V-07** | **Grouping.** Up to two dimensions: time bucket, entity, tag, list, subject, technique, priority, weekday, hour-of-day, state. | Must |
| **V-08** | **Filters.** AND-combined filters on any allowed dimension, applied server-side. | Must |
| **V-09** | **Saved Views.** Any chart configuration (metrics + aggregation + dimensions + filters + chart type + range + options) is saveable as a named view, duplicable, and pinnable to a dashboard. | Must |
| **V-10** | **Dashboards.** User-composed, reorderable collections of saved views. The default dashboard ships with presets which are themselves ordinary saved views the user can edit or delete — proving the engine is genuinely generic. | Must |
| **V-11** | **Drill-down.** Selecting any data point opens the underlying **raw event list** for that bucket, from which entries are directly editable and deletable. Visualization and the log are not separate worlds. | Must |
| **V-12** | **Interactivity.** Hover/tap for exact values, zoom and pan on time axes, toggle series, and adjust the range without leaving the view. | Must |
| **V-13** | **All historical data, from day one, remains queryable and plottable.** No summarisation, no rollups that discard raw data, no lookback limit, no gated history. Rollups and caches may exist for performance but must be fully derivable from raw events. | Must |
| **V-14** | **Custom fields become metrics automatically.** Creating a numeric custom field on any entity generates a registry entry, so "any data the user logs" is genuinely chartable with no engineering work. | Must |
| **V-15** | **Activity Intensity Grid.** A calendar-style grid where each cell is one logical day and intensity is the activity score (H-49). Available combined, per module, and per individual habit/subject. It is an ordinary saved view, not a special case. **Exception:** for period-scoped habits the cell is not the unit of evaluation — see V-36. | Must |
| **V-16** | **Partner Comparison.** When viewing a partner's shared data, the viewer may overlay their own matching metric on the same axes (§9.4). | Must |
| **V-17** | **Period Comparison.** Overlay the previous period or the same period last year. | Should |
| **V-18** | **Export chart.** Any rendered chart is exportable as an image, and its underlying data as CSV, **by the data owner only**. | Must |
| **V-19** | **Re-validation on load.** Saved views are re-validated against the registry and re-authorized on every load, because metrics, entities, and grants may have changed since saving. A view referencing a deleted entity fails gracefully with an explanation and offers to repair or delete the view. | Must |
| **V-20** | **Empty states explain themselves.** A chart with no results states which filter excluded everything — never a blank canvas. | Must |
| **V-21** | **Accessibility.** Every chart has an equivalent data-table view, and colour is never the sole carrier of meaning. | Must |

### 8.3 Unified event schema — the single source of truth

> **Merged decision — one write, not two.** One source specified a **dual-write architecture**: each module writes its own domain table *and* separately emits a metric event to a unified store. That design has an unmitigated failure mode with no reconciliation specified: if the domain write succeeds and the event emission fails — a crash, a bug, a new feature that forgets the second call — the data point silently stops being chartable while still displaying correctly everywhere else. Nobody notices, because the domain view still works. That directly defeats V-13, the engine's central promise.
>
> **Resolution: the unified event log is the single source of truth for every logged fact.** Domain records (`Habit`, `Task`, `ReviewItem`) are **current-state projections** derived from that log, not parallel copies of it. There is exactly one write. There is nothing to fall out of sync with, and no reconciliation job is required because no second representation exists.

```typescript
type EntityType =
  | 'HABIT' | 'TASK' | 'TASK_TEMPLATE' | 'LIST'
  | 'SUBJECT' | 'TOPIC' | 'REVIEW_ITEM' | 'TAG';

interface Entity {                     // one polymorphic table, one lifecycle
  id: UUID;                            // client-generatable v7
  ownerId: UUID;
  type: EntityType;
  parentId: UUID | null;               // Topic→Subject, Subtask→Task, Item→Topic
  name: string;
  description: string | null;
  attributes: Json;                    // type-specific config, schema-validated on write
  customFields: Json;                  // keys must match ^[a-z][a-z0-9_]{0,39}$
  tagIds: UUID[];
  status: 'ACTIVE' | 'ARCHIVED';
  sortOrder: number;
  startDate: Date | null;  endDate: Date | null;
  createdAt: Timestamp;  updatedAt: Timestamp;
  deletedAt: Timestamp | null;
  deletionBatchId: UUID | null;
  revision: number;  schemaVersion: number;
  syncMeta: Json | null;               // reserved; ignored in v1 (§12.4)
}

interface Event {                      // append-only; EVERY log in EVERY module
  id: UUID;
  ownerId: UUID;
  entityId: UUID;
  entityType: EntityType;
  eventType: EventType;                // see catalogue below

  occurredAt: Timestamp;               // the moment this is ATTRIBUTED to
  attributedDay: Date;                 // resolved logical day, frozen at write (§13.1)
  recordedAt: Timestamp;               // when it was actually written (server-set)
  timezone: string;                    // IANA zone captured at record time
  utcOffsetMinutes: number;

  valueNumeric: number | null;         // count, minutes, rating, quantity
  valueText: string | null;            // note, skip reason
  valueEnum: string | null;            // 'completed' | 'skipped' | 'cancelled' | ...
  unit: string | null;
  payload: Json;                       // checklist states, FSRS pre/post state, old/new due date

  source: 'MANUAL' | 'TIMER' | 'BULK' | 'IMPORT' | 'RESTORE' | 'SYSTEM';
  sessionId: UUID | null;              // groups one review or timer session
  supersedesId: UUID | null;           // correction chain (§13.2)
  isCurrent: boolean;                  // only the head of a chain is true

  deletedAt: Timestamp | null;
  deletionBatchId: UUID | null;
  revision: number;  schemaVersion: number;
  syncMeta: Json | null;
}
```

**Event type catalogue (initial)**

| Module | Event types |
|---|---|
| Habit | `HABIT_COMPLETED`, `HABIT_PARTIAL`, `HABIT_SKIPPED`, `HABIT_SLIP`, `HABIT_FREEZE_APPLIED`, `HABIT_FREEZE_DECLINED`, `HABIT_DEFINITION_CHANGED`, `HABIT_PAUSED` |
| Task | `TASK_CREATED`, `TASK_STARTED`, `TASK_COMPLETED`, `TASK_UNCOMPLETED`, `TASK_CANCELLED`, `TASK_SKIPPED`, `TASK_DEFERRED`, `SUBTASK_COMPLETED`, `TASK_PRIORITY_CHANGED` |
| Study | `REVIEW_RATED`, `REVIEW_BURIED`, `ITEM_SUSPENDED`, `ITEM_UNSUSPENDED`, `ITEM_SCHEDULE_OVERRIDDEN`, `SESSION_LOGGED`, `TOPIC_STATUS_CHANGED`, `LEECH_FLAGGED` |
| Cross | `ENTITY_CREATED`, `ENTITY_EDITED`, `ENTITY_ARCHIVED`, `ENTITY_DELETED`, `ENTITY_RESTORED`, `IMPORT_COMMITTED`, `MILESTONE_REACHED` |

| ID | Requirement | Priority |
|---|---|---|
| **V-22** | Every user action producing data writes an **Event**. There is no module-specific log table. If a new feature appears to need one, the design is wrong. | Must |
| **V-23** | Events are **append-only**. Editing writes a new Event with `supersedesId` set and flips `isCurrent` on its predecessor. Nothing is overwritten. | Must |
| **V-24** | Occurrence states (`MISSED`, `PENDING`, `NOT_SCHEDULED`) are **derived at read time** from the schedule version plus existing events, never written as rows. This is what makes retroactive logging work with no compensating write. | Must |
| **V-25** | No raw Event is ever aggregated away, downsampled, or archived to a lossy store. Rollups are rebuildable caches only. | Must |
| **V-26** | A **"rebuild all derived data"** operation exists, is runnable without data loss, and must resolve any discrepancy between raw log and derived statistics. Raw events are always authoritative. | Must |

### 8.4 Metric registry

The registry is the bridge between the generic log and the "pick any metric" builder.

```typescript
interface MetricDefinition {
  metricKey: string;                   // 'habit.completion_rate', 'task.carryover_count', ...
  label: string;
  module: 'habit' | 'task' | 'study' | 'cross';
  valueType: 'boolean' | 'count' | 'duration' | 'rating'
           | 'percentage' | 'ratio' | 'custom_numeric';
  unit: string | null;
  allowedAggregations: Aggregation[];
  allowedDimensions: DimensionKey[];
  allowedGranularities: Granularity[];
  chartCompatibility: Record<ChartType, 'RECOMMENDED' | 'ALLOWED_WITH_NOTE' | 'UNSUPPORTED'>;
  sparseSemantics: 'ZERO_FILL' | 'GAP';        // V-27 — mandatory
  requiredGrantTier: GrantTier;                // §9.3 — governs partner visibility
  excludesImported: boolean;                   // §12.3
}
```

| ID | Requirement | Priority |
|---|---|---|
| **V-27** | **`sparseSemantics` is mandatory on every metric.** `ZERO_FILL` means a day with no data is genuinely zero; `GAP` means it is unknown and must render as a break, not a zero. *Conflating "no data" with "logged zero" is the single most common and most misleading defect in this product category, and the model must make the distinction explicit rather than leaving it to whoever writes each chart.* A per-chart user override exists, but the metric default must be correct. | Must |
| **V-28** | Every chartable quantity — built-in or user-created — has a registry entry. Nothing is chartable that is not registered. Registry entries are code, not user data. | Must |
| **V-29** | Registry entries declare `requiredGrantTier`, so partner-facing charts are filtered by the same definition that governs raw reads (§9.4). | Must |

### 8.5 Worked example — why generic beats siloed

> **User question:** *"Show me my task completion rate on days I completed my morning routine habit, versus days I didn't, over the last six months."*
>
> **In a siloed schema:** a bespoke join, a bespoke endpoint, and a bespoke chart component. It never gets built.
>
> **In this model:** metric `task.completion_rate`; dimension `cross.habit_state[entityId=<morning routine>]`; granularity `day`; range `-180d`; chart type `grouped bar`. **No new code.** This is the capability the data model exists to provide.

### 8.6 Statistical honesty rules

These exist because a productivity app's charts change behaviour, and misleading charts cause real harm.

| ID | Requirement | Priority |
|---|---|---|
| **V-30** | Percentage-metric axes default to 0–100. Truncated axes require explicit user action and are labelled as truncated. | Must |
| **V-31** | Where a denominator is small (fewer than 7 scheduled occurrences), the chart indicates low confidence rather than presenting a volatile percentage as fact. | Must |
| **V-32** | `SKIPPED`, `FROZEN`, and `PAUSED` days are **visually distinct from `MISSED`** in every time series and intensity grid. Collapsing them into one "not done" category is prohibited — it destroys the entire distinction established in §5.7. | Must |
| **V-33** | Imported data is visually distinguishable, so the user knows which history was reconstructed rather than logged live. | Must |
| **V-34** | Trendlines state their method and are never extrapolated into the future by default. | Must |
| **V-35** | **`NOT_SCHEDULED` is visually distinct from `MISSED`** in every intensity grid and time series. A day that carried no obligation and a day that was scheduled and missed must not render alike. This is the same class of requirement as V-32 and is stated separately because V-32 enumerates only `SKIPPED`/`FROZEN`/`PAUSED`: a rest day rendering as a failure is a false statement about the user's behaviour, and it is the most common defect in habit-tracking heatmaps. | Must |
| **V-36** | **Period-scoped habits are rendered at period granularity.** For `TIMES_PER_WEEK` / `TIMES_PER_MONTH` habits (H-17), the Activity Intensity Grid and any chart bucketed finer than the evaluation period must render progress toward *N per period* — never a row of day cells that implies a daily obligation. Individual days within an unmet period are `NOT_SCHEDULED` or `COMPLETE`, never `MISSED` (H-17). A daily bucket for a period-scoped habit is not a valid chart configuration and the builder states why. | Must |
| **V-37** | **Composite intensity normalises per module before combining.** Where the Activity Intensity Grid aggregates modules (V-15, combined mode), each module's contribution is normalised against **that module's own maximum** over the visible range, then combined with equal weight across the modules the user actually uses. Summing raw counts is prohibited: it lets a high-volume module drown a low-volume one, so the cell stops describing the user's day and starts describing which module they happen to use most. | Must |

### 8.7 Zero-Friction & performance requirements — Visualization

| ID | Requirement |
|---|---|
| **V-ZF-01** | Opening any saved view is one interaction from Insights; opening the chart builder is one interaction from any chart. |
| **V-ZF-02** | Changing chart type, aggregation, or date range **re-renders in place** without losing the rest of the configuration or the scroll position. |
| **V-ZF-03** | Drill-down from a data point to the raw entry, edit, and return is at most three interactions and restores the chart exactly as it was. |
| **V-ZF-04** | A chart over 5 years of daily data renders within **2 seconds on a mid-range mobile device**. |
| **V-ZF-05** | Where a range is too large to plot point-by-point, Anneal **coarsens granularity** (day → week → month) and says it has done so. It never silently drops or truncates data (V-13). |
| **V-ZF-06** | Result caps: 5,000 points per series, 20 series per chart. Exceeding prompts coarser granularity rather than failing. |
| **V-ZF-07** | Every chart is fully legible and interactive at **320 px width**. A chart that only works on desktop violates G7. |

---

## 9. Accountability Partner System

### 9.1 Principles

1. **Consent is two-stage.** Accepting a person and sharing data with them are separate decisions. Accepting a partnership shares **nothing**.
2. **Granularity is the product.** All-or-nothing sharing is precisely why people refuse accountability features.
3. **Revocation is absolute and immediate** — including history, and including anything derived from it.
4. **Asymmetry is normal.** A grant from A to B implies nothing from B to A.
5. **Read-only, always.** No user can ever write to another user's data, at any tier, in any circumstance.

### 9.2 Functional Requirements — discovery & relationship

| ID | Requirement | Priority |
|---|---|---|
| **P-01** | **Username Search.** Exact match, or prefix match with a **minimum of 3 characters**. No substring, fuzzy, or wildcard matching, no browse, no "people you may know". Requires an authenticated, email-verified session. | Must |
| **P-02** | **Search results** return at most **5 entries**, never paginated, exposing only: username, display name, avatar seed, join month, and the requester's relationship state. **No** activity counts, streaks, study hours, or last-active time. | Must |
| **P-03** | **Discoverability setting.** `searchable_by_username` (default on — the feature is unusable otherwise). When off, even exact-match search returns nothing. | Must |
| **P-04** | **No public profiles.** An unauthenticated visitor can see nothing about any user, anywhere. | Must |
| **P-05** | **Send Request.** To any non-blocked user. **No free-text message on first contact** — an unsolicited message channel to strangers is a phishing and harassment surface the feature does not need. | Must |
| **P-06** | **Request limits.** At most 20 pending outbound requests at any time; at most 30 sent per 24 hours and 100 per 7 days. Lower during new-account probation (§10.4). | Must |
| **P-07** | **Accept Request.** Creates an active partnership. **Grants zero data access by itself** (§9.1). | Must |
| **P-08** | **Decline.** The sender is not told a request was declined; it is indistinguishable from expiry. Requests expire after 30 days. | Must |
| **P-09** | **Re-request cooldowns.** After a decline or cancel: 30 days. After a partnership ended by the other party: 7 days. After the user ends it themselves: immediately. After a block: never, until unblocked. | Must |
| **P-10** | **Block.** Unilateral and silent. The blocked user is not notified, cannot find the blocker in search, sees no partnership record, and cannot distinguish a block from a non-existent account. All grants in both directions are revoked immediately and all pending requests destroyed. | Must |
| **P-11** | **Maximum 10 active partnerships** per user. This keeps the feature an accountability tool rather than a social network, and bounds the blast radius of any single account compromise. | Must |
| **P-12** | **Revoke Partnership.** Either party, unilaterally, at any time, with no reason required and no notification beyond the relationship disappearing. All grants in both directions end immediately. | Must |
| **P-13** | **Report** is available from any partner-related surface, is immediate in effect, and never notifies the reported party. | Must |

**Relationship states:** `NONE` → `PENDING_OUT` / `PENDING_IN` → `ACTIVE` → `ENDED`; plus `DECLINED`, `EXPIRED`, `BLOCKED`. A pending request grants zero access — no preview, no counts, no activity indicator.

### 9.3 Granular sharing permissions

Once a partnership is active, **each user independently** configures what they share with that specific partner. Sharing is never symmetric by default.

| Dimension | Options |
|---|---|
| **Module toggle** | Habits / Tasks / Study, each independently on or off |
| **Entity scope** | Within an enabled module: specific entities; all entities carrying a tag (dynamic); or all entities of a type with an explicit `includeFuture` flag. **Default: none shared.** |
| **Depth (tier)** | `STATS_ONLY` — derived aggregates only (streak, adherence %, totals). No per-day rows, no timestamps, no values, no notes.<br>`DAILY_STATUS` — per-day occurrence states, plus numeric values if `includeValues`. No notes; no time-of-day unless enabled.<br>`FULL_DETAIL` — the above plus per-entry timestamps, and free-text notes if `includeNotes`. |
| **Historical range** | All time · last 30 days · last 90 days · last year · custom start date |
| **Field toggles** | `includeValues` · `includeNotes` (requires `FULL_DETAIL`) · **`includeTimeOfDay`** |
| **Expiry** | Never, or a specific date (useful for a coaching engagement or an exam period) |

| ID | Requirement | Priority |
|---|---|---|
| **P-14** | Sharing defaults to **nothing**. Every grant is an explicit, affirmative action. There is no opt-out model and no "share everything" default. | Must |
| **P-15** | `includeNotes` is available only at `FULL_DETAIL`, is off by default, and requires a separate confirmation stating that free-text content will be visible. | Must |
| **P-16** | **`includeTimeOfDay` is a separate toggle, default off, at every tier.** *Sharing that you exercised is a fundamentally different disclosure from sharing that you left home at 06:40 every weekday. Exact completion timestamps reconstruct a person's daily movements.* | Must |
| **P-17** | Grants are **per-direction**. Reciprocal sharing is offered as a one-tap convenience that creates two independent grants; it is never automatic. | Must |
| **P-18** | A `TAG` or `ALL_OF_TYPE + includeFuture` grant is evaluated **dynamically**. The consequence is stated at grant creation, and the grantor is notified the first time a newly created entity becomes visible under an existing broad grant. | Must |
| **P-19** | Adding a tag to an entity covered by an active tag-scoped grant makes it immediately visible; Anneal warns at the moment of tagging, before it happens. | Must |
| **P-20** | Grants cannot reference entities the grantor does not own, soft-deleted entities, or non-active partnerships. | Must |
| **P-21** | **Delayed sharing** (a 24-hour lag, for users who want accountability without live surveillance) is an explicit future consideration, not a v1 feature (§17.4). | Could |

### 9.4 Partner dashboard — mirrored view

| ID | Requirement | Priority |
|---|---|---|
| **P-22** | A partner views shared data in the **same dashboard layout, the same chart builder, and the same drill-down interface** the owner uses. This is a mirrored view, never a reduced "partner-lite" screen. | Must |
| **P-23** | Shared data is clearly attributed to the partner it belongs to, so it is never confused with the viewer's own. | Must |
| **P-24** | The viewer may use the **full** visualization engine on shared data — any permitted metric, any compatible chart type, any range within the permitted window. | Must |
| **P-25** | The partner's metric selector exposes **only** metrics permitted by the grants in force, filtered by `requiredGrantTier`. Metrics they cannot see do not appear at all. | Must |
| **P-26** | Requested date ranges are **clamped** to the grant's historical range. The partner is told the view is limited, but never shown where the boundary would have revealed data. | Must |
| **P-27** | Dimensions that could enumerate non-shared entities (group by tag, list, or subject) are computed **only from permitted rows**. A partner must never learn that other entities exist. | Must |
| **P-28** | Partner views never reveal hidden-item counts, gaps in enumerations, or "N items hidden" indicators. | Must |
| **P-61** | **Every derived value on a partner surface is computed from permitted rows alone.** Normalisation denominators, composite-grid module counts (V-37), axis maxima, "percent of total" and any other aggregate must be derived only from data the grant covers. P-27 and P-28 close enumeration and count leaks; this closes the **arithmetic** leak — a denominator that counts ungranted modules, or an axis scaled to ungranted magnitudes, discloses their existence and size without ever naming them. Enforced server-side: the client is never sent the ungranted rows to normalise against. | Must |
| **P-29** | Access is strictly **read-only**. No partner can create, edit, complete, skip, or delete anything belonging to another user. There is no "log it for them" feature at any tier. | Must |
| **P-30** | Where a partner holds different tiers for different entities in one view, the field mask is applied **per row**, not per response. | Must |
| **P-31** | A partner may save chart views over shared data. Those views re-authorize on every load and fail closed if the grant has narrowed (V-19). | Must |
| **P-32** | **A partner may never export, bulk-download, or otherwise obtain a copy of another user's data.** Viewing is in-app only. *Export would convert a revocable grant into a permanent copy and defeat revocation entirely.* | Must |
| **P-33** | The sharing consent flow states honestly that a partner can still screenshot or transcribe what they see. Overstating the strength of revocation would miscalibrate consent. | Must |
| **P-34** | **"What can each partner see?"** is answerable on **one screen**, in plain language, item by item, tier by tier, range by range, at any time (ZF-7). | Must |
| **P-35** | **"Stop sharing with everyone"** is achievable in one action from Settings, without navigating a grant tree. | Must |
| **P-36** | Each user can see an access log of their own sharing: which partner viewed shared data, when, and how much — **counts, never content**. | Must |

### 9.5 Sharing lifecycle effects

| Event | Effect on shared access |
|---|---|
| Grant created | Access begins immediately; recorded in the grantor's sharing summary and audit trail |
| Grant narrowed / tier lowered | Immediate, including on any saved partner chart views |
| Grant revoked | All access ends immediately, **including history**. Partner's saved views over that data fail closed |
| Grant expires | Treated as revoked at the moment of expiry |
| Shared entity **archived** | Remains visible (its history is intact and meaningful) unless the grant is scoped to active entities only |
| Shared entity **soft-deleted** | Disappears from the partner view immediately, including all history. **Restoring within the undo window automatically restores partner access under the same grant** |
| Shared entity **purged** | Permanently gone from both views |
| Entity removed from grant scope | Immediate loss of access, identical to revocation |
| Partnership ended | All grants **in both directions** revoked. Each user's own data untouched |
| User blocked | As "partnership ended", plus total invisibility (P-10) |
| Account deletion requested | **All outgoing grants revoked at request time**, not at the end of the grace period. Pending requests destroyed. Partners see the account as unavailable |
| Account purged | Partner-side references resolve to an inert tombstone with no content |
| Username changed | No effect — grants reference the account, never the handle. Partners see a "handle recently changed" indicator for 30 days |

### 9.6 Gamification

**Consistency Score**

| ID | Requirement | Priority |
|---|---|---|
| **P-37** | A **Consistency Score** (0–100) is computed per user over a rolling 30-day window from three normalised components: habit adherence, task on-time rate, and study review-due clearance. Unused modules are excluded and remaining weights renormalised. | Must |
| **P-38** | The score is **normalised for routine size**: tracking 20 habits must not score higher than tracking 3. *Otherwise the metric rewards adding trackers rather than doing the work.* | Must |
| **P-39** | The score's composition is always visible and explainable — which component moved it, and why. An opaque score produces anxiety, not motivation. | Must |
| **P-40** | Imported history is excluded from the score, from milestones, and from every comparative feature, so history cannot be fabricated to inflate standing. | Must |

**Milestones**

| ID | Requirement | Priority |
|---|---|---|
| **P-41** | Streak milestones at 7, 14, 30, 50, 60, 100, 180, 365 days and each subsequent 100. | Must |
| **P-42** | Volume milestones (total completions, tasks finished, study hours, reviews cleared) and quality milestones (perfect week, zero-review-debt day, inbox-zero day, a month with no task overdue beyond 7 days). | Should |
| **P-43** | **Comeback milestones.** Restarting a habit after a break of ≥ 7 days, and rebuilding a 7-day streak after a break, are explicitly recognised. *This is the most important gamification decision in Anneal: perfection-only reward systems cause abandonment at the first miss, and recovery is the behaviour that actually predicts long-term success.* | Must |
| **P-44** | Achievements are recorded as events, are permanent, and are **never revoked** by later behaviour or retroactive edits. | Must |
| **P-45** | Milestone celebrations are dismissible, mutable, and never block the next action (ZF-1). | Must |

**Partner mechanics**

| ID | Requirement | Priority |
|---|---|---|
| **P-46** | **Partner Streak (cooperative).** A shared streak increments on each day **both** partners record at least one qualifying activity within shared scope. It **breaks only if both miss** — one partner's off day never destroys the pair's progress. *Merged decision: one source specified a streak that resets if either partner has a zero-activity day. That makes each person personally responsible for destroying the other's progress, which produces guilt and resentment rather than accountability. The cooperative rule is adopted.* | Must |
| **P-47** | **Weekly digest.** A summary of the past week within shared scope: each person's personal-best deltas, partner-streak status, and milestones reached. Generated at read time under current grants, never pre-computed and filtered afterwards. | Should |
| **P-48** | **Comparative framing defaults to personal baselines** — improvement against each person's own previous period, not a ranking. **Head-to-head comparison, including any "weekly champion" style badge, requires both partners to opt in** and is disabled by default. *Merged decision: one source made head-to-head weekly ranking automatic. Automatic ranking between two friends of unequal circumstance is a churn mechanic, not a motivation mechanic.* | Must |
| **P-49** | **Pair milestones** ("7-day sync", "30-day alliance", "100-day alliance", "study buddies", "perfect week together") are cooperative by construction and are awarded to the pair, not to a winner. | Should |
| **P-50** | **Nudges.** A partner may send a preset supportive nudge, drawn from a fixed list with **no free text in v1**, rate-limited to a small fixed number per partner per day, and fully disableable by the recipient. | Must |
| **P-51** | **Kudos / reactions** on completions within shared scope, rate-limited on the same basis. | Should |
| **P-52** | **Comparative intensity grids** — both partners' activity grids side by side or overlaid — restricted to shared scope. | Should |
| **P-53** | **Achievement feed.** A passive chronological feed of both partners' achievements within shared scope. No comments, no threads. | Should |
| **P-54** | Either partner may opt out of all comparison and gamification while keeping the sharing relationship intact. | Must |

**Anti-pattern guardrails — these are prohibitions and are as binding as any feature requirement**

| ID | Requirement |
|---|---|
| **P-55** | **No public or stranger leaderboards.** Comparison exists only between mutually consenting partners. |
| **P-56** | **No shaming mechanics.** No "you let your partner down" messaging, no failure walls, no guilt-framed notifications, no loss-framed language about broken streaks. |
| **P-57** | **No loss of accrued progress.** Points, achievements, and history are never taken away as punishment. A broken streak resets the streak counter and nothing else. |
| **P-58** | **No artificial scarcity or engagement loops** — no daily login rewards, no expiring currencies, no engagement-bait notifications. Anneal's success metric is real-world consistency, not time in app. |
| **P-59** | Streak-break messaging is neutral and forward-looking, surfaces the longest streak and overall trend for context, and offers a one-tap path to restart. |
| **P-60** | Anneal never sends a notification whose purpose is to create anxiety about a streak. Reminders are about the action, never about the loss. |

### 9.7 Sharing data model (logical)

```typescript
type GrantTier = 'STATS_ONLY' | 'DAILY_STATUS' | 'FULL_DETAIL';

interface Partnership {
  id: UUID;
  userAId: UUID;  userBId: UUID;              // canonical ordering
  state: 'PENDING' | 'ACTIVE' | 'ENDED' | 'BLOCKED';
  requestedBy: UUID;
  requestedAt: Timestamp;
  respondedAt: Timestamp | null;
  endedAt: Timestamp | null;
  endedBy: UUID | null;
  blockedBy: UUID | null;                     // visible only to the blocker
  reRequestAllowedAfter: Timestamp | null;
  createdAt: Timestamp;  updatedAt: Timestamp;
}

interface ShareGrant {
  id: UUID;
  partnershipId: UUID;
  grantorId: UUID;                            // always the session user at creation
  granteeId: UUID;                            // derived from partnership, never client-supplied

  module: 'HABIT' | 'TASK' | 'STUDY';
  scope:
    | { kind: 'ENTITY';      entityType: EntityType; entityIds: UUID[] }
    | { kind: 'TAG';         tagId: UUID }                     // dynamic membership
    | { kind: 'ALL_OF_TYPE'; entityType: EntityType; includeFuture: boolean };

  tier: GrantTier;
  includeValues: boolean;
  includeNotes: boolean;                      // only valid when tier = FULL_DETAIL
  includeTimeOfDay: boolean;                  // default false at EVERY tier (P-16)

  historicalRange: 'ALL_TIME' | 'LAST_30_DAYS' | 'LAST_90_DAYS' | 'LAST_YEAR' | 'CUSTOM';
  customStartDate: Date | null;

  expiresAt: Timestamp | null;
  grantVersion: number;                       // bumped on ANY change; drives cache invalidation
  createdAt: Timestamp;  updatedAt: Timestamp;  revokedAt: Timestamp | null;
}
```

> **Merged decision — revocation vs. auditability.** One source hard-deleted all sharing permissions on revocation to guarantee no residual access; the other retained them for auditability. Hard deletion leaves a user unable to answer "what did my former partner actually have access to, and for how long?" — which matters most in exactly the situations where it is asked. **Resolution:** the *grant* is revoked immediately and irreversibly (`revokedAt` set, all access ends, all derived artifacts invalidated), while an **append-only audit record** of every grant creation, modification, and revocation is retained independently of the grant itself and is visible to the grantor (P-36). No residual access; full residual accountability.

---

## 10. Username & Account Lifecycle

### 10.1 Username rules

| Rule | Specification |
|---|---|
| **Format** | 3–20 characters. Lowercase letters, digits, `_`, `.`, `-`. Must begin and end alphanumeric. No consecutive separators. |
| **Stored forms** | Three: `usernameDisplay` (as typed, casing preserved), `usernameNormalised` (lowercased, NFKC), and `usernameSkeleton` (confusable-folded per Unicode TR39 — homoglyphs mapped to a canonical form, separators stripped). |
| **Uniqueness** | Enforced on **`usernameSkeleton`**, case-insensitively. `john.doe`, `johndoe`, `John_Doe`, and a Cyrillic-`о` variant are all the **same** username and cannot coexist. |
| **Rejected characters** | Zero-width, bidirectional-control, combining, and non-printable characters are rejected outright. |
| **Reserved words** | A versioned blocklist covering administrative and authority-implying handles (`admin`, `support`, `security`, `system`, `root`, `api`, `www`, `help`, `official`, `staff`, `moderator`, `settings`, `dashboard`, `null`, `undefined`) and every reserved route prefix. |
| **Profanity filter** | Checked at creation and change. Rejections return a generic "username unavailable" message — never an explanation of which rule matched. |
| **Display name** | Separate, non-unique, 1–50 characters, any Unicode, freely changeable. This is what appears in interface headers; the username appears with an `@` prefix in search and partner contexts. |

> **Why skeleton-based uniqueness matters here specifically.** In Anneal a username is the sole basis on which a user decides to grant a stranger access to private personal data. A visually identical impostor handle is not a cosmetic problem — it is the direct path to tricking someone into sharing their life with the wrong person.

| ID | Requirement | Priority |
|---|---|---|
| **A-01** | Username selection happens at signup and must be confirmed before social features are usable. | Must |
| **A-02** | A username becomes **searchable only after email verification**. An unverified account is fully usable privately (see A-03) but is invisible to everyone. | Must |
| **A-03** | **Email verification never gates data entry or data export.** Creating habits, logging, studying, charting, and exporting all work immediately on an unverified account. Verification gates **only** the social surface: searchability, sending requests, and accepting requests. *(ZF — the user must never be blocked from using Anneal while waiting for an email.)* | Must |
| **A-04** | Display name changes are unlimited and unrestricted. This removes any pressure to hoard a "good" username. | Must |

### 10.2 Username changes

| ID | Requirement | Priority |
|---|---|---|
| **A-05** | A username may be changed at most **once every 30 days**, and at most **3 times per rolling 12 months**. *Rapid handle-cycling is the mechanic behind impersonation and evasion — change handle, deceive, change back. Rate-limiting removes the manoeuvre without meaningfully inconveniencing legitimate users.* | Must |
| **A-06** | All partnerships, grants, and history reference the **account**, never the handle string. A username change transfers nothing and breaks nothing. | Must |
| **A-07** | Existing partners see the new handle immediately, plus a **"handle recently changed" indicator for 30 days**, so a partner cannot be quietly swapped in a user's mental model of who they are sharing with. | Must |
| **A-08** | Every change is recorded in an append-only username history retained for the life of the account. | Must |

### 10.3 Username release & cooldown

| ID | Requirement | Priority |
|---|---|---|
| **A-09** | A username released by a change or by account deletion enters a **hold period** during which **only the previous owner may reclaim it**. | Must |
| **A-10** | Hold periods: **90 days** for a username released by a change; **180 days** for a username released by account deletion. *The longer hold on deletion reflects the higher impersonation risk: the account is gone entirely, so nobody can correct the record.* | Must |
| **A-11** | **During the hold period, searching for a released username returns nothing at all** — identical to a username that never existed. <br>*Merged decision: one source specified showing "this user has changed their username" during the cooldown. That message confirms the account exists, confirms it is still active, and confirms the person is still on the platform — which is precisely the information a stalker or social engineer is probing for. Silence is the correct response.* | Must |
| **A-12** | After the hold period the username returns to the general pool and may be claimed by anyone. | Must |
| **A-13** | A newly claimed, previously-used username shows a clear "joined [date]" indicator on the profile. Combined with skeleton uniqueness and the change-rate limit, this makes handle-based impersonation slow and expensive. | Must |
| **A-14** | Anneal never displays a former owner's identity, display name, or history in connection with a released username. | Must |

### 10.4 Account deletion

> **Merged decision — grace period.** The two sources specified 14 days and 30 days. **30 days is adopted**, aligning the account-deletion grace period with the Trash retention window (§11.2) so Anneal has exactly one "you have a month to change your mind" promise rather than two competing ones.

| ID | Requirement | Priority |
|---|---|---|
| **A-15** | Deletion is initiated from Settings and requires the user to **type their username** to confirm, plus step-up authentication. This is one of only two places in Anneal where typed confirmation is required (§11.2). | Must |
| **A-16** | Before deleting, Anneal **offers an export** and states plainly what will be destroyed and on what timeline. | Must |
| **A-17** | **30-day grace period.** The account is deactivated and fully recoverable by logging in. After 30 days, all data is permanently purged. | Must |
| **A-18** | **All outgoing share grants are revoked immediately at the moment deletion is requested** — not at the end of the grace period. *The user has withdrawn consent now; the grace window exists for their recovery, not for continued partner access.* | Must |
| **A-19** | On deletion request: all pending inbound and outbound requests are cancelled; all partnerships end; partners see the relationship disappear with a neutral "account no longer available" and are told nothing further. | Must |
| **A-20** | A partner's **own** data is entirely unaffected. Their logs, streaks, and history remain intact. Any partner streak is **frozen at its final value and retained as a historical record**, never deleted. | Must |
| **A-21** | Comparative statistics and digests recompute excluding the departed partner rather than showing broken references. In partner-side historical records the departed user is rendered as "[deleted user]" — never their former handle. | Must |
| **A-22** | If the account is recovered within the grace period, previously revoked grants are **not** automatically restored; the user must re-create them. *Silently restoring access to private data after a deletion attempt would be a consent violation.* | Must |
| **A-23** | On purge: the username enters its 180-day hold (A-10); all entities, events, saved views, and settings are permanently destroyed; partner-side references resolve to an inert tombstone with no content. | Must |
| **A-24** | Purge coverage extends to **every** derived store — caches, rollup tables, generated artifacts, and indexes. A deletion that leaves a copy in an aggregate table is not a deletion. | Must |
| **A-25** | Backups retain data until backup rotation. The exact retention period is stated honestly in the privacy policy rather than implying instantaneous erasure. | Must |

### 10.5 Account integrity & abuse rules

| ID | Requirement | Priority |
|---|---|---|
| **A-26** | **One account per email address.** Registering an existing address returns the **same** neutral response as a new registration and notifies the real owner that someone tried. Never "this email is taken" — that is an enumeration oracle. | Must |
| **A-27** | **Login throttling.** 5 failed attempts in 15 minutes (per account) → escalating delay. 10 in 15 minutes → 30-minute lockout plus an email notification to the owner. Lockouts are always **time-based, never permanent** — a permanent lockout is a denial-of-service attack against the legitimate user. | Must |
| **A-28** | **Search rate limits** with a velocity check on distinct usernames queried per day, to prevent handle harvesting (P-01, TRD §14). | Must |
| **A-29** | **Friend-request limits** per P-06, plus **acceptance-ratio throttling**: if an account's acceptance rate falls below 10% over its last 50 requests, its daily cap drops sharply. *Mass social engineering depends on volume; ratio-based throttling targets it precisely without affecting normal users, who are accepted almost always.* | Must |
| **A-30** | **New-account probation.** For the first 24 hours, or until first meaningful use, an account has reduced social caps. **Probation never restricts data entry, data export, or any core module feature** (A-03). | Must |
| **A-31** | **Session management.** Maximum 5 concurrent sessions; a new session beyond the limit terminates the oldest. Users can view and individually revoke active sessions, and revoke all sessions in one action. | Must |
| **A-32** | **Email change** is a two-step, dual-notification flow: confirm at the new address, notify the old address with a time-boxed undo link. The old address remains a recovery contact for 30 days. | Must |
| **A-33** | **Undeliverable email never locks a user out of their own data.** Login continues to work; Anneal surfaces a persistent, dismissible in-app prompt to update the address. | Must |
| **A-34** | **Inactive accounts** (365 days with zero activity) are flagged and warned by email and in-app 30 days before any action. **No data is ever deleted without an explicit user action.** Inactivity alone never destroys data. | Must |
| **A-35** | **Orphaned data cleanup.** A scheduled job reconciles entities whose parent was purged, events whose entity no longer exists, grants referencing dead partnerships, saved views referencing removed metrics, and expired pending requests. Orphans are repaired or purged and every run is logged. | Must |
| **A-36** | **Storage quotas** per account (maximum entities, events, custom fields, saved views) are surfaced well before they are reached, with guidance — never as a hard stop at the moment of writing (ZF-4). | Must |
| **A-37** | **No automated permanent bans.** Abuse controls escalate through friction — challenge, then restriction, then time-boxed suspension — and every automated restriction has a human appeal path. Permanent automated exclusion from one's own logged personal history is disproportionate. | Must |
| **A-38** | Users can view their own security-relevant history: sign-ins, exports, grant changes, and partner access counts. | Must |

---

## 11. Interaction & Feedback Logic

*This section specifies feedback as logic and events. Audio asset design, mixing, and visual treatment are out of scope (NG1).*

### 11.1 Sound events

**Governing rule: sound is confirmation, never decoration and never an obstacle.** Every sound must be **subtle, short, and smooth** — no sharp transients, no long tails, no fanfares that outlast the interaction, and never loud enough to be startling in a quiet room or through headphones. Each event type is **acoustically distinct** so the user can tell what happened without looking. A sound that makes the user reach for the mute switch has itself become friction (ZF).

| Event | Trigger | Character |
|---|---|---|
| `HABIT_COMPLETED` | A habit occurrence resolves to `COMPLETED` | Brief, warm, affirming |
| `HABIT_PARTIAL` | Quantitative or checklist habit logged below target | Same family as completion, clearly softer and unresolved |
| `HABIT_SKIPPED` | Occurrence manually marked `SKIPPED` | **Distinct from both success and failure** — neutral, level, not a downward tone |
| `HABIT_SLIP` | An avoidance-habit slip is logged | Neutral and non-punitive. **Never a "failure" sound** |
| `TASK_COMPLETED` | A task moves to `COMPLETED` | Brief, crisp, distinct from habit completion |
| `SUBTASK_COMPLETED` | A subtask is checked | Markedly subtler than task completion |
| `TASK_UNCOMPLETED` | A task is un-completed | Soft reversal, clearly the inverse of completion |
| `TASK_SKIPPED` | A recurring instance is skipped | As `HABIT_SKIPPED` |
| `REVIEW_RATED` | A recall rating is submitted | **Extremely subtle** — this fires dozens of times per session. Off by default; opt-in |
| `RECALL_STRONG` / `RECALL_WEAK` | Rating 5 / rating 0–2 | Two quiet, distinguishable tones. The weak tone is **neutral, never negative** |
| `SESSION_COMPLETE` | A review or timer session ends | Gentle resolution, slightly longer than a single-item sound |
| `STREAK_MILESTONE` | A milestone is reached | The most expressive sound in the set — still restrained |
| `PARTNER_NUDGE_RECEIVED` | A partner sends a nudge | Gentle notification, clearly distinct from any completion sound |
| `UNDO` | An undo is performed | Short reversal |
| `ERROR` | An action fails | Quiet and informational, never alarming |

| ID | Requirement | Priority |
|---|---|---|
| **F-01** | **Completion, partial, skip, and slip are four acoustically distinct events.** They must never share a sound. The audio is the fastest confirmation the user receives that the system recorded what they intended; confusing them undermines the entire distinction established in §5.7. | Must |
| **F-02** | Sound plays **after the data write succeeds**, never before. A sound must never confirm an operation that failed. | Must |
| **F-03** | Sound fires **only on direct user action in the current session**. Never on: bulk operations, import, restore, background jobs, retroactive edits to days older than today, partner activity, or anything the user did not just do. | Must |
| **F-04** | Rapid successive actions are debounced — at most one sound per 300 ms; a bulk sequence produces one summary sound, never one per record. | Must |
| **F-05** | **Controls:** a global mute, plus per-event-category toggles (completion / skip / milestone / session / notification / error). Settings are reachable in two interactions (ZF-7). | Must |
| **F-06** | Anneal respects the device's silent, do-not-disturb, and reduced-motion states where the platform exposes them. | Must |
| **F-07** | Audio never plays before the user's first interaction in a session, and degrades **silently** if playback is blocked. A blocked sound must never surface an error. | Must |
| **F-08** | **Haptics**, where available, follow the same event catalogue and rules, with an independent toggle. Haptic feedback is brief and low-intensity. | Should |
| **F-09** | Sound is **never the sole feedback channel.** Every audio event has a visual counterpart, for muted, deaf, and hard-of-hearing users. | Must |
| **F-10** | No sound may delay, block, or gate the next interaction. Audio is fire-and-forget (ZF-1). | Must |

### 11.2 Deletion, confirmation & undo

**Two-tier confirmation.** Confirmation is reserved for destructive actions only (ZF-5). Completing, skipping, editing, archiving, reordering, and un-completing are **never** confirmed.

| Tier | Applies to | Confirmation |
|---|---|---|
| **Tier 1 — Reversible** | Deleting a habit, task, list, subject, topic, review item, session, or any single log entry | **One** in-app confirmation stating exactly what will be removed and its consequence, plus an inline undo afterwards |
| **Tier 2 — Irreversible** | Permanent purge from Trash, account deletion, `REPLACE`-mode import | Typed confirmation (entity name, username, or phrase) **and** step-up authentication |

| ID | Requirement | Priority |
|---|---|---|
| **F-11** | **No native browser dialogs, anywhere, for any purpose.** `window.alert()`, `window.confirm()`, and `window.prompt()` are prohibited, including in error handling and edge-case fallbacks. Enforced by lint rule and CI check. | Must |
| **F-12** | Every confirmation, warning, error, input prompt, and transient notification is an in-app component controlled by application state — keyboard-accessible, focus-trapped where modal, and dismissible. | Must |
| **F-13** | Anneal must **not rely on the browser's native "unsaved changes" dialog**, which cannot be replaced. Instead all in-progress input persists continuously (ZF-6): form drafts, running timers, partially completed sessions, and unsaved notes survive a tab close, refresh, or crash. **There is nothing to confirm on exit because nothing is lost.** | Must |
| **F-14** | Confirmations state the **concrete consequence**, not a generic warning: how many log entries will be removed, the exact streak impact, whether a partner currently sees it, and what will *not* be removed. | Must |
| **F-15** | The destructive action is never the default focus target in a confirmation. | Must |
| **F-16** | Any OS-level permission request (notifications, audio, file picker) is preceded by an in-app explanation, so the native prompt is never the user's first context. | Must |
| **F-17** | **Undo toast.** Immediately after any deletion, an inline undo affordance appears for **10 seconds** and restores the exact prior state with no further confirmation. The toast never blocks the next interaction. | Must |
| **F-18** | **Trash.** Independently of the undo toast, every deleted item goes to Trash and is fully restorable for **30 days**. Trash is browsable and searchable, grouped by deletion event, showing what was deleted, when, and how many days remain. | Must |
| **F-19** | After 30 days, items are permanently purged by a scheduled job. The user may also purge individual items or empty Trash early — a Tier 2 action. | Must |
| **F-20** | **Bulk operations are undoable as a single batch**, not record by record. This includes bulk logging, bulk completion, bulk delete, and an entire import. | Must |

### 11.3 Restore mechanics

| ID | Requirement | Priority |
|---|---|---|
| **F-21** | Deletion sets `deletedAt`. Nothing is removed from storage until purge. | Must |
| **F-22** | **Cascading deletions** (habit → its logs; task → its subtasks; subject → its topics, items, and review events) stamp every affected record with a shared **`deletionBatchId`**. | Must |
| **F-23** | **Restore clears `deletedAt` for exactly the records sharing that `deletionBatchId` — and only those.** Records the user deleted individually in an earlier, separate operation stay deleted. *This is the precise mechanism that stops "restore the habit" from silently resurrecting the entries the user deliberately removed last month.* | Must |
| **F-24** | Restoring an entity restores its shared visibility under any grant still active (§9.5). If the grant was revoked in the interim, access does not return. | Must |
| **F-25** | Restore triggers full recomputation of affected derived statistics (H-37). | Must |
| **F-26** | If restoring would create a conflict — a review item whose topic has since been purged, a task whose list is gone — Anneal restores into a valid parent or the Inbox equivalent and **tells the user what it did**. Restore never fails silently and never refuses (ZF-4). | Must |
| **F-27** | Purge is **verifiable**: the job records counts per collection, and a reconciliation check asserts no records remain past their purge deadline. | Must |
| **F-28** | Archiving is not deletion: no confirmation, no undo window, instantly reversible (H-05). Users are steered toward archiving whenever their real intent is "stop showing me this". | Must |

---

## 12. Import / Export

### 12.1 Export

| ID | Requirement | Priority |
|---|---|---|
| **IE-01** | **Full Export.** All user data as a single JSON file: all entities (active, archived, and soft-deleted with their tombstones); the complete event log including superseded versions; definition/schedule versions; tags; custom field definitions; saved views and dashboards; achievements; the user's own sharing configurations (never partner data); and account settings. | Must |
| **IE-02** | **Envelope.** `{ schemaVersion, exportedAt, exportId, appVersion, recordCounts, checksum, data: { ... } }`. | Must |
| **IE-03** | **Schema versioning.** Every export carries `schemaVersion`. Import handles older versions through a documented migration chain. A v1 export must remain importable indefinitely. | Must |
| **IE-04** | **No data loss.** Soft-deleted items are included with `deletedAt` and `deletionBatchId`, enabling full restore *including Trash state*. Re-importing an export into an empty account reproduces an identical dataset, including derived statistics after rebuild. **This is a testable acceptance criterion, not an aspiration.** | Must |
| **IE-05** | **Human-readable.** Indented JSON with stable key ordering, so a technically capable user can inspect and hand-edit it. This is a deliberate trust-building decision. | Must |
| **IE-06** | **Owner only.** No endpoint, admin path, or partner capability exports another user's data (P-32). | Must |
| **IE-07** | Export is **asynchronous**: the request enqueues a job and the user is notified in-app and by email when it is ready. Synchronous full-history export is prohibited. | Must |
| **IE-08** | **Zero-friction export (resolved conflict).** Export requires **no step-up authentication and no re-entry of credentials under normal conditions**, and is **not throttled at a level a real user can notice**. See §12.2 for the exact rule and its compensating controls. | Must |
| **IE-09** | **Scoped export** (one module, one subject, a date range) is a nice-to-have. Full export is mandatory. | Could |
| **IE-10** | Export is **never gated behind payment, verification, or account age** (NG7, A-03, A-30). | Must |

### 12.2 Resolved conflict — step-up authentication on export and import

> **The conflict.** The two source pairs contradicted each other, and one contradicted *itself*: its authentication section and its acceptance criteria both required step-up authentication for export, while its import/export section explicitly stated that no step-up was required "to ensure a frictionless user experience." An engineer implementing that document would have written a test that fails against a requirement in the same document.
>
> **The stakes.** Export produces a single file containing a user's entire behavioural history. It is the highest-value object in the system and the most efficient possible exfiltration path for a stolen session. Step-up authentication is the standard control. It is also, unambiguously, friction — applied to the one operation that most embodies "your data is yours."
>
> **The resolution — a single, consistent, risk-based rule:**

| Condition | Requirement |
|---|---|
| **Normal conditions** — established session, recognised device, no elevated risk signals | **No step-up. No credential re-entry. No noticeable rate limit.** Export and import proceed immediately. |
| **Elevated risk** — session younger than 1 hour on a device never seen before; sign-in from a new network region within the last 24 hours; an account-level risk score above threshold; MFA enrolled but not exercised this session | **Step-up authentication required** (password or MFA), once, valid for 15 minutes. |
| **Always, regardless of risk** | Owner-only authorization; an **email notification to the account owner** on every export request and download; a full audit record; anomaly monitoring on export volume; a **single-use, short-lived download URL**; and artifact deletion after 24 hours. |

| ID | Requirement | Priority |
|---|---|---|
| **IE-11** | The risk-based rule above is the **single authoritative rule**. No other section of this document, the TRD, or any acceptance criterion may state a different one. | Must |
| **IE-12** | Rate limits on export and import exist only to catch extreme abuse (on the order of tens of operations per hour) and must never be reachable by a legitimate user syncing across devices or taking regular backups. | Must |
| **IE-13** | Account deletion and `REPLACE`-mode import remain **Tier 2** and always require typed confirmation plus step-up, regardless of risk. These destroy data rather than copying it. | Must |

*Rationale for the resolution: notification-and-audit is a better fit for this threat than a password prompt. A step-up on every export inconveniences every user on every backup, while an attacker with a live session frequently has the password too. An unavoidable email to the real owner the moment an export is requested detects the attack the prompt was meant to prevent, without taxing the honest case — and the risk-triggered branch restores the prompt exactly where it does work.*

### 12.3 Import

| ID | Requirement | Priority |
|---|---|---|
| **IE-14** | **Full Import** accepts a JSON file matching the export schema and restores all data. | Must |
| **IE-15** | **Mandatory dry run.** Import is two-phase: a preview that validates the entire file and reports precisely what will happen, then an explicit confirmation to commit. The dry run writes nothing. | Must |
| **IE-16** | The dry-run report shows, per collection: records to create, update, skip as duplicates, conflict, and reject (with reasons). It is downloadable. | Must |
| **IE-17** | **Atomic.** Any failure during commit rolls back the entire operation. A partially imported history silently corrupts every chart and is never left in place. | Must |
| **IE-18** | Every imported record is stamped with an `importBatchId`, making the whole import reversible as a single undo for 30 days (F-20). | Must |
| **IE-19** | **Schema version handling.** Older versions are migrated up before import. A **newer** version is rejected with a clear, actionable message. | Must |
| **IE-20** | Imported records carry `source = IMPORT`, so they are distinguishable in charts (V-33) and excluded from the Consistency Score, milestones, and all comparative features (P-40). | Must |
| **IE-21** | Import **never sets, claims, or changes a username**, and ignores all identity fields in the file. | Must |
| **IE-22** | **Generous quotas.** Record and file limits are set high enough that no legitimate long-term user ever encounters them (on the order of a million records). Limits exist to bound abuse, never to interrupt syncing (ZF-4, IE-12). | Must |
| **IE-23** | Imported items enter the normal soft-delete lifecycle. A regretted import is reversible via `importBatchId` or, for `REPLACE` mode, via the pre-import snapshot retained for 30 days. | Must |
| **IE-24** | After import, if review items arrive with due dates far in the past, the **recovery plan applies** (S-26) — the backlog is spread rather than dumped into one day. | Must |

### 12.4 Conflict resolution

| Mode | Behaviour | Use case |
|---|---|---|
| **MERGE** *(default)* | Deduplicate by record `id`. Where both exist, keep the version with the later `updatedAt`; on a tie, the higher `revision`; on a further tie, keep existing and record a conflict. Records absent locally are created. **Records present locally but absent from the file are kept unchanged — import is additive, never destructive.** | Restoring onto an account used since the export |
| **REPLACE** | Soft-delete all existing records in scope, then import the file as the sole source of truth. Tier 2: typed confirmation, step-up, and a 30-day pre-import snapshot. | Restoring a device after data loss |
| **IMPORT_AS_NEW** | Every record receives a new ID; nothing is matched or merged. Produces duplicates by design. | Deliberately merging a second account's history |

| ID | Requirement | Priority |
|---|---|---|
| **IE-25** | The mode is chosen **explicitly** by the user. It is never inferred and never silently defaulted to a destructive option. | Must |
| **IE-26** | Deduplication is by `id` first. For records lacking an `id` (hand-edited files), a **natural-key hash** is used: `entityId + eventType + attributedDay + valueNumeric + valueEnum`. Matches are skipped. | Must |
| **IE-27** | **UUID collision across accounts:** if an incoming `id` exists but belongs to a different owner, the record receives a new server-generated ID and all internal references within the import are remapped to it. It is never merged and never overwrites. | Must |
| **IE-28** | Import **must not resurrect** records the user deliberately deleted since the export: a local tombstone newer than the incoming record wins, except in `REPLACE` mode. | Must |
| **IE-29** | **Dangling references reject the file** in `MERGE` and `REPLACE` modes. <br>*Merged decision: one source imported orphaned references as warnings and rendered them as "[Deleted Item]" at display time. That trades a loud, fixable failure at import for permanently corrupt data and broken charts. Referential integrity is validated before commit; the dry-run report identifies every dangling reference by record so the user can repair the file.* | Must |

### 12.5 Forward compatibility with future cloud sync

**This is a scope constraint, not a feature.** No sync engine is designed or built (NG2). These rules exist solely so that adding one later requires no schema migration and does not break the export format.

| ID | Requirement | Priority |
|---|---|---|
| **IE-30** | Every record carries a **globally unique, client-generatable ID** (UUID v7). No auto-increment integers, no server-assigned sequences, anywhere. *v7 over v4: it is still unguessable, but its time-ordered prefix gives dramatically better index locality on the event table, which is the largest table in the system by two orders of magnitude.* | Must |
| **IE-31** | Every record carries `updatedAt`, a monotonic `revision`, and a `deletedAt` tombstone. **Deletions are represented as data, never as absence** — otherwise a future sync cannot distinguish "deleted" from "not yet synced". | Must |
| **IE-32** | Every record carries `ownerId`. Ownership is never implicit from context. | Must |
| **IE-33** | All timestamps are UTC ISO-8601 with a separate IANA timezone field. No local-time-only field exists anywhere. | Must |
| **IE-34** | A reserved `syncMeta` object exists on every record, ignored by v1 import/export, available to a future sync engine without a schema version bump. | Must |
| **IE-35** | The append-only event log (V-23) is itself the forward-compatibility mechanism: an append-only log with stable IDs and tombstones is the most tractable structure to reconcile across devices. | Must |
| **IE-36** | **Data-layer abstraction.** All persistence is behind a repository interface so the storage backend can be swapped — local store today, a cloud provider later — without changing business logic or interface code. | Must |

---

## 13. Data & Logic Rules

### 13.1 Time & timezone handling

| Rule | Specification |
|---|---|
| **Storage** | All timestamps stored in **UTC, ISO-8601, millisecond precision**. Every event additionally stores the **IANA timezone identifier** and **UTC offset** captured at the moment of recording. |
| **User timezone** | One **home timezone** per user, defaulting to the browser-detected zone on first use, changeable in Settings. |
| **Day boundary** | The logical day starts at a configurable hour, **default 04:00**, adjustable 00:00–08:00. A completion logged at 01:30 Tuesday counts toward **Monday**. |
| **Dual timestamps** | Every event records `occurredAt` (what it is attributed to) and `recordedAt` (when it was written). The gap between them is itself a queryable metric (logging latency). |
| **Device timezone** | When the device zone differs from the home zone, Anneal **offers** — and never silently applies — a switch. Default: stay on the home timezone. |
| **Week start** | User preference, default Monday, applied consistently to flexible schedules, weekly charts, and digests. |

> **Merged decision — closed days are frozen.** The two sources conflicted directly. One specified that changing timezone **reinterprets all historical data** in the new zone, so an entry that was "Monday" in UTC+5:30 may display as "Sunday" in UTC−8. The other specified that once a logical day closes, its attribution is frozen forever.
>
> **Frozen attribution is adopted.** Reinterpretation is defensible for a raw timestamp but catastrophic for Anneal's core mechanic: a user who flies from Delhi to San Francisco would watch historical days shift across boundaries and a 200-day streak retroactively break, through no action of their own, with no way to undo it. `attributedDay` is therefore **computed once at write time** using the day-boundary configuration in force on that date, and never recomputed. Timezone and day-boundary settings are versioned with an `effectiveFrom` date, and historical days are always evaluated against the configuration that was active then.

| ID | Requirement | Priority |
|---|---|---|
| **D-01** | `attributedDay` is frozen at write time and never recomputed by a settings change. | Must |
| **D-02** | Timezone and day-boundary settings are versioned with `effectiveFrom`. Changes apply from the current logical day forward only. | Must |
| **D-03** | On DST transitions a logical day may be 23 or 25 hours long. All logic operates on **calendar day identity**, not elapsed hours, so a DST day is never double-counted or skipped. | Must |
| **D-04** | Future-dated **completions** are prohibited. Future-dated **planned skips** (H-33), due dates, and scheduled reviews are permitted. | Must |
| **D-05** | Whenever the wall-clock date and the logical day differ, Anneal shows which logical day an entry will land on **before** it is saved. | Must |

### 13.2 Data integrity rules

| ID | Requirement | Priority |
|---|---|---|
| **D-06** | **No orphaned records.** Every child references a valid parent. Cascade logic runs in the application layer with `deletionBatchId` (F-22), not as database-level cascade, so deletions are auditable and restorable. A reconciliation job repairs any orphans that arise (A-35). | Must |
| **D-07** | **Idempotent binary logging.** One completion per binary habit per attributed day. A second attempt updates the existing entry or is a no-op with inline feedback — never a silent overwrite, never a blocking error (H-26). | Must |
| **D-08** | **Accumulating logging.** Quantitative, duration, and avoidance habits accept multiple entries per day, stored separately and summed (H-27). | Must |
| **D-09** | **Retroactive logging is unlimited** in how far back it may reach. `recordedAt` provides the audit trail (H-08). | Must |
| **D-10** | **Corrections, not overwrites.** Editing any logged fact writes a new event version with `supersedesId`; the chain is retained and exported (V-23). | Must |
| **D-11** | **Derived data is rebuildable.** Every statistic, rollup, and cache is fully reconstructible from the event log, and a rebuild must be byte-identical (V-26). | Must |
| **D-12** | **Server time is authoritative** for scheduling deadlines, rate limits, and grant windows. Client-supplied timestamps are stored as claimed values for attribution but never used for enforcement decisions. | Must |
| **D-13** | Entity names may contain emoji, right-to-left text, and combining marks. They are accepted, stored, must not break layout, and sort by a normalised form. | Must |

### 13.3 Performance & query rules

| ID | Requirement | Priority |
|---|---|---|
| **D-14** | **Pagination** on every list view. Default page size 25; maximum 100. | Must |
| **D-15** | **Chart coarsening, never truncation.** Long ranges use pre-computed rollups for performance, with raw daily data always available on zoom. Rollups never replace or discard raw events (V-13, V-ZF-05). | Must |
| **D-16** | **Background computation.** Streaks, retention, scores, and achievement checks recompute after each relevant write, in the background, never blocking the interface (H-51). | Must |
| **D-17** | **Perceived-performance budget (ZF).** Primary log actions must reflect optimistically in the interface within **100 ms** of the interaction, independent of write confirmation, with reconciliation and rollback-on-failure handled silently. | Must |
| **D-18** | **Offline-first.** ~~All reads and writes operate against a local store. Network connectivity is never required for any core feature (§16).~~ **AMENDED 2026-07-31 — superseded by D-20.** The literal reading (local store as the store of record, with no sync engine, while `TRD:TB-4` requires every read and write to be authorized server-side) is not satisfiable. `TRD:C-8` governs: *the client caches data locally.* Offline **reads** and optimistic offline **writes** remain required; the local store is a cache, not the source of truth. | Must |
| **D-19** | **Real-time propagation.** A write committed on one client propagates to that account's other connected clients **without a manual refresh**, within a bounded window (target ≤ 2 s on a healthy connection). This replaces `NG2`, and promotes §17.1 from a future consideration to a v1 requirement. It does **not** weaken any authorization rule: propagation carries only rows the receiving session is already authorized to read, evaluated server-side per `TRD:AZ-04`, and **partner-shared data is never pushed to a partner's client** (`TRD:FE-11`, `TRD:SH-28`). Tombstones propagate, or deletions resurrect on stale clients — a privacy failure, not merely a bug. | Must |
| **D-20** | **Store of record, and the local cache contract.** The **server is the store of record.** The client holds a per-user, application-encrypted local cache (`TRD:FE-10`), destroyed on logout and on user switch, which serves reads offline and accepts optimistic writes that reconcile on reconnect (D-17). All persistence sits behind the repository/adapter interface (`IE-36`, `AR-07`), so the backing adapter is swappable **without changing business logic or interface code** — this is what permits the roadmap to build and test every module against a local adapter first and introduce the hosted PostgreSQL adapter afterwards, with no rewrite. **Partner-shared data is never persisted to the local cache at any time** (`TRD:FE-11`). | Must |

---

## 14. Edge Cases

Module rules are in §5–§12. This section is the consolidated register; each case has one defined resolution.

### 14.1 Habit tracker

| Scenario | Resolution |
|---|---|
| Habit created and immediately deleted with no logs | Soft-deleted normally; nothing to compute; appears in Trash for 30 days |
| A past log entry at the start of a streak is edited | Streak recomputed from the earliest affected date forward, deterministically |
| Schedule changed from daily to Mon/Wed/Fri | History evaluated against the definition version in force on each date (H-04). Statistics before the change use the old schedule; after, the new one |
| Deleting the only log entry for a day | Reverts the occurrence to `PENDING` (day open) or `MISSED` (day closed). **The exact streak impact is stated in the confirmation before deletion** (F-14) |
| Custom interval set to 0 or negative | Rejected with inline validation; minimum 1 day (H-22) |
| Two users have habits with the same name | No conflict; entities are identified by UUID. Both display correctly in partner views |
| A completion is logged, then the user changes timezone | The completion's attributed day is **unchanged** (D-01). Nothing shifts, nothing breaks |
| Habit logged before its start date | Anneal offers to extend the start date; if declined, the entry is stored, marked out-of-schedule, and excluded from adherence but still chartable (H-08) |
| Unarchiving a habit | No backfill for the archived period; those days remain `NOT_SCHEDULED` and are excluded from adherence |
| Device clock set far in the future | Completions more than 1 hour ahead of a known-good server reference are rejected with an explanation. Retroactive logging always remains available (D-12) |
| Freeze token auto-applied while the user was away | The day is `FROZEN`, the streak survives, and the user is told on next open which date was frozen and how many tokens remain (H-42) |

### 14.2 To-do tracker

| Scenario | Resolution |
|---|---|
| Recurring task completed after a long absence; next occurrence would be in the past | The **next future** occurrence is generated. Backlogged occurrences are not fabricated |
| Parent completed before all subtasks are done | Remaining subtasks auto-complete with timestamps. Un-completing the parent restores each subtask to its exact prior state (T-13) |
| Subtask deleted while the parent is in progress | Progress indicator updates. Parent is **not** auto-completed even if all remaining subtasks are done (T-15) |
| Due date set before the task's creation date | Allowed, for retroactive logging. Task is immediately flagged overdue (ZF-4) |
| "From completion" recurrence completed retroactively | The next instance is scheduled from the **backdated** completion date, which may make it immediately due. The resulting date is shown before confirming (T-09) |
| Recurrence rule edited so the current instance no longer matches | The current instance is retained (work may already be attached) and flagged off-schedule; future instances follow the new rule |
| Task has a due time but no due date | Inline validation requires a date (T-05) |
| Start date later than due date | Rejected with inline validation (T-06) |

### 14.3 Study tracker

| Scenario | Resolution |
|---|---|
| Session abandoned mid-way (browser closed) | Every submitted rating is already persisted. Unrated items stay in the queue. The session is saved with duration up to the last rating and resumes exactly there (S-ZF-05) |
| Item due date is months in the past | It enters the queue immediately. Retrievability `R` is computed from the *actual* elapsed days, so a successful recall produces a large, model-derived stability increase (S-21). It **does not** reset to `NEW`, and no ad-hoc overdue bonus is applied on top |
| Every item rated 5 (`Easy`) repeatedly | Stability grows quickly, difficulty falls toward its floor, and intervals are capped at the maximum (S-23). No penalty and no suspicion flag — the system trusts self-assessment. **Calibration (§7.7) is where over-rating shows up honestly**: predicted `R` will sit above observed success, and the user is shown that gap rather than being scolded |
| An item lapses 8+ times, or sits at `difficulty ≥ 9.5` while still lapsing | Flagged as a leech with three offered actions. **Never auto-suspended, never auto-deleted** (S-24) |
| Subject created with no topics | Valid. No review queue; sessions can still be logged against it |
| Same item reviewed several times in one day | Only the **first** review of the day advances the long-term schedule. Later same-day reviews are recorded, count toward retention statistics, and update state through the FSRS **short-term** stability formula only (§7.5); they never compound the issued interval |
| Topic moved to a different subject | Items, FSRS memory state, and review events follow. Historical sessions remain attributed to the original subject with a recorded re-parenting event, so past charts do not silently change |
| Subject archived | All its items are suspended (removed from queues and debt) with memory state frozen. Unarchiving restores them; overdue items enter the recovery plan (S-26) |
| Review event deleted | The item's memory state is recomputed by replaying FSRS over its remaining event history from initial defaults (S-34). This is sound precisely because FSRS is a pure function of the log (S-17) |
| Item prompt materially rewritten | Memory state is **not** reset by default; an explicit reset option is offered (S-06) |

### 14.4 Partnership

| Scenario | Resolution |
|---|---|
| Owner shares a habit, then deletes it | Disappears from the partner's view immediately, including history. **If restored within the undo window, it reappears** under the same grant if that grant is still active (§9.5) |
| Owner deletes their account | Partner's own data is untouched. Partnership severed at request time. Partner is notified neutrally. Partner streak is **frozen at its final value and retained** (A-20) |
| Both partners inactive for 30 days | No automatic change to the partnership. The cooperative partner streak lapses per P-46; the relationship persists |
| Request sent to a user who has blocked the sender | The sender's request appears to send normally. Nothing is delivered or stored. **The block state is never revealed** (P-10) |
| Username changed while partnerships are active | Partners see the new handle immediately plus a "handle recently changed" indicator for 30 days (A-07) |
| Entity removed from sharing, then re-added | Access returns under the **current** grant settings, including its historical range. The removal and re-addition are recorded in the grantor's audit trail but not surfaced to the partner |
| Grant narrowed while a partner has an all-time chart open | The next load clamps to the new range and says the view is limited, without revealing what lies beyond it (P-26) |
| Two users block each other simultaneously | Both blocks apply. **Block always wins** over any concurrent accept |
| Partner and owner are in different timezones | Shared data is always displayed in the **owner's** logical days. A day is the owner's day, or the numbers are meaningless |
| Partner limit reached (10) | A new accept is blocked with a clear message offering to end an existing partnership. Requests may still be received (P-11) |

### 14.5 Import / export

| Scenario | Resolution |
|---|---|
| File has a **newer** schema version than the app | Rejected with an actionable message asking the user to update (IE-19) |
| Corrupted or unparseable JSON | Fails at parsing with a clear message. **No data is written** |
| The same file imported twice | Merge logic runs; all records match on `id` with identical `updatedAt`; report shows "0 created, 0 updated, N skipped" (IE-26) |
| File contains a reference to an entity not present in the file or the account | **Rejected before commit**, with every dangling reference identified in the dry-run report (IE-29) |
| Import contains review items due far in the past | Recovery plan applies; the backlog is spread rather than dumped (IE-24, S-26) |
| Import would exceed a storage quota | Fails atomically **before any write**, reporting the shortfall (IE-17, A-36) |
| File asserts a different `ownerId` | Ignored entirely. All records are written under the importing user (TRD) |
| Import interrupted at 90% | Full rollback; the account is byte-identical to its pre-import state (IE-17) |
| User regrets an import an hour later | Reversed as a single batch via `importBatchId` (IE-18) |

### 14.6 Cross-cutting

| Scenario | Resolution |
|---|---|
| The same action logged on two devices offline, then reconnected | Deduplicated by record ID; failing that, by natural-key hash. Binary habits accept one completion per occurrence (IE-26, D-07) |
| Entity edited and deleted in rapid succession | Last edit wins on the entity; the deletion is a separate tombstone. Restore returns the entity in its last edited state |
| Saved view references a deleted entity | Loads with an explanation and offers repair or deletion. Never silently renders empty (V-19) |
| Custom field deleted while charts reference its metric | Historical values are retained; the metric is marked historical-only and past data continues to render (V-14) |
| Derived statistics disagree with the raw log | The raw log is authoritative. "Rebuild derived data" resolves it (V-26) |
| A user returns after six months away | Nothing is lost. No retroactive punishment beyond actual misses. Review debt enters the recovery plan. Anneal opens on the current state, never on a wall of failure |

---

## 15. Success Metrics

### 15.1 North Star

**Weekly Consistent Users** — users who logged data on at least **4 of the last 7 days**, across any module.

Chosen deliberately over DAU or session length: Anneal's purpose is to increase real-world consistency, not to capture attention. A metric that rises when users spend *more* time in the app would push Anneal toward exactly the engagement mechanics prohibited in P-55–P-60.

### 15.2 Zero-friction metrics *(primary — these gate release)*

| Metric | Target |
|---|---|
| Median time from app open to first recorded log | **≤ 3 seconds** |
| Interactions to complete a binary habit from Today | **1** (ZF-1) |
| Interactions to complete a task from Today | **1** |
| Interactions to rate one review item (reveal + rate) | **2** (S-ZF-02) |
| Interactions to reach any feature area from any other | **≤ 3** (ZF-7) |
| Optimistic interface response to a primary log action | **≤ 100 ms** (D-17) |
| Log actions abandoned mid-flow (started, not completed) | **< 2%** |
| Sessions ending without a single log | **< 20%** |
| Quick-add usage as a share of all creations | **≥ 40%** (indicates the fast path is genuinely faster) |

### 15.3 Engagement, retention & adoption

| Metric | Target |
|---|---|
| DAU / MAU | > 40% |
| D1 / D7 / D30 return rate | ≥ 55% / 50% / 30% |
| Week-4 retention | ≥ 25% |
| Week-12 retention *(the real signal for a habit product)* | ≥ 15% |
| Weekly Consistent Users ÷ MAU | ≥ 40% |
| Users creating ≥ 1 habit in their first session | > 80% |
| Median logs per active day | 3–6 *(higher is not automatically better)* |
| Users active in ≥ 2 modules | ≥ 40% |
| Average active habits per user after 14 days | > 3 |
| Study sessions per week among active students | > 4 |
| Users opening the chart builder by week 4 | ≥ 40% |
| Users saving ≥ 1 custom view by week 4 | ≥ 20% |
| Users completing ≥ 1 active recall session within 7 days of creating a subject | > 60% |
| Users exporting at least once by month 3 | ≥ 10% *(a trust signal, not a churn signal)* |

### 15.4 Module quality metrics

| Metric | Target |
|---|---|
| Median 30-day habit adherence among active users | ≥ 65% |
| Median longest streak at day 90 | ≥ 21 days |
| Habits using skip appropriately (1–20% of occurrences) | ≥ 60% |
| Task on-time completion rate | ≥ 60% |
| Median task backlog age | ≤ 7 days |
| Reviews cleared ÷ reviews due (weekly) | ≥ 80% |
| Median rolling retention score (strict) | ≥ 85% |
| Study users with ≥ 30 scheduled reviews at day 60 | ≥ 40% |

### 15.5 Technical quality metrics

| Metric | Target |
|---|---|
| **Largest Contentful Paint (LCP)** | < 2.5 s on 4G mobile |
| **Interaction to Next Paint (INP)** | < 200 ms |
| **Cumulative Layout Shift (CLS)** | < 0.1 |
| Chart render over 5 years of daily data, mid-range mobile | < 2 s |
| Import/export success rate | > 99.5% |
| Native dialogs in production code | **0** — enforced by lint rule in CI (F-11) |
| Full feature parity at 320 px viewport | **100%** — automated verification |
| Shared business-logic package building and passing tests for the React Native target | **Green in CI from day one** (§16) |
| Data-loss support contacts | **0** — any sustained non-zero rate is a P1 |

### 15.6 Accountability system metrics

| Metric | Target |
|---|---|
| Week-4 users with ≥ 1 accepted partnership | ≥ 30% |
| Partnerships with ≥ 1 grant within 7 days of acceptance | ≥ 70% |
| Median grants per partnership | 2–5 *(not 1 broad grant — proves granularity is genuinely used)* |
| Partner request acceptance rate | ≥ 40% |
| Average partner-streak length among active partnerships | > 14 days |
| Partners configuring granular sharing rather than a whole-module toggle | > 50% |
| Nudges per active partnership per week | 1–3 *(a healthy band; higher indicates annoyance)* |

### 15.7 The differentiating hypothesis test

| Metric | Definition | Threshold |
|---|---|---|
| **Partnership consistency lift** | 30-day adherence of users with ≥ 1 partnership **and** ≥ 1 grant, vs. matched solo users | **≥ 15 percentage points higher** |
| **Partnership retention lift** | Week-12 retention, partnered vs. solo | **≥ 1.5×** |

If these do not hold on a reasonable sample, the accountability system is not delivering its premise and should be re-examined rather than expanded.

### 15.8 Counter-metrics & guardrails

Watched to catch Anneal doing harm while headline numbers look healthy.

| Guardrail | Alarm threshold |
|---|---|
| **Streak-break churn** — users not returning within 7 days of breaking a ≥ 14-day streak | > 25% — the streak mechanic is punishing rather than motivating |
| **Comeback rate** — users resuming a habit after a ≥ 7-day gap | < 30% — recovery framing (P-43) is failing |
| **Skip suppression** — users who never skip despite long gaps | > 50% — the skip/miss distinction is not being understood |
| **Freeze surprise** — users who decline an auto-applied freeze | > 20% — automatic application is not being communicated well (H-42) |
| **Sound opt-out** within 7 days | > 30% — feedback is intrusive rather than confirming (§11.1) |
| **Notification opt-out** within 14 days | > 40% — reminders are pressure, not help |
| **Partnership termination by block** ÷ all ended partnerships | > 2% — the social layer is enabling harassment |
| **Grant regret** — grants revoked within 48 h of creation | > 10% — sharing consequences are not clear at creation |
| **Comparison opt-out** among partnered users | > 25% — comparison is causing harm |
| **Undo usage on deletions** within 10 s | > 15% — confirmations are not communicating consequence (F-14) |

### 15.9 Deliberately not measured

Time in app, session length, notification click-through, streak length as a headline company metric, and any engagement metric that would create an incentive to make Anneal stickier at the expense of the user's actual consistency.

---

## 16. Technical Constraints & Architectural Guardrails

> These are **constraints and boundaries** the engineering team must respect. They do not prescribe libraries, frameworks, or implementation approaches — those belong in the TRD. Security enforcement is specified in the TRD and governs where the two documents differ.

| Constraint | Detail |
|---|---|
| **Primary language** | **TypeScript** for all application code — interface, server, and shared logic. |
| **Runtime** | **Node.js** for all server-side logic. |
| **Deployment** | **Vercel** for the web application. |
| **Mobile-first, fully responsive** | **Mobile is the primary design target and the reference implementation.** Every feature is designed for a 320 px viewport first and expanded to desktop, never the reverse. Anneal must be fully functional and visually complete from **320 px to 2560 px+**. **No feature may be hidden, disabled, or degraded on any viewport.** Hover-only affordances are prohibited, since they do not exist on touch. Every control must be operable by touch, mouse, and keyboard, and the interface must remain fully usable with an on-screen keyboard open at 320 px. |
| **Shared business logic layer** | All business logic — streak computation, occurrence-state derivation, recurrence expansion, the FSRS scheduler and its parameter optimiser, sharing-policy evaluation, metric-event construction, and all validation — lives in a **platform-agnostic TypeScript package with zero dependencies on browser APIs, the DOM, React, or Node built-ins.** |
| **Data layer abstraction** | All persistence sits behind a repository/adapter interface, so the storage backend can be swapped — local store today, cloud provider later, native store on mobile — without changing business logic or interface code (IE-36). |
| **Offline-first** | Anneal is fully functional offline after initial load. All reads and writes operate against a local store; connectivity is never required for any core feature. |
| **No native browser dialogs** | `window.alert()`, `window.confirm()`, `window.prompt()` are prohibited everywhere, enforced by ESLint rule and a CI check (F-11). |
| **Identifiers** | **UUID v7**, generated client-side, for every entity and event. No auto-increment, no server-assigned sequences. *Merged decision: one source specified v4. v7 is adopted — equally unguessable, but its time-ordered prefix gives materially better index locality on the event table, the largest table in the system by two orders of magnitude. Unguessability is never treated as an access control (TRD).* |
| **Time** | All timestamps stored UTC ISO-8601 with a captured IANA timezone. Display conversion happens at the presentation layer. `attributedDay` is frozen at write (D-01). |
| **Append-only log** | The event log is the single source of truth. Domain records are projections. Corrections supersede; deletions tombstone (V-23, §8.3). |

### 16.1 How React Native compatibility stays possible — concretely

Stating "we'll share the logic layer" is not a plan. These are the specific, enforceable rules that keep a future React Native Android/iOS client from requiring a rewrite:

| ID | Rule |
|---|---|
| **AR-01** | **Package boundary.** The repository is a monorepo with a `domain` package containing all business logic; a `contracts` package containing every request/response schema and its inferred types; a `policy` package containing sharing-permission evaluation; and separate application packages for web, server, and (later) mobile. |
| **AR-02** | **The `domain` package imports nothing platform-specific.** No `window`, no `document`, no `fs`, no `process`, no `Buffer`, no React, no framework. Enforced by a lint rule and a dependency-boundary check that fails the build. |
| **AR-03** | **It is compiled for the React Native target in CI from day one**, and its full test suite runs against that target on every pull request — **before any mobile client exists**. Without this, "mostly portable" silently stops being portable within weeks, and the promise expires without anyone noticing. |
| **AR-04** | **Determinism.** All logic in `domain` is pure and deterministic given its inputs: no ambient clock reads, no random values without an injected seed, no I/O. Time and randomness are passed in. This is what makes identical results on web, server, and mobile possible — and is also what makes replay (S-34) and rebuild (V-26) work. |
| **AR-05** | **The API is the only data path.** No business rule, validation rule, or authorization check may exist solely in the web application; otherwise the mobile client would have to reimplement it, and would get it wrong. |
| **AR-06** | **Contracts are shared, not duplicated.** Both clients consume the same schema definitions from `contracts`. A field added once is typed everywhere. |
| **AR-07** | **Storage is behind an adapter interface** (IE-36) with distinct implementations per platform. Business logic never touches a storage API directly. |
| **AR-08** | **No local-only state that the server cannot reconstruct.** Anything a user would be upset to lose exists in the event log and syncs through the same path on every platform. |
| **AR-09** | **Presentation is separated from logic.** Interface packages contain rendering and interaction only. Any logic found in a component that would need to exist on mobile is a defect, not a shortcut. |
| **AR-10** | **API versioning from v1**, with an additive-only change policy within a version, because mobile clients cannot be force-upgraded and old versions persist in the wild for years. |
| **AR-11** | **Android ships alongside web.** `apps/mobile` (Expo / React Native) is a **v1 target**, not a v2 plan — same features, same placement, same feel, no capability hidden or degraded on either platform. This supersedes `NG5` (§2.3) and resolves the conflict recorded in `docs/design-system/platform-parity.md` §1. `AR-03` — `packages/domain` building and passing its full suite for the React Native target in CI — is the gate that keeps this honest and must never go red. Web and Android consume the same `domain`, `contracts`, `policy` and `sdk` packages and the same `packages/design` token source; **a design or logic value written twice, once per platform, is a parity defect.** Mobile-specific security controls (`TRD:C-7`, keystore-held bearer tokens, no remote code loading, `Alert.alert()` banned on the same grounds as `F-11`) are specified in `docs/internal-security.md` §10 and require the TRD amendment noted there before the first authenticated mobile screen ships. |

---

## 17. Future Considerations

Explicitly **out of scope** for the current version, but architecturally accounted for. Listed here as handoff notes.

### 17.1 Cloud sync — **promoted to v1 on 2026-07-31, see `D-19`**

> **No longer a future consideration.** `NG2` is withdrawn (§2.3) and real-time propagation is a v1
> requirement under `D-19`. The readiness notes below remain accurate and are now the
> implementation brief rather than a handoff note. The design cautions in particular still bind.

- **What:** real-time multi-device synchronisation.
- **Architectural readiness:** client-generatable UUID v7 identifiers, UTC timestamps with captured zones, soft-delete tombstones, monotonic revisions, schema versioning, the reserved `syncMeta` field, the data-layer abstraction (§16), the append-only event log, and the import conflict-resolution logic (§12.4) together form the foundation.
- **Still needs design:** authentication integration, real-time listener architecture, bandwidth optimisation, and conflict resolution for genuinely concurrent edits — the current last-write-wins strategy may need strengthening for real-time scenarios. The server must remain authoritative for ownership, authorization, server timestamps, and conflict arbitration. **Tombstones must sync**, or deletions will resurrect on stale devices — a privacy failure, not merely a bug. Sync must not become a bulk-read bypass of the authorization model.

### 17.2 Native mobile app — **promoted to v1 on 2026-07-31, see `AR-11`**

> **No longer a future consideration.** `NG5` is withdrawn (§2.3). Android ships alongside web under
> `AR-11`; iOS remains out of scope. The readiness notes and the "still needs design" list below are
> now the implementation brief — in particular, **partner-shared data must not be persisted offline
> on any platform**, which `D-20` restates as a binding cache rule.

- **What:** a React Native (TypeScript) client for Android and iOS.
- **Architectural readiness:** §16.1 in full. The `domain`, `contracts`, and `policy` packages are consumed unchanged; the repository adapter is reimplemented against a native store.
- **Still needs design:** native notification scheduling, biometric unlock, haptic mappings for the sound catalogue (§11.1), store deployment pipeline, over-the-air update integrity, and secure credential storage. Partner-shared data must **not** be persisted offline on any platform — it is subject to instant revocation, and a local copy defeats that.

### 17.3 TRD handoff

The companion TRD specifies the technical enforcement of the product rules stated here.

| Area | This PRD states | The TRD specifies |
|---|---|---|
| Data isolation | No user sees another's data without an accepted partnership and an explicit grant | Server-side authorization model, object-level checks, route- and URL-level access control, IDOR/BOLA prevention, enforcement layering |
| Sharing | Grant scopes, tiers, ranges, revocation semantics, immediacy | Permission objects, revocation propagation windows, cache and background-job invalidation |
| Search | Minimal fields, no enumeration, block invisibility | Rate limits, anti-enumeration, indexing rules, uniform responses |
| Import / export | Modes, dedupe, atomicity, dry run, quotas, **the risk-based step-up rule (§12.2)** | Parser hardening, payload limits, prototype-pollution defence, ownership rewriting, injection prevention, the risk-signal definitions that trigger step-up |
| Deletion | Soft delete, 30-day Trash, batch restore, verifiable purge | Purge job design, derived-store coverage, backup retention, restore-time tombstone replay |
| Username lifecycle | Format, skeleton uniqueness, change limits, hold periods | Confusable-folding implementation, uniqueness index, history table |
| Abuse controls | Request caps, ratio throttling, probation, no automated permanent bans | Rate-limit architecture, risk scoring, challenge escalation, detection thresholds |
| Historical data | Never deleted, always queryable, always authorized | Aggregate query authorization, chart-engine query compilation, row caps, replica isolation |
| Charts | Any metric, any compatible chart type, generic registry | Metric registry as server-side code, parameterised compilation, injection and exhaustion prevention |
| Local-first | Works offline | Local persistence scope; what may and may not be cached locally (partner data must not be) |

### 17.4 Backlog

| Feature | Notes |
|---|---|
| **Delayed sharing** (24-hour lag) | For users wanting accountability without live surveillance (P-21) |
| **Habit templates / starter packs** | One-tap import of pre-built routines |
| **Study deck sharing** | Sharing topic structures without personal review data; introduces user-generated content moderation |
| **AI-assisted item generation** | Requires an explicit stance on whether user content is ever processed by third parties; the current stance is no |
| **Widgets & browser extension** | Quick logging without opening the full app — a direct extension of the zero-friction principle |
| **Push notifications** | Requires a native client or service worker; must never become a pressure mechanic (P-60) |
| **Group accountability (3–5 users)** | Requires the grant model to extend without introducing a wildcard scope |
| **Public API / integrations** | Would require an OAuth authorization server, scoped tokens, and a consent screen |
| **Internationalisation** | Data model already stores stable enum codes rather than English strings |
| **Formal accessibility audit (WCAG 2.1 AA)** | Baseline requirements are already embedded (V-21, F-09, §16) |

---

## 18. Assumptions, Resolved Conflicts & Open Questions

### 18.1 Resolved conflicts

Every point on which the two source documents disagreed — or on which one contradicted itself — has been settled on a **single rule**. Both versions never appear in this document.

| # | Conflict | Resolution | Section |
|---|---|---|---|
| RC-1 | Dual-write (domain tables + separate metric events) vs. single append-only log | **Single append-only event log** as sole source of truth; domain records are projections | §8.3 |
| RC-2 | Grace day auto-applied (1 per rolling 7 days) vs. manually applied freeze tokens (2/month) | **Freeze tokens, auto-applied** — frictionless application, transparent accounting, declinable | §5.8 |
| RC-3 | Habit types binary/numeric/duration only vs. also checklist and avoidance | **Five types**, including `AVOIDANCE` and an explicit `AT_LEAST`/`AT_MOST` comparator | §5.2 |
| RC-4 | Chart types unrestricted ("the user decides") vs. a hard compatibility matrix | **Three-tier compatibility**: `RECOMMENDED` / `ALLOWED_WITH_NOTE` / `UNSUPPORTED` | V-03 |
| RC-5 | No sparse-data semantics vs. mandatory per-metric declaration | **Mandatory `sparseSemantics`** on every metric | V-27 |
| RC-6 | Spaced repetition scheduled per Topic vs. per Review Item | **Per Review Item, with one auto-created by default per Topic** | §7.1 |
| RC-7 | Modified SM-2 (either lapse-penalty variant) vs. FSRS | **FSRS**. Both SM-2 variants are withdrawn. A single `easeFactor` cannot represent memory, cannot be fitted to the user, and cannot produce a falsifiable retention prediction — which §7.7 promises and §8.6 requires be honest | §7.5, S-17 |
| RC-8 | Full SM-2 reset on lapse vs. a retained `stabilityDays` hack | **Neither.** FSRS computes post-lapse stability from the item's existing `D` and `S`, so partial-credit relearning is derived from the model rather than approximated by a constant. `stabilityDays` is deleted | S-19 |
| RC-7a | FSRS on a 0–5 scale (interpolated) vs. mapping 0–5 onto FSRS's four native grades | **Fixed mapping** (`0,1,2 → Again`, `3 → Hard`, `4 → Good`, `5 → Easy`). Interpolating would fabricate a model FSRS was never fitted for; the success/lapse boundary at 3 is preserved exactly | S-18 |
| RC-7b | FSRS parameters fixed at defaults vs. optimised per user | **Optimised per user**, locally, automatically, after ≥ 400 reviews, applied forward-only and recorded as an event. Fixed defaults would discard the single most valuable thing Anneal owns — the user's own review log | S-17a |
| RC-9 | Subtask nesting to 2 levels vs. a single level | **One level**; structure comes from List → Task → Subtask | T-12 |
| RC-10 | Timezone change reinterprets history vs. closed days frozen | **Closed days frozen**; `attributedDay` never recomputed | §13.1 |
| RC-11 | Day boundary at midnight vs. configurable 04:00 default | **Configurable, default 04:00** (range 00:00–08:00) | §13.1 |
| RC-12 | **Step-up authentication required for export** (auth section + acceptance criteria) vs. **not required** (import/export section) — an internal contradiction within one source | **Risk-based rule**: no step-up under normal conditions; step-up only on elevated-risk signals; notification, audit, and short-lived single-use download URL always | §12.2 |
| RC-13 | Account deletion grace of 14 days vs. 30 days | **30 days**, aligned with the Trash window | §10.4 |
| RC-14 | Old username shows "this user changed their username" vs. returns nothing | **Returns nothing** — the message confirms the account exists and is active | A-11 |
| RC-15 | Partner streak resets if **either** partner misses vs. only if **both** miss | **Cooperative** — breaks only if both miss | P-46 |
| RC-16 | Automatic weekly "champion" ranking vs. no head-to-head ranking | **Personal-baseline framing by default; head-to-head requires both partners to opt in** | P-48 |
| RC-17 | Orphaned import references imported as warnings vs. rejecting the file | **Reject before commit**, with every dangling reference identified in the dry run | IE-29 |
| RC-18 | UUID v4 vs. UUID v7 | **v7** — same unguessability, materially better index locality | §16 |
| RC-19 | `freezesAvailable` reserved as a **premium** feature vs. no monetisation anywhere | **No premium gating**; freeze tokens are a core mechanic for every user | H-46, NG7 |
| RC-20 | Sharing permissions hard-deleted on revocation vs. retained for audit | **Grant revoked irreversibly; an append-only audit record retained separately** | §9.7 |
| RC-21 | Email verification gating export/social vs. gating nothing important | **Gates only the social surface**; never data entry or export | A-03 |
| RC-22 | Search results capped at 10 vs. 5 | **5**, never paginated | P-02 |
| RC-23 | Import rate-limited hourly vs. effectively unlimited | **Generous limits that catch only extreme abuse**, never reachable by legitimate use | IE-12, IE-22 |
| RC-24 | Retention rate as a single figure vs. strict and inclusive variants | **Both variants, separately labelled**; neither presented alone as "retention" | S-37 |
| RC-25 | Priority levels P0–P3 vs. None/Low/Medium/High/Urgent | **None / Low / Medium / High / Urgent**, stored as stable ordinals | T-03 |

### 18.2 Assumptions

| # | Ambiguity | Resolution | Rationale |
|---|---|---|---|
| AS-1 | Whether reminders are in scope | Yes, minimally — local and browser notifications, best-effort | A habit tracker without reminders is incomplete, but reminders must never be load-bearing for correctness |
| AS-2 | Note format | Plain text in v1 | Keeps the export schema portable and avoids a rendering threat model Anneal does not yet need |
| AS-3 | Whether skips count against adherence | Excluded from the denominator; a separate coverage metric includes them | Users need both an honest and an encouraging number, and must be able to see both |
| AS-4 | Whether missing data means zero | Per-metric `sparseSemantics`, declared explicitly | Conflating them is the most common misleading defect in this category |
| AS-5 | Minimum age | 13, or 16 where local law requires | Determines consent handling and social-feature gating |
| AS-6 | Whether partners can export shared data | No | Export would convert a revocable grant into a permanent copy |
| AS-7 | Activity intensity weighting | Fixed, transparent, normalised, per-module capped | Configurable weights would destroy comparability; opaque weights would destroy trust |

### 18.3 Open questions for the product owner

| # | Question | Recommendation |
|---|---|---|
| OQ-1 | Should freeze tokens accrue per habit or per account? | Start **per habit**; revisit if adherence looks inflated. Per-account forces prioritisation but is harder to explain. |
| OQ-2 | Should the study module ship in v1, or in a second release? | It is the largest module by complexity and serves the narrowest persona. **Recommend habits + tasks first, study second — but build the unified data model for all three from day one**, since retrofitting it later is the one thing that would require a rewrite. |
| OQ-3 | Is a coach/coachee (asymmetric, professional) relationship a distinct product? | Out of scope for v1; the asymmetric grant model already supports it technically. |
| OQ-4 | Exact numeric weights in the activity intensity score | Ship fixed and transparent; tune after observing real distributions (AS-7). |
| OQ-5 | Should partners be able to comment on specific entries? | High engagement value, meaningful harassment surface. **Defer past v1**; preset nudges only until abuse tooling exists (P-50). |
| OQ-6 | Monetisation model | Explicitly deferred. Nothing in this document assumes a paywall, and **data export must never sit behind one** (NG7, IE-10). |
| OQ-7 | Maximum partner count of 10 | Reasonable for accountability. Revisit only with evidence that legitimate users hit it. |

---

*End of document.*

**Next steps**
1. Stakeholder review and approval of this PRD.
2. TRD review against this document — verifying that no requirement here contradicts a control there, with particular attention to §12.2 (RC-12).
3. Design Requirements Document — visual design, component styling, typography, motion, audio design.
4. Implementation planning from the merged requirement set.
