---
description: Load the full project context before substantial work
---

Load context before starting substantial work on Anneal.

1. Read `CLAUDE.md` if it is not already in context.
2. Read whichever of these the task actually needs — not all of them:
   - `.claude/docs/architecture.md` — package boundaries, request pipeline, data invariants
   - `.claude/docs/security-rules.md` — the TRD rules that bind day-to-day code
   - `.claude/docs/product-rules.md` — zero-friction rules, module specs
   - `.claude/docs/deploy.md` — Vercel + Cloudflare dual-target
   - `.claude/docs/conventions.md` — commit, branch, naming, testing
3. Read the specific `PRD_Anneal.md` / `TRD_Anneal.md` sections the task touches.
   These are large files — use grep to find the section, then read that range.
   Do not read either document end to end.
4. **Do not call `recall` on the Second Brain** unless Rohit asked for it, or
   this is a git operation. See `.claude/docs/memory-protocol.md`.
5. State which rules constrain the task before proposing an approach.
