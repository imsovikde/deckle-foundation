# How to spend the $100 on Fable 5 — the simple version

**Written 2026-07-31.** Read this top to bottom once. It takes five minutes.

---

## 1. What Fable 5 is going to do, in plain words

You send it **one message**. It then works on its own for hours: reads your specs, writes code,
runs `pnpm verify`, fixes its own errors, commits its work, and keeps going until it reaches a
finish line you defined. You do not sit and watch it. It only interrupts you if something is
genuinely undecidable.

You do that **six times**. Each message is a file in `docs/prompts/`.

| | You send | It builds | You end up with |
|---|---|---|---|
| **P1** | `P1.md` | Tokens, shell, authorization, the event log, **habits end to end** | A habit tracker on `localhost`. **~35 %** |
| **P2** | `P2.md` | **FSRS flashcards** + the Activity Grid | Both halves working. **~60 %** |
| **P3** | `P3.md` | **Visualization engine, Insights, drill-down** (`G4`) | Charts you build and click into. **~72 %** |
| **P4** | `P4.md` | Supabase, login, **real-time**, deploy | 🎯 **LIVE, WORKING, REAL-TIME PRODUCT** |
| **P5** | `P5.md` | Trash + **import/export with passphrase** (`G6`) | Your data is portable and yours. **~92 %** |
| **P6** | `P6.md` | Username search + **partner sharing** (`G5`) | The mirrored partner dashboard. **100 %** |

Between each one you spend two minutes checking it works, then send the next.

> ### P4 is the line that matters
>
> **The order is deliberate: you own a finished, deployed, real-time product at P4.** P5 and P6
> extend it. If the budget runs out at P5, you still have a live app people can use — not two-thirds
> of everything and nothing you can open.
>
> **Never reorder these.** Every prompt builds on the one before it.

### Why six and not three

Two earlier drafts of this plan were wrong, and you caught both:

1. **I cut habits.** You said *"Habit Tracking with Spaced Repetition"* — habits are 51 PRD rules and
   half the product. Now in P1.
2. **I cut the visualization engine.** **`G4` is one of the ten product goals** — *"chart ANY tracked
   metric in ANY compatible chart type"* — and **`V-11`** is drill-down from a data point to its raw,
   editable event list. That is the graph half of the product. Now P3, on its own, because the
   roadmap calls it **the highest-risk subsystem** — a user-driven query builder invites untrusted
   input to shape a database query.

Then you added partner sharing, real-time and password-protected export. **All three were already
specified** (`P-22`, `D-19`, `EX-10`) — but they take the scope from 8 slices to **14 of 21**, about
**223 more rules**. Four prompts could not carry that honestly. Six can carry it *in an order where
you own something real at the halfway point.*

---

## 2. Why three and not one

Not caution — arithmetic. Your specs are ~350 KB: a 195 KB PRD, a 144 KB TRD, seven design
documents, **840 numbered rules**. That is roughly 90,000 tokens of *reading* before any code.

An agent running for many hours compacts its own memory to keep going. **When `design.md` §3 falls
out of memory, the agent does not error — it invents a colour.** It keeps working, confidently,
against rules it can no longer see. That is what quietly ruins a long run, and it is why your own
roadmap said *"one slice at a time"* before money was involved.

Three prompts = three fresh memories, and three places you can stop and keep your money.

**Could P1 do 80 %?** It could try; it would reach the study module with its memory nearly full and
build the most subtle logic in the product (FSRS) at its least reliable moment. **55 % from a fresh
start beats 80 % attempted from an exhausted one.** P1 stops exactly where the foundation ends and
features begin — a clean seam.

---

## 3. Connect these before you start

| Tool | Status | What to do |
|---|---|---|
| **Supabase** | ✅ Connected. Project `Anneal`, ID `tripefxuvwtrnljuzyek`, `ap-south-1` | **Nothing.** Already in P3. Do not create another project |
| **Vercel** | ✅ Connected | Link this repo to a Vercel project. Only needed by P3 |
| **shadcn** | ✅ In `.mcp.json` | Nothing |
| **Deckle folder** | ⚠️ **Needs one flag** | See below — **this is the only thing that will silently break your run** |
| **GitHub MCP** | Not authorised | **Not needed.** Your `gh` CLI is already signed in, so Fable 5 commits through your account |

### The one thing you must not forget

Deckle lives at `C:\Users\imsov\OneDrive\Desktop\Deckle\deckle` — **outside** the Anneal folder. An
agent cannot read outside its working folder. Without this flag it will carry on **without the
reference you told it to use** and never mention it.

```bash
claude --add-dir "C:\Users\imsov\OneDrive\Desktop\Deckle\deckle"
```

All three prompts make checking this the agent's **first instruction**, so you will know within a
minute if it went wrong.

---

## 4. Before each prompt — the 60-second checklist

1. `pnpm verify` — must print exit 0. Never start from a broken tree.
2. `git status` — clean.
3. You are on a branch, not `main`. Each prompt makes its own.
4. Open the prompt file and read the **last section**, "definition of done". That is what you are
   buying.
5. Paste the **whole file** as your message. Do not edit it at send time — a last-minute clause that
   contradicts an earlier one is exactly how an eight-hour run goes wrong at hour three.

---

## 5. After each prompt — the 2-minute check

**After P1:** open `localhost` on your phone. Create a habit. Tap it once — does it log? Refresh
mid-timer — does the timer survive? Toggle the theme.

**After P2:** do a review session. Rate a card. Open the Activity Grid and switch Week → Month →
Year.

**After P3:** build a chart of habit completion. Build one of study retention. **Click a data point
— you must land on that day's raw entries, and be able to edit one.** Open a habit's detail view and
confirm its name, description and full history are there. Check one chart at 320 px.

**After P4 — the important one:** open the live URL on your phone. Sign up. **Then sign in as a
second user and try to see the first user's data.** If you can see *anything*, stop — that is the
one defect that must never ship.

---

## 6. Why small commits are your safety net

Every prompt tells Fable 5 to commit **15–40 times**, signed, through your authenticated CLI —
after each token file, each component, each repository, each test suite. Not once per slice.

This is the best protection you have. If something breaks at hour four, you `git bisect` and revert
**one small commit** instead of unpicking a thousand-line diff. You can also read its work in small
pieces instead of all at once. Every commit is authored by you alone, signed, with **no AI
attribution anywhere** — your contribution graph stays yours.

---

## 7. The TRD gap — verified, and handled

Your TRD's contents list **39 sections**; the file ends at **§24**. I checked the file directly:
last heading `## 24` at line 1337, file ends line 1391 mid-table. §25–§39 do not exist.

**This does not block you, and here is exactly why:**

| Missing | Covered by |
|---|---|
| §27 session & token management | **Supabase Auth** — a vetted implementation instead of an unwritten spec |
| §28 rate limiting | **§7.7 (login throttling) and all of §24 (`AB-01`–`AB-32`) exist** and are detailed |
| §25 secrets, §26 encryption | Supabase managed, plus `CLAUDE.md` rule 11 and TRD §18/§19 |
| §39 acceptance criteria | Each prompt's own "definition of done" |

**P1 and P2 do not touch the missing sections at all.** Only P3 does, and it is told: use Supabase's
documented default, pick the most restrictive option, and **report which default it relied on** —
never invent a requirement. An invented security rule is worse than an absent one, because it looks
specified.

---

## 8. What is NOT being built, and that is fine

The spine is habits + FSRS + grid + **charts and drill-down** + deploy — goals `G0`, `G1`, `G3`,
`G4`, `G7`, `G8`.

Deliberately **out of scope**: partnerships and sharing (`G5`), import/export (`G6`), tasks (`G2`),
trash and purge, real-time sync, abuse-prevention tooling, audit logging, and the Android app. They
stay on `docs/roadmap.md`, unbuilt and honestly marked.

**Three of those are live decisions, not oversights** — say the word and they come back in:

| | Slice | What it adds | Cost |
|---|---|---|---|
| **Partner sharing** (`G5`) | S13 + S14 | A partner sees your data **only after you grant it**, per entity, per tier, per range. Revocable | 2 more prompts — it needs username search, the grant model and the mirrored dashboard |
| **Live server sync** (`D-19`) | S16 | A log on your phone appears on your laptop in ~2 s, no refresh | 1 more prompt. **Cheaper if built with P4**, since Supabase Realtime is already there |
| **Tasks** (`G2`) | S7 | The third module | 1 more prompt. Repeats S6's proven pattern, so it is the lowest-risk addition |

Spread thin across all 21 slices, $100 buys you 40 % of twenty-one things and nothing you can open.
Spent on the spine, it buys a product you can use.

**The Android door stays open** — every prompt keeps `pnpm build:rn` green, so `packages/domain`
still compiles for React Native.

---

## 9. What I certify, and what I refuse to certify

You asked me to certify two things. **I can certify one of them and I will not fake the other**, because
a false security assurance is worse than no assurance.

### ✅ What I have verified and do certify

- **All 151 rule-ID citations across the six prompts resolve to rules that actually exist** in the
  PRD or TRD. Checked by script, not by eye. Zero invented rules.
- **Every finish line is mechanically checkable** — "the isolation test passes", "the round-trip
  reproduces an identical dataset", "a method without `ActorContext` does not compile". Not opinions.
- **Everything you asked for is already specified.** Password export is `EX-10`. Lossless import is
  `IE-04`. The mirrored partner dashboard is `P-22`. Real-time is `D-19`. Nothing was invented.
- **`PRD_Anneal.md`, `TRD_Anneal.md` and `docs/internal-security.md` are byte-for-byte unmodified**
  apart from one additive PRD commit that removed blocking non-goals. Nothing was deleted.
- **All six prompts carry the same security floor**: never weaken a check, never relax
  authorization, never delegate security work, most-restrictive-when-unspecified, and commit-and-
  report rather than finish carelessly.

### ❌ What I will not certify

**I cannot certify that Fable 5 will never switch or fall back to another model.** That is a
property of the platform's runtime, not of anything written in a prompt. I have no visibility into
it and no control over it. **Any promise I made about it would be worthless**, and on a security
question a worthless promise is dangerous.

**What actually protects you, in order of strength:**

1. **You choose the model in the Fable 5 interface before you send.** Check whether your plan has an
   automatic-fallback or "economy" setting and turn it off. **This is the only real control, and it
   is yours, not mine.**
2. Every prompt ends with a **Model integrity and security handling** section forbidding delegation
   of authorization, RLS, grants, parsing, secrets, cryptography and the query compiler to a
   subagent or cheaper model — and requiring the agent to **stop and report if its context is
   degrading** rather than finish badly.
3. The security invariants are written as absolute rules **any** model must follow, so they hold even
   if the model does change.

**I also cannot guarantee six prompts finish the product.** Nobody can guarantee that about
autonomous work, and you should distrust anyone who does. What the structure buys you is that a
failure at any point costs **one prompt**, not the budget — and **after P4 you own a live product**
regardless of what happens next.
