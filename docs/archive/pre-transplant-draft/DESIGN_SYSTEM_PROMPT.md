# Anneal — Design System Authoring Brief

**Give this entire file to Claude Code (Opus 5) as its task prompt.** It is a
documentation-authoring assignment, not a coding assignment. Read it in full
before touching anything.

---

## 0. What you are doing, in one sentence

Reverse-engineer the design and motion engineering of a **separate local
project on this machine** (path given in §2) down to the CSS variable and the
spring constant, then author three original Markdown documents —
`UI-UX.md`, `design.md`, `motion.md` — that specify a **new, Anneal-native**
design system: same engineering DNA, same craft level, same interaction
fidelity, zero shared product content, zero mentions of the source project's
name anywhere in your output.

This closes an explicit gap. `PRD_Anneal.md` §2.2 lists as an **explicit
non-goal**: *"No visual design spec in the PRD (belongs to a DRD)."* There is
no DRD yet. These three files **are** that DRD. Treat them with the same rigor
as the PRD and TRD — they will be read by engineers building real UI later,
and by future agents who need to reproduce this system exactly.

---

## 1. Ground rules (violating any of these invalidates the deliverable)

1. **Documentation only.** `CLAUDE.md` states this repository is
   "infrastructure scaffold only" and "do not add product UI or feature code
   unless asked." You are not asked to. Do not create components, pages,
   routes, or scaffolding. Your only outputs are the Markdown files in §7.
2. **Never name the source project, its product, or its content**, anywhere
   in the three output files — not the app name, not its tagline, not its
   domain, not its pricing, not its core content-object nouns (the thing a
   user creates and reviews), not its mascot, not its icon-library filenames.
   Extract *engineering and design decisions*, not *product identity*. If you
   need to refer to where a pattern came from, write "a prior local project
   by the same author" — never the name.
3. **Never copy product mechanics that belong to the source app's domain.**
   Its review-session flow, its content-container hierarchy, its
   pricing/licensing model, its landing-page copy — none of that exists in
   Anneal and none of it should leak in, even in renamed form. What
   transfers is *how a spring is tuned*, *how a modal enters*, *how a bottom
   bar is composed*, *how sound is synthesized* — not *what the app is for*.
4. **Anneal's own IA is the only IA you design against**: Dashboard
   (Today / Activity Grid / Quick Stats) · Habits · Tasks · Study · Insights
   · Partners · Trash · Settings (`.claude/docs/product-rules.md`, IA-01
   through IA-07). Every screen and component you spec must map onto this,
   not onto the source app's navigation.
5. **PRD and TRD outrank aesthetic preference.** Where a design idea
   conflicts with a `ZF-`, `FE-`, `F-`, `IA-`, `AR-`, `D-`, or `V-` rule, the
   rule wins. Cite rule IDs throughout, the way the rest of this repo does
   (see `.claude/docs/conventions.md`).
6. **Mobile is the reference implementation, not a breakpoint.** Everything
   you spec must be designed at 320px first and verified up to 2560px+. No
   hover-only affordance may be load-bearing (`.claude/docs/product-rules.md`
   Responsive contract, PRD G7 §16).
7. **No native browser dialogs, ever** (`window.alert/confirm/prompt` are
   banned — TRD FE-18, PRD F-11/F-12/F-13). Every confirmation, warning,
   destructive-action gate, and transient notification you spec must be a
   custom, animated, in-app component — not a description of a browser
   dialog with nicer CSS.
8. **This project holds no secrets and is written for a strict CSP** (TRD
   FE-01/FE-02: nonce-based CSP, Trusted Types, no `unsafe-inline`, no
   `dangerouslySetInnerHTML`). Do not spec anything that requires inline
   `<style>`/`<script>` injection, remote font loading without
   self-hosting, or DOM sanitization workarounds.
9. **Everything must remain portable to a future React Native client**
   (AR-01–AR-10). Where you spec a web-only primitive (backdrop-filter, CSS
   `mask-image`, Canvas 2D, native `<dialog>`, `prefers-reduced-motion`
   media query), flag it explicitly as "web adapter — RN equivalent needed
   later" rather than silently assuming it's universal.

---

## 2. Required reading, in this order

### 2a. Anneal's own governing docs (read fully before designing anything)

| Order | File | Why |
|---|---|---|
| 1 | `CLAUDE.md` | Non-negotiable rules, stack, working style |
| 2 | `.claude/docs/product-rules.md` | Condensed PRD: zero-friction rules, IA, responsive contract |
| 3 | `.claude/docs/architecture.md` | Package boundaries, what must stay platform-agnostic |
| 4 | `.claude/docs/security-rules.md` | Everything CSP/dialog/data-handling that constrains UI |
| 5 | `.claude/docs/conventions.md` | How to write and cite things in this repo |
| 6 | `PRD_Anneal.md` — read in full, but pay special attention to: §1.3 (zero friction), §2.2 (explicit non-goals, including the DRD gap this brief closes), §4 (information architecture), §5 (Habits, esp. §5.7 streaks, §5.8 grace/freeze), §6 (Tasks), §7 (Study/FSRS), §8 (Visualization — esp. V-02, V-15 Activity Intensity Grid, §8.6 statistical honesty), §9 (Partners — mirrored dashboard, granular grants), §11 (Sound & Feedback — F-01–F-13), §16 (Responsive contract, React Native readiness) | The actual product this system serves |
| 7 | `TRD_Anneal.md` §29 (Frontend security controls, FE-01–FE-20) | Hard security constraints on anything you spec |

**Do not skip PRD §11 and §16** — they already anticipate most of what you're
about to design: a sound/haptic catalogue with rules (F-01–F-13), a strict
"no native dialog" mandate (F-11–F-13), and a full responsive contract. You
are filling in *how*, not inventing *whether*.

### 2b. The source project's design/motion source files

The source project lives at a sibling path on this same machine, **outside
this repository** (you do not need repository access to it beyond reading —
never import, symlink, or reference it from Anneal's codebase). It is a
polished, shipped Next.js 16 + React 19 + Tailwind v4 + `motion` (Framer
Motion) + shadcn/Base UI application. Locate it and read these files closely,
in this order. (If the exact path has moved, search the parent directory of
this repository for a sibling folder containing a `src/app/globals.css` with
a `@theme inline` block and a `src/lib/palette.ts` with an `FNV-1a` hash
function — that is the correct project.)

1. `src/app/globals.css` — every CSS custom property, every custom Tailwind
   v4 `@custom-variant`, every hand-written keyframe/utility class.
2. `src/lib/palette.ts` — the color-swatch data structure and the
   deterministic hash-to-color/texture derivation functions.
3. `src/lib/poses.ts` — pure-function layout geometry (spacing constants,
   viewport-responsive scaling formulas).
4. `src/components/Dock.tsx` — the floating bottom action bar ("the pad").
5. `src/components/TopNav.tsx` and `src/components/Chrome.tsx` — top
   chrome, the sliding active-indicator pattern, the command/search palette
   modal, fixed corner controls.
6. `src/components/Streak.tsx` — the calendar/heatmap modal, the
   month↔year view toggle, the day-cell visualization, and any
   peripheral "buddy"/mascot animation (extract the *animation
   choreography*, not the character).
7. `src/components/CardShell.tsx` and `src/components/primitives.tsx` — the
   spring-physics vocabulary (`DEAL`, `SETTLE`, tilt, drag), and the
   `useTilt` pointer-driven 3D-tilt hook.
8. `src/components/TactileLayer.tsx` and `src/lib/sound.ts` — the
   document-level tactile-feedback binder and the fully procedural
   (zero-audio-file) Web Audio synthesis engine.
9. `src/components/pickers.tsx` — the hold-to-confirm radial-progress
   delete control, and the swatch/texture picker interaction pattern.
10. `src/components/ui/button.tsx` and `components.json` — the shadcn/Base
    UI component-variant setup (`class-variance-authority`, style variant
    naming) actually in use.
11. Skim `src/lib/textures.ts` and `src/components/StampCluster.tsx` /
    `ToolStrip.tsx` for the procedural-canvas-texture and physical-material
    (paper/edge/shadow) treatment — judge for yourself in §5 whether any of
    this material metaphor fits Anneal's tone, per Ground Rule 3.

**Read every one of these files in full**, not a summary. You are extracting
exact numbers — spring `stiffness`/`damping`/`bounce`/`visualDuration`
values, exact hex codes, exact `rem`/`px` spacing, exact easing curves,
exact timing offsets — not vibes. `design.md` and `motion.md` must contain
literal tables of these values.

---

## 3. What transfers vs. what never does

| **Extract and reuse (the engineering DNA)** | **Never carry over (the product identity)** |
|---|---|
| Exact spring constants, easing curves, timing/delay tables | The source app's name, tagline, domain, pricing, or brand voice |
| Exact color tokens and the token *structure* (semantic layers: background/surface/border/foreground, tiered by weight; an accent-gradient family) | The source app's content-object nouns (what a user *creates* and *reviews* there) |
| The spacing/sizing scale and its derivation logic | Its icon-library file names or its specific SVG icon set as a literal dependency |
| Component *silhouettes*: floating pill-shaped bottom dock, pill top-nav with a sliding shared-layout active dot, backdrop-blurred centered/top-anchored modal chrome, radial-progress hold-to-confirm control | Its onboarding copy, empty-state copy, or marketing language |
| The procedural sound-synthesis *architecture* (layered oscillator + filtered-noise voices, a semantic-name → preset map, a document-level tactile binder, an `AudioContext` loudness-compressor patch) | Its 13 sound presets verbatim by name — you will design Anneal's own semantic event catalogue (§6) |
| The reduced-motion contract (branch to `duration: 0` + `initial={false}`, never just "make it faster") | Any mascot/character animation as a literal character — the *choreography technique* (slot-based idle loop, click-triggered flourish) may inspire an Anneal-original element only if Ground Rule 3's tone check passes |
| Known engineering failure patterns (hydration mismatches on motion values, `react-hooks/set-state-in-effect`, `AnimatePresence` nesting bugs, `IntersectionObserver` breaking inside transformed subtrees, shared-ticker-not-per-canvas-rAF) — carry these into `motion.md` as build guidance | Its texture/material metaphor (paper grain, perforated-edge "stamp" mask) — evaluate independently whether Anneal wants a physical-object metaphor at all, or a cleaner data/instrument metaphor fitting a security-conscious productivity tool |

---

## 4. The one deliberate exception to "never copy content": the Activity Grid

PRD `V-15` already specifies, independently of anything in the source
project: *"Activity Intensity Grid. A calendar-style grid where each cell is
one logical day and intensity is the activity score (H-49). Available
combined, per module, and per individual habit/subject."* This is, by
coincidence, almost exactly what the source project's calendar/heatmap
component *is* — a day-cell grid with color intensity, a month↔year
toggle, a streak counter, a spring-entrance modal.

This is the strongest direct precedent in the whole source app. Use it as
the primary reference for designing Anneal's Activity Grid in `UI-UX.md`,
and then **go further than the source, as explicitly requested**:

- **Hover-to-preview (desktop) / press-and-hold-to-preview (mobile) on every
  cell**, surfacing that day's breakdown (per-module contribution to the
  intensity score, H-49) in a small anchored popover — not a full modal, so
  it stays one interaction cheaper than opening the day itself. This is a
  genuine enhancement beyond the source; design it in `UI-UX.md` with the
  same spring/entrance rigor as everything else, and specify the touch
  equivalent explicitly (Ground Rule 6 — no hover-only affordance).
- Combined / per-module / per-habit view switching (V-15) styled as a
  segmented control matching the dock/mode-switcher silhouette from §3.
- Every color-intensity mapping must remain legible in both themes and pass
  a contrast check (see §8, `ui-ux-pro-max`).

---

## 5. Material/texture judgment call — flag it, don't default to it

The source project uses a tactile, physical-object metaphor (paper grain,
postage-stamp perforated edges, drag-with-tilt "card" objects, procedural
mechanical-keyboard sound). That metaphor fits *that* product's domain. It
may or may not fit a security-conscious, zero-friction personal-operating-
system whose TRD talks about CSP, Trusted Types, and per-request
authorization choke points.

In `design.md`, write a short, explicit **"Material metaphor" decision**
section: state the option you're choosing (carry the tactile/physical
metaphor forward in muted form; replace it with a cleaner
instrument/data-surface metaphor; or a hybrid) and why, citing zero-friction
(ZF-1–ZF-7) and the product's actual tone (habit/task/study tracking with
real accountability partners, not a toy). Do not silently inherit a
metaphor without deciding on it.

---

## 6. Sound and haptics — PRD already specifies the rules, you specify the system

PRD §11 (F-01–F-13) already mandates: audio never plays before first
interaction and degrades silently if blocked (F-07); haptics mirror the same
event catalogue with an independent toggle (F-08); sound is never the sole
feedback channel — every audio event needs a visual counterpart (F-09);
audio never gates or delays the next interaction, fire-and-forget only
(F-10). Design.md/motion.md must honor these as hard constraints, not
suggestions.

Using the source project's procedural-synthesis *architecture* (never its
specific presets) as your engineering reference, define **Anneal's own
semantic sound/haptic catalogue** mapped to Anneal's real event vocabulary,
for example: habit logged (one-tap primary log, ZF-1), task completed, study
card graded, streak milestone reached, freeze token auto-applied (H-42),
item soft-deleted / tombstoned, item restored from Trash, partner grant
accepted, sync/offline reconnect. Every entry needs: a short description of
its sonic character, whether it's tone-based or noise-based (or both), and
its accompanying required visual counterpart per F-09.

---

## 7. Deliverables — exactly these files, at the repository root

Write three files, next to `PRD_Anneal.md` and `TRD_Anneal.md`:

- **`UI-UX.md`** — the experience layer. Area-by-area (Dashboard/Today,
  Habits, Tasks, Study, Insights, Partners, Trash, Settings) description of
  layout and behavior; full spec of the persistent bottom dock/pad (exact
  composition of controls for Anneal — quick-add, streak/activity
  indicator, sound toggle, profile, primary action — mirroring the source's
  dock *structure*, not its buttons); top chrome (logo corner, ⌘K search,
  theme toggle, sound toggle); the full Activity Grid spec from §4; the
  complete custom modal/popup system that replaces every native dialog
  (search palette, hold-to-confirm delete, quick-add sheet, Activity Grid
  modal); responsive behavior called out explicitly at 320 / 375 / 768 /
  1024 / 1440 / 2560px; PWA/installability spec (see §9).
- **`design.md`** — the token layer. Full color system (light + dark,
  semantic tokens, exact hex values, usage rules, contrast-checked),
  typography scale and pairing decision, spacing/sizing scale, radii,
  shadow/elevation scale, iconography system and library choice, the
  Material metaphor decision from §5, interactive states (hover/focus/
  active/disabled/loading), custom Tailwind v4 breakpoint variants (the
  source's height-driven `tall`/`taller`/`fit` pattern is a genuinely useful
  idea for Anneal's chart-heavy Insights screens — evaluate and adopt or
  reject explicitly).
- **`motion.md`** — the animation layer. Full spring/easing constant tables
  (reusing the source's exact tuned values as the baseline, cited as such),
  entrance/exit choreography per component class, gesture interactions
  (drag, hold-to-confirm, tilt/hover-lift and their touch equivalents), the
  sound/haptic catalogue from §6, the reduced-motion contract, and the
  carried-over engineering gotchas from §3's right-hand-column note.

**Do not create additional files unless one of these three would otherwise
exceed a length that harms usability.** If that happens, split out at most
one appendix (e.g. `design-tokens.md` for raw value tables) and link to it
from `design.md` — state your reason for the split at the top of the new
file. Do not create a README or index file that wasn't asked for.

Each of the three files must open with a one-paragraph provenance note in
the spirit of: *"This system's spring physics, token structure, and
interaction patterns are adapted from a prior local project by the same
author; product content and mechanics are Anneal-original throughout."* —
without naming that project.

---

## 8. Tooling — use these, and use them for real, not decoratively

All of the below are verified to exist as of this writing (checked live,
not from memory) and are React-first, matching Anneal's Next.js 16 + React
19 stack. Use the MCP tools directly where available rather than guessing
at component APIs.

| Tool | What it actually is | Use it for |
|---|---|---|
| **shadcn MCP** (`ui.shadcn.com/docs/mcp`; `npx shadcn@latest mcp init --client claude`) | Anthropic-and-shadcn-maintained MCP letting an agent browse, search, and install real shadcn/ui registry components via natural language | Ground every component name and variant in `design.md`/`UI-UX.md` against real, installable shadcn primitives — don't invent component APIs that don't exist |
| **shadcn-ui-mcp-server** (`github.com/Jpisnice/shadcn-ui-mcp-server`) | Community MCP server returning shadcn/ui v4 component source, demos, and full block implementations (including calendar and dashboard blocks) across React/Svelte/Vue/React Native | Pull the real shadcn calendar block as a second reference point alongside the source app's calendar (§4) before finalizing the Activity Grid spec |
| **`frontend-design` skill** (`github.com/anthropics/skills`) | Anthropic's own skill for committing to a specific, non-generic visual direction before implementation (two-pass: plan a palette/type/layout/signature element, then build) | Use its two-pass method literally when writing the "Design Direction" opening of `design.md`, so the result reads as an intentional system, not defaults |
| **`ui-ux-pro-max` skill** (`github.com/nextlevelbuilder/ui-ux-pro-max-skill`) | Searchable design-intelligence database: 50 UI styles, 21 color palettes, 50 font pairings, plus automated contrast/touch-target/spacing/loading-state checks | Validate every color and font decision against its checks; run its accessibility rule set against every screen spec in `UI-UX.md` before calling it done |
| **`design-taste-frontend` / taste-skill** (`github.com/Leonxlnx/taste-skill`) | An "anti-slop" critique pass that pushes back on generic, templated AI-default interface output | Run as a final critique pass over all three files before finishing — treat its pushback as a required revision pass, not optional feedback |
| **21st.dev Magic MCP / 21st MCP** (`github.com/21st-dev/magic-mcp`) | Search and reference across 10,000+ real React/Tailwind/shadcn components, generation-assisted | Use for components that have **no** precedent in the source app (the Partners mirrored dashboard, the Insights generic metric/chart-type selector, V-02) — do not use it to reinvent things already specified in §2b/§3 |
| **`vercel-react-best-practices` skill** (`github.com/vercel-labs/agent-skills`, `skills/react-best-practices`) | Vercel Engineering's 70 React/Next.js performance rules | Reference in `motion.md` wherever you specify an animation implementation, so it stays consistent with the TRD's performance targets (chart render < 2s on mid-range mobile) |
| **`vercel-react-native-skills` skill** (same repo, `skills/react-native-skills`) | 16 React Native rules covering lists, animation, navigation, state | Use explicitly when flagging web-only primitives per Ground Rule 9 — note the RN-equivalent pattern this skill recommends, so `motion.md` doesn't strand the future RN client (AR-03/AR-09) |
| **`gsap-skills`** (`github.com/greensock/gsap-skills`) | Official GSAP skill set: core tweening, Timeline, ScrollTrigger, Draggable/Flip/SplitText, a React (`useGSAP`) skill | Optional — only reach for GSAP/ScrollTrigger where a specific effect (e.g. a scroll-driven reveal in Insights) genuinely needs it; the house default library stays `motion` per below, matching the source app's own choice |
| **`motion-framer` skill** (`github.com/freshtechbro/claudedesignskills`, `.claude/skills/motion-framer`) | Motion (formerly Framer Motion) implementation patterns: gesture recognition, layout/exit animations, spring physics | This is the primary authoring reference for `motion.md`'s code-level pattern descriptions — it is the direct skill counterpart of the `motion` package the source app itself uses |

**Not applicable — do not use:** `convex-create-component`
(`github.com/get-convex/agent-skills`) is a skill for building Convex
backend components. Anneal's architecture (`.claude/docs/architecture.md`,
TRD §4) is PostgreSQL + a Node API tier with no Convex anywhere in the
stack. It was on the candidate list but does not fit this project; skip it.

---

## 9. PWA / installability — a scoping note, so you don't misread the PRD

PRD `NG5` says *"no native mobile app in v1"* — that refers to a
Swift/Kotlin/React-Native binary. It does **not** preclude a standards-based
web app manifest, service worker, and "Add to Home Screen" install flow for
`apps/web`, which is ordinary web-platform work fully consistent with
`D-18` (offline-first, "fully functional offline after initial load, all
reads/writes against a local store") and with deploying to both Vercel and
Cloudflare Workers unchanged. Spec this in `UI-UX.md`: manifest
(name/short_name/icons/theme-color/display: standalone), install-prompt UX
(never nag, never block — ZF-1 spirit), and how the app should look and
behave once installed on Android and desktop, from day one. This is a
genuine, in-scope addition the user is asking for beyond what the PRD
enumerates — treat it as such, and do not contradict `NG5` while doing it.

---

## 10. Process

1. Read §2 in full before writing anything.
2. Extract §3's left column into working notes (exact values, not
   paraphrases) before drafting any file.
3. Make the §5 material-metaphor decision explicitly, in writing, before
   starting `design.md`.
4. Draft `design.md` first (tokens), then `motion.md` (the physics layer on
   top of those tokens), then `UI-UX.md` last (the synthesis — it should
   reference, not repeat, the previous two).
5. Run the `ui-ux-pro-max` accessibility checks and the `design-taste-
   frontend` critique pass (§8) before finishing.
6. Cite PRD/TRD rule IDs throughout, per `.claude/docs/conventions.md`.
7. Do not touch `apps/`, `packages/`, or any code file. Do not run `pnpm
   verify` expecting it to validate content — it only validates that the
   repo still builds; run it anyway before finishing, per standing
   convention, to confirm you haven't broken anything incidentally (e.g. by
   editing `CLAUDE.md` — see next point).
8. If you conclude `CLAUDE.md`'s "Governing documents" line should now
   mention these three files as the design counterpart to the PRD/TRD,
   **propose the exact one-line edit and stop for approval** — do not edit
   `CLAUDE.md` unilaterally, and remember editing it requires `cp CLAUDE.md
   AGENTS.md` in the same commit.
9. Per this repo's Second Brain memory protocol
   (`.claude/docs/memory-protocol.md`): after finishing, write a memory
   note tagged `anneal`, `anneal-design`, `anneal-decision` summarizing what
   was decided (the material-metaphor call, the token/spring baseline
   adopted, where the three files live) and why. Do not name the source
   project in that note's visible summary any more than necessary for your
   own future retrieval — keep it generic ("adapted from a prior local
   project's design system") in the parts that might be surfaced back to
   this project's context.
10. Do not commit. Stop once the three files exist and are internally
    consistent; let Rohit review before anything is committed (and recall
    the `anneal-git` memory note first if a commit is later requested).
