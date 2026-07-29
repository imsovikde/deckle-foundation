# `.claude/`

Agent configuration and deep reference for Anneal. **Committed on purpose** — the
rules an agent works under are part of the codebase, not personal setup.

| Path | Loaded | Purpose |
|---|---|---|
| `../CLAUDE.md` | **every turn** | Always-loaded brief. Keep it lean. |
| `../AGENTS.md` | every turn (other agents) | Byte-identical copy of `CLAUDE.md`. CI enforces. |
| `settings.json` | on session start | Tool permissions. `includeCoAuthoredBy: false` — no AI attribution in commits. |
| `docs/architecture.md` | on demand | Package boundaries, data flow, the React Native contract. |
| `docs/security-rules.md` | on demand | The TRD rules that bind day-to-day code. |
| `docs/product-rules.md` | on demand | Zero-friction rules, module logic, derived-data rules. |
| `docs/memory-protocol.md` | on demand | Exact Second Brain read/write/delete policy. |
| `docs/deploy.md` | on demand | Vercel + Cloudflare dual-target runbook. |
| `docs/conventions.md` | on demand | Commit, branch, PR, naming, and testing conventions. |
| `commands/*.md` | when invoked | Slash commands. |

`settings.local.json` and `state/` are gitignored — put personal overrides there.

**Rule of thumb:** if a fact is needed on *most* turns it belongs in `CLAUDE.md`;
otherwise it belongs here, referenced by path so it loads only when relevant.
