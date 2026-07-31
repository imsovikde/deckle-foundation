# Anneal — Security Implementation & Frictionless-Security UX

> **What this document is.** `TRD_Anneal.md` specifies *what* must be true. `SECURITY.md` at the
> repository root is the public vulnerability-disclosure policy and the threat-model summary.
> **This document is the third piece: how the controls are built, and how strict security is
> made frictionless rather than obstructive.**
>
> **`TRD_Anneal.md` governs.** Where this file and the TRD differ, the TRD is correct and this
> file must be corrected. Nothing here relaxes a TRD control.
>
> *(Filed as `docs/internal-security.md`, not `docs/security.md`, because GitHub's community-health
> file detection scans `docs/` as well as the repository root for a file named `security.md` —
> case-insensitively — so a `docs/security.md` risked being picked up as, or confused with, the
> public policy at the root. This file is an internal engineering reference, not a policy page.)*

> **Companion documents.** Visual and interaction specifications live in the design document
> set — `design.md`, `design-tokens.md`, `motion.md`, `UI-UX.md`, `data-visualization.md`,
> `platform-parity.md`. This file is their security counterpart.

---

## Table of contents

1. [The governing tension](#1-the-governing-tension)
2. [Nothing is reachable without a session](#2-nothing-is-reachable-without-a-session)
3. [Authentication UX](#3-authentication-ux)
4. [Step-up authentication](#4-step-up-authentication)
5. [The frontend security build-out](#5-the-frontend-security-build-out)
6. [Client storage](#6-client-storage)
7. [Sharing and partner security](#7-sharing-and-partner-security)
8. [Free text is SENSITIVE by default](#8-free-text-is-sensitive-by-default)
9. [Import / export](#9-import--export)
10. [Android & mobile security](#10-android--mobile-security)
11. [What the interface must never reveal](#11-what-the-interface-must-never-reveal)
12. [Day-one checklist](#12-day-one-checklist)

---

## 1. The governing tension

Anneal has two principles that pull against each other, and both are binding:

| | |
|---|---|
| **`ZF-1`–`ZF-7`** (PRD §1.3) | Zero friction outranks feature richness, analytical depth, and visual sophistication |
| **TRD §3.3** | Deny by default, fail closed, no client-side authorization, assume the attacker is an authenticated user |

**The resolution is not a compromise.** It is this:

> **Security friction is paid once, at the boundary. Inside the boundary, nothing is confirmed,
> nothing is re-authenticated, and nothing is blocked.**

Concretely:

- Signing in is the *only* routine authentication event. It happens once, and the session is
  long-lived (TRD §7.8).
- Once inside, **logging a habit, completing a task, and rating a review are one tap with no
  confirmation** (`ZF-1`, `ZF-5`). No security control sits on that path.
- Step-up authentication (§4) applies to **four operations only**, all rare, all genuinely
  dangerous.
- Every other control — route policy, ownership predicates, field masks, rate limits, CSP — is
  **server-side and invisible.** The user never experiences it unless they are doing something
  they should not be.

**The anti-pattern this document exists to prevent:** re-confirming, re-authenticating, or
warning the user as a *substitute* for enforcing a rule on the server. That is friction **and**
insecurity in one move. A confirmation dialog protects nothing.

---

## 2. Nothing is reachable without a session

Stated plainly: **no URL is usable, and no data is visible, unless the user is signed in.**
This is TRD §9 (`RT-01`–`RT-15`). The implementation obligations:

### 2.1 The route manifest

Every route — **pages and API routes alike** — declares exactly one access policy adjacent to
its handler (`RT-02`):

```
PUBLIC · AUTH_REQUIRED · AUTH_REQUIRED + VERIFIED_EMAIL ·
AUTH_REQUIRED + STEP_UP · INTERNAL_ONLY
```

**A route without a declaration fails the build.** A CI job enumerates routes from the
framework's own route table, joins them against the manifest, and fails on any route present in
one and absent from the other (TRD §9.2). Unknown route → 404, no stack trace, no framework
banner (`RT-01`).

`PUBLIC` in v1 is a closed list: the marketing surface, sign-in, sign-up, password reset, email
verification, and the health endpoint. **Nothing that reads or writes user data is ever
`PUBLIC`.**

### 2.2 Two independent checks

Authentication is enforced **in middleware and re-checked in the handler** (`RT-03`).
Middleware alone is insufficient — it is bypassed by routing edge cases, rewrites, and
framework CVEs. This is not redundancy; it is the control.

### 2.3 The server-rendering trap

`RT-05` is the rule most easily broken by accident:

> **Server-side rendering must resolve the session before fetching any user data. A
> client-side redirect after render is prohibited — the payload has already been sent by then.**

A page that renders, fetches, and *then* redirects has already shipped the data in the initial
HTML. In `apps/web`, session resolution happens before any data call in every server component
on an `AUTH_REQUIRED` route, and the redirect is issued from the server.

**Test for it:** request an authenticated page with no cookie and read the raw body. It must
contain no user data — not in HTML, not in a flight payload, not in a script tag.

### 2.4 Identifiers never appear in URLs

`FE-15` and `RT-14`: no identifiers, no content, no sequential slugs (`/habit/1`) in any
user-facing URL. Anneal uses UUID v7 internally, but **unguessability is never treated as
access control** (`CLAUDE.md` rule 9) — the ownership predicate protects the object, and the URL
simply does not carry it.

Design consequence: deep navigation state (which habit is open, which filter is active) lives
in application state and restores from it (`IA-05`), never from a query string carrying an id.

### 2.5 Caching

`RT-11`: authenticated responses set `Cache-Control: private, no-store` and are **never** cached
at the CDN. A single mis-cached authenticated response leaks one user's data to every
subsequent requester — a P1 configuration class. A cache-header assertion test fails the build
on any `public` or `s-maxage` on an authenticated route.

This extends to the **service worker** (`UI-UX.md` §11.4): precache the app shell only, never an
authenticated API response, and purge everything on logout.

### 2.6 Previews and non-production

`RT-12`: preview and staging deployments are protected by platform-level authentication and
never connect to production data. Every pull-request preview is live compute; without this it
inherits production environment variables and becomes a publicly reachable copy of the app.

---

## 3. Authentication UX

The one place the user experiences security. It must be fast, and it must be honest.

### 3.1 Sign-in

- Email + password. One screen, two fields, no multi-step wizard.
- **No native browser dialogs** (`F-11`) — errors render inline, at the field.
- **Uniform failure message.** "Email or password is incorrect" for both a wrong password and a
  non-existent account. Never reveal which (same reasoning as `FE-17`).
- Throttling (TRD §7.7) is **progressive and silent** until it triggers, then states plainly how
  long to wait. Never a CAPTCHA on a first failure.
- **Password managers must work**: correct `autocomplete` (`username`, `current-password`), a
  real `<form>`, real `<label>`s, and **no paste blocking**. Blocking paste is security theatre
  that measurably degrades password quality.

### 3.2 Sign-up

- Email, password, username. Username rules (PRD §10.1) validate **inline and live**, never only
  on submit.
- Password policy (TRD §7.2) shows its requirements **before** the user types, not as errors
  after.
- Email verification is a **friction boundary** (TRD §7.3), not a wall: the account is usable
  immediately for the user's own data. Verification gates only what it must — partner discovery,
  sharing, and export.

### 3.3 Session

- **`httpOnly` cookies only** (`FE-09`). Never `localStorage`, never `sessionStorage`, never a
  JS-reachable variable. This is what reduces XSS from token theft to session riding.
- `SameSite` **plus** a double-submit CSRF token **plus** `Origin`/`Sec-Fetch-Site` validation
  (`FE-08`).
- **Long-lived by default.** A tracker the user is logged out of is a tracker they stop using —
  and an abandoned tracker is worth nothing however secure it is.
- Device and session list in Settings (TRD §7.8), with one-tap revoke per device.
- **Logout invalidates server-side** (`FE-16`), then clears cookies, IndexedDB, in-memory
  caches, and service-worker caches. Client-only logout is prohibited.

### 3.4 MFA

TRD §7.5 requires MFA *readiness*. When enabled it is opt-in, TOTP-based, with recovery codes
shown once and downloadable. It is never forced, and enabling it never blocks the logging path.

---

## 4. Step-up authentication

TRD §7.6 is the **single authoritative rule**. Step-up applies to exactly four operations:

| Operation | Why |
|---|---|
| **Export** | Produces a complete copy of every SENSITIVE record the account holds |
| **Import in `REPLACE` mode** | Destroys existing data irrecoverably |
| **Account deletion** | Irreversible |
| **Security-setting changes** (password, email, MFA, session revocation) | Compromise of these is compromise of everything |

**Nothing else.** Not logging, not editing, not sharing, not revoking a grant, not purging a
single Trash item. Adding a fifth operation requires a TRD amendment.

**UX:** an in-app sheet (never a native dialog, `F-11`), password re-entry, one field, reason
stated in one sentence:

> Confirm your password to export. This file contains everything in your account.

Step-up opens a short-lived elevated window, so a user doing two of these in a row is not asked
twice.

---

## 5. The frontend security build-out

`TRD §18` (`FE-01`–`FE-18`) is condensed in `.claude/docs/security-rules.md`. This section is
the **implementation status and the work remaining.**

### 5.1 Already live in the repository

- Security headers in `vercel.json` and `apps/web/public/_headers` — **these two must stay
  identical.** Change one, change the other.
- Lint bans in `apps/web/eslint.config.mjs`.
- Standalone structural guards in `scripts/`, run by `pnpm verify`, deliberately outside the
  lint config so they still hold if a lint rule is edited.

### 5.2 Required before any authenticated route ships

| Item | Note |
|---|---|
| **Nonce-based CSP + Trusted Types** via `apps/web/middleware.ts` | A static header cannot carry a per-request nonce, so this **cannot** live in `vercel.json` or `_headers`. `default-src 'none'`, `frame-ancestors 'none'`, `base-uri 'none'`, `object-src 'none'`, `require-trusted-types-for 'script'`. No wildcards, no `unsafe-inline`, no `unsafe-eval` |
| **CSRF issuance and validation** | Double-submit, plus `Origin`/`Sec-Fetch-Site` |
| **The `apps/web` → `apps/api` session-proxy layer** | `apps/web` is a BFF and holds no database credential |
| **Server-side session invalidation on logout** | `FE-16` |
| **Per-user encrypted IndexedDB scoping** | `FE-10` |
| **Rate limiting, route policy manifest, authorization choke point** | In `apps/api` |
| **CI secret-scan of build output** | `FE-12` |
| **Source maps excluded from production** | `FE-13` |

### 5.3 Three design-driven CSP notes

The design system is CSP-compatible, but three details need naming so they are not discovered
late:

1. **The theme bootstrap script.** Preventing a flash of the wrong theme requires a blocking
   script before first paint. `dangerouslySetInnerHTML` is banned (`FE-03`), so it is served as
   **`/theme.js` carrying the request nonce**, not inlined. It reads a theme preference from
   `localStorage` — **a preference only**, never a token, never user content.
2. **The paper-grain texture** uses a `data:` URI inside a CSS `background-image`. The CSP must
   allow **`img-src 'self' data:`**. This is not `unsafe-inline` and does not weaken the script
   policy.
3. **The shadcn `chart` component ships `dangerouslySetInnerHTML`** in its `ChartStyle` helper —
   verified against the live registry, not assumed — and **must be modified on install.** See
   `data-visualization.md` §3.1 for the required change. Installing it unmodified fails
   `pnpm verify`.

### 5.4 User content renders as plain text only

`FE-04`: no Markdown-with-raw-HTML, no rich text, no SVG built from user input. User-controlled
URLs allowlisted to `https:`.

This binds the design: habit names, notes, skip reasons, and answers are **text nodes**. The
entity icon system renders a **known slug from a fixed set**, or an emoji as a text node — it
never renders a user-supplied SVG path.

---

## 6. Client storage

| Rule | Implementation |
|---|---|
| `FE-09` | Session tokens in `httpOnly` cookies **only** |
| `FE-10` | IndexedDB scoped per user, encrypted at the application layer, destroyed on logout **and on user switch** |
| `FE-11` | **Partner-shared data is never persisted offline**, on any platform. It is instantly revocable; a local copy defeats that |
| `FE-12` | No secrets in the client bundle. Every `NEXT_PUBLIC_*` value is public by definition |

**`FE-11` is the one that will be broken by accident**, because offline-first (`D-18`) makes
caching the default reflex. Both the service worker and the mobile cache layer carry an
**explicit denylist** for every partner and shared-data route; those requests are always
network-only. When offline, a partner view shows `partner data isn't available offline` rather
than stale content.

---

## 7. Sharing and partner security

The highest-risk subsystem, because it deliberately shows one user's SENSITIVE data to another.

| Rule | Implementation |
|---|---|
| Nothing by default | Accepting a partnership grants **zero** data until an explicit grant (TRD §15) |
| Granularity | Per-entity, per-tier, per-date-range |
| `P-30` | The field mask applies **per row**, not per response, where tiers differ within one view |
| Revocation | Immediate, propagating through caches and background jobs. This is *why* partner data may not be cached anywhere |
| `P-25`–`P-28` | The partner interface must never reveal that non-shared data exists — no greyed-out metrics, no gaps in enumerations, no "N items hidden" counts, no boundary hints on a clamped range |
| `P-29` | Strictly read-only. Log controls are **absent**, not disabled. No "log it for them" feature at any tier |
| `P-32` | **No export, no chart image, no CSV on another user's data.** Viewing is in-app only — export would convert a revocable grant into a permanent copy |
| `P-33` | The consent flow states honestly that a partner can still screenshot or transcribe. Overstating revocation miscalibrates consent |
| `P-36` | Each user sees an access log of their own sharing: which partner viewed, when, how much — **counts, never content** |

**Username search** (TRD §14) is the only cross-user searchable surface. The only indexed fields
are `user.usernameSkeleton` (confusable-folded, unique) and `user.usernameNormalised` (prefix
search). **Habit, task, and subject names are never indexed across users. Free text is never
indexed at all.**

---

## 8. Free text is SENSITIVE by default

TRD §10: notes, prompts, answers, and skip reasons are `SENSITIVE` **by default**. Users will
store health-adjacent content there even though the product never asks for it.

Consequences that bind everyday code:

- **Never logged** — not in application logs, error reports, analytics, or a crash trace
  (TRD §23.1).
- **Never indexed** across users; never sent to an external search service.
- **Never mined**, never used for recommendations, never sent to a model.
- **Never in a URL** (`FE-15`).
- **No third-party scripts on authenticated routes** (`FE-06`, `FE-07`) — no tag managers, no
  session replay, no chat widgets. *A session-replay script on an authenticated page is, by
  design, a complete SENSITIVE-data exfiltration channel.*

The last one is a product decision as much as a security one, and it should be defended when
someone asks for analytics. The answer is server-side, aggregate, and privacy-preserving
(TRD §23.4) — never a client script that can read the DOM.

---

## 9. Import / export

Export is the highest-value artefact in the system and **must never sit behind a paywall**
(`NG7`, `G6`). Both directions carry risk.

**Export** — step-up authenticated (§4), rate-limited, generated by `apps/worker` under its own
credentials, delivered over a short-lived single-use link, and never containing another user's
data (`P-32`).

**Import** — parser hardening, payload size limits, prototype-pollution defence, **ownership
rewriting on every record** (a malicious file must not be able to claim another user's ids), and
a **dry-run mode** reporting what would change before anything is written. `REPLACE` mode is
Tier 2: typed confirmation **plus** step-up.

`F-20`: an entire import is undoable as a **single batch**, not record by record.

---

## 10. Android & mobile security

The Android client ships alongside the web app (`platform-parity.md`). Its security model is
**not** a copy of the web's, and the differences must be added to the TRD before the first
authenticated mobile screen ships.

| Concern | Web | Android |
|---|---|---|
| Session | `httpOnly` cookie (`FE-09`) | **Bearer token in the OS keystore** (`expo-secure-store` / Android Keystore), with rotation and server-side revocation. TRD §7.8 needs a mobile device class |
| Local storage | IndexedDB, app-layer encrypted (`FE-10`) | SQLite + SQLCipher, or MMKV with a keystore-held key. Destroyed on logout and user switch |
| Partner data | Never cached (`FE-11`) | **Same rule, explicit denylist in the cache layer.** Harder here, because offline caching is the platform default |
| CSP / Trusted Types | `FE-01`, `FE-02` | Not applicable. Equivalent: **no remote code loading**, plus host/certificate pinning to the API |
| Native dialogs | `window.alert/confirm/prompt` banned (`F-11`) | **`Alert.alert()` and OS action sheets are equally banned** — they cannot state a concrete consequence (`F-14`) or control focus order (`F-15`). Add to the CI ban list when `apps/mobile` lands |
| Deep links | `RT-15` | A deep link is a URL and is subject to all of §2. **No state change from a deep link** without an authenticated, confirmed in-app action |
| Screenshots | n/a | Consider `FLAG_SECURE` on partner views and export screens. Note `P-33` — this reduces, never eliminates, the screenshot risk |

---

## 11. What the interface must never reveal

| Rule | Requirement |
|---|---|
| `FE-17` | **401, 403, and 404 render uniformly.** The interface must not reveal whether an object exists |
| `RT-01` | Unknown route → 404, no stack trace, no framework banner |
| TRD §14.4 | Username search never reveals email addresses, entity names, activity, or whether an account exists but is unlisted |
| `P-28` | Partner views never reveal hidden-item counts or gaps |
| TRD §23.1 | Errors surfaced to the user never contain identifiers, query fragments, or stack traces |
| §3.1 | Sign-in failure is uniform regardless of cause |

**One shared "not available" screen** handles 401, 403, and 404. It offers a way back to Today
and says nothing else. Building three separate screens is how this rule gets broken.

---

## 12. Day-one checklist

Security is not a phase. These are true before the first authenticated route ships.

**Routing and access**
- [ ] Route manifest exists; every route declares a policy (`RT-02`); build fails without one
- [ ] CI job diffs the framework route table against the manifest (TRD §9.2)
- [ ] Auth enforced in middleware **and** re-checked in every handler (`RT-03`)
- [ ] Session resolved before any data fetch on every SSR route (`RT-05`) — verified by requesting an authenticated page with no cookie and reading the raw body
- [ ] No identifiers or content in any URL (`FE-15`, `RT-14`)
- [ ] `Cache-Control: private, no-store` on every authenticated response; build fails otherwise (`RT-11`)
- [ ] Nightly fuzz harness hits every route unauthenticated and asserts 401/404 with an empty body
- [ ] Preview/staging platform-authenticated, never connected to production data (`RT-12`)
- [ ] No state change via `GET` (`RT-08`)
- [ ] Mutations never accept a target user (`RT-07`)

**Frontend**
- [ ] Nonce-based CSP + Trusted Types in `apps/web/middleware.ts` (`FE-01`, `FE-02`)
- [ ] `img-src 'self' data:` allowed for the grain texture; nothing else widened
- [ ] Theme bootstrap served as a nonce'd external script, never inlined
- [ ] `dangerouslySetInnerHTML` banned in lint and CI, **including in any installed shadcn component**
- [ ] `window.alert/confirm/prompt` banned in lint and CI (`F-11`)
- [ ] CSRF issuance + validation live (`FE-08`)
- [ ] Session in `httpOnly` cookies only (`FE-09`)
- [ ] No third-party scripts on authenticated routes (`FE-06`, `FE-07`)
- [ ] Source maps excluded from production (`FE-13`)
- [ ] CI secret-scan of build output (`FE-12`)
- [ ] Security headers identical in `vercel.json` and `apps/web/public/_headers`

**Data**
- [ ] Every user-owned query carries `ownerId` in its predicate
- [ ] Composite foreign keys `(ownerId, parentId)` → `(ownerId, id)`
- [ ] IndexedDB per-user, encrypted, destroyed on logout and user switch (`FE-10`)
- [ ] Partner data never persisted — service-worker denylist in place (`FE-11`)
- [ ] Free text never logged, never indexed, never in a URL

**Sharing**
- [ ] Accepting a partnership grants zero data
- [ ] Field mask applied per row (`P-30`)
- [ ] Revocation propagates through caches and background jobs
- [ ] Partner views expose no hidden-item counts or boundary hints (`P-25`–`P-28`)
- [ ] Export control absent on partner views (`P-32`)

**Uniformity**
- [ ] 401 / 403 / 404 render from one shared screen (`FE-17`)
- [ ] Sign-in failure message uniform
- [ ] `pnpm verify` green

---

## 13. Where to read further

| Topic | Source |
|---|---|
| Disclosure policy, threat model summary | `SECURITY.md` (repository root) |
| Identity and authentication | `TRD_Anneal.md` §7 |
| Authorization and the choke point | `TRD_Anneal.md` §8 |
| Route and URL access control | `TRD_Anneal.md` §9 |
| Data classification | `TRD_Anneal.md` §10 |
| Chart / query endpoint security | `TRD_Anneal.md` §13 |
| Username search | `TRD_Anneal.md` §14 |
| Sharing | `TRD_Anneal.md` §15 |
| Import / export | `TRD_Anneal.md` §17 |
| Frontend controls | `TRD_Anneal.md` §18 |
| Logging and audit | `TRD_Anneal.md` §23 |
| Condensed working summary | `.claude/docs/security-rules.md` |

Each TRD section contains resolved conflicts and specific thresholds this document omits.
**Read the section before writing auth-adjacent code.**
