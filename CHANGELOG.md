# Changelog

All notable changes to Anneal are documented here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Repository scaffold: pnpm workspaces + Turborepo monorepo matching TRD §4.4
  (`packages/domain`, `packages/contracts`, `packages/policy`, `packages/sdk`,
  `apps/web`, `apps/api`, `apps/worker`).
- `apps/web` Next.js 16 shell deploying to **both** Vercel (`vercel.json`) and
  Cloudflare Workers (`apps/web/wrangler.jsonc` + `open-next.config.ts` via
  `@opennextjs/cloudflare`), with a `/api/health` target smoke test.
- Security headers held at parity across both targets (`vercel.json`,
  `apps/web/public/_headers`) per TRD FE-05.
- Agent instructions: `CLAUDE.md` and byte-identical `AGENTS.md`, plus
  `.claude/` with `settings.json`, five deep-reference docs, and four commands.
- Structural CI guards enforced outside the lint config:
  `check-agents-sync`, `check-domain-boundary` (PRD AR-02/AR-04),
  `check-no-native-dialogs` (PRD F-11 / TRD FE-18).
- CI: quality gate, dual-target builds, React Native target build for
  `packages/domain` (PRD AR-03), client-bundle secret scan (TRD FE-12),
  CodeQL, and dependency review.
- Community health files, issue and PR templates, CODEOWNERS, Dependabot.

### Notes

- No product features, UI, or business logic implemented. Scaffold only.

[Unreleased]: https://github.com/imsovikde/Anneal/commits/main
