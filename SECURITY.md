# Security Policy

`TRD_Anneal.md` is the authoritative security document. Where it and any other document disagree on a security-relevant point, **the TRD governs**.

This file is the public disclosure policy and threat-model summary. For **how the controls are built and how strict security is kept frictionless** — route manifests, authentication UX, step-up rules, CSP build-out, partner-sharing enforcement, Android security, and the day-one checklist — see [`docs/internal-security.md`](docs/internal-security.md).

## Reporting a vulnerability

**Do not open a public issue.**

Report privately through [GitHub Security Advisories](../../security/advisories/new), or email the repository owner.

Please include: what the vulnerability is, how to reproduce it, which trust boundary it crosses, and what an attacker gains. If it lets one user read or modify another user's data, say so in the first sentence — that is the highest-severity class in this system.

Expect an acknowledgement within 72 hours. Please do not disclose publicly until a fix has shipped.

## Threat model in one paragraph

Anneal stores habit, task, and study data. Users will put health-adjacent content into free-text notes whether or not the product asks for it, so **all free text is classified `SENSITIVE` by default** and is never mined, indexed, or logged. The design assumes attackers bypass the frontend entirely, enumerate identifiers, create accounts in bulk, abuse the partnership system, and — critically — that **some attackers are authenticated users of the system**. Every control must hold against a logged-in adversary holding a valid session.

## The six rules that are never traded away (TRD §3.3)

1. **No client-side authorization.** The frontend may hide things for usability; it may never be the mechanism that prevents access.
2. **No raw database access from route handlers.** All data access flows through repositories requiring an `ActorContext`.
3. **No user-supplied identifier is trusted.** Ownership derives from the session, never from the request.
4. **No unbounded queries.** Every list endpoint is paginated with a hard maximum; every query has a statement timeout.
5. **Deny by default.** Routes, permissions, fields, CORS origins, CSP sources, egress destinations, and database grants all start closed.
6. **Fail closed.** If authorization, the session store, or the policy engine is unavailable, the request fails. Never a default-allow path.

## Architectural controls

- **The web tier holds no database credential.** `apps/web` is a Backend-for-Frontend. Only `apps/api` — a separate long-running service on a private network — holds data-plane credentials. This is deliberate: collapsing the two would make a frontend supply-chain compromise a direct database compromise, and would let pull-request previews inherit production environment variables (TRD §4.3).
- **Cross-tenant references are structurally impossible.** Composite foreign keys on `(ownerId, parentId)` → `(ownerId, id)` enforce it at the database level, not in application code (TRD DM-05).
- **Ten ordered request layers**, none skippable, none permitted to assume a previous layer ran. Authentication is verified in middleware *and* again in the handler (TRD §4.2).
- **The event log is append-only** at the application layer. Corrections supersede; hard deletion belongs solely to the purge worker under a separate role (TRD DM-10).
- **The audit log** lives in a separate schema with an insert-only grant. No application role can rewrite it.
- **Nothing is shared by default.** Accepting a partnership grants zero data until an explicit, scoped grant. Revocation is immediate, and partner data is therefore never persisted offline on any platform.

## Frontend controls

Session tokens live in **httpOnly cookies only** — never `localStorage`, never `sessionStorage`, never a JavaScript-reachable variable. `dangerouslySetInnerHTML` and native browser dialogs are banned with no exceptions. User content renders as plain text only. No third-party scripts on authenticated routes — a session-replay script on an authenticated page is, by design, a complete SENSITIVE-data exfiltration channel. Source maps are never published to production. 401, 403, and 404 render uniformly so the interface never reveals whether an object exists.

## Automated enforcement

| Control | Enforced by |
|---|---|
| `CLAUDE.md` / `AGENTS.md` parity | `scripts/check-agents-sync.mjs` |
| `packages/domain` platform purity and determinism | `scripts/check-domain-boundary.mjs` |
| No native browser dialogs | `scripts/check-no-native-dialogs.mjs` + ESLint |
| No `dangerouslySetInnerHTML` | CI grep + ESLint |
| No secrets in the client bundle | CI bundle scan (TRD FE-12) |
| Static analysis | CodeQL, `security-extended` queries |
| Vulnerable dependencies | Dependency review (fails on `high`) + Dependabot |

These live in `/scripts` deliberately, so they still hold if a lint config is edited.

## Known gaps in the current scaffold

Required before any authenticated route ships:

- Nonce-based CSP and Trusted Types via `apps/web/middleware.ts`. A per-request nonce cannot come from a static header, so this cannot live in `vercel.json` or `_headers`.
- CSRF token issuance and validation (TRD FE-08).
- Server-side session invalidation on logout (TRD FE-16).
- Per-user encrypted IndexedDB scoping (TRD FE-10).
- Rate limiting, route policy manifest, and the authorization choke point in `apps/api`.

## Secrets

Never commit `.env`, `.dev.vars`, tokens, or keys. Every `NEXT_PUBLIC_*` value is public by definition — no secret may ever carry that prefix. If a secret is committed, rotate it first, then rewrite history.
