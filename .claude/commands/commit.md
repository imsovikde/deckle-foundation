---
description: Stage, verify, and create a signed commit with no AI attribution
---

Create a commit for the current changes.

Steps, in order:

1. `recall` the Second Brain with tag `anneal-git` — this is the standing
   exception to the no-automatic-read rule. Apply whatever conventions are
   recorded there.
2. `git status --short` and `git diff` to see exactly what is changing. Read
   the actual diff; do not commit blind.
3. `pnpm verify`. If it fails, fix it first. Never commit a failing tree.
4. Confirm nothing secret is staged — no `.env`, no `.dev.vars`, no token, no key.
5. Stage precisely what belongs in this commit. Split unrelated changes into
   separate commits rather than one mixed one.
6. Commit signed:

   `git commit -S -m "type(scope): subject" -m "<body citing PRD/TRD rule IDs>"`

   **Never** add a `Co-Authored-By: Claude` trailer. **Never** add a
   "Generated with Claude Code" line. No AI attribution anywhere in the message.
7. `git log --show-signature -1` to confirm the signature took.
8. `remember` the commit in the Second Brain, tagged `anneal` + `anneal-git`:
   SHA, branch, subject, what changed, and **why** — in full detail. Memory
   notes are not token-constrained.

Do not push unless asked.
