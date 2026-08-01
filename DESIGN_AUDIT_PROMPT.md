# Anneal — Design Audit Prompt (READ-ONLY)

**For: Claude Code (Opus 5), running in `C:\Users\imsov\OneDrive\Desktop\Anneal`.**
**Mode: ultrathink. Adversarial review, not implementation.**
**Permission: READ ONLY. You may not create, edit, delete or move a single file.**
**Deliverable: a brutal written analysis, delivered in chat. Nothing written to disk.**

---

## 0. The situation, and what is actually being asked

Anneal's seven design documents at `docs/design-system/` were rewritten from scratch. The earlier
revision was a verbatim transplant of a reference model's visual system — same hexes, same type
pairing, same entity swatches, with a 1:1 token rename map documenting the copy. That was
withdrawn. The current documents claim an original identity: a new colour system in both themes, a
new entity palette, a new state vocabulary, a new material motif.

**The product owner is not certain the result is any good.** His words:

> *"I am scared that the design output is not good — more than not good, like Deckle. I want to
> build better than Deckle."*

That is the question. Not "is it different from Deckle" — that is already measurable and probably
answered. **Is it BETTER, and is it GOOD ON ITS OWN TERMS?** A design can clear every numeric floor
in the document and still be lifeless. A design can be provably distinct from its reference and
still be worse than it.

You are being asked for two things, in this order:

1. **A brutal, adversarial analysis** of both design systems, head to head, with evidence.
2. **A clear articulation of the design language Anneal has actually committed to** — read back to
   the owner in plain language, so he can recognise it, judge it, and decide whether it is the
   product he wants to build.

**Your job is not to reassure him.** If the design is worse, say so, and say exactly where. A
reassuring audit that turns out to be wrong costs him twenty-one slices of implementation work.

---

## 1. Read-only. This is absolute.

- **No `Write`. No `Edit`. No `NotebookEdit`. No `mv`, `cp`, `rm`, `mkdir`, `touch`, `>` or `>>`.**
- No `git` operation that changes state — no `add`, `commit`, `checkout`, `stash`, `restore`.
- No `pnpm install`, no build, no codegen, no formatter.
- You may read, grep, and **run throwaway computation in the sandbox** (Python/Node) to verify
  colour maths — as long as it writes nothing into the repo. Compute in `/tmp` or in memory.
- If you believe a file must change, **say so in your analysis and stop there.** Recommending is
  in scope. Doing is not.

If you catch yourself reaching for an edit because "it's a small fix" — that is exactly the
instinct this constraint exists to block. The owner wants to see the state of things before
anything moves.

---

## 2. What to read

### 2.1 Anneal — the thing under review

| File | Lines | Read |
|---|---|---|
| `docs/design-system/README.md` | 215 | Fully |
| `docs/design-system/design.md` | 1,340 | **Fully. Twice.** This is where the identity lives |
| `docs/design-system/design-tokens.md` | 807 | Fully |
| `docs/design-system/motion.md` | 859 | Fully |
| `docs/design-system/UI-UX.md` | 1,280 | Fully |
| `docs/design-system/data-visualization.md` | 686 | Fully |
| `docs/design-system/platform-parity.md` | 538 | Fully |
| `docs/roadmap.md` | — | S0–S20, especially **S1** (`packages/design`), **S2** (shell + overlays), **S9** (Activity Grid) |
| `PRD_Anneal.md` | — | §4 IA, §5 habits (the five types and the occurrence-state table), §8 visualization, §11 feedback |
| `TRD_Anneal.md` | — | The `FE-*` rules the design must survive |
| `CLAUDE.md` | — | The working contract, including the design-surface enumeration |
| `docs/archive/pre-transplant-draft/` | 2,843 | **Skim.** This is the *first* rejected draft. Useful only to see what was tried before |

### 2.2 Deckle — the reference model

`C:\Users\imsov\OneDrive\Desktop\Deckle\deckle`. **Read the source, not a description of it.**

```
src/app/globals.css        tokens, .grain, .beam-sunset, .sunset-aura, custom variants
src/components/Streak.tsx       the calendar — 352 lines, read every one
src/components/Dock.tsx         the floating pill
src/components/Chrome.tsx       top chrome + overlay chrome
src/components/CardShell.tsx    the house springs
src/components/Dashboard.tsx    the four fixed charts
src/components/TactileLayer.tsx grain + aura composition
src/components/primitives.tsx   the shared vocabulary
src/lib/palette.ts         10 swatches, FNV-1a
src/lib/poses.ts           companion-glyph choreography
src/lib/sound.ts           the procedural Web Audio engine
src/lib/textures.ts        the five canvas renderers
AGENTS.md                  Deckle's own documented conventions
```

Deckle is finished. It is not a competitor and it is not a style guide. It is the **benchmark**,
and it is a real one — it shipped, it works, and its colour judgment is genuinely good. Treat it
with the respect a working product deserves and the scepticism a benchmark deserves.

### 2.3 Memory

If the Second Brain MCP is available, recall tag `anneal-design` and read note
`0d0f8d21-e147-4dd2-a6d6-e67c9d7697e9` in full — it records the decisions, the two reversals, and
the constraints the rewrite was held to. Note `84121743-bb49-47d0-861e-b09bfe31de9a` is Deckle's
canonical design extract. If the MCP is unavailable, say so and proceed from the files.

---

## 3. The asymmetry you must state up front

**You are comparing a shipped product against a document.** This is not a fair fight in either
direction, and pretending otherwise would make your whole analysis dishonest:

- **Deckle has an unfair advantage on "is it actually good."** It exists. Someone looked at it on a
  screen, disliked something, and changed it — many times. Every value in it has survived contact
  with reality. You can open its source and know exactly what it renders.
- **Anneal has an unfair advantage on "is it rigorous."** It is a specification written with the
  benefit of hindsight, measurement tooling, and no implementation pressure. **Nothing in it has
  ever been rendered.** Its numbers are computed, not observed. Its 5.73 % coverage figure is
  derived from a stated composition, not a screenshot. Its "tuned by eye for equal perceived
  emphasis" claim describes an act nobody has performed on a real screen.

**Say this plainly at the top of your analysis, and hold it throughout.** Where Anneal's advantage
is *only* that it is a document — where a claim is unfalsifiable until a UI exists — mark it. Those
are exactly the places the design could still fail.

---

## 4. Verify the numbers yourself. Do not trust the tables.

`design.md` is full of computed values presented as fact. **Recompute them.** The document being
confident is not evidence.

Run these in the sandbox and report where the document is wrong, by how much:

1. **Every contrast ratio in §3.3, §3.4 and §3.5**, from the WCAG relative-luminance formula. Check
   the ink-on-surface pairs, `--accent-ink`, `--accent-on`, and the focus ring against both
   `--surface` and `--background`.
2. **Every ΔE2000 in §3.3 and §3.4** against the reference model's actual `globals.css` values.
   Confirm the floors (≥ 4.0 grounds/lines/inks, ≥ 18 accents) genuinely clear.
3. **Every L\*C\*h triple.** Confirm the ground stays under `C* 6` in both themes, confirm the dark
   ground's claimed warm undertone (`C* 4.3` at `h 59.6`) is real, and confirm the subtlety ceiling
   holds — primary `C* ≤ 79`, supporting `C* ≤ 55`, no more than one accent above `C* 60`.
4. **The ten entity swatches under deuteranopia, protanopia and tritanopia.** Simulate. Report the
   minimum pairwise distance under each. Deckle's palette fails this — three of its ten converge
   under red-green deficiency. **Does Anneal's actually pass, or does it just claim to?**
5. **§5.3's load-bearing claim** that `--foreground-weak` over a full `--accent-ember` fill measures
   `1.02 : 1` in both themes. The entire "never a stroke over a fill" rule rests on that number. Is
   it right?
6. **The quantity ramp's low buckets.** Confirm the faintest non-zero fill is still distinguishable
   from an empty well, at the specified cell size, at both themes.
7. **The coverage budget (§3.6).** You cannot verify 5.73 % without a UI — but you *can* check
   whether the stated composition is specified precisely enough to be reproducible, and whether the
   figure is plausible given the layouts in `UI-UX.md`. If it is not reproducible from what is
   written, that is a finding.

**Any discrepancy is a finding.** A design document whose numbers do not survive recomputation is
worse than one with no numbers, because it invites trust it has not earned.

---

## 5. The head-to-head rubric

Score **Deckle (as shipped)** and **Anneal (as specified)** on each dimension, 1–10, with a
one-paragraph justification citing specific files, values or line numbers. **No dimension may be
scored equal without an explicit reason** — "both are fine" is an evasion.

| # | Dimension | What you are actually judging |
|---|---|---|
| 1 | **Aesthetic conviction** | Does it look like someone *decided* something? Or like the average of good taste? This is subjective and you must still commit to a number |
| 2 | **Colour rigour** | Contrast, CVD safety, chroma discipline, whether the ramp is derived or assembled |
| 3 | **Restraint** | The quiet-surface-to-signal ratio. Does colour earn its place every time it appears? |
| 4 | **Legibility at 320 px** | Type scale floors, touch targets, information density, keyboard-open layout |
| 5 | **Semantic depth** | How much meaning the visual system can carry without colour. Deckle: due / not due. Anneal claims a seven-state alphabet plus four modifiers |
| 6 | **Motion quality** | Spring vocabulary, choreography, reduced-motion honesty, perceived responsiveness |
| 7 | **Accessibility beyond contrast** | Focus, keyboard, screen-reader, non-colour encoding, motion sensitivity |
| 8 | **Mobile-first execution** | Safe areas, thumb zones, gesture conflicts, mid-tier frame budget |
| 9 | **Implementability** | Could a competent engineer build this without asking a single design question? Count the places they would have to guess |
| 10 | **Internal consistency** | Contradictions between the seven documents, and against the PRD/TRD. Count them |
| 11 | **Distinctiveness** | Would someone recognise this app from a cropped screenshot? Or is it one of ten thousand warm-minimal apps? |
| 12 | **Emotional fit** | Deckle is a study tool. Anneal is used by someone who failed for four days and came back. Does the design hold that person well? |

Then give a **weighted verdict.** Not an average — decide which dimensions actually matter for a
habit tracker and defend the weighting. Dimension 12 is probably worth more than dimension 1 for
this product; argue it either way, but argue it.

---

## 6. Six stress tests — run these specifically

Generic review will miss these. Each is a place this particular design could fail.

**6.1 The red problem.** `--accent-ember` is `#b34242` — a red-brown at `h 28.2`. It is the primary
signal: streak, today, active nav, due state, and **every filled cell in the Activity Grid.** Red
is the universal grammar of alarm and error. `design.md` §1.1 asserts it reads as "fired clay and
banked coal, not as alarm." **Stress that assertion.** A Today view with eight completed habits is
eight red-brown fills. A year grid at high adherence is a wall of red-brown. Does that read as
*accomplishment*, or does it read as *a page full of errors*? Consider dark mode separately, where
ember lifts to `#e48f87` — a dusty pink. Does the primary signal survive the theme switch with its
meaning intact? **This is the single highest-risk decision in the whole system. Do not go easy
on it.**

**6.2 The stillness gamble.** §1 commits to *"nothing animates at rest, anywhere"* and explicitly
drops Deckle's drifting aura. That is a real position and it buys a frame budget. **But Deckle's
ambient motion is part of why Deckle feels alive.** Is Anneal's ground going to read as *calm and
composed*, or as *flat and dead*? What carries the life instead? Is that substitute sufficient, or
is this a case of removing something and calling the absence a decision?

**6.3 One pigment at four values.** The warm family is one oxide across a 22° arc, against
Deckle's five distinct colours across 108°. That is more disciplined. **Is it also more monotonous?**
Look at `data-visualization.md` §4.5 — a stacked composition bar and a ranked breakdown need
several series to be told apart *at once*. Four values of one hue plus a celadon is a thin deck for
that. Does the chart system actually work, or does the palette's discipline break the moment real
multi-series data hits it?

**6.4 The mark alphabet under load.** §5.2 specifies seven states and four modifiers, composable.
That is up to 28 combinations rendering in a cell that is a few pixels across on a 320 px month
grid. **Pick the four hardest combinations and reason about them at actual size.** `PARTIAL` +
`FROZEN` + `TODAY`. `SLIP` + *imported*. Is this a genuinely legible alphabet, or a beautiful table
that collapses into mush at 8 px? The rule "never a stroke over a fill" is elegant — does it hold
for every one of the 28?

**6.5 The AVOIDANCE inversion.** For avoidance habits, success is *doing nothing* — only a slip
requires an action. Check the Today row treatment in `UI-UX.md` §5.2 and the `SLIP` mark in §5.2 of
`design.md`. **Does an untouched avoidance row look like a win, or does it look like an unfinished
to-do?** If it looks unfinished, the design has misunderstood the product, and it will misunderstand
it on every screen, every day.

**6.6 The roadmap collision.** `docs/roadmap.md` S1 builds `packages/design` as the token source;
S2 builds the shell and overlays; S9 builds the Activity Grid. **Is the design system actually
specified in the order the roadmap needs it?** Find anything S1 or S2 requires that is only
specified in a later document, anything specified so abstractly the S1 engineer would have to
invent it, and any token the roadmap needs that `design-tokens.md` does not emit.

---

## 7. Then answer the owner's actual question

Plain language. He is not looking for a scorecard — he is looking to recognise his own product.

**7.1 — What design language have we built?** Describe Anneal's visual identity in a way he can
picture without opening a file. The ground, the one colour and what it does, the material, the way
it holds still, the way it marks a day, how it behaves when he has failed. Two or three paragraphs.
If you cannot describe it vividly, **that itself is a finding** — a design language that cannot be
described in plain prose is not yet a design language.

**7.2 — Is it better than Deckle?** Answer the question as asked. Not "different." Better, worse,
or a trade. **Name the specific things Anneal genuinely wins on** — and only the real ones. Then
name **the specific things Deckle still does better**, because there will be some, and hiding them
is how you make a useless audit.

**7.3 — Is it good, independent of Deckle?** Beating a benchmark is not the same as being good.
If Anneal were the only habit tracker you had ever seen, would this design be worth building?

**7.4 — What is most likely to go wrong?** One thing. The single decision in this system most
likely to look worse rendered than it does written. Say what it is, why, and what the earliest
cheap test would be — a static mock, a colour chip, a single grid rendered in isolation, before
S1 is built on top of it.

**7.5 — The certainty verdict.** He asked to be made certain. **You may not manufacture certainty.**
Give one of these, and defend it:

- **Build it.** The design is sound and better than the benchmark; the risks are known and small.
- **Build it, after resolving these N items first.** List them, in priority order, with what each costs.
- **Do not build it yet.** Something fundamental is unresolved. Say what.

---

## 8. Rules for how you write this

- **No flattery. No hedging into meaninglessness.** "It depends on execution" is true of everything
  and helps nobody.
- **Ban these phrases outright:** "solid foundation", "well thought out", "comprehensive", "the
  document does a good job of", "overall this is strong". Say the specific true thing instead.
- **You must produce at least eight substantive criticisms.** Not typos — design criticisms. If you
  cannot find eight, you have not read closely enough; go back. A rewrite this large does not come
  out clean, and an audit that finds nothing is evidence about the auditor, not the work.
- **Praise only with evidence.** If something is genuinely good, say why with a citation. Unearned
  praise is what makes the criticism unbelievable.
- **Rank your findings.** Blocking / should-fix / noted. The owner needs to know what to act on
  before S1, versus what can wait.
- **Cite file and section for every claim.** `design.md` §5.3, `UI-UX.md` §9, `Streak.tsx:321`.
- **Separate measurement from judgment.** When you say a contrast ratio is wrong, that is a fact.
  When you say the ember reads as alarm, that is a judgment — label it as one and give your
  reasoning so he can disagree with it.
- **Deliver in chat.** Nothing on disk. If the analysis is long, it is long.

---

## 9. The one-line version

> Read Deckle's source and Anneal's seven design documents. Recompute every number rather than
> trusting it. Score both head to head on twelve dimensions and commit to a weighting. Run the six
> stress tests, especially the red one. Then tell the owner in plain language what he has built,
> whether it beats the benchmark, whether it is good on its own terms, what is most likely to look
> worse on screen than it does on paper — and whether to build it. **Change nothing.**
