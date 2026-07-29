## What

<!-- One paragraph. What changes, and why now. -->

## Why

<!-- The reasoning. Cite the PRD/TRD rule IDs this serves: ZF-3, AR-02, FE-09, DM-05, ... -->

## Governing rules

<!-- Which PRD/TRD sections apply, and how this change honours them. If it strains one, say so. -->

## Checklist

- [ ] `pnpm verify` passes locally
- [ ] Commits are signed (`git commit -S`) and show **Verified**
- [ ] No AI co-author trailer or generated-by line in any commit message
- [ ] `CLAUDE.md` and `AGENTS.md` are still identical (CI enforces)
- [ ] No secret, `.env`, or `.dev.vars` in the diff
- [ ] No `NEXT_PUBLIC_*` variable carries a secret

## Deploy parity

- [ ] Builds on Vercel
- [ ] Builds and runs under `pnpm cf:preview` (real Workers runtime)
- [ ] `vercel.json` and `apps/web/public/_headers` still agree
- [ ] No `export const runtime = "edge"` added

## Mobile-first

- [ ] Verified at 320px; nothing hidden, disabled, or degraded
- [ ] No hover-only affordance
- [ ] Operable by touch, mouse, and keyboard

## Security-sensitive surfaces

Does this touch **authorization, sharing, export/import, username search, or the chart query endpoint**?

- [ ] No
- [ ] Yes — and I have described the threat implications above
