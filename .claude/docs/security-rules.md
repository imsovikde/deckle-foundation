# Security rules that bind day-to-day code

Condensed from `TRD_Anneal.md`. The TRD governs; when this file and the TRD differ, the TRD wins and this file must be corrected.

## Six rules that are never traded away (TRD §3.3)

1. **No client-side authorization.** The frontend may hide things for usability; it may never be the mechanism preventing access.
2. **No raw database access from route handlers.** All data access flows through repositories requiring an `ActorContext`.
3. **No user-supplied identifier is trusted.** Ownership derives from the session, never from the request body or URL.
4. **No unbounded queries.** Every list endpoint is paginated with a hard maximum; every query has a statement timeout.
5. **Deny by default.** Routes, permissions, fields, CORS origins, CSP sources, egress destinations, and database grants all start closed.
6. **Fail closed.** If authorization, the session store, or the policy engine is unavailable, the request fails. Never a default-allow path.

Assume the attacker is an **authenticated user of the system**. Every control must hold against a logged-in adversary with a valid session.

## Frontend (TRD §18)

The frontend is **not a security boundary**. Its job is to avoid creating vulnerabilities and to avoid leaking what the backend correctly protected.

| Rule | Requirement |
|---|---|
| FE-01 | Nonce-based CSP. No wildcards, no `unsafe-inline`, no `unsafe-eval`. `default-src 'none'`, `frame-ancestors 'none'`, `base-uri 'none'`, `object-src 'none'`. |
| FE-02 | Trusted Types: `require-trusted-types-for 'script'`. |
| FE-03 | `dangerouslySetInnerHTML` banned by lint with **no exceptions**. |
| FE-04 | User content renders as **plain text only**. No Markdown-with-raw-HTML, no rich text, no SVG of user input. User-controlled URLs allowlisted to `https:`. |
| FE-05 | HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, COOP/CORP `same-origin`, restrictive `Permissions-Policy`. |
| FE-06/07 | No third-party scripts on authenticated routes. No tag managers, no session replay, no chat widgets. A session-replay script on an authenticated page is a complete SENSITIVE-data exfiltration channel by design. |
| FE-08 | CSRF: SameSite cookies **plus** a double-submit/synchroniser token **plus** `Origin`/`Sec-Fetch-Site` validation. |
| FE-09 | Session tokens in **httpOnly cookies only**. Never `localStorage`, never `sessionStorage`, never a JS-accessible variable. This is what reduces XSS from token theft to session riding. |
| FE-10 | IndexedDB scoped per user, encrypted at the application layer, destroyed on logout and on user switch. |
| FE-11 | **Partner-shared data is never persisted offline.** It is instantly revocable; a local copy defeats that. |
| FE-12 | No secrets in the client bundle. Every `NEXT_PUBLIC_*` value is public by definition. CI greps build output for high-entropy strings. |
| FE-13 | Source maps never published to production. |
| FE-15 | Identifiers and content must not appear in URLs. |
| FE-16 | Logout invalidates the session **server-side**, clears cookies, IndexedDB, and in-memory caches. Client-only logout is prohibited. |
| FE-17 | 401, 403, and 404 render **uniformly**. The interface must not reveal whether an object exists. |
| FE-18 | No native browser dialogs. Product requirement *and* security control — they are usable in interface-redress attacks and cannot be contextualised. |

**Live in this repo already:** headers in `vercel.json` and `apps/web/public/_headers`; lint bans in `apps/web/eslint.config.mjs`; standalone guards in `scripts/`.

**Not yet built — required before any authenticated route ships:**

- Nonce-based CSP + Trusted Types via `apps/web/middleware.ts`. A static header cannot carry a per-request nonce, so this cannot live in `vercel.json` or `_headers`.
- CSRF token issuance and validation.
- The `apps/web` → `apps/api` session-proxy layer.
- CI secret-scan of build output.

## Data classification (TRD §10)

Free text — notes, prompts, answers, skip reasons — is `SENSITIVE` **by default**. It is never mined, never indexed, and never logged. Users will store health-adjacent content there even though the product does not ask for it.

## Never log (TRD §23.1)

Passwords, tokens, session identifiers, cookies, full request bodies of authenticated mutations, free-text user content, email addresses in application logs, or anything that would reconstruct a user's private data from log storage alone.

## Indexing (TRD §11.2)

The **only** cross-user searchable field is `user.usernameSkeleton` (confusable-folded, unique) and `user.usernameNormalised` (prefix search). Habit, task, and subject names are never indexed across users. Free text is never indexed at all. If in-app search is added later it must be per-user-scoped Postgres FTS with the ownership predicate in the same query — never a shared external index.

## Sharing (TRD §15)

Nothing is shared by default. Accepting a partnership grants **zero** data until an explicit grant. Grants are per-entity, per-tier, per-date-range. Revocation is immediate and must propagate through caches and background jobs. Because revocation must be instant, partner data may not be cached offline on any platform.

## Import / export (TRD §17)

Export is the highest-value artifact in the system and must never sit behind a paywall (PRD NG7). Both export and import are subject to risk-based step-up authentication (TRD §7.6). Import requires parser hardening, payload limits, prototype-pollution defence, ownership rewriting on every record, and a dry-run mode.

## Before you write auth-adjacent code

Read the actual TRD section. §7 identity, §8 authorization, §9 route access control, §13 the chart/query endpoint, §14 username search, §15 sharing, §17 import/export. Each contains resolved conflicts and specific thresholds this summary omits.
