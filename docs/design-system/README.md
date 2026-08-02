# Anneal — Design Requirements Document

This folder is the **Design Requirements Document (DRD)** for Anneal: a zero-friction personal
operating system for habits, tasks, and study retention, with 1:1 accountability partnerships.

`PRD_Anneal.md` §2.2 lists *"no visual design spec — belongs in a DRD"* as an explicit
non-goal, and `TRD_Anneal.md` covers security and architecture. **These documents are the
missing third pillar.** Together with the PRD and TRD they are intended to be sufficient to
build Anneal's interface without further design decisions.

> **Provenance.** This design system is transplanted, deliberately and near-verbatim, from a
> prior local project by the same author — a shipped Next.js 16 / React 19 / Tailwind v4 /
> `motion` application. **The intent is visual and interactive continuity, not
> reinterpretation.** Every colour value, type pairing, radius, shadow, spring constant, and
> component silhouette is that project's actual value, transferred exactly. What changes: token
> names are made Anneal-native, and components are re-composed around Anneal's information
> architecture. **No product content, copy, domain vocabulary, branding, or subject matter from
> that project transfers, and it is never named.**

---

## Read in this order

| # | Document | What it holds |
|---|---|---|
| 1 | **[`design.md`](./design.md)** | The token layer. Colour system with exact hex values and computed contrast ratios, the 10-swatch entity palette, typography, spacing, radii, elevation, the five signature CSS surfaces, iconography, interactive states, breakpoints, the shadcn baseline, accessibility conformance. **Contains the material-metaphor decision and the transplant rule.** |
| 2 | **[`design-tokens.md`](./design-tokens.md)** | The implementable half of `design.md`. A complete, copy-pasteable `globals.css`; the font and viewport setup; the entity palette algorithm; motion token tables; a metrics quick-reference; the streak-glyph and calendar-grid geometry. |
| 3 | **[`motion.md`](./motion.md)** | The physics layer. The motion intent map, the full spring vocabulary, choreography per component class, gesture, the reward budget, the complete procedural sound and haptic catalogue, the reduced-motion contract, anti-patterns, performance rules, and the engineering failure modes that already cost real debugging time. |
| 4 | **[`UI-UX.md`](./UI-UX.md)** | The synthesis. Screen-by-screen layout and behaviour with exact placement — dock, top chrome, Today, Habits, Tasks, Study, Insights, Partners, Trash, Settings. The Activity Grid with hover / press-and-hold peek. The complete custom overlay system that replaces every native browser dialog. Responsive behaviour at 320 → 2560 px. Copy patterns. PWA and installability. |
| 5 | **[`data-visualization.md`](./data-visualization.md)** | The chart engine. Chart-type selection logic per metric shape, the three-tier compatibility model, the five transplanted chart specimens, the chart builder, statistical-honesty rules, drill-down, dashboards, historical data, and partner-scoped charts. |
| 6 | **[`platform-parity.md`](./platform-parity.md)** | Web + Android from day one. Repository shape, the token / layout / motion / sound bridges, the full web-only primitive inventory with React Native equivalents, component mapping, and the day-one parity gates. |

---

## The five rules that govern everything here

1. **`PRD_Anneal.md` and `TRD_Anneal.md` outrank this document set.** Where a design decision
   conflicts with a `ZF-`, `F-`, `H-`, `V-`, `P-`, `IA-`, `AR-`, `D-`, `RT-`, or `FE-` rule,
   **the rule wins and the design document is wrong.**

2. **Zero friction outranks visual sophistication** (PRD §1.3). One-tap primary log, two-tap
   secondary, never block on optional input, never confirm a reversible action, never lose
   in-progress work, every area within three interactions. If a design fights this, it is the
   design that changes.

3. **Mobile is the reference implementation, not a breakpoint.** Everything is designed at
   320 px first and verified to 2560 px+. No feature is hidden, disabled, or degraded at any
   viewport. No hover-only affordance exists — enforced mechanically by the `hover-hover`
   Tailwind variant.

4. **No native browser dialogs, anywhere** (`F-11`, `FE-18`). `alert`, `confirm`, and `prompt`
   are banned including in error handling and edge cases, enforced by lint and CI. Every
   confirmation, warning, error, prompt, and transient notification is a custom animated in-app
   surface. On Android, `Alert.alert()` is banned on the same grounds.

5. **Do not "improve" a token.** Every value here is tuned in a shipped product. Changing one
   breaks the transplant rule (`design.md` §1) and requires explicit sign-off.

---

## Superseded draft

An earlier draft of this DRD (original palette/typography, rejecting the source's tactile
metaphor) was written to a different brief and is now archived, clearly marked, at
`Anneal/docs/archive/pre-transplant-draft/`. It contradicts this document set and should not be
read for guidance.

## Related documents in the Anneal repository

| Document | Location |
|---|---|
| Product requirements | `PRD_Anneal.md` |
| Technical / security requirements | `TRD_Anneal.md` |
| Security implementation & frictionless-security UX | `docs/security.md` |
| Vulnerability disclosure policy | `SECURITY.md` |
| Agent working contract | `CLAUDE.md` / `AGENTS.md` |
| Condensed rule summaries | `.claude/docs/` |

---

## Tooling used to produce these documents

Installed and used, not cited decoratively:

| Tool | Status |
|---|---|
| **shadcn MCP** | Configured in `.mcp.json` at the Anneal repo root. **Verified working** — completes an MCP handshake and exposes `get_project_registries`, `list_items_in_registries`, `search_items_in_registries`, `view_items_in_registries`, `get_item_examples_from_registries`, `get_add_command_for_items`, `get_audit_checklist`. Component names in these documents were checked against the live registry |
| `frontend-design` | Installed (`~/.claude/skills/frontend-design`) |
| `ui-ux-pro-max` | Installed, with its searchable database queried for chart-type and accessibility guidance |
| `design-taste-frontend` | Installed |
| `motion-framer` | Installed |
| `vercel-react-best-practices` | Installed |
| `vercel-react-native-skills` | Installed, referenced in `platform-parity.md` |
| `vercel-web-design-guidelines` | Installed |
| `gsap-react` | Installed — **evaluated and deliberately not adopted** (`motion.md` §2) |
| `motioncraft` | Pre-existing, used for the motion intent-map discipline |

**One finding worth surfacing:** `@shadcn/chart` ships `dangerouslySetInnerHTML` in its
`ChartStyle` helper, which Anneal bans outright (`FE-03`, no exceptions, enforced in CI). It
**cannot be installed unmodified.** The required change is specified in
[`data-visualization.md`](./data-visualization.md) §3.1. This was verified against the live
registry, not assumed.

---

## What has not been verified

Stated plainly, because these documents will be used to build real software:

- **No Anneal UI exists yet**, so none of the release gates in `design.md` §15.3,
  `motion.md` §13, or `platform-parity.md` §12 have been run against a built application. They
  are written so they can be automated.
- **Contrast ratios were computed** directly from the WCAG relative-luminance formula and are
  reproducible. They were not taken from a tool.
- **The React Native spring values** in `platform-parity.md` §6 for `visualDuration`/`bounce`
  springs must be **fitted and verified by recording both platforms**, not converted by formula
  and assumed.
- **`platform-parity.md` §1 records an open conflict with `PRD_Anneal.md` `NG5`**, which
  currently places a native mobile app out of scope for v1. Shipping Android on day one requires
  a PRD and TRD amendment. Until that edit is made, **the PRD is formally authoritative.**
