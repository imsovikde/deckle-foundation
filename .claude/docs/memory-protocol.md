# Second Brain memory protocol

The Second Brain MCP is Anneal's long-term memory across sessions. `CLAUDE.md` carries the summary; this file is the authoritative version.

## The one-line version

**Write freely and in full. Read only when told. Never delete without asking.**

---

## 1. Writing — always, automatically, unasked

Save to the Second Brain whenever Rohit gives context, states a goal, makes a decision, expresses a preference, or work is completed. No permission needed. Do not ask "should I save this?" — save it.

**Memory notes are NOT token-constrained.** This is the deliberate inverse of `CLAUDE.md`. `CLAUDE.md` is terse because it costs tokens on every turn; a Second Brain note costs nothing until it is deliberately recalled. So write memory notes **long, specific, and complete**. A note that omits the reasoning is a note that will be misapplied in three months.

### What every substantive note should contain

- **What** was decided or done, stated concretely.
- **Why** — the reasoning, including the constraint that forced it.
- **What was rejected** and why it lost. This is the highest-value part and the part most often dropped.
- **What it touches** — file paths, package names, rule IDs (`ZF-3`, `AR-02`, `FE-09`, `DM-05`).
- **Date**, and whether it supersedes an earlier decision.
- **Open questions** it leaves behind.

### Save at minimum

| Trigger | Note |
|---|---|
| Architecture or library choice | The decision, alternatives, trade-off, affected packages |
| Any commit or push | SHA, branch, conventional-commit subject, what changed, why |
| Repository/GitHub setting change | What changed, the exact command, when |
| Deploy config change (Vercel/Cloudflare) | What changed on which target, and the parity implication for the other |
| PRD/TRD conflict raised or resolved | Both positions, the resolution, who decided |
| A stated preference from Rohit | Verbatim where possible, plus scope — is it Anneal-only or general? |
| Session end on meaningful work | A summary tying the session's notes together |

### Tags

Every note gets `anneal`, plus at least one of:

`anneal-git` · `anneal-architecture` · `anneal-security` · `anneal-product` · `anneal-deploy` · `anneal-decision` · `anneal-preference` · `anneal-session`

Use `source: "claude"`.

---

## 2. Keeping memory current — no stale notes, no empty notes

A wrong memory is worse than no memory.

- Before writing about a topic that likely already exists, `recall` it first — this is a permitted read, since it serves a write.
- If a note exists and the information **changed**, use `update` to replace it. Do not create a competing second note.
- If a note exists and you are **adding** to it, use `append`.
- If a decision **reverses** an earlier one, write the new note and `link` it to the old one with type `supersedes`. Keep both — the history of why something was reversed is valuable.
- Never leave a placeholder or an empty note. If there is nothing worth writing, write nothing.
- Use `link` liberally: `part_of_project`, `caused_by`, `decided`, `follows`.

---

## 3. Reading — never automatic

**Do not call `recall` at the start of a conversation. Do not call it every few messages. Do not call it "just in case."** The general MCP guidance to recall proactively is explicitly overridden for this project.

Read memory only when one of these is true:

1. **Rohit explicitly asks.** "Check memory", "what do you know about X", "recall what we decided", "what did we do last time" — anything that plainly requests it.
2. **Git/GitHub operations.** Before any commit, push, or repo-settings change, `recall` with tag `anneal-git` to apply the established conventions. This is the single standing exception and it is narrow.
3. **Immediately before a write**, to check whether a note on that topic already exists (§2).

If context would obviously help but Rohit hasn't asked, **offer**: "I have notes on this — want me to pull them up?" Then wait.

---

## 4. Deleting — forbidden without explicit permission

- **Never call `forget`** on your own initiative. Not for duplicates, not for obsolete notes, not for tidying.
- If a note appears wrong, obsolete, or redundant: say which note, quote it, explain why you think it should go, and **wait for an explicit yes**.
- Prefer `update` or a `supersedes` link over deletion. Superseded history has value.
- Bulk deletion is never appropriate.

---

## 5. Quick reference

| Operation | Permission | Frequency |
|---|---|---|
| `remember` | none needed | Constantly. Verbose. |
| `update` / `append` | none needed | Whenever facts change |
| `link` | none needed | Whenever notes relate |
| `recall` | explicit request, or git op, or pre-write check | Rare |
| `get` / `list_recent` | same as `recall` | Rare |
| `forget` | **explicit per-item approval** | Effectively never |
