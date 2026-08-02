# How to spend the $100 on Fable 5 — the simple version

**Written 2026-07-31. Reordered 2026-08-01. Rebased on the adopted foundation 2026-08-02.**
Read this top to bottom once. It takes five minutes.

> ### What changed on 2026-08-02, and why it matters before you read anything else
>
> **P1 was run, and the result was rejected** — the shell, the control placement and the responsive
> behaviour were not good enough, and the habit UI inherited all three. That branch is halted and
> will not be merged.
>
> **The product was then rebuilt on a different premise.** A complete, working application was
> copied into `apps/web` (commit `ffddcff`) and its matching visual specification restored into
> `docs/design-system/` (commit `167df00`). **That application is now Anneal's foundation**, and
> every feature gets built on top of it.
>
> Three instructions in the older parts of this document are therefore **dead**, and the prompts
> have been rewritten to say so:
>
> - *"Confirm you can read the reference project at an external path"* and the `--add-dir` flag —
>   **no longer needed.** The code is in this repository.
> - *"Never take a colour, radius, spacing value or layout from it"* — **reversed.** The design is
>   adopted wholesale. `packages/design` extracts what already ships rather than authoring anything.
> - *"Branch per prompt, merge into `main` between them"* — **replaced.** All six prompts now run on
>   the single `deckle-foundation` branch.

---

## 1. What Fable 5 is going to do, in plain words

You send it **one message**. It then works on its own for hours: reads your specs, writes code,
runs `pnpm verify`, fixes its own errors, commits its work, and keeps going until it reaches a
finish line you defined. You do not sit and watch it. It only interrupts you if something is
genuinely undecidable.

You do that **six times**. Each message is a file in `docs/prompts/`.

| | You send | It builds | You end up with |
|---|---|---|---|
| **P1** | `P1.md` | **Phase A:** token extraction, the two-tier bottom bar, doodle icons, the full mobile responsive pass, the identity purge. **Phase B:** authorization, the event log, **habits end to end** | The foundation correct on a phone, with habits on top. **~35 %** |
| **P2** | `P2.md` | **FSRS flashcards** + the Activity Grid | Both halves working. **~60 %** |
| **P3** | `P3.md` | **Visualization engine, Insights, drill-down** (`G4`) | Charts you build and click into. **~72 %** |
| **P4** | `P4.md` | Supabase, login, **usernames + search**, **real-time**, deploy | 🎯 **LIVE, WORKING, REAL-TIME PRODUCT** |
| **P5** | `P5.md` | **Partnerships and granular sharing** (`G5`) | The mirrored partner dashboard. **~93 %** |
| **P6** | `P6.md` | Trash + **import/export with passphrase** (`G6`) | Your data is portable and yours. **100 %** |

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
specified** (`P-22`, `D-19`, `EX-10`) — but they take the scope from 8 slices to **15 of 21**, about
**258 more rules**. Four prompts could not carry that honestly. Six can carry it *in an order where
you own something real at the halfway point.*

### Why sharing moved forward — 2026-08-01

You asked for partner sharing earlier than last position. **Checking whether that was safe turned up
a defect in the roadmap's own slice order**, so this is now a correction, not a preference.

`docs/roadmap.md` had the chain **S11 → S12 → S13 → S14** — trash, then export, then usernames, then
sharing. But **four of S11's own rules are entirely about partnerships**:

| Rule | What it requires |
|---|---|
| `A-19` | A deletion request ends all partnerships; partners see a neutral *"account no longer available"* |
| `A-20` | A partner's own data is untouched; their partner streak **freezes and is retained** |
| `A-21` | Comparative statistics recompute **excluding** the departed partner, who renders as "[deleted user]" |
| `A-22` | A recovered account does **not** auto-restore revoked grants — silently restoring access would be a consent violation |

**Built before sharing exists, all four are unimplementable.** The slice would stub them, and the
sharing slice would then have to retrofit account-deletion semantics into the grant model. That
retrofit is exactly how a consent bug ships. `IE-01` has the same problem — the export must contain
*"the user's own sharing configurations"*, which cannot be built or tested before sharing exists.

**So the build order is now S10 → S13 → S14 → S11 → S12**, and it maps onto the prompts like this:

- **S13 (usernames + search) moves into P4**, because a username is claimed at sign-up. Building the
  sign-up flow without one forces a user-table migration and a second pass over the same screen.
- **S14 (partnerships and sharing) becomes P5**, immediately after the deploy — the earliest point
  it can safely go, since it needs real accounts, the chart builder and drill-down all finished.
- **S11 + S12 (trash and import/export) become P6**, where `A-19`–`A-22` and `IE-01` are finally
  real, testable requirements instead of stubs.

`docs/roadmap.md` records this amendment under S11, S12 and S13.

**Could sharing go *into* P4?** No, and you should not want it to. P4 already carries the Supabase
swap, authentication, RLS with six roles, the isolation test, real-time and the deploy. Grants layered
on in the same session would be built by an agent whose context is already full — and the grant model
is the single most privacy-sensitive thing in the product. **P5 gets it at full attention, on a
verified foundation.** That is one prompt later and considerably safer.

---

## 2. Why six and not one

Not caution — arithmetic. Your specs are ~350 KB: a 195 KB PRD, a 144 KB TRD, seven design
documents, **840 numbered rules**. That is roughly 90,000 tokens of *reading* before any code.

An agent running for many hours compacts its own memory to keep going. **When `design.md` §3 falls
out of memory, the agent does not error — it invents a colour.** It keeps working, confidently,
against rules it can no longer see. That is what quietly ruins a long run, and it is why your own
roadmap said *"one slice at a time"* before money was involved.

Six prompts = six fresh memories, and six places you can stop and keep your money.

**Could P1 do 80 %?** It could try; it would reach the study module with its memory nearly full and
build the most subtle logic in the product (FSRS) at its least reliable moment. **35 % from a fresh
start beats 80 % attempted from an exhausted one.** P1 stops exactly where the foundation ends and
features begin — a clean seam.

---

## 3. Connect these before you start

| Tool | Status | What to do |
|---|---|---|
| **Supabase** | ✅ Connected. Project `Anneal`, ID `tripefxuvwtrnljuzyek`, `ap-south-1` | **Nothing.** Already in P4. Do not create another project |
| **Vercel** | ✅ Connected | Link this repo to a Vercel project. Only needed from P4 |
| **shadcn** | ✅ In `.mcp.json` | Nothing |
| **Reference folder** | ✅ **No longer needed** | The foundation's source is copied into this repository. Do **not** pass `--add-dir` |
| **GitHub MCP** | Not authorised | **Not needed.** Your `gh` CLI is already signed in, so Fable 5 commits through your account |

### The flag you no longer need

Earlier versions of this plan told you to launch with
`claude --add-dir "…\Deckle\deckle"` so the agent could read the reference project. **That is
obsolete as of 2026-08-02** — the entire source was copied into `apps/web`, so everything the agent
needs is already inside its working folder.

Each prompt now tells the agent that any surviving instruction to read an external path is stale,
and to report it if it finds one. **Do not pass the flag.** Passing it would point the agent at a
second copy of the same code and invite it to diff two trees for no reason.

---

## 4. Before each prompt — the 60-second checklist

1. `pnpm verify` — must print exit 0. Never start from a broken tree.
2. `git status` — clean.
3. **Stay on `deckle-foundation`.** All six prompts run on that one branch, so each new session
   inherits the previous prompt's work automatically. There is nothing to merge between prompts.
4. Open the prompt file and read the **last section**, "definition of done". That is what you are
   buying.
5. Paste the **whole file** as your message. Do not edit it at send time — a last-minute clause that
   contradicts an earlier one is exactly how an eight-hour run goes wrong at hour three.

**Run each prompt in its own new session.** Chaining all six in one conversation relocates the
memory-exhaustion problem to hour six instead of hour one — it does not avoid it.

---

## 5. After each prompt — the 2-minute check

**After P1 — check the shell before you check the feature, because the shell is what failed last
time.** Open `localhost` on your phone. Walk **every** screen — landing, library, a deck, a review,
the calendar, profile. Nothing may scroll sideways and no control may be cut off or out of thumb
reach. Confirm the bottom bar is two tiers: destinations below, and only the current screen's tools
above. Then create a habit, tap it once — does it log? Refresh mid-timer — does the timer survive?
Toggle the theme.

**After P2:** do a review session. Rate a card. Open the Activity Grid and switch Week → Month →
Year.

**After P3:** build a chart of habit completion. Build one of study retention. **Click a data point
— you must land on that day's raw entries, and be able to edit one.** Open a habit's detail view and
confirm its name, description and full history are there. Check one chart at 320 px.

**After P4 — the important one:** open the live URL on your phone. Sign up, claim a username.
**Then sign in as a second user and try to see the first user's data.** If you can see *anything*,
stop — that is the one defect that must never ship. Search for a username that does not exist and
one that does; they should feel identical in speed.

**After P5:** partner your two accounts. **Confirm accepting shares nothing.** Grant one habit —
your partner should see that habit and nothing else, with ungranted modules absent from their metric
list entirely. Click a day on their view. Then revoke, and confirm access dies within 30 seconds.

**After P6:** export with a passphrase, confirm the file is encrypted and contains **nothing your
partner shared with you**. Import it into a fresh account and confirm everything returns exactly.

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

**P1, P2 and P3 do not touch the missing sections at all.** P4 does, and it is told: use Supabase's
documented default, pick the most restrictive option, and **report which default it relied on** —
never invent a requirement. An invented security rule is worse than an absent one, because it looks
specified. The sections governing P5 and P6 — **§14, §15, §17 and §22 — all exist and are detailed.**

---

## 8. What is NOT being built, and that is fine

Fifteen of twenty-one slices are covered: `G0`, `G1`, `G3`, `G4`, `G5`, `G6`, `G7`, `G8`.

Deliberately **out of scope**, and honestly marked on `docs/roadmap.md`:

| Slice | What you lose | Why it can wait |
|---|---|---|
| **S7 — Tasks** (`G2`) | The third module | Repeats S6's proven pattern. Lowest-risk thing to add later |
| **S15 — Consistency score, milestones** | Achievement mechanics | Pure derived logic over data you already have |
| **S18 — Android** | The native app | `pnpm build:rn` stays green in every prompt, so the door stays open |
| **S19 — Audit log + abuse tooling** | Hash-chained audit trail, the full `AB-01`–`AB-32` suite | **Partially covered** — login throttling lands in P4, enumeration defence in P4/P5. The audit log (`LG-01`–`LG-09`) does not |
| **S20 — Production hardening** | Egress allowlist, adversarial cross-user fuzzing, real-device frame tracing | Nothing here changes behaviour; it proves behaviour |

> **The one you should care about: S19.** You will be publicly deployed from P4 onward **without a
> hash-chained audit trail and without the full rate-limiting suite.** For a private app you use
> yourself, that is a reasonable risk. **Before you invite other people to sign up, S19 needs to
> happen** — as a seventh prompt, whenever you are ready.

---

## 9. What I certify, and what I refuse to certify

You asked me to certify two things. **I can certify one of them and I will not fake the other**, because
a false security assurance is worse than no assurance.

### ✅ What I have verified and do certify

- **Every rule-ID citation across the six prompts resolves to a rule that actually exists** in the
  PRD, TRD or roadmap. Checked by script, not by eye. Zero invented rules.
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
