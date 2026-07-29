# Technical Requirements Document (TRD) — Anneal

**Version:** 2.0 (Merged)
**Date:** 2026-07-24
**Classification:** Internal — Engineering & Security
**Status:** Draft — Awaiting Engineering Review
**Audience:** Backend, frontend, database, platform/DevOps, and security engineers

**Companion document:** Product Requirements Document (PRD). **Where this document and the PRD disagree on any security-relevant point, this document governs** and the PRD must be amended. Where the PRD states a product rule that this document must enforce, the enforcement mechanism is specified here.

**Governing principle of this document:** *Security is the first design constraint, not a review step.* Every subsystem is specified as `threat → attack path → requirement → control → validation → monitoring → recovery`.

> **Naming:** the product is named **Anneal**. Its architecture is referred to in this document as **"the System"** — the technical/security register used throughout — and the two terms refer to the same product.

> **Zero friction is a product requirement, not a security exemption.** The PRD's governing principle (zero friction, §1.3 there) constrains this document in one specific way: **security controls must not be paid for with user friction where a lower-friction control provides equal or better protection.** This is not a licence to weaken controls. It is a requirement to choose *structural* controls — deny-by-default routing, ownership predicates in queries, egress allowlists, fail-closed authorization — over *interruptive* ones — repeated password prompts, aggressive lockouts, CAPTCHAs on every action. Structural controls are stronger *and* invisible. Where the two genuinely conflict, §17.2 shows the reasoning applied and the decision made.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Scope](#2-scope)
3. [Assumptions and Constraints](#3-assumptions-and-constraints)
4. [System Architecture](#4-system-architecture)
5. [Trust Boundaries](#5-trust-boundaries)
6. [Threat Model](#6-threat-model)
7. [Identity and Authentication](#7-identity-and-authentication)
8. [Authorization Model](#8-authorization-model)
9. [URL, Route, and Endpoint-Level Access Control](#9-url-route-and-endpoint-level-access-control)
10. [Data Classification](#10-data-classification)
11. [Data Model Security Rules](#11-data-model-security-rules)
12. [API Security Requirements](#12-api-security-requirements)
13. [Query Builder and Visualization Endpoint Security](#13-query-builder-and-visualization-endpoint-security)
14. [Username Search and Discoverability Controls](#14-username-search-and-discoverability-controls)
15. [Friend / Accountability Sharing Security](#15-friend--accountability-sharing-security)
16. [Historical Data Protection](#16-historical-data-protection)
17. [Import / Export Security](#17-import--export-security)
18. [Frontend Security Requirements](#18-frontend-security-requirements)
19. [Backend Security Requirements](#19-backend-security-requirements)
20. [Database Security Requirements](#20-database-security-requirements)
21. [Caching, Queue, and Job Security](#21-caching-queue-and-job-security)
22. [File and Object Storage Security](#22-file-and-object-storage-security)
23. [Logging, Monitoring, and Audit Trails](#23-logging-monitoring-and-audit-trails)
24. [Abuse Prevention and Anti-Automation Controls](#24-abuse-prevention-and-anti-automation-controls)
25. [Secrets and Key Management](#25-secrets-and-key-management)
26. [Encryption Requirements](#26-encryption-requirements)
27. [Session and Token Management](#27-session-and-token-management)
28. [Rate Limiting and Traffic Protection](#28-rate-limiting-and-traffic-protection)
29. [Secure Error Handling](#29-secure-error-handling)
30. [Supply Chain and CI/CD Security](#30-supply-chain-and-cicd-security)
31. [Environment Separation](#31-environment-separation)
32. [Incident Response Requirements](#32-incident-response-requirements)
33. [Backup, Restore, and Disaster Recovery](#33-backup-restore-and-disaster-recovery)
34. [Compliance and Privacy Considerations](#34-compliance-and-privacy-considerations)
35. [Future Mobile / React Native Compatibility](#35-future-mobile--react-native-compatibility)
36. [Scalability and Operational Safety](#36-scalability-and-operational-safety)
37. [Technical Decisions Deferred to Later Phases](#37-technical-decisions-deferred-to-later-phases)
38. [Open Risks and Mitigations](#38-open-risks-and-mitigations)
39. [Engineering Checklist / Acceptance Criteria](#39-engineering-checklist--acceptance-criteria)

---

## 1. Overview

This document defines the security architecture, technical architecture, data protection rules, access control model, abuse prevention mechanisms, and operational safety requirements for a web-first productivity platform providing habit tracking, task management, study tracking with spaced repetition, interactive visualization over complete history, full import/export, and an accountability partner system with granular sharing.

It provides implementation-grade requirements that must be satisfied before any subsystem is production-ready.

### 1.1 Why this data is high-risk

Engineers must internalise the actual sensitivity profile before designing anything. This is not "a to-do app."

| Data | Why an attacker, an abuser, or a stalker wants it |
|---|---|
| Habit logs with timestamps | Reveals daily routine, sleep and wake times, gym attendance, and **when the user is not at home**. This is physical-safety-relevant, location-adjacent data. |
| Avoidance-habit logs and slips | May reveal addiction recovery, medication adherence, or mental-health treatment. |
| Free-text notes | Arbitrary intimate content. **The single most sensitive field in the System.** |
| Study data | Reveals institution, exam schedule, and academic struggle. |
| Relationship graph | Reveals real-world social connections; enables targeted social engineering. |
| Spaced-repetition (FSRS) memory state | Per-item **stability, difficulty, and retrievability**, plus the user's **fitted FSRS parameter set**. Richer than an SM-2 ease factor by design: the parameter set is a statistical fingerprint of how one specific person forgets, and the per-item state reveals exactly which material they are failing. Behavioural profiling; academic-integrity implications. |
| Full export artifacts | The entire history of one user in one file — **the highest-value object in the System.** |

**Consequence:** the data model is closer to a health-adjacent personal journal than to a task list. The phrase *"it's only habit data"* must never appear in a design review.

### 1.2 Security objectives

| # | Objective |
|---|---|
| **SO-1** | No user's records are readable by any other identity — human, service, or background job — without an active, explicit, server-verified grant. |
| **SO-2** | Authorization is enforced exclusively server-side, at a single choke point, for every read and write, **including aggregates, counts, and charts**. |
| **SO-3** | Object identifiers are never a security control. Guessing an ID must yield nothing. |
| **SO-4** | Compromise of any single component — frontend, cache, queue, analytics, a leaked log, one API key — must not yield bulk user data. |
| **SO-5** | Discovery surfaces expose the minimum viable field set and cannot be used for enumeration or scraping. |
| **SO-6** | Every privileged or bulk action is authenticated, authorized, audited, and alertable. |
| **SO-7** | Revocation of any grant is effective immediately at the authorization layer and within a bounded, documented window at every derivative layer. |
| **SO-8** | Historical data is durable and tamper-evident, yet fully and verifiably deletable on request. |
| **SO-9** | Security controls are structural rather than interruptive wherever an equally strong structural option exists (see the zero-friction note above). |

---

## 2. Scope

### 2.1 In scope

| Area | Coverage |
|---|---|
| Authentication & identity | Password authentication, MFA readiness, session management, email verification, risk-based step-up |
| Authorization | Object-level, field-level, relationship-based, and route-level access control |
| Data model security | Schema isolation, row-level access, soft/hard delete, audit trails, indexing rules |
| API security | Input validation, output filtering, pagination, anti-enumeration, idempotency |
| Visualization / query engine | Registry-based query compilation, injection prevention, resource exhaustion, inference prevention |
| Sharing system | Permission model, revocation propagation, cache and job invalidation |
| Import / export security | Parser hardening, schema validation, injection prevention, quota enforcement, ownership rewriting |
| Historical data protection | Retention, secure deletion, purge verification, backup access control |
| Infrastructure | Deployment, CI/CD, supply chain, secrets, environment separation |
| Abuse prevention | Bot detection, rate limiting, reputation scoring, anomaly detection |
| Future mobile compatibility | API contract and token design for React Native clients |

### 2.2 Out of scope

| Area | Reason |
|---|---|
| Visual design, colours, typography, component styling | Design Requirements Document |
| Product vision, personas, market positioning, feature prioritisation | PRD |
| Charting library selection | Implementation decision, not security architecture |
| Pricing and monetisation | Business decision; the PRD specifies none |
| Content moderation of user-generated notes | Deferred to a moderation policy document; notes are private by default and never indexed |
| Cloud sync engine design | Deferred (§37); only forward-compatibility constraints are specified |
| Formal certification programmes (SOC 2, ISO 27001) | Controls are chosen to be audit-compatible, but no certification is in scope |

---

## 3. Assumptions and Constraints

### 3.1 Technical constraints

| ID | Constraint | Detail |
|---|---|---|
| **C-1** | **Language** | TypeScript across frontend, backend, shared logic, and any future mobile client |
| **C-2** | **Backend runtime** | Node.js |
| **C-3** | **Frontend deployment** | Vercel |
| **C-4** | **Backend deployment** | A dedicated long-running Node.js service (see §4.2 for the rationale and the trade-off table). TLS terminates at the edge |
| **C-5** | **Database** | PostgreSQL 15+ recommended. The architecture requires a relational database with row-level security capability |
| **C-6** | **Shared business logic** | A platform-agnostic TypeScript package with zero browser, React, or Node-specific dependencies (PRD §16.1) |
| **C-7** | **Future mobile** | The API contract must support React Native clients with **no architectural change** |
| **C-8** | **Offline-first** | The client caches data locally; local storage security is in scope (§18.2) |
| **C-9** | **Mobile-first** | Mobile is the primary target. Security controls must not assume a desktop-only interaction model (e.g. no control that depends on hover, and no CAPTCHA flow unusable on a small touch screen) |
| **C-10** | **Tenancy** | Single-tenant-per-user; no organisations. "Tenant" below means "user account" |

### 3.2 Security assumptions

| Assumption | Implication |
|---|---|
| Attackers will bypass the frontend entirely | **All** authorization, validation, and business rules are enforced server-side |
| Attackers will enumerate identifiers | UUIDs are never the access control; server-side ownership checks are mandatory |
| Attackers will create accounts in bulk | Anti-automation, verification, and reputation scoring are required |
| Attackers will abuse the friend system | Rate limiting, request caps, and state-machine enforcement are required |
| **Some attackers are authenticated users of the System** | Every control must hold against a logged-in adversary with a valid session |
| Insider threat is possible | Least privilege, audit logging, and secret compartmentalisation are required |
| Dependencies will eventually be compromised | Supply-chain controls **and** runtime containment (egress allowlisting) are required |
| The team is small (1–5 engineers) with no 24/7 security operations | Controls are chosen to be **default-secure and low-maintenance** rather than requiring constant tuning |
| Initial scale ≤ 100k accounts, ≤ 10k DAU, ≤ 500M events within 24 months | Re-evaluate partitioning and replica strategy beyond this (§36) |
| Some users are in the EU/UK | GDPR / UK-GDPR obligations apply (§34) |
| No regulated health data is *intentionally* collected, but users will store health-adjacent content in free text | Free text is classified `SENSITIVE` by default and never mined, indexed, or logged |

### 3.3 Non-negotiable architectural rules

1. **No client-side authorization.** The frontend may hide things for usability; it may never be the mechanism that prevents access.
2. **No raw database access from route handlers.** All data access flows through repositories requiring an `ActorContext`.
3. **No user-supplied identifier is trusted.** Ownership derives from the session, never from the request.
4. **No unbounded queries.** Every list endpoint is paginated with a hard maximum; every query has a statement timeout.
5. **Deny by default.** Routes, permissions, fields, CORS origins, CSP sources, egress destinations, and database grants all start closed.
6. **Fail closed.** If the authorization layer, session store, or policy engine is unavailable, requests fail — they never proceed on a default-allow path.

---

## 4. System Architecture

### 4.1 High-level architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                             CLIENTS                                  │
│   ┌───────────────┐   ┌────────────────┐   ┌──────────────────┐      │
│   │  Web App      │   │  Future RN     │   │  Future PWA /    │      │
│   │  (Vercel)     │   │  Mobile App    │   │  Service Worker  │      │
│   └───────┬───────┘   └───────┬────────┘   └────────┬─────────┘      │
│           │ cookie session    │ bearer token        │                │
└───────────┼───────────────────┼─────────────────────┼────────────────┘
            │                   │                     │
┌───────────▼───────────────────▼─────────────────────▼────────────────┐
│                        EDGE / CDN / WAF                              │
│   TLS 1.3 termination │ DDoS mitigation │ bot scoring │ IP+ASN       │
│   reputation │ global L7 rate limits │ request size caps             │
└───────────┬──────────────────────────────────────────────────────────┘
            │
┌───────────▼──────────────────────────────────────────────────────────┐
│                    API SERVICE  (Node.js, long-running)              │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ 1 Rate limiter  2 CORS  3 Authentication  4 Request validation  │  │
│  │ 5 ROUTE POLICY CHECK (deny-by-default manifest, §9)            │  │
│  └────────────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ 6 AUTHORIZATION CHOKE POINT — authorize(actor, action, resource)│  │
│  │   returns { rowFilter, fieldMask } or denies. NOT bypassable.  │  │
│  └────────────────────────────────────────────────────────────────┘  │
│  ┌──────────┐┌──────────┐┌──────────┐┌──────────┐┌───────────────┐   │
│  │ Auth Svc ││ Habit Svc││ Task Svc ││ Study Svc││ Friend Svc    │   │
│  └──────────┘└──────────┘└──────────┘└──────────┘└───────────────┘   │
│  ┌──────────┐┌──────────┐┌──────────────────────────────────────┐    │
│  │ Query /  ││ Import / ││ SHARED BUSINESS LOGIC (platform-      │    │
│  │ Chart Svc││ Export   ││ agnostic: streaks, FSRS, recurrence,  │    │
│  │          ││          ││ policy evaluation, validation)        │    │
│  └──────────┘└──────────┘└──────────────────────────────────────┘    │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ 7 REPOSITORY LAYER — every query carries the ownership /        │  │
│  │   grant predicate produced by the authorization layer           │  │
│  └────────────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ 8 RESPONSE SERIALIZATION — explicit DTOs, field masks applied   │  │
│  └────────────────────────────────────────────────────────────────┘  │
└───────────┬──────────────────────────────────────────────────────────┘
            │  private network only — no public IPs below this line
   ┌────────┼─────────┬──────────────┬──────────────┬────────────────┐
   │        │         │              │              │                │
┌──▼─────┐┌─▼───────┐┌▼───────────┐┌─▼──────────┐┌──▼─────────────┐
│Postgres││ Redis   ││ Job queue  ││ Object     ││ Audit log      │
│primary ││ cache + ││ + workers  ││ storage    ││ store          │
│+replica││ limiter ││ (own creds)││ (private)  ││ (append-only)  │
└────────┘└─────────┘└────────────┘└────────────┘└────────────────┘
```

### 4.2 Layered security model

Every request passes through these checks **in order**:

1. **Edge / WAF** — IP and ASN reputation, DDoS mitigation, bot scoring, TLS termination
2. **Rate limiter** — per-IP and per-account token buckets from a shared store
3. **CORS validation** — strict origin allowlist
4. **Authentication** — session or token verification against the server-side session store
5. **Route policy check** — deny-by-default route manifest (§9)
6. **Request validation** — schema validation, payload size, content-type
7. **Authorization** — ownership, relationship, tier, field mask, action (§8)
8. **Business logic** — application validation and processing
9. **Data access** — repository layer with the authorization predicate embedded in the query
10. **Response serialization** — explicit DTOs; internal fields stripped before the response leaves

> **No layer may be skipped. No layer may assume a previous layer performed its check.** Authentication is verified in middleware *and* re-verified in the handler, because middleware can be bypassed by routing edge cases, rewrites, and framework vulnerabilities.

### 4.3 Deployment topology — resolved decision

> **Merged decision.** One source specified a hosting-agnostic backend that could live in Vercel serverless functions; the other required a separate long-running API service. **The separate service is adopted**, because collapsing the web tier and the data plane into one deployable makes a frontend supply-chain compromise a direct database compromise — which contradicts SO-4, the objective with the largest blast radius.

| Factor | All logic in Vercel route handlers | **Separate long-running API service (adopted)** |
|---|---|---|
| Trust boundary | Frontend and data plane collapse; a compromised frontend dependency reaches the database credential | Hard boundary. **The web tier holds no database credential** — only an API base URL and a per-request user token |
| Preview deployments | Every pull-request preview is live compute that may inherit production environment variables — a common, high-severity real-world leak | Previews talk to a staging API with staging data only; the production database is unreachable from the web tier by design |
| Rate limiting | Per-invocation and stateless; global counters are expensive and unreliable | Centralised counters, coherent global limits |
| Background jobs | Long-running purge and export jobs do not fit function timeouts | Native workers with their own scoped credentials |
| Connection pooling | Requires an external pooler; connection storms under spikes | Managed pool, predictable database load |
| Initial complexity | Lower | Higher — **accepted**, because blast-radius reduction is the priority |

**Rule:** the Vercel-hosted web tier is a **Backend-for-Frontend only**. It may hold session cookies and proxy to the API. It must never hold database credentials, object-storage write keys, email-provider keys, or any secret granting access beyond the requesting user's own data.

### 4.4 Repository layout

```
/packages
  /domain      Pure TypeScript business logic — streaks, occurrence-state derivation,
               recurrence expansion, FSRS scheduler + optimiser, metric construction,
               validation.
               ZERO I/O. No fetch, fs, db, React, DOM, or Node built-ins.
               Deterministic: time and randomness are injected, never ambient.
               Compiled and tested for the React Native target in CI from day one.
  /contracts   Zod schemas for every API request and response, plus inferred types.
               Single validation source of truth for BOTH sides. Generates OpenAPI.
  /policy      Authorization policy definitions and the evaluation engine.
               Shipped to clients for UX prediction ONLY; the server is authoritative.
  /sdk         Generated typed API client for web and future mobile.
/apps
  /web         Vercel-deployed frontend + BFF route handlers (no DB credentials)
  /api         Node API service (authoritative)
  /worker      Background jobs — own credentials, own deploy, narrower grants
  /mobile      (future) React Native — consumes /domain, /contracts, /policy, /sdk
```

**Security consequence:** `/domain` contains no secrets and makes no authorization decisions, so shipping it in a browser bundle or a mobile binary leaks nothing. `/policy` is shipped to clients for interface prediction only; authoritative evaluation runs in `/apps/api` against server-side state. **Engineers must never assume "the client already checked."**

### 4.5 Storage choices

| Concern | Choice | Security rationale |
|---|---|---|
| Primary store | PostgreSQL 15+ | Native row-level security, strong constraints, parameterised queries, partial indexes for tombstones, validated JSONB |
| Query layer | A compile-time-typed query builder with **mandatory parameterisation**. Raw SQL only in reviewed migration files | Eliminates string-concatenated SQL as a class of defect |
| Cache | Redis, keys namespaced by owner and grant version | Prevents cross-user cache bleed (§21.1) |
| Queue | Durable queue with minimised payloads | Job payloads carry identifiers, never user content |
| Object storage | S3-compatible, **all buckets private**, public access blocked at account level | Export artifacts are the highest-value objects and must never be publicly addressable |
| Audit log | Append-only store in a separate schema or database, insert-only grant | Insider and post-compromise forensics require logs the application cannot rewrite |
| Search | A PostgreSQL index on a **normalised username column only** | No general-purpose search cluster in v1 — avoids an entire class of index leak (§14.4) |

---

## 5. Trust Boundaries

```
   UNTRUSTED                    │        SEMI-TRUSTED             │       TRUSTED
                                │                                 │
   Browser JS / RN app          │  API service + workers          │  PostgreSQL (private)
   Local storage / IndexedDB    │  Redis cache                    │  Backup storage
   All user input               │  Job queue                      │  Secret manager
   Import files                 │  CDN / object storage           │  Audit log store
   Client-supplied timestamps   │  Logging pipeline               │
   Anything from /policy on the │  Analytics pipeline             │
   client                       │                                 │
```

| # | Boundary | Crossing | Required controls |
|---|---|---|---|
| **TB-1** | Internet → Edge | Any HTTP request | TLS 1.3, WAF rules, L3/L4 + L7 DDoS mitigation, bot scoring, IP/ASN reputation, global rate limits, request size caps |
| **TB-2** | Edge → Web tier | Page, asset, or BFF request | Deployment protection on all non-production environments; strict CSP; no secrets beyond session handling |
| **TB-3** | Web tier → API | Authenticated API call | mTLS or a signed service token **plus** the end-user credential. The API never trusts a user identity asserted by the web tier alone |
| **TB-4** | **API → data (the critical boundary)** | Every read and write | Single authorization choke point; `ActorContext` required; repository-enforced ownership predicates; RLS as the second line |
| **TB-5** | API / worker → Database | SQL | Private network only, no public IP, per-service roles, least-privilege grants, statement timeouts, connection limits, TLS with certificate verification |
| **TB-6** | API → Cache / Queue | Get, set, enqueue | Namespaced keys including owner and grant version; no user content in payloads; authentication and TLS enabled |
| **TB-7** | API / worker → Object storage | Put / get artifacts | Scoped per-operation credentials, server-side encryption, no public bucket policy, short-lived single-use pre-signed URLs |
| **TB-8** | System → Third parties | Outbound (email, error tracking) | Egress allowlist, redaction before send, no user content, DPA in place |
| **TB-9** | Engineer → Production | Deploy or break-glass | CI/CD is the only routine path; human database access requires approval, is time-boxed, session-recorded, and audited |
| **TB-10** | User A → User B's data | Shared view or chart | Grant evaluation at TB-4, with the **owner's** row filters applied to the **viewer's** request. Never a separate, weaker code path |

> **Rule for TB-10:** there is exactly **one** data-access path per resource. A "partner view" endpoint that reimplements fetching is how leaks happen. The viewer identity changes; the enforcement code does not.

---

## 6. Threat Model

### 6.1 Attacker profiles

| ID | Attacker | Capability | Primary goal |
|---|---|---|---|
| **AT-1** | Anonymous internet attacker | Unauthenticated HTTP, scripted, distributed IPs | Find unauthenticated endpoints, enumerate, take over accounts |
| **AT-2** | **Authenticated malicious user** | Valid account, reads the client bundle, calls the API directly with crafted payloads | IDOR/BOLA against other users' objects; escalate a partnership into full access |
| **AT-3** | Spammer / social engineer | Many accounts, automated requests | Trick users into granting shares; harvest data |
| **AT-4** | Scraper | Automated clients, rotating proxies | Bulk-harvest usernames and any exposed profile field |
| **AT-5** | Bot network / fake-account ring | Thousands of disposable accounts, CAPTCHA solvers, headless browsers | Inflate load, poison metrics, mass-enumerate, mutually "verify" fake accounts |
| **AT-6** | **Compromised partner account** | A legitimate partner now attacker-controlled | Read everything already granted; escalate to un-granted data; exfiltrate via export |
| **AT-7** | Insider or compromised developer credential | CI access, production console, database read, log access | Bulk exfiltration, log mining, silent backdoor |
| **AT-8** | Supply-chain attacker | Publishes or compromises an npm package or CI action | Exfiltrate tokens at build or runtime; inject client-side data theft |
| **AT-9** | **Stalker / intimate-partner threat** | Knows the victim, may have had device access, may be an accepted partner | Track routine; regain access after revocation. **This attacker is why revocation must be instant and complete, and why time-of-day sharing is off by default** |
| **AT-10** | Inference attacker | Authenticated, patient, uses only "permitted" endpoints | Derive non-shared data from counts, aggregates, timing, and error differences |

### 6.2 Asset inventory

| ID | Asset | Classification | Impact if compromised |
|---|---|---|---|
| AS-1 | Password hashes | CRITICAL | Mass account takeover; credential stuffing elsewhere |
| AS-2 | Session and refresh tokens | CRITICAL | Session hijacking, impersonation |
| AS-3 | **Free-text notes** | SENSITIVE | Arbitrary intimate content |
| AS-4 | Habit logs with timestamps | HIGH | Routine and location-adjacent inference; physical-safety relevant |
| AS-5 | Task records, study sessions, FSRS memory state | HIGH | Privacy breach, behavioural profiling |
| AS-5a | **Fitted FSRS parameter set** (21 weights, per user) | HIGH | A compact, exportable model of one individual's memory. Small enough to leak in a log line or a job payload and still be meaningful |
| AS-6 | Relationship graph and sharing matrix | HIGH | Social engineering, stalking, unauthorized access |
| AS-7 | **Export artifacts** | CRITICAL | Complete per-user history in a single file |
| AS-8 | Email addresses | MEDIUM | Phishing, correlation, enumeration |
| AS-9 | Aggregates, counts, streaks | MEDIUM–HIGH | Enables inference of underlying private records |
| AS-10 | Admin and support tooling | CRITICAL | Mass access |
| AS-11 | Backups and snapshots | CRITICAL | Bulk historical data, frequently under-protected |
| AS-12 | Infrastructure secrets, CI tokens, deploy keys | CRITICAL | Full-system compromise |
| AS-13 | Audit logs | HIGH | An attacker's first target for cleanup |

### 6.3 Per-subsystem STRIDE summary

| Subsystem | Spoofing | Tampering | Repudiation | Information disclosure | Denial of service | Elevation |
|---|---|---|---|---|---|---|
| Authentication | Credential stuffing | Token forgery | Login denial | Account enumeration | Login flood | Session fixation |
| Habit / task / study CRUD | Identity spoof via IDOR | Edit another user's log | Untraceable delete | Leak via sharing bug | Mass write flood | n/a |
| Visualization | Spoofed target user | Tampered query parameters | n/a | **Leak un-granted metrics; inference via counts** | Expensive-query exhaustion | Cross-user aggregation |
| Sharing | Forged grant | Modified permission | Disputed access | Stale-permission read | Grant-churn load | Escalating tier |
| Import | Spoofed file origin | Injected records | Untraceable bulk write | Cross-user ID collision | Memory exhaustion | **Ownership overwrite** |
| Export | Request another's export | n/a | Denied download | **Full data exfiltration** | Repeated large exports | n/a |
| Search | n/a | n/a | n/a | **Username enumeration** | Search flood | n/a |

### 6.4 Threat register

| ID | Threat | Attack path | Primary control | § |
|---|---|---|---|---|
| **T-01** | BOLA / IDOR on any user object | Authenticated user swaps a UUID in an API call | Ownership predicate inside every query; 404-on-unauthorized; automated per-route authorization tests | §8, §9 |
| **T-02** | **Unauthenticated route access** | Attacker requests an application or API URL directly, bypassing frontend navigation | **Deny-by-default route manifest; build fails on undeclared routes; server-side session resolution before any data fetch** | §9 |
| **T-03** | Cross-user leakage via an aggregate or chart endpoint | Viewer requests a chart for a metric they can only partly see | Charts authorized by the same policy as raw rows; server-compiled queries from an allowlisted registry | §13 |
| **T-04** | Username enumeration and scraping | Scripted prefix search; availability-check abuse | Exact/prefix-min-3 search, capped results, per-account and per-IP limits, uniform availability responses, no listing endpoint | §14 |
| **T-05** | Mass fake account creation | Scripted signup with disposable email | Verification gate on social features, disposable-domain blocking, proof-of-work escalating to CAPTCHA, device/IP velocity limits, reputation scoring | §24 |
| **T-06** | Friend-request spam / social engineering | Bulk requests to harvest grants | Hard caps, acceptance-ratio throttling, block propagation, no free-text on first contact | §15, §24 |
| **T-07** | Credential stuffing / brute force | Password spraying across accounts | Argon2id, breached-password rejection, per-account and per-IP throttling, risk-based step-up, MFA readiness | §7, §28 |
| **T-08** | Session hijacking / token theft | XSS, stolen device, leaked log | httpOnly+Secure+SameSite cookies, server-side session records, refresh rotation with reuse detection, instant global revoke | §27 |
| **T-09** | XSS → data exfiltration | Malicious note or label rendered unescaped | No `dangerouslySetInnerHTML`; strict nonce CSP; Trusted Types; plain-text-only notes; output encoding | §18 |
| **T-10** | CSRF on state-changing calls | Cross-origin request with an ambient cookie | SameSite + double-submit token + Origin/`Sec-Fetch-Site` validation; no GET mutations | §12, §18 |
| **T-11** | Injection (SQL / NoSQL / command) | Crafted filter, sort, or imported value | Parameterised queries only; allowlisted sort/filter identifiers; no dynamic SQL from input | §12, §13, §20 |
| **T-12** | Prototype pollution / JSON bomb via import | Malicious export file | Streaming parser with depth, size, and ratio limits; reject `__proto__`/`constructor`/`prototype`; null-prototype objects | §17 |
| **T-13** | Mass exfiltration via export | Compromised session triggers a full export | **Risk-based step-up, mandatory owner notification, audit, single-use short-lived URL, volume anomaly alerting** | §17 |
| **T-14** | SSRF | Any server-side fetch of a user-supplied URL | No user-supplied server-side fetches in v1; if added, allowlist + IP-literal and DNS-rebinding guards + metadata-endpoint block | §19 |
| **T-15** | Revocation failing to propagate | Partner retains access via cache or a stale artifact | Authorization never cached beyond 30 s; grant-version stamp in cache keys; active invalidation sweep on revoke | §15.5, §21 |
| **T-16** | Insider or compromised developer credential | Direct production database read | No standing production access; break-glass with approval, TTL, and session recording; separate audit store; anomaly alerting | §20, §23, §31 |
| **T-17** | Supply-chain compromise | Malicious dependency version | Lockfile + frozen install, `ignore-scripts` with allowlist, SCA, cool-down window, SBOM, pinned CI actions, **runtime egress allowlist** | §30 |
| **T-18** | Leakage via logs, analytics, or error tracking | Note text in a stack trace or event property | Field allowlist, redaction deny-list, no request bodies, analytics schema allowlist, PII scanning in CI | §23 |
| **T-19** | Backup exposure | Unencrypted or over-permissioned snapshot | Encrypted backups, separate account and credentials, restricted restore, drills, tombstone replay | §33 |
| **T-20** | Timing or existence oracle | Different latency or status for existing vs. non-existent objects | Uniform 404s, response-time floors on sensitive paths, generic errors | §29 |
| **T-21** | Replay of state-changing requests | Captured request replayed | Idempotency keys on mutations; TLS everywhere | §12 |
| **T-22** | **Privilege escalation via import** | Import file asserts another user's `ownerId` | **Server rewrites all ownership from the session; every identity field in the file is ignored** | §17 |
| **T-23** | Data poisoning of analytics or gamification | Importing fabricated history | `source = IMPORT` flag; imported rows excluded from scores, milestones, and comparative features | §17 |

---

## 7. Identity and Authentication

### 7.1 Authentication model

**Email + password, with MFA readiness and a clear path to passkeys.**

The authentication system **must** be built on a proven, maintained library. Custom cryptographic authentication is prohibited. Suitable TypeScript-native options include **Auth.js**, **Lucia**, or a managed provider's auth service — the choice is an implementation decision, but the requirements below apply regardless.

Rationale for not adopting third-party-only identity: the local-first and full-export requirements imply the user must retain access to a self-contained account. Federated login may be added as an *additional* provider, never as the sole one.

### 7.2 Password policy

| Requirement | Specification |
|---|---|
| **Minimum length** | **12 characters** |
| **Maximum length** | ≥ 128 characters |
| **Complexity rules** | **None.** No character-class mandates. Length and breach-checking provide materially more security than composition rules, which push users toward predictable substitutions and are user-hostile (C-9, zero friction) |
| **Normalisation** | NFKC before hashing; all Unicode accepted |
| **Breached-password check** | On registration and change, check against a breach corpus using a **k-anonymity range lookup** — only a 5-character hash prefix leaves the System. The password and its full hash are never transmitted |
| **Hashing** | **Argon2id**, minimum 19 MiB memory, 2 iterations, parallelism 1, 16-byte salt, 32-byte output. Parameters stored with the hash for transparent upgrade on next login. If bcrypt is used as a fallback, cost ≥ 12 **with SHA-256 pre-hashing** to avoid 72-byte truncation |
| **Salt** | Unique per user, generated by the library |
| **Pepper** | A server-side secret applied before hashing, held in the secret manager, never in the database, rotatable via versioned pepper identifiers |
| **Storage** | Hash only. Passwords are never logged, cached, or transmitted after receipt |
| **Expiry** | **No forced rotation.** Forced rotation demonstrably reduces password quality |

### 7.3 Email verification — friction boundary

| ID | Requirement |
|---|---|
| **AU-01** | Email verification is **mandatory before social capability only**: becoming searchable, sending requests, and accepting requests. |
| **AU-02** | **Verification never gates data entry, data reading, charting, or data export.** An unverified account is fully functional for private use from the first second. *This is the deliberate friction boundary: verification exists to protect other users from impersonation and spam, not to hold the user's own data hostage while an email is in flight (PRD A-03).* |
| **AU-03** | Verification tokens are ≥ 256-bit CSPRNG values, **stored hashed**, single-use, expiring in 24 hours, invalidated on use. |
| **AU-04** | Maximum 3 verification emails per address per hour. |
| **AU-05** | **Registration reveals nothing.** Attempting to register an existing address returns an identical response to a new registration; the real owner receives a "someone tried to register with your address" email. |

### 7.4 Password reset

| ID | Requirement |
|---|---|
| **AU-06** | Reset tokens are ≥ 256-bit CSPRNG values, stored hashed, single-use, expiring in **1 hour**. |
| **AU-07** | The reset endpoint returns an **identical response and identical timing** whether or not the address exists. |
| **AU-08** | Using a reset token invalidates all other reset tokens for the account **and** all existing sessions and refresh tokens except optionally the initiating one. |
| **AU-09** | Rate limits: 3 reset emails per address per hour; 5 token submissions per IP per hour. |
| **AU-10** | The account owner is emailed on completion. |

### 7.5 MFA readiness

MFA is not required for v1 launch, but the schema, session model, and step-up flow must support it **without schema change**.

| ID | Requirement |
|---|---|
| **AU-11** | The user record reserves: `mfaEnabled`, `mfaMethod` (`TOTP` \| `WEBAUTHN`), `mfaSecret` (encrypted), `mfaBackupCodes` (hashed), `mfaEnrolledAt`. The session reserves `aal` (authenticator assurance level) and `lastAuthenticatedAt`. |
| **AU-12** | TOTP per RFC 6238: 6 digits, 30-second window, ±1 window tolerance. |
| **AU-13** | 10 single-use recovery codes, hashed at rest, regenerable, displayed once. |
| **AU-14** | WebAuthn/passkeys are the intended long-term primary credential; the session model must not assume a password exists. |

### 7.6 Step-up authentication — **single authoritative rule**

> **Resolved contradiction.** One source required step-up authentication for data export in its authentication section *and* in its acceptance criteria, while its import/export section stated no step-up was required. Those two statements cannot both be implemented. **The following is the single rule.** No other section of this document, the PRD, or any acceptance criterion may state a different one.

**Step-up is ALWAYS required for these actions, regardless of risk** — each destroys data, changes identity, or weakens security:

| Action | Reason |
|---|---|
| Password change | Prevents a hijacked session from locking out the owner |
| Email change | Prevents account takeover via recovery-address swap |
| Username change | Identity change with impersonation consequences (PRD §10.2) |
| Disabling MFA or removing a factor | Security downgrade |
| Viewing or revoking active sessions | Session-management surface |
| **Account deletion** | Irreversible after the grace period |
| **`REPLACE`-mode import** | Destroys existing data |

**Step-up is NOT required for data export or normal (`MERGE` / `IMPORT_AS_NEW`) import under normal conditions.** Export is subject instead to the risk-based rule below plus mandatory compensating controls.

**Risk-based step-up for export and import:**

| Condition | Requirement |
|---|---|
| **Normal conditions** — established session, recognised device, risk score below threshold | **No step-up, no credential re-entry, no user-perceptible rate limit.** Proceeds immediately |
| **Elevated risk** — any of: session younger than 1 hour on a device fingerprint never seen before; a sign-in from a new ASN or coarse geolocation within the last 24 h; account risk score above threshold (§24.1); MFA enrolled but not exercised in this session; more than 3 exports in the last 24 h | **Step-up required** (password, or MFA if enrolled), valid for 15 minutes |
| **Always, regardless of risk** | Owner-only authorization; **an email notification to the account owner on every export request and every download**; a full audit record; export-volume anomaly monitoring; a **single-use pre-signed download URL expiring in 15 minutes**; artifact deletion after 24 hours |

| ID | Requirement |
|---|---|
| **AU-15** | The table above is authoritative. Implementations and tests derive from it directly. |
| **AU-16** | Where step-up applies, the session must have authenticated within the last **15 minutes**; otherwise the step-up flow is triggered. |
| **AU-17** | **Rationale, recorded so it is not silently reversed:** notification-and-audit is a better-matched control than a password prompt for this specific threat. A step-up on every export taxes every honest backup, while an attacker holding a live session very often holds the password too — so the prompt frequently stops nobody. An unavoidable email to the real owner *the moment an export is requested* detects the attack the prompt was meant to prevent (AT-6, AT-9), and the risk-triggered branch restores the prompt precisely where it does work. |

### 7.7 Login throttling

| Trigger | Action |
|---|---|
| 5 failed attempts in 15 minutes (per account) | Escalating delay before the next attempt is processed |
| 10 failed attempts in 15 minutes (per account) | **30-minute lockout** plus an email notification to the owner including the coarse geolocation of the attempts |
| 20 failed attempts in 1 hour (per IP) | Block the IP for 1 hour; log as probable credential stuffing |
| Failed logins against > 10 distinct accounts from one IP in 15 minutes | Block at the WAF for 1 hour; alert — password-spray signature |
| Successful login after lockout | Reset the counter; log with IP hash and device fingerprint |

| ID | Requirement |
|---|---|
| **AU-18** | Lockouts are **always time-based, never permanent.** A permanent lockout is a denial-of-service attack against the legitimate user (PRD A-27). |
| **AU-19** | A locked account returns **429**, never 401 or 403 — the status must not distinguish "wrong password" from "locked". |

### 7.8 Device and session tracking

| ID | Requirement |
|---|---|
| **AU-20** | Each session records: `sessionId`, `userId`, `deviceFingerprint` (a coarse, privacy-respecting first-party signal — **no canvas fingerprinting**), hashed IP, `createdAt`, `lastActiveAt`, `expiresAt`, `absoluteExpiry`, `aal`, `revokedAt`. |
| **AU-21** | Users can list active sessions with creation time, last-seen time, coarse (city-level) location, and client type; and revoke any session individually or all at once. |
| **AU-22** | **Maximum 5 concurrent sessions.** A new session beyond the limit terminates the oldest. |
| **AU-23** | **Suspicious-login detection notifies, it does not block.** A login from a new device fingerprint or significantly different region emails the user and raises the session risk score (which may trigger step-up on sensitive actions per §7.6) but never blocks the login itself. |
| **AU-24** | Owner-notification emails are sent for: new-device sign-in, password change, email change, username change, MFA change, **export request and download**, and account-deletion request. **These emails are the System's primary detection channel for AT-6 and AT-9.** |

---

## 8. Authorization Model

### 8.1 Core principle

> **Authorization is ALWAYS enforced at the server-side data access layer.** The frontend provides interface hints — hiding buttons a user cannot use — but **never** enforces access control. Every endpoint assumes the caller is potentially malicious.

### 8.2 The choke point

```typescript
type ActorContext = {
  userId: UserId;          // derived ONLY from the verified session or token
  sessionId: SessionId;
  aal: 1 | 2;              // authenticator assurance level
  lastAuthenticatedAt: Timestamp;
  scopes: Scope[];
  riskScore: number;
  ipHash: string; deviceId?: string;
  requestId: string;
};

type Decision =
  | { allow: true;  rowFilter: SqlPredicate; fieldMask: FieldMask }
  | { allow: false; reason: DenyReason };   // reason is for LOGS, never for the client

function authorize(
  actor: ActorContext,
  action: 'read' | 'create' | 'update' | 'delete' | 'aggregate' | 'export',
  resource: { type: ResourceType; id?: UUID; ownerId?: UUID }
): Decision;
```

### 8.3 Authorization levels

| Level | Question | Enforcement point |
|---|---|---|
| **Authentication** | Is the caller who they claim to be? | Session/token verification middleware **and** handler re-check |
| **Route policy** | Is this route reachable at this authentication level at all? | Deny-by-default route manifest (§9) |
| **Object ownership** | Does the caller own this resource? | Repository layer — predicate inside the query |
| **Relationship access** | Is the caller an accepted partner with a matching grant? | Policy engine, evaluated server-side against current grants |
| **Field-level access** | Which fields may they see? | Response serializer, applying the field mask per row |
| **Action-level access** | May they perform this action on this resource? | Policy engine |

### 8.4 Ownership enforcement pattern

Every data access query **must** carry the ownership predicate. This is non-negotiable.

```typescript
// CORRECT — ownership is enforced inside the query
async function getHabit(ctx: ActorContext, habitId: UUID): Promise<Habit | null> {
  const decision = authorize(ctx, 'read', { type: 'HABIT', id: habitId });
  if (!decision.allow) return null;                 // caller receives 404
  return repo.findFirst({
    where: { id: habitId, ...decision.rowFilter, deletedAt: null },
    select: decision.fieldMask,
  });
}

// BANNED — fetches by ID, then checks ownership in application code.
// This is a BOLA/IDOR vulnerability: the record is loaded into process memory
// before authorization runs, and a single missing check leaks it.
async function getHabit_INSECURE(habitId: UUID, callerId: UUID) {
  const habit = await db.habit.findFirst({ where: { id: habitId } });
  if (habit?.ownerId !== callerId) throw new ForbiddenError();
  return habit;
}
```

| ID | Requirement |
|---|---|
| **AZ-01** | `ActorContext.userId` derives **exclusively** from the verified session or token. Any `userId`, `ownerId`, or `accountId` in a path, query string, body, or header is untrusted input — ignored, or validated to equal the session's user. |
| **AZ-02** | Self-scoped resources use `/me/...` routes. **There is no `/users/:userId/habits` endpoint for reading one's own data** — that URL shape is the exact pattern that produces IDOR. |
| **AZ-03** | Every repository method **requires** an `ActorContext`. A repository method callable without one must not compile. Enforced by type constraint and lint rule. |
| **AZ-04** | Every `SELECT` on a user-owned table includes an ownership or grant predicate produced by `authorize()`. Predicates are never hand-written per query. |
| **AZ-05** | **Aggregates are authorized identically to rows.** A count, sum, streak, chart series, or intensity-grid cell is computed from the same filtered row set as a raw read. There is no separate aggregate path with weaker checks. |
| **AZ-06** | Writes verify ownership of the target **and of every referenced foreign key**. Creating a log entry against a habit requires ownership of that habit. *A legitimate child object pointing at someone else's parent is a common escalation path.* |
| **AZ-07** | **Deny returns 404, not 403**, for object-level resources the actor cannot see. 403 is used only where the actor demonstrably already knows the object exists — for example a partner acting on a resource that was shared and has since been un-shared. **The default is 404.** |
| **AZ-08** | List endpoints apply the row filter **in SQL**, never in application code after fetching. Filtering in JavaScript after an unfiltered query is prohibited: one missed `.filter()` becomes a full-table leak. |
| **AZ-09** | The policy engine is pure and deterministic, with a full unit-test matrix over `{relationship} × {resource type} × {action} × {grant state}`. **Every cell has an explicit expected outcome; an unspecified cell fails the build.** |
| **AZ-10** | `/packages/policy` may be bundled to clients for interface prediction. **Client-side evaluation is advisory; server-side evaluation is authoritative.** Documented in the package README and enforced by shipping no server-only state to the client. |

### 8.5 Shared-access authorization

When a caller accesses a partner's shared data, **all** of the following are verified in a single server-side evaluation:

1. An **active partnership** exists between caller and owner.
2. A **non-revoked, non-expired grant** exists from owner to caller covering the requested module.
3. The requested entity falls within the grant's **scope** (explicit entity, dynamic tag membership, or all-of-type).
4. The requested date range falls within the grant's **historical range** — otherwise it is clamped, never rejected in a way that reveals the boundary.
5. The response is masked to the grant's **tier** and field toggles (`includeValues`, `includeNotes`, `includeTimeOfDay`).

**If any check fails, the request returns 404 — never 403.**

### 8.6 Authorization decision matrix

| Caller | Owner | Relationship | Action | Result |
|---|---|---|---|---|
| A | A | self | read / write / delete | **ALLOW** |
| A | B | none | read | DENY (404) |
| A | B | pending request (either direction) | read | DENY (404) |
| A | B | blocked | any | DENY (404) — and B is invisible to A entirely |
| A | B | active partner, module not shared | read | DENY (404) |
| A | B | active partner, module shared, entity not in scope | read | DENY (404) |
| A | B | active partner, entity in scope, date outside range | read | **ALLOW, clamped** to the permitted range |
| A | B | active partner, tier `STATS_ONLY` | read raw log rows | DENY — aggregates only |
| A | B | active partner, tier `DAILY_STATUS`, `includeNotes` false | read notes | DENY — field masked out |
| A | B | active partner, all checks pass | read | **ALLOW** (row-filtered, field-masked) |
| A | B | active partner, any tier | **write / update / delete** | **DENY — always, without exception** |
| A | B | active partner | **export B's data** | **DENY — always. No such capability exists** |
| A | B | grant revoked or expired | read | DENY (404), effective immediately |

### 8.7 Anti-IDOR/BOLA validation strategy

| Control | Implementation |
|---|---|
| Identifier scheme | **UUID v7** for all public identifiers, client-generatable. **Explicitly not a security control** — unguessability reduces noise; authorization protects data. No sequential integers in any API surface |
| Automated authorization harness | For every route in the manifest, CI executes the request as: anonymous, unrelated authenticated user, pending partner, blocked user, partner without grant, partner with grant, and owner. **A route with no declared expectations fails the build** |
| Nightly cross-user fuzz | Two fixture users; enumerate all of A's object IDs; replay every read and write route as B. **Any `2xx` is a P1 incident** |
| Field-level leak check | Response snapshots diffed against a per-role field allowlist; a new field appearing in a partner-visible response fails CI |
| Manual review gate | Any change to `/packages/policy`, the authorization middleware, or repository base classes requires a second reviewer via CODEOWNERS |

---

## 9. URL, Route, and Endpoint-Level Access Control

> **Vulnerability class and precise naming.** The failure mode addressed here — *"anyone could paste a URL and act on another user's record, with no authentication and no ownership check"* — has several standard names that map to **different** controls, and using them precisely matters:
>
> | Name | Reference | Meaning here |
> |---|---|---|
> | **Broken Access Control** | OWASP Top 10 **A01:2021** | The umbrella category |
> | **Broken Object Level Authorization (BOLA)** / **IDOR** | OWASP API **API1:2023**; CWE-639 | The user is authenticated, but the server never checks the object in the URL belongs to them |
> | **Broken Function Level Authorization** | OWASP API **API5:2023**; CWE-285 | An endpoint or function has no authorization check at all |
> | **Missing Authentication for a Critical Function** | CWE-306 | The route requires no login whatsoever |
> | **Forced Browsing** | CWE-425 | Reaching a URL by guessing, or by reading it out of the client bundle, without navigating the interface |
>
> The colloquial term is **route-level authorization** or **URL-level access control**. The specific failure being designed against is: *the frontend hid the link, so the team assumed the endpoint was protected.* **Hiding a link is not a control.** Note that this applies to **pages**, not only API endpoints — a server-rendered page that fetches data before resolving the session leaks it in the initial payload even if a client-side redirect follows.

### 9.1 Requirements

| ID | Requirement |
|---|---|
| **RT-01** | **Deny by default.** The router — for both pages and API routes — rejects any request to a route not present in an explicit route manifest with a declared access policy. Unknown route → 404, with no stack trace and no framework banner. |
| **RT-02** | Every route declares, in code and adjacent to its handler, exactly one of: `PUBLIC`, `AUTH_REQUIRED`, `AUTH_REQUIRED + VERIFIED_EMAIL`, `AUTH_REQUIRED + STEP_UP`, or `INTERNAL_ONLY`. **A route missing this declaration fails the build.** |
| **RT-03** | Authentication is enforced in middleware **and** re-checked in the handler. Middleware alone is insufficient — it can be bypassed by routing edge cases, rewrites, and framework vulnerabilities. Two independent server-side checks. |
| **RT-04** | **No unauthenticated access to any page or API route that reads or writes user data.** An unauthenticated request returns a redirect (HTML) or 401 (API), never renders partial data, never returns a cached authenticated payload, and never includes user data in a redirect body. |
| **RT-05** | **Server-side rendering must resolve the session before fetching any user data.** Data fetching must not begin on an unauthenticated request. A client-side redirect after render is prohibited — the payload has already been sent by then. |
| **RT-06** | **Object-level check on every route carrying an object identifier.** The handler loads the object with the ownership/grant predicate **inside the query** (`WHERE id = $1 AND <predicate>`), not load-then-compare. Load-then-compare is permitted only where the object must be read to evaluate the predicate, and the comparison then runs in the policy engine, never inline. |
| **RT-07** | **Mutations never accept a target user.** No endpoint accepts a body or path parameter naming which user an action applies to. An action applies to the session's user, or to an object that user owns. **There is no exception for "convenience" endpoints.** |
| **RT-08** | **No state change via `GET`.** All mutations are `POST`/`PATCH`/`DELETE`, CSRF-protected and non-cacheable. A "link that performs an action" is permitted only as a signed, single-use, short-TTL token bound to one action and one user (e.g. email verification), and must be `POST`-confirmed. |
| **RT-09** | Client-side route guards exist for user experience only and must be assumed absent. A CI check flags any authorization decision expressed solely in the web application with no server counterpart. |
| **RT-10** | **No public share links in v1.** If introduced later, they must be capability tokens: ≥ 256-bit, hashed at rest, scoped to one resource, expiring, revocable, rate-limited, `noindex`, and excluded from `Referer` via `Referrer-Policy: no-referrer`. |
| **RT-11** | Authenticated responses set `Cache-Control: private, no-store` and are **never** cached at the CDN. *A single mis-cached authenticated response leaks one user's data to every subsequent requester — treat this as a P1 configuration class.* |
| **RT-12** | Non-production deployments (previews, staging) are protected by platform-level authentication so their URLs are not publicly reachable, and never connect to production data. |
| **RT-13** | Directory listing, production source maps, `.env` exposure, framework debug routes, and health endpoints returning build or dependency detail are disabled or `INTERNAL_ONLY`. |
| **RT-14** | Sequential or predictable slugs (`/habit/1`) are prohibited in every user-facing URL. |
| **RT-15** | **Deep links and mobile URL handling are subject to this entire section.** A deep link is a URL; a future native client must not perform any state change from one without an authenticated, confirmed in-app action. |

### 9.2 Validation

- A CI job enumerates all routes from the framework's own route table, joins them against the declared manifest, and **fails on any route present in one and absent from the other**.
- The nightly authorization fuzz harness (§8.7) exercises every route unauthenticated and asserts 401/404 with an empty body for all non-`PUBLIC` routes.
- A cache-header assertion test verifies `no-store` on every authenticated response; any `public` or `s-maxage` on an authenticated route fails the build.

### 9.3 Monitoring

- **Any 200 response to a request with no valid session on an `AUTH_REQUIRED` route is a P1**, and should be structurally impossible.
- Alert on 403/404 spikes per account (enumeration) and per IP.
- Every denied object access is logged to the audit store with `{actor, resourceType, resourceId, route}` for pattern analysis.

---

## 10. Data Classification

> **Merged decision — free text is its own tier.** One source classified all user-entered content, including free-text notes, as a single `HIGH` tier alongside structured values. **Free text is separated into `SENSITIVE`**, because it is the field where users put anything — including health, relationship, and mental-health content — and it drives materially different downstream rules: never indexed, never logged, never sent to analytics, never in job payloads, redacted by default in any support tooling.

| Class | Definition | Examples | Access | Encryption |
|---|---|---|---|---|
| **CRITICAL** | Compromise yields access to the System or to everything | Password hashes, pepper, MFA secrets, session/refresh tokens, reset tokens, signing keys, API keys, database credentials, **export artifacts** | Secret manager or owner-only. Never in code, logs, configs, or VCS | At rest + in transit; HSM-backed where available |
| **SENSITIVE** | Free-text and maximally inference-rich user content | **Notes** (habit, task, session), review prompts and answers, skip reasons, avoidance-slip context, mood and focus ratings | Owner-only; requires the highest grant tier **and** an explicit `includeNotes` toggle. **Never** logged, never in analytics, never in job payloads, never in error messages, redacted by default in support tooling | At rest + in transit |
| **HIGH** | Structured user-entered content and behavioural history | Habit logs and timestamps, task records, study sessions, FSRS memory state and fitted parameter sets, custom field values, streaks, derived aggregates, saved views | Owner-only + explicit grant. Row-level authorization. Encrypted backups | At rest + in transit |
| **MEDIUM** | Identity and relationships | Email, username, display name, partnership list, grants, avatar seed | Owner-only by default. Username searchable by authenticated, verified users only. **Email is never exposed to another user under any circumstance** | At rest + in transit |
| **LOW** | Application metadata | Schema versions, feature flags, the metric registry, aggregation configuration | Read-only to authenticated users | In transit |
| **PUBLIC** | *(none)* | **There is no public user data in this System.** Even a username requires authentication to search | n/a | In transit |

| ID | Requirement |
|---|---|
| **DC-01** | **This System has no public endpoint that returns user data.** All user-data access requires authentication. |
| **DC-02** | The default classification for any new field is **HIGH**. Downgrading to MEDIUM or LOW requires explicit review and a note in the change request. |
| **DC-03** | **Every free-text field is SENSITIVE by default.** There is no such thing as a "harmless" free-text field, because users put anything in them. |
| **DC-04** | No feature may be built that mines, indexes, classifies, or derives metrics from SENSITIVE content in v1 (PRD NG8). |

---

## 11. Data Model Security Rules

### 11.1 Universal schema rules

| ID | Rule |
|---|---|
| **DM-01** | **Primary keys are UUID v7**, generated client-side. Never sequential, never auto-increment. *v7 over v4: equally unguessable, with a time-ordered prefix giving materially better index locality on the event table — the largest table in the System by two orders of magnitude. Unguessability remains explicitly not a security control (SO-3).* |
| **DM-02** | **Every user-owned table has a non-nullable `ownerId`** with a foreign key to the user table. There is no nullable-owner table. |
| **DM-03** | **Every query against a user-owned table includes `ownerId` in its predicate**, supplied by the authorization layer (AZ-04). |
| **DM-04** | Composite indexes are ordered `(ownerId, ...)` so ownership filtering is index-supported and an accidental unfiltered scan is visibly slow — a performance canary for a missing predicate. |
| **DM-05** | **Cross-entity foreign keys are constrained so a child cannot reference a parent with a different `ownerId`**, via a composite foreign key on `(ownerId, parentId)` referencing `(ownerId, id)`. This makes cross-tenant reference **structurally impossible at the database level**, not merely checked in application code. |
| **DM-06** | Timestamps: `createdAt`, `updatedAt` on every table, UTC ISO-8601. **`createdAt` and `recordedAt` are always server-generated.** Client-supplied times are stored in separate `client*`/`occurredAt` columns and are never used for security decisions (D-12 in the PRD). |
| **DM-07** | Soft delete: `deletedAt` plus `deletionBatchId` on every user-content table. The repository base class excludes soft-deleted rows from every query; including them requires an explicit, audited flag available only to the owner's Trash view and the purge worker. |
| **DM-08** | Forensic columns: `createdBySessionId` and `updatedBySessionId` on critical tables, to trace which session made each change after a breach. |
| **DM-09** | **No database-level `ON DELETE CASCADE`.** Cascade logic runs in the application layer so deletions are audited, permission-checked, batch-tagged, and restorable (PRD F-22). |
| **DM-10** | Event and log tables are **append-only at the application layer**: corrections write a new row with `supersedesId`; the application role holds `INSERT` and a narrowly scoped `UPDATE` only. **No unrestricted `UPDATE`, no `DELETE`.** Hard deletion is performed solely by the purge worker under a separate role. |
| **DM-11** | Custom fields and saved-view specifications are stored as **validated JSONB** with a strict schema check on write. Arbitrary keys are rejected; keys must match `^[a-z][a-z0-9_]{0,39}$`. |
| **DM-12** | No user content appears in table names, column names, index names, or enum labels. |
| **DM-13** | Username uniqueness is enforced on the **confusable-folded skeleton column** with a unique index — never on the display form (§14.2). |
| **DM-14** | The audit log lives in a separate schema (ideally a separate database) with an **insert-only** grant. No application role may `UPDATE` or `DELETE` audit rows. |
| **DM-15** | Every user-owned record carries `revision` (monotonic) and `schemaVersion`, plus a reserved `syncMeta` — the minimum set for a future sync engine, established now so no migration is needed later. |

### 11.2 Indexing security

| Table / column | Indexed for search? | Justification |
|---|---|---|
| `user.usernameSkeleton` | **Yes** (unique) | Required for uniqueness and search; the only cross-user searchable field |
| `user.usernameNormalised` | Yes | Prefix search (§14.3) |
| `user.email` | Yes (unique) | Login and verification only. **Never returned to another user, never searchable** |
| `entity.name` (habits, tasks, subjects, topics) | **No cross-user index** | Private content. Indexed only within the owner's scope for their own filtering |
| `event.attributedDay` | Yes, **composite with `ownerId` leading** | Efficient date-range queries without cross-user scan risk |
| `event.metricKey` | Yes, `(ownerId, entityType, eventType, attributedDay)` | Visualization queries |
| Free-text: notes, prompts, answers, skip reasons | **Never indexed** | SENSITIVE (§10) |

| ID | Requirement |
|---|---|
| **DM-16** | **No index may span multiple users' content in a shared structure.** If in-app content search is added later it must be per-user-scoped full-text search inside PostgreSQL, with the ownership predicate in the same query — never a shared external index (§14.4). |
| **DM-17** | No SENSITIVE or HIGH content may be written to any index, cache, or derived store that is not itself subject to the ownership predicate at query time. |

### 11.3 Row-Level Security

| ID | Requirement |
|---|---|
| **DM-18** | PostgreSQL RLS is **enabled and forced** (`FORCE ROW LEVEL SECURITY`) on every user-owned table, with policies keyed on a session GUC (`app.current_user_id`) set per transaction by the connection wrapper. |
| **DM-19** | **RLS is the second line of defence, never the primary control.** Application-layer authorization (§8) remains mandatory. *RLS cannot express grant-tier or field-mask logic, and a pooled connection with a stale GUC is a real failure mode. Two independent layers must both fail for a leak to occur.* |
| **DM-20** | The connection wrapper sets the GUC **inside the same transaction** as the query and **fails closed** — aborting the transaction — if the GUC is unset. Never `SET` outside a transaction on a pooled connection. |
| **DM-21** | Migration and administrative roles bypass RLS and must therefore never be used by application code. Their credentials are separate and CI-only. |
| **DM-22** | A CI test asserts that, with `app.current_user_id` set to user B, a direct `SELECT` on each user-owned table returns **zero** rows belonging to user A. |

---

## 12. API Security Requirements

### 12.1 Contract and validation

| ID | Requirement |
|---|---|
| **API-01** | Every request and response is defined by a Zod schema in `/packages/contracts`. Requests parse with `.strict()` — **unknown keys are rejected, not silently stripped**, so mass-assignment attempts are visible rather than absorbed. |
| **API-02** | Responses are built from explicit **output DTOs**. Serialising a database entity directly is prohibited by lint rule. *This is the single most effective control against over-returning fields.* |
| **API-03** | Field masks are applied server-side by the policy engine before serialisation. The client never receives fields it may not see, even hidden or unused ones. |
| **API-04** | Request body size limits: **1 MB** standard, **50 MB** for the streamed import endpoint. Enforced at the edge, the web tier, and the API independently. |
| **API-05** | JSON parsing limits: maximum nesting depth **32**, maximum array length 500,000 per collection, maximum string length 100,000, maximum total keys 5,000,000. *Merged decision: one source specified a depth limit of 5, which the export envelope itself exceeds (`data → collection → record → versions → fields`); a limit that rejects the System's own valid export is a correctness bug, not a control. 32 is comfortably above any legitimate structure and far below anything that threatens the parser.* |
| **API-06** | All list endpoints are **cursor-paginated** with an opaque signed cursor. Default page size 25, maximum **100**. Offset pagination is prohibited — it enables cheap enumeration and is unstable under concurrent writes. |
| **API-07** | Sorting and filtering accept **allowlisted identifiers only**, mapped server-side to column references. No user-supplied string ever reaches a SQL identifier position. |
| **API-08** | All mutating endpoints accept an `Idempotency-Key` header; the key and its response are retained for 24 hours and replayed on duplicate submission. **Required** for log creation, import, export request, friend request, and grant changes. Protects against replay (T-21) and against duplicate submission over flaky mobile networks. |
| **API-09** | **API versioning by path (`/v1/...`) from day one.** Breaking changes require a new version; within a version, only additive changes. Deprecation requires ≥ 180 days' notice and a `Sunset` header. **Required because mobile clients cannot be force-upgraded** (§35). |
| **API-10** | CORS: explicit origin allowlist. `Access-Control-Allow-Origin: *` is prohibited. Credentialed mode requires an exact origin match. |
| **API-11** | `Origin` and `Sec-Fetch-Site` are validated on all cookie-authenticated mutations; `cross-site` mutations are rejected. |
| **API-12** | Every response carries a `requestId` (also logged), so a user-reported issue is traceable **without logging or requesting any content**. |
| **API-13** | Numeric and date inputs are range-validated. `occurredAt` may not exceed 1 hour in the future nor precede 2000-01-01. Unbounded numeric input is both an availability risk and a data-poisoning vector for the chart engine. |
| **API-14** | **Server time is authoritative for every security decision** — rate limits, token expiry, grant windows, lockouts. Client timestamps are stored for attribution only. |
| **API-15** | `Content-Type` must be exactly `application/json` on mutations. `text/plain` bodies are rejected — a classic CSRF bypass for "simple" requests. |
| **API-16** | **Request correlation.** Every request receives a server-generated `correlationId`, propagated to database, cache, queue, and log entries. **It is never derived from any user-supplied value.** |

### 12.2 Response hygiene

| ID | Requirement |
|---|---|
| **API-17** | Errors use a fixed shape `{ error: { code, message, correlationId } }` with generic, non-diagnostic messages (§29). |
| **API-18** | Responses never include `ownerId` of others, internal row identifiers, soft-deleted records, grant internals, or policy denial reasons. |
| **API-19** | **No `X-Total-Count` or equivalent global counters**, which help an attacker measure the dataset and can leak the existence of non-shared entities. |
| **API-20** | `X-Powered-By`, server version banners, and framework fingerprints are removed. |
| **API-21** | Authenticated responses set `Cache-Control: private, no-store`, `Pragma: no-cache`, `Vary: Cookie, Authorization`. |

---

## 13. Query Builder and Visualization Endpoint Security

The product requirement "any metric, any chart, all history" is, viewed from security, **a user-controlled query engine** — the highest-risk subsystem in the System. It must be designed as one.

### 13.1 Threats specific to this subsystem

| Threat | Attack path |
|---|---|
| SQL injection via metric or dimension names | Client sends a crafted `metricKey` or `groupBy` that is concatenated into SQL |
| Cross-user aggregation | Client filters on another user's entity ID and the aggregate path omits the ownership predicate |
| **Inference of non-shared data** | A partner requests a chart of a *shared* habit grouped by a dimension that enumerates *non-shared* entities — e.g. "group by tag" returning tag names from private habits |
| Range escalation | A grant limits history to 90 days; the request asks for all time and the aggregation path ignores the clamp |
| Resource exhaustion | Aggregating hundreds of millions of rows with a high-cardinality grouping, repeated concurrently |
| Existence oracle | Distinguishing "no data" from "not permitted" by response shape or latency |
| Count disclosure | A response revealing "5 habits tracked" when only 2 are shared |

### 13.2 Requirements

| ID | Requirement |
|---|---|
| **QB-01** | The client **never** sends SQL, SQL fragments, column names, table names, or expressions. It sends only: `metricKey`, `dimensionKeys[]`, `filters[]`, `aggregation`, `granularity`, `dateRange`, `chartType`, `options`. |
| **QB-02** | A server-side **Metric Registry** is the sole mapping from `metricKey` to a compiled, parameterised query fragment. Keys absent from the registry are rejected with a generic 400. **The registry is code, not data — it cannot be extended at runtime by user input.** |
| **QB-03** | Each registry entry declares value type, allowed aggregations, allowed dimensions, allowed granularities, chart compatibility, sparse semantics, and **`requiredGrantTier`**. Metrics derived from SENSITIVE free text are **not implemented in v1**. |
| **QB-04** | User-defined custom fields become metrics **only through the registry**: the key is validated at creation against `^[a-z][a-z0-9_]{0,39}$`, and the compiled query addresses it as a **parameterised JSONB path**, never as an interpolated identifier. *This closes the path from import → custom field → registry → query.* |
| **QB-05** | Every compiled query receives the policy `rowFilter` for the requesting actor. **There is no aggregation code path that can execute without it** — enforced structurally, by making the query compiler require a `Decision` argument. |
| **QB-06** | For partner viewers, the grant's historical range is applied as an additional, non-overridable predicate. A request extending earlier is **silently clamped** — never rejected with an error that reveals the boundary, and never honoured. |
| **QB-07** | Dimensions that could enumerate non-shared entities (tag, list, subject, entity name) are, for partner viewers, restricted to values appearing **within the granted scope**. Grouping results are computed from the already-filtered row set, never from a global dimension table. |
| **QB-08** | **Count suppression.** No response may reveal an entity count beyond the shared set. A partner's counts reflect only shared entities. |
| **QB-09** | Result caps: **5,000 data points per series, 20 series per chart.** Requests exceeding this are rejected before execution with a suggestion to coarsen granularity (never a silent truncation — PRD V-ZF-05). |
| **QB-10** | Every analytical query runs with a **5-second statement timeout**, on a **read replica**, under a dedicated **read-only** database role with no write grants. |
| **QB-11** | Per-user concurrency limit of 3 analytical queries and a budget of 300 per hour, returning 429 beyond. Prevents both accidental self-denial-of-service and deliberate exhaustion. |
| **QB-12** | Partner-viewed chart results are cached only under a key including **`grantVersion`**, so any permission change makes prior entries unreachable immediately. |
| **QB-13** | A chart request for an entity the actor cannot see returns the **same response as for an entity that does not exist**: 404, identical body, timing-normalised. |
| **QB-14** | Saved views store **only registry keys and parameters** — never compiled SQL, never raw predicates. On load they are re-validated against the registry and **re-authorized for the current actor**, because grants may have changed since saving. |
| **QB-15** | Chart data export (CSV) is **owner-only** and must be formula-injection-safe: any cell beginning with `=`, `+`, `-`, `@`, tab, or carriage return is prefixed with a single quote. |
| **QB-16** | **No cross-user aggregation exists anywhere.** No endpoint computes a statistic spanning multiple users — no "average completion rate across all users", no percentile ranking, no benchmarks. |

### 13.3 Validation

- Property-based tests generating random `metricKey` and `dimensionKey` values — SQL metacharacters, Unicode, null bytes, oversized strings — asserting a uniform 400 and **zero** query errors in logs.
- A test asserting that every registry entry's compiled statement contains **zero** string interpolation of user input, verified by inspecting the generated statement's bound-parameter count.
- A cross-user test: partner B holds a grant limited to habit H and to the last 30 days, then requests **every metric × every dimension × all-time range**; assert every response contains only H's data, no timestamp older than the grant boundary, and no evidence that any other entity exists.

---

## 14. Username Search and Discoverability Controls

### 14.1 Threat framing

Username search exists solely so one human can find another they already know. **It is not a discovery or growth feature.** Every decision below follows from that: optimise for "I know their handle, connect me", and actively degrade "show me lots of users".

| Threat | Attack path | Impact |
|---|---|---|
| Username enumeration | Systematic prefix walk (`a`, `aa`, `ab`, …) | A complete database of usernames |
| Profile scraping | Harvesting usernames and display names | Social engineering, impersonation, doxxing |
| Existence probing | Checking whether a specific person has an account | Privacy breach for users who do not want their presence known |
| Timing attack | Different response times for found vs. not found | Confirms existence without visible results |
| Availability-endpoint abuse | Using the signup availability check as an oracle | Enumeration by a different door |

### 14.2 Username storage and normalisation

| ID | Requirement |
|---|---|
| **UN-01** | Three stored forms: `usernameDisplay` (as typed), `usernameNormalised` (lowercased, NFKC), and `usernameSkeleton` (confusable-folded per Unicode TR39; homoglyphs mapped to canonical form; separators `.` `_` `-` collapsed and stripped). |
| **UN-02** | **Uniqueness is enforced on `usernameSkeleton`** with a unique index. This blocks impersonation via visually identical handles (`rn` vs `m`, Cyrillic `а` vs Latin `a`, `john.doe` vs `johndoe`). *In a system where a handle is the basis for granting access to private data, an impostor handle is the direct path to tricking someone into sharing their life with a stranger.* |
| **UN-03** | Character set `a–z`, `0–9`, `_`, `.`, `-`; length 3–20; begins and ends alphanumeric; no consecutive separators. Zero-width, bidirectional-control, combining, and non-printable characters are rejected. |
| **UN-04** | A versioned reserved-word blocklist covers administrative and authority-implying handles and every reserved route prefix. A profanity list is applied at creation and change. **All rejections return the same generic "username unavailable" message** — never an explanation of which rule matched. |
| **UN-05** | Every change is recorded in an append-only `usernameHistory` with `from`, `to`, `changedAt`, `actor`, and hashed IP. |
| **UN-06** | Released usernames enter a **hold period** — 90 days after a change, 180 days after account deletion — during which only the previous owner may reclaim them. |
| **UN-07** | **During the hold period, a search for the released username returns nothing at all**, identical to a username that never existed. *Merged decision: one source displayed "this user has changed their username" during the cooldown. That message confirms the account exists, is active, and is still on the platform — exactly what a stalker or social engineer is probing for (AT-9).* |
| **UN-08** | Partnership and grant records reference `userId`, **never** the username string. A username change transfers no relationship and no access. |

### 14.3 Search endpoint

| ID | Requirement |
|---|---|
| **SR-01** | Search requires an **authenticated and email-verified** session. There is no anonymous username search and no anonymous profile page. |
| **SR-02** | Semantics: **exact match, or prefix match with a minimum of 3 characters.** No substring, fuzzy, wildcard, regex, or "similar users". *Fuzzy search is a scraping accelerator.* |
| **SR-03** | **Maximum 5 results**, never paginated. **No endpoint lists or counts users.** *Merged decision: one source allowed 10; 5 is adopted — it is more than sufficient to disambiguate a known handle and materially reduces enumeration yield per request.* |
| **SR-04** | Result projection is fixed to: `userId`, `usernameDisplay`, `displayName`, `avatarSeed`, `joinedMonth`, `relationshipState`. **No** habit counts, streaks, study hours, activity level, last-seen time, or exact join date — these are precisely what an inference attacker wants. |
| **SR-05** | `relationshipState` reflects only the requester's own relationship. **A user who has blocked the requester returns no result at all**, indistinguishable from a non-existent username. |
| **SR-06** | Rate limits: 10 searches per minute and 200 per day per account; 30 per minute per IP. |
| **SR-07** | **Anomaly detection:** more than 100 distinct usernames queried by one account in 24 hours, or queries following alphabetical or sequential patterns, triggers a step-up challenge and then restriction. |
| **SR-08** | **Response-time floor of 200 ms** on search, login, and friend-request endpoints, so timing cannot distinguish outcomes. |
| **SR-09** | A per-user **discoverability setting** (`searchable_by_username`, default on). When off, even an exact match returns nothing. |
| **SR-10** | The **username-availability check** used at signup and change is a separate endpoint, limited to 20 per hour per IP and 5 per hour per account, and requires a proof-of-work token after 10 checks in an hour. |
| **SR-11** | **Search queries are logged as hashed values with a per-day rotating salt** — never in plaintext. *Merged decision: one source retained plaintext query strings for 90 days. In a product whose own threat model names stalking (AT-9), a readable three-month record of who searched for whom is itself a high-value asset. Hashing preserves abuse detection — repetition, velocity, and pattern analysis all work on hashes — while removing the readable record.* |
| **SR-12** | Search results are never cached at the CDN, and never in a shared cache keyed without the requester's identity. |

### 14.4 What must never be searchable

| Data | Rule |
|---|---|
| Email addresses | **Never** searchable by another user, under any circumstance |
| Habit, task, subject, and topic names | **Never** searchable across users |
| Notes, prompts, answers, session notes | **Never** searchable across users (SENSITIVE) |
| Custom field values | **Never** searchable across users |
| Historical log entries | **Never** searchable across users |
| Anything classified HIGH or SENSITIVE | **Never** searchable except by the owner |

| ID | Requirement |
|---|---|
| **IX-01** | v1 uses **no external search engine.** The only search index is a PostgreSQL index on the username columns. *A general search cluster is a high-severity leak surface — frequently deployed without authentication and frequently replicating full documents — and the product needs only handle lookup.* |
| **IX-02** | If in-app content search is added later, it must be per-user-scoped full-text search inside PostgreSQL with the ownership predicate in the same query. If an external engine ever becomes necessary, documents must be partitioned or encrypted per user and the engine must never be reachable from the public internet. |
| **IX-03** | `robots.txt` disallows everything except explicitly public marketing routes; all application routes emit `X-Robots-Tag: noindex, nofollow, noarchive`. There are no public profile pages, so there is nothing legitimate to index. |

---

## 15. Friend / Accountability Sharing Security

### 15.1 Relationship state machine

Transitions are enforced **server-side** with row-level locking.

| Current state | Valid transitions | Who may trigger |
|---|---|---|
| `none` | → `pending_outbound` / `pending_inbound` | Sender |
| `pending_outbound` | → `none` (cancel) | Sender |
| `pending_inbound` | → `active` (accept) · → `none` (decline) · → `blocked` | Recipient |
| `active` | → `none` (revoke, with re-request cooldown) · → `blocked` | Either party |
| `blocked` | → `none` (unblock) | **Blocker only** |
| any | → `expired` after 30 days pending | System |

| ID | Requirement |
|---|---|
| **SH-01** | Invalid transitions are rejected with a **generic** error. The current relationship state is never exposed to the other party where doing so would reveal a block. |
| **SH-02** | Concurrent accept and block must resolve deterministically: **block always wins.** |
| **SH-03** | A `pending` request grants **zero** data access — not a preview, not a count, not an activity indicator. |
| **SH-04** | **Acceptance grants zero data access by itself.** Access requires one or more explicit grants created afterwards. Accepting a person and sharing data are two separate consent events, deliberately. |
| **SH-05** | `declined` is indistinguishable from `expired` to the requester, so rejection cannot become an iteration signal. |
| **SH-06** | **Blocking renders the blocker completely invisible** to the blocked party: absent from search, no profile, no partnership record, all grants revoked immediately, all pending requests destroyed, **and no notification sent**. |
| **SH-07** | Blocks are stored unidirectionally and privately. The blocked party must not be able to detect a block through any status code, latency, or absence pattern that differs from "does not exist or is not discoverable". |
| **SH-08** | **A request sent to a user who has blocked the sender appears to succeed** (200) but is never delivered or stored. The block state is never leaked. |
| **SH-09** | **No free-text message on first contact.** An unsolicited message channel to strangers is a harassment and phishing surface the feature does not require. |
| **SH-10** | Maximum **10 active partnerships** per account — bounding the blast radius of any single account compromise (AT-6). |

### 15.2 Permission grant enforcement

| ID | Requirement |
|---|---|
| **SH-11** | `grantorId` is always the session user; `granteeId` derives from the partnership record. **Neither may be supplied by the client.** Attempting to create a grant on another user's behalf is logged as a high-severity policy violation. |
| **SH-12** | Grants are **per-direction**. A grant from A to B confers nothing from B to A. Reciprocity creates two independent records. |
| **SH-13** | Tiers are strictly ordered and enforced as **server-side field masks**: `STATS_ONLY` (derived aggregates only — no rows, no timestamps, no values, no notes) → `DAILY_STATUS` (per-day states, plus values if enabled) → `FULL_DETAIL` (plus per-entry timestamps, plus notes if enabled). |
| **SH-14** | **`includeTimeOfDay` is a separate control, default off at every tier including `FULL_DETAIL`.** *Exact completion timestamps reconstruct a person's daily movements — when they leave home, when they sleep, when they are at the gym. Sharing that you exercised is a fundamentally different disclosure from sharing that you were at the gym at 06:40 every weekday (AT-9).* |
| **SH-15** | `includeNotes` requires `FULL_DETAIL`, is off by default, and requires a separate explicit confirmation. It is never enabled by any "share everything" shortcut. |
| **SH-16** | Sharing permissions are checked **server-side on every request** for partner data. No client-side permission cache may bypass server verification. |
| **SH-17** | `ALL_OF_TYPE` with `includeFuture` is re-evaluated at query time against current entities. The grantor is notified the first time a newly created entity becomes visible under an existing broad grant. |
| **SH-18** | Tag-scoped grants evaluate dynamically: removing a tag removes access immediately; adding one grants it immediately, with a warning surfaced at the moment of tagging. |
| **SH-19** | Grants cannot reference entities the grantor does not own, soft-deleted entities, or non-active partnerships — checked at creation **and re-checked at every evaluation**. |
| **SH-20** | Every permission change is written to the audit log with `{grantorId, granteeId, grantId, changeType, beforeState, afterState, grantVersion, timestamp}`. |

### 15.3 Read-time enforcement

| ID | Requirement |
|---|---|
| **SH-21** | Partner reads use the **same repository and policy code path** as owner reads, with a different `ActorContext`. **No duplicated "partner view" query logic exists anywhere in the codebase** (TB-10). |
| **SH-22** | The policy engine resolves, per request: active partnership → active grants → permitted entity set → maximum tier per entity → field mask → date-range predicate. The permitted set is expressed **as a SQL predicate**, never materialised into an in-memory identifier list — which is both a performance hazard and a correctness hazard if grants change mid-request. |
| **SH-23** | Where a partner holds different tiers for different entities in one view, the field mask is applied **per row**, not per response. A single `FULL_DETAIL` entity must never cause notes to be serialised for `DAILY_STATUS` entities in the same payload. |
| **SH-24** | Partner-facing responses must not reveal the **existence** of non-shared entities: no totals, no "N hidden", no gaps in enumeration, no identifier ranges (QB-08). |
| **SH-25** | Notifications, digests, and activity feeds shown to a partner are generated **at read time under the partner's authorization** — never pre-computed from the owner's full data and filtered afterwards. |
| **SH-26** | Partner access is **strictly read-only** at every tier. No endpoint exists through which one user can write to another's data. |
| **SH-27** | **No endpoint allows a partner to export or bulk-download another user's data** (PRD P-32). |

### 15.4 Lifecycle security treatment

| Scenario | Requirement |
|---|---|
| Owner deletes a shared entity | Partner access ends immediately, including history. Cached visualization data for that entity is purged. The next request returns 404 |
| Owner restores it within the undo window | Access resumes automatically under the same grant, if still active |
| Owner narrows the historical range | The partner's next request returns only data within the new range; previously fetched client-side data is invalidated via a version header |
| Grant revoked | Access ends immediately. `revokedAt` is set; the grant is **not** hard-deleted, so the audit trail survives (§15.6). All caches, queued jobs, and derived artifacts referencing it are invalidated |
| Partnership revoked | All grants in both directions revoked. Re-request cooldown applied. Cached data purged |
| User blocks partner | Equivalent to revocation plus invisibility (SH-06) |
| Account deletion requested | **All outgoing grants revoked at request time, not at purge time.** Pending requests destroyed. Partners see "account no longer available" and are told nothing further |
| Account purged | Partner-side references resolve to an inert tombstone. The departed user is rendered as "[deleted user]" in the partner's own historical records — **never their former handle** |

### 15.5 Revocation propagation

| ID | Requirement |
|---|---|
| **SH-28** | **Authorization decisions are never cached for longer than 30 seconds**, and every grant-derived cache key includes `grantVersion`, so a version bump makes stale entries *unreachable* rather than merely expiring. *Merged decision: one source specified a 60-second invalidation window. 30 seconds is adopted — with a hostile-partner and stalker threat model (AT-6, AT-9), the shorter bound is materially better and costs nothing structurally.* |
| **SH-29** | Revocation triggers an **active invalidation sweep**: delete cache keys by prefix `share:{partnershipId}:*`; cancel queued jobs referencing the grant; abort in-flight export or digest jobs for it; push a cache-invalidation signal to connected clients. |
| **SH-30** | **Background jobs re-evaluate authorization at execution time, never at enqueue time.** Job payloads carry `{grantorId, granteeId, grantId}` and the worker calls `authorize()` before reading any data. A job whose grant has been revoked exits without sending. |
| **SH-31** | A worker that cannot reach the authorization service **fails closed** — it never sends a digest containing data it could not re-authorize. |
| **SH-32** | Any artifact ever generated for a partner (rendered digest, cached series, generated image) is stored with its `grantVersion` and deleted on revocation. **Preferably no such artifact is persisted at all in v1.** |
| **SH-33** | Materialised views and pre-computed aggregations serving partner data are invalidated within the same 30-second bound. |

### 15.6 Resolved conflict — revocation completeness vs. auditability

> One source **hard-deleted** all sharing permissions on revocation to guarantee no residual access. The other retained them for auditability. Hard deletion leaves a user unable to answer *"what did my former partner actually have access to, and for how long?"* — a question that matters most in exactly the circumstances where it gets asked (AT-9).
>
> **Resolution:** the **grant** is revoked irreversibly — `revokedAt` set, access ended, every derived artifact and cache entry invalidated — while an **append-only audit record** of every grant creation, modification, and revocation is retained **independently of the grant row**, in the separate audit store, and is visible to the grantor. **No residual access; full residual accountability.**

---

## 16. Historical Data Protection

Historical completeness is Anneal's core promise, which makes historical data simultaneously the most valuable asset and the largest exfiltration target.

### 16.1 Retention policy

| Data type | Active | Soft-deleted | Hard delete | Backups |
|---|---|---|---|---|
| Entities (habits, tasks, subjects, topics, items) | Indefinite while the account is active | **30 days** in Trash | 30 days after soft delete | 35 days encrypted |
| Events / log entries | Indefinite | 30 days (cascades from parent) | 30 days after soft delete | 35 days encrypted |
| Derived aggregates and rollups | Rebuildable caches | n/a | Purged with source | Not separately retained |
| Export artifacts | **24 hours** in object storage | n/a | 24 h after generation | **Never backed up** |
| Pre-import snapshots | 30 days | n/a | 30 days | Not separately retained |
| Audit logs | **2 years** | n/a | After 2 years | 5 years cold storage |
| Authentication logs | 1 year | n/a | After 1 year | 2 years cold storage |
| Search query logs (**hashed**) | 90 days | n/a | After 90 days | **Never backed up** |
| Raw IP addresses | 30 days, then hashed | n/a | — | — |

> **Merged decision — soft-delete window.** One source paired a 30-day Trash retention with a 14-day account-deletion grace. **Both are 30 days**, so Anneal makes exactly one "you have a month to change your mind" promise (PRD RC-13).

### 16.2 Secure deletion

| ID | Requirement |
|---|---|
| **HD-01** | Historical rows are subject to **the same authorization as recent rows**. There is no archive endpoint, no legacy table, and no reporting database with weaker access control. Every derived table carries `ownerId` and is queried under the same predicates. |
| **HD-02** | Soft delete sets `deletedAt` and `deletionBatchId`. The repository base class excludes soft-deleted rows from every query; including them requires an explicit, audited flag available only to the Trash view and the purge worker. |
| **HD-03** | **Restore clears `deletedAt` for exactly the rows sharing the original `deletionBatchId` — and only those.** Rows the user deleted individually in an earlier operation stay deleted (PRD F-23). |
| **HD-04** | Hard purge runs as a dedicated worker under its own role holding `DELETE` grants **no application role has**. It purges rows past the Trash window and all rows for accounts past the deletion grace period. |
| **HD-05** | **Cascade verification:** before hard-deleting a parent, the worker verifies all children are also due for deletion. Orphans are flagged for investigation, never silently deleted. |
| **HD-06** | Hard deletion writes a **tombstone** to a separate `deletionLog` — `{tableName, recordId, ownerId, deletedAt, reason, batchId}` — enabling forensic analysis if a deletion was malicious, and enabling tombstone replay after a restore (§33). |
| **HD-07** | **Purge is verifiable.** The worker emits per-table counts, and a periodic reconciliation job asserts that **no rows exist past their purge deadline**, alerting if any are found. |
| **HD-08** | **Purge coverage extends to every derived store** — caches, pre-computed aggregates, materialised views, queue payloads, object-storage artifacts, indexes, and analytics stores. Every such store is listed in a maintained **Data Inventory**, and purge coverage of each is asserted by test. *A deletion that leaves a copy in a rollup table is not a deletion.* |
| **HD-09** | Aggregation and rollup tables are **caches, not sources of truth**, fully rebuildable from the event log, carrying `ownerId` with the same RLS policies. |
| **HD-10** | Event rows are append-only with `supersedesId` correction chains, making history **tamper-evident**: an unexplained gap or an in-place modification is detectable. |
| **HD-11** | Bulk historical access — any query returning more than 10,000 rows for a single actor, or any export — is audit-logged with counts and subject to anomaly alerting. |
| **HD-12** | No artifact may outlive its grant. Previously generated exports, digests, and cached series expire independently of the underlying data's permissions (SH-32). |

### 16.3 Protection against unauthorized historical access

| Attack vector | Defence |
|---|---|
| Direct URL access to old data (`/v1/me/habits/:id/logs?from=2020`) | Standard ownership predicate (§8.4). **No special handling for old data — identical rules apply** |
| Stale cache serving old data | Cache keys include `ownerId` and, for shared data, `grantVersion`. TTL ≤ 5 minutes for user data, ≤ 30 seconds for authorization-derived data. Eviction on any write to the source entity |
| Background aggregation containing deleted data | Aggregation jobs recompute from source, which excludes deleted rows; refreshed on a bounded schedule; covered by purge reconciliation (HD-07) |
| Backups containing deleted data | Encrypted, access-controlled, two-person restore authorization, bounded retention, **tombstone replay on restore** (§33) |
| Export containing deleted data | Exports include **soft**-deleted records with their tombstones, enabling Trash restoration. **Hard-deleted data is never included** |
| Old export artifact rediscovered | 24-hour lifecycle deletion; single-use, 15-minute pre-signed URLs; never emailed, never logged |

---

## 17. Import / Export Security

### 17.1 Export security

| ID | Requirement |
|---|---|
| **EX-01** | Export is available to the **data owner only**. No endpoint, administrative path, or partner capability exports another user's data. |
| **EX-02** | **Step-up authentication follows the single rule in §7.6**: not required under normal conditions; required on elevated-risk signals. *This is the resolution of the contradiction between the two source documents.* |
| **EX-03** | **Compensating controls apply on every export regardless of risk:** an email notification to the account owner on request **and** on download; a full audit record `{userId, requestedAt, completedAt, recordCounts, artifactSize, ipHash, deviceId, sessionId}`; volume anomaly monitoring; a single-use pre-signed URL expiring in 15 minutes; artifact deletion after 24 hours. |
| **EX-04** | Export is **asynchronous** — the request enqueues a job; the worker builds the artifact; the user is notified. Synchronous full-history export is prohibited as both a denial-of-service vector and a single-request exfiltration path. |
| **EX-05** | The artifact is written to a **private** bucket with server-side encryption, an object key containing ≥ 128 bits of entropy, and a 24-hour lifecycle rule. |
| **EX-06** | **Pre-signed URLs are never emailed and never logged.** The notification email links to an authenticated in-app page from which the download is initiated. |
| **EX-07** | **Rate limits catch only extreme abuse.** No user-perceptible throttle. A soft threshold (on the order of 20 per day) raises a monitoring event and contributes to the risk score; a hard ceiling (on the order of 50 per hour) blocks. *Merged decision: one source's acceptance criteria specified 1 export per hour while its own text said limits should not create friction — a second internal contradiction. The generous limit is adopted, with detection rather than prevention as the primary control (§7.6 rationale).* |
| **EX-08** | Export content includes **only** the requesting user's own data. Never partner data, even where shared. Relationship records include the partner's `userId` and handle only. |
| **EX-09** | Artifacts are never logged, never cached at the CDN, and never pass through the web tier's memory. The worker writes directly to storage; the client downloads directly from storage. |
| **EX-10** | Optional user-supplied passphrase encryption of the artifact is supported. If not used, the short-lived single-use URL remains the control. |
| **EX-11** | **Anomaly alerting:** an export from a session originating on a new ASN within 24 hours, an export following a password change within 1 hour, or a platform-wide export rate exceeding 3× the 7-day baseline, pages the on-call engineer. |
| **EX-12** | Export is **never gated behind payment, email verification, or account age** (AU-02, PRD IE-10). |

### 17.2 Import security — parsing

Import is the highest-risk endpoint in the System: it accepts structured, attacker-controllable data that is parsed, validated, and written to the database.

| ID | Requirement |
|---|---|
| **IM-01** | Authorization: only the owner may import into their own account. Step-up per §7.6 — **not required for `MERGE`/`IMPORT_AS_NEW` under normal conditions; always required for `REPLACE`**, which destroys data. |
| **IM-02** | File size limit **50 MB** compressed / 250 MB decompressed, with a **decompression ratio cap of 20:1** checked **incrementally during streaming**, not after — defeating zip and gzip bombs. |
| **IM-03** | `Content-Type` must be exactly `application/json`. |
| **IM-04** | **Streaming parser**, never `JSON.parse` on the whole buffer. Limits enforced during parse: nesting depth ≤ 32 (API-05), array length ≤ 500,000 per collection, string length ≤ 100,000, total keys ≤ 5,000,000, total records ≤ 1,000,000. |
| **IM-05** | **Prototype-pollution defence:** any key equal to `__proto__`, `constructor`, or `prototype` **rejects the entire import** — not silent stripping, which hides an attack. All parsed objects are created with a null prototype. |
| **IM-06** | Schema validation against the versioned Zod contract with `.strict()`. Unknown fields reject the file. An unknown or newer `schemaVersion` is rejected with a clear, non-diagnostic message; older versions pass through the migration chain. |
| **IM-07** | Parsing and validation run in a **worker process with a hard memory cap and a 60-second CPU timeout**, isolated from the request path, so a malicious file cannot exhaust the API service. |
| **IM-08** | The file is treated as untrusted **even when it came from this System's own export.** A user may legitimately hand-edit their own file, and a signature is not a substitute for validation. |
| **IM-09** | No imported content is ever `eval`'d, used to construct a regular expression (ReDoS), or used as an object key in a lookup that could shadow prototype members. |

### 17.3 Import security — content validation

| ID | Requirement |
|---|---|
| **IM-10** | Every field is validated for type, length, range, and character class. Strings are NFKC-normalised and stripped of control characters, zero-width characters, and bidirectional overrides. |
| **IM-11** | **Timestamps** must be valid ISO-8601 within `[2000-01-01, now + 1 hour]`. *Merged decision: one source rejected anything before 2020-01-01, which would refuse a legitimate migration of a decade of prior journal data — a correctness failure disguised as a control. The 2000 floor still blocks the actual threat: a year-9999 or year-0001 record that destroys every "all time" chart axis and breaks purge scheduling.* |
| **IM-12** | Numeric values must be finite and within the declared bounds for their metric. `NaN`, `Infinity`, and out-of-range values reject the file. **This is the anti-data-poisoning control for the chart engine.** |
| **IM-13** | Enum-valued fields must match the known set **exactly**; unknown values are rejected, never coerced to a default. |
| **IM-14** | **Free text is stored raw and escaped at render time.** No HTML stripping at write. *Sanitising on write makes every sanitiser bug a permanent data corruption, and output encoding is the correct layer. The System never renders user content as HTML or as Markdown with raw HTML enabled.* |
| **IM-15** | Custom-field keys must match `^[a-z][a-z0-9_]{0,39}$` and must not collide with reserved metric keys. **This closes the path from import → custom field → metric registry → query builder** (QB-04). |
| **IM-16** | Identity fields in the file — username, email, account identifiers — are **ignored entirely**. Import never sets, changes, or claims a username. |
| **IM-17** | Any future CSV import or export applies formula-injection defences on both read and write (QB-15). |

### 17.4 Import security — authorization and integrity

| ID | Requirement |
|---|---|
| **IM-18** | **All ownership fields in the file are discarded.** Every imported record is written with `ownerId` = the session user. The System never reads `ownerId`, `userId`, or `accountId` from an import file. **This single rule eliminates the privilege-escalation class (T-22).** |
| **IM-19** | Record identifiers from the file are used for deduplication **only within the importing user's own namespace**. If an incoming identifier exists but belongs to **another user**, the record receives a new server-generated identifier and internal references are remapped; it is never merged and never overwrites. **The collision is logged as a security event.** |
| **IM-20** | `createdAt` and `updatedAt` for newly created records are **server-generated**. Imported creation timestamps are never trusted for ordering or security decisions; `occurredAt`/`attributedDay` are retained for attribution (API-14). |
| **IM-21** | Conflict modes are `MERGE` (default), `REPLACE` (step-up + typed confirmation + 30-day pre-import snapshot), and `IMPORT_AS_NEW`. **The mode is chosen explicitly by the user, never inferred.** |
| **IM-22** | Import runs in a **single transaction with per-collection savepoints** and is fully rolled back on any validation or constraint failure. **Partial imports are prohibited** — a half-imported history silently corrupts every chart. |
| **IM-23** | A **dry run is mandatory**: the System validates the entire file and returns counts of records to create, update, skip, conflict, and reject, before the user confirms. The dry run writes nothing and is rate-limited identically to a real import, with consistent response timing. |
| **IM-24** | **Referential integrity is validated before commit.** Every child must reference a parent present in the file or already owned by the user. **Dangling references reject the file**, with every one identified in the dry-run report. *Merged decision: one source imported orphans as warnings and rendered them as "[Deleted Item]". That trades a loud, fixable failure for permanently corrupt data and broken charts.* |
| **IM-25** | **Quotas are generous** — on the order of 1,000,000 records per account — set so no legitimate long-term user encounters them. Limits bound abuse; they never interrupt syncing (PRD IE-22). |
| **IM-26** | Every imported row is stamped with `importBatchId` and `source = IMPORT`, making the whole import reversible as one batch for 30 days, and excluding it from the Consistency Score, milestones, and all comparative features. **This is the anti-poisoning control for gamification (T-23).** |
| **IM-27** | Import writes an audit record `{userId, mode, fileHash, sizeBytes, counts, durationMs, outcome, errors}` and notifies the account owner by email. |
| **IM-28** | A local tombstone newer than an incoming record wins in `MERGE` mode: **import must not resurrect data the user deliberately deleted** since the export. |

### 17.5 Import attack scenarios

| Attack | Defence |
|---|---|
| **JSON bomb** (deep nesting to exhaust the stack) | Streaming parser; depth ≤ 32; size cap; isolated worker with a memory ceiling |
| **Zip / gzip bomb** | Incremental 20:1 decompression ratio check during streaming (IM-02) |
| **Prototype pollution** | Reject `__proto__` / `constructor` / `prototype` outright; null-prototype objects (IM-05) |
| **XSS via imported strings** | Stored raw, escaped at render; strict CSP; no `dangerouslySetInnerHTML`; plain-text-only notes (IM-14, §18) |
| **SQL injection via imported strings** | Parameterised queries only; imported values never reach an identifier position (IM-15, DM-03) |
| **Privilege escalation via `ownerId`** | All ownership fields discarded; server rewrites from session (IM-18) |
| **Cross-user identifier collision** | New identifier assigned; never merged; logged as a security event (IM-19) |
| **Data poisoning to break charts** | Numeric range validation, timestamp bounds, enum matching (IM-11 – IM-13) |
| **Data poisoning to inflate gamification** | `source = IMPORT` exclusion from all scores and comparisons (IM-26) |
| **Replay of the same file** | Deduplication by identifier, then by natural-key hash; identical records skipped |
| **Resource exhaustion via repeated dry runs** | Dry run rate-limited identically to a real import; isolated worker; CPU timeout |
| **Timing attack on dry run** | Consistent response timing (SR-08 principle applied) |

---

## 18. Frontend Security Requirements

The frontend is **not a security boundary.** Its job is to avoid creating vulnerabilities and to avoid leaking what the backend correctly protected.

### 18.1 Injection defence and headers

| ID | Requirement |
|---|---|
| **FE-01** | **Strict, nonce-based CSP with no wildcards, no `unsafe-inline`, no `unsafe-eval`:** `default-src 'none'; script-src 'nonce-{random}' 'strict-dynamic'; style-src 'nonce-{random}'; img-src 'self' data:; connect-src 'self' https://<api-origin>; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests` |
| **FE-02** | **Trusted Types** enabled (`require-trusted-types-for 'script'`) to eliminate DOM-XSS sinks structurally. |
| **FE-03** | `dangerouslySetInnerHTML` and equivalents are **banned by lint rule with no exceptions**. Any change adding one fails CI. |
| **FE-04** | User content renders as **plain text only**. No Markdown with raw HTML, no rich text, no SVG rendering of user input. User-controlled URLs in `href`/`src` are protocol-allowlisted to `https:` — `javascript:`, `data:`, and `vbscript:` are blocked. |
| **FE-05** | Additional headers on all responses: `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, and a `Permissions-Policy` denying geolocation, camera, microphone, USB, serial, and payment. |
| **FE-06** | Subresource Integrity on any externally hosted script. **Preferred: no third-party scripts at all on authenticated routes** — no tag managers, no session-replay tools, no chat widgets. *A session-replay script on an authenticated page is, by design, a complete SENSITIVE-data exfiltration channel.* |
| **FE-07** | Third-party analytics, if used at all, run only on unauthenticated marketing routes and never receive user identifiers or content. |
| **FE-08** | **CSRF protection** on all cookie-authenticated mutations: `SameSite` cookies **plus** a double-submit or synchroniser token **plus** `Origin`/`Sec-Fetch-Site` validation. Requests missing a valid token are rejected. |

### 18.2 Client data handling

| ID | Requirement |
|---|---|
| **FE-09** | **Session tokens live in httpOnly cookies only** — never `localStorage`, never `sessionStorage`, never a JavaScript-accessible variable. *This is what reduces an XSS from token theft to session riding.* |
| **FE-10** | Offline persistence (IndexedDB) is scoped per user, encrypted at the application layer with a key derived from authentication state, and **destroyed on logout and on user switch** — making cached data unrecoverable. |
| **FE-11** | **Partner-shared data must never be persisted offline.** It is subject to instant revocation, and a local copy defeats that (AT-9, SH-28). |
| **FE-12** | No secrets in the client bundle. Any client-exposed environment variable is public by definition; a CI check greps build output for high-entropy strings and known secret patterns. |
| **FE-13** | **Source maps are not published to production**; they are uploaded privately to the error-tracking service. |
| **FE-14** | Password fields use correct `autocomplete` values so password managers work — usability here directly improves security. |
| **FE-15** | Identifiers and content must not appear in URLs where they could leak via `Referer`, history, or screenshots; `Referrer-Policy: no-referrer` is set regardless. |
| **FE-16** | **Logout invalidates the session server-side**, clears cookies, clears IndexedDB, and clears in-memory caches. Client-side-only logout is prohibited. |
| **FE-17** | The frontend handles 401, 403, and 404 uniformly and must not render different interfaces that reveal whether an object exists (§29). |
| **FE-18** | **No native browser dialogs** — `window.alert`, `window.confirm`, `window.prompt` — anywhere, enforced by ESLint rule and CI. *This is both a product requirement (PRD F-11) and a security control: native dialogs are usable in interface-redress attacks and cannot be styled or contextualised.* |
| **FE-19** | Clickjacking is prevented by `frame-ancestors 'none'` and `X-Frame-Options: DENY`. The application is never embeddable. |
| **FE-20** | Frontend dependencies are scanned in CI; critical findings block deployment (§30). |

---

## 19. Backend Security Requirements

| ID | Requirement |
|---|---|
| **BE-01** | The API service runs as a **non-root user** in a minimal container image with a read-only root filesystem, no shell in the production image, dropped Linux capabilities, and a seccomp profile. |
| **BE-02** | **Egress allowlist.** The API and workers may open outbound connections **only** to explicitly allowlisted destinations — database, cache, queue, object storage, email provider, breach-corpus API. All other egress is denied at the network layer. *This is the primary containment control against a compromised dependency exfiltrating data (T-17): a malicious package that cannot reach the internet cannot exfiltrate.* |
| **BE-03** | **No user-supplied URL is fetched server-side in v1.** If ever added: `https`-only scheme allowlist; destination-host allowlist; DNS resolution rejecting private, link-local, loopback, and multicast ranges **re-checked at connect time** (DNS-rebinding defence); redirects disabled or per-hop re-validated; cloud metadata endpoints (`169.254.169.254`) blocked; hard timeout ≤ 10 s; response size cap. |
| **BE-04** | **No shell execution with user-derived input.** `exec`/`spawn` with interpolated input is banned. If a subprocess is ever required, arguments are passed as an array, never as a shell string. |
| **BE-05** | `eval()`, `new Function()`, and `vm.runInNewContext()` are banned in production code, enforced by lint rule. |
| **BE-06** | Instance metadata service access is disabled, or IMDSv2-only with hop limit 1. |
| **BE-07** | All internal service-to-service calls are authenticated (mTLS or signed tokens) **and** authorized. The API independently validates the end-user session; it never trusts the web tier's assertion of identity. |
| **BE-08** | **Fail closed.** If the policy engine, session store, or database is unavailable, requests return 503. There is no default-allow degradation path. |
| **BE-09** | **Workers run with distinct, narrower credentials than the API.** The purge worker holds `DELETE`; the export worker holds read plus object-storage write; the digest worker holds read only. **No single credential can both read broadly and delete.** |
| **BE-10** | Health and readiness endpoints expose liveness only — no version, no dependency list, no configuration, no counts. |
| **BE-11** | **No feature flag may weaken a security control.** A flag such as "skip email verification" must not exist in production. Security controls are not flag-gated. |
| **BE-12** | Timeouts everywhere: HTTP server request timeout, database statement timeout, HTTP client timeout, job execution timeout. An unbounded operation is an availability vulnerability. |
| **BE-13** | Node processes run with an explicit memory limit; exhaustion triggers a **graceful restart**, never a crash producing a core dump containing user data. |
| **BE-14** | **Graceful shutdown** on SIGTERM: stop accepting requests → drain in-flight work (≤ 30 s) → close database connections → flush logs → exit. |
| **BE-15** | Structured concurrency limits: per-process maximum concurrent requests, and per-user caps on expensive operations (§13, §17). |

---

## 20. Database Security Requirements

**Recommended: PostgreSQL 15+** — native row-level security, strict typing, validated JSONB, mature parameterisation, and encryption at rest across all major managed providers.

| ID | Requirement |
|---|---|
| **DB-01** | The database has **no public IP** and is reachable only from the API and worker private network. Developer access requires a bastion or tunnel with individual identities. |
| **DB-02** | **Distinct least-privilege roles:** <br>• `app_rw` — `SELECT`, `INSERT`, and narrowly scoped `UPDATE` on user tables; **no `DELETE`**; no DDL <br>• `app_ro` — `SELECT` only on the read replica, statement timeout 5 s (used by the query engine, §13) <br>• `worker_purge` — `DELETE` on user tables; no broad `SELECT` <br>• `worker_export` — `SELECT` on user tables; no write to user tables <br>• `audit_writer` — `INSERT` only on the audit schema <br>• `migrator` — DDL, used only by CI; **never present in the running application** |
| **DB-03** | Credentials come from the secret manager with rotation; prefer workload identity over static credentials where the provider supports it. |
| **DB-04** | TLS required on all connections with certificate verification (`sslmode=verify-full`). |
| **DB-05** | RLS enabled and **forced** on all user tables, with the CI isolation test (DM-18 – DM-22). |
| **DB-06** | **Parameterised queries only.** A lint/CI rule forbids template-literal SQL containing interpolation outside reviewed migration files. |
| **DB-07** | Statement timeouts, `idle_in_transaction_session_timeout`, and per-role connection limits are configured. |
| **DB-08** | The audit schema is append-only; `app_rw` holds no privileges on it beyond what `audit_writer` provides. |
| **DB-09** | Encryption at rest at the storage layer, plus **application-level column encryption** for MFA secrets, recovery codes, and the email column (§26). |
| **DB-10** | Backups are encrypted **with a key distinct from the live-database key**, and backup storage lives in a **separate account or project** from production compute, so a production compromise does not grant backup access. |
| **DB-11** | **No production data in any non-production environment, ever.** Seed data is synthetic (§31). |
| **DB-12** | Query logging must not log parameter values for HIGH or SENSITIVE columns. Slow-query logs are reviewed for accidental content inclusion. |
| **DB-13** | **Migration security lint:** any migration adding a user-owned table must add `ownerId`, the RLS policy, the composite foreign key (DM-05), and the `(ownerId, …)` index — enforced by an automated check, not by reviewer memory. |

---

## 21. Caching, Queue, and Job Security

### 21.1 Cache

| ID | Requirement |
|---|---|
| **CQ-01** | **Every cache key containing user data includes the owner's `userId`.** Keys are constructed by a helper requiring an `ActorContext`; raw string keys are banned by lint rule. *Cross-user cache bleed is among the most common and most severe leaks in products of this shape.* |
| **CQ-02** | Cache keys for partner-visible data additionally include `granteeId` **and `grantVersion`**, so a permission change makes prior entries unreachable rather than merely expiring (SH-28). |
| **CQ-03** | **SENSITIVE content — notes, prompts, answers, skip reasons — is never cached outside the database.** |
| **CQ-04** | Redis requires authentication, runs on a private network, uses TLS, and has dangerous commands (`KEYS`, `FLUSHALL`, `CONFIG`) disabled or restricted. |
| **CQ-05** | **CDN caching of authenticated responses is structurally prevented:** authenticated routes emit `no-store`, and the CDN is configured to bypass cache whenever a session cookie is present. Asserted in CI against the deployed environment. |
| **CQ-06** | TTLs are short: ≤ 5 minutes for user data, ≤ 30 seconds for authorization-derived data, so any invalidation failure has a bounded blast radius. |
| **CQ-07** | Eviction is triggered on any write to the source entity, in addition to TTL expiry. |

### 21.2 Queue and background jobs

| ID | Requirement |
|---|---|
| **CQ-08** | **Job payloads carry identifiers only** — never user content, never notes, never export data. **A leaked queue must not be a data breach.** |
| **CQ-09** | Workers **re-authorize at execution time**, never at enqueue time, and **fail closed** if the authorization service is unreachable (SH-30, SH-31). |
| **CQ-10** | Jobs are idempotent, with bounded retries, exponential backoff, and a monitored dead-letter queue. DLQ contents are subject to the same content restrictions. |
| **CQ-11** | Scheduled jobs (purge, digest, reconciliation) run under **distinct credentials** and are individually rate-limited, so a misconfigured schedule cannot produce a mass operation. |
| **CQ-12** | Any job reading across many users (reconciliation, platform metrics) runs under a **read-only** role, aggregates without materialising per-user content, and has its output reviewed for aggregation that could identify an individual. |
| **CQ-13** | Job scheduling is not user-controllable in a way that permits amplification: a user cannot enqueue unbounded jobs (quotas in §17, §28). |
| **CQ-14** | **FSRS parameter optimisation runs client-side** (PRD S-17a). It is gradient descent over the user's entire review log — both compute-unbounded and a whole-history read, which is precisely the shape of workload that must not be exposed as a server endpoint. The server accepts only the **resulting 21-weight vector**, validated against a strict numeric schema (fixed array length, finite floats, per-weight range bounds) and rate-limited per account. An unvalidated weight vector is a scheduling-logic injection vector, not merely bad data. |
| **CQ-15** | If a server-side optimisation path is ever introduced it is a **hard-quota-bounded, per-user, statement-timed** job under a read-only role, reading the review log through the same ownership predicate as any other read (§8.2). It is never run on behalf of a partner. **Shared scope never includes FSRS parameters or per-item memory state** — a grant exposes study *activity*, never the model of the owner's memory. |

---

## 22. File and Object Storage Security

| ID | Requirement |
|---|---|
| **OS-01** | All buckets are private, with **public access blocked at the account level**, not merely per-bucket. Public-read ACLs must be impossible to set. |
| **OS-02** | Object keys are high-entropy and non-enumerable, and never contain usernames, email addresses, or content-derived strings. |
| **OS-03** | Server-side encryption on all buckets; export artifacts additionally encrypted with a per-artifact key where feasible. |
| **OS-04** | Pre-signed URLs: **≤ 15 minutes**, single-use where the provider supports it, scoped to `GET` on one object, generated only after a fresh authorization check, **never emailed and never logged**. |
| **OS-05** | Lifecycle rules delete export artifacts after **24 hours** and pre-import snapshots after **30 days**. |
| **OS-06** | Versioning with MFA-delete on the backup bucket, to resist ransomware and malicious deletion. |
| **OS-07** | **v1 accepts no user file uploads other than the JSON import**, which is streamed, validated, and discarded — never persisted in raw form. If uploads are added later: server-side content-type sniffing, extension allowlist, size caps, malware scanning, storage on a **separate origin** with `Content-Disposition: attachment` and `nosniff`, and **never served from the application origin** (stored-XSS via uploaded HTML or SVG). |
| **OS-08** | Bucket access logging is enabled and monitored for unusual read volume. |

---

## 23. Logging, Monitoring, and Audit Trails

### 23.1 What must never be logged

| Category | Rule |
|---|---|
| **SENSITIVE content** — notes, prompts, answers, skip reasons | **Never**, in any form, at any level, including error messages and stack traces |
| HIGH content — values, entity names, tags | Not in application logs. Permitted in the audit log **only as counts or identifiers** |
| Credentials, tokens, cookies, reset tokens, MFA secrets | **Never**, not even partially or hashed |
| Full request or response bodies | **Never** in production |
| Email addresses | Only in the audit log, only where required (e.g. login events). Elsewhere use `userId` |
| Search queries | **Hashed with a rotating daily salt only** (SR-11) |
| Raw IP addresses | Retained ≤ 30 days for abuse purposes; hashed thereafter |

| ID | Requirement |
|---|---|
| **LG-01** | Structured JSON logging with a **field allowlist**: only declared fields are emitted. A log call with an undeclared field fails type-checking — log event schemas live in `/packages/contracts` alongside API schemas. |
| **LG-02** | A final **redaction layer** applies a deny-list of key names (`note`, `notes`, `content`, `prompt`, `answer`, `password`, `token`, `secret`, `authorization`, `cookie`, `email`) plus entropy-based detection of token-shaped strings. |
| **LG-03** | Error-tracking integration strips request bodies, headers, cookies, and deny-listed fields before send; local variables in stack frames are disabled. |
| **LG-04** | **A CI test feeds fixture objects containing SENSITIVE markers through every logging path and asserts the marker never appears in output.** |
| **LG-05** | Retention: application logs 30 days; **audit logs 2 years**; authentication logs 1 year; security events 2 years. Logs are encrypted, access-restricted to on-call and security roles, and **access to logs is itself audited**. |

### 23.2 Audit log

Append-only, in a separate schema or database, written via an insert-only role.

| Event | Recorded fields |
|---|---|
| Login success/failure, logout, session revoke | `userId?`, `ipHash`, `deviceId`, `uaHash`, `outcome`, `aal` |
| Password / email / username change, MFA enrol or disable | `userId`, before/after (non-secret), `ipHash` |
| Step-up challenge issued / passed / failed | `userId`, `action`, `riskSignals`, `outcome` |
| Friend request sent / accepted / declined / blocked | `actorId`, `targetId`, `transition` |
| Grant created / modified / revoked | `grantorId`, `granteeId`, `grantId`, `scopeSummary`, `tier`, `grantVersion`, before/after |
| **Partner data access** | `granteeId`, `grantorId`, `resourceType`, **`resourceCount` — counts, never content** |
| Export requested / completed / downloaded | `userId`, `counts`, `artifactSize`, `ipHash`, `sessionId`, `riskDecision` |
| Import dry-run / committed / rolled back | `userId`, `mode`, `fileHash`, `counts`, `outcome` |
| Account deletion requested / cancelled / purged | `userId`, timestamps, row counts |
| Authorization denial | `actorId`, `route`, `resourceType`, `resourceId`, `reason` |
| Administrative / break-glass access | `operatorId`, `justification`, `ticketRef`, `duration`, queries run |
| Purge worker run | Per-table counts, deadline compliance |

| ID | Requirement |
|---|---|
| **LG-06** | Audit records are written via an **insert-only** role. **No application role can modify or delete them** (DM-14). |
| **LG-07** | Audit records are **hash-chained** — each row includes a hash of the previous row for its partition — so tampering is detectable. |
| **LG-08** | **Users can view their own security-relevant audit history** — logins, exports, grant changes, partner access counts. This is both a privacy right and the best available detection mechanism for AT-9 (PRD A-38, P-36). |
| **LG-09** | An audit-log write failure or chain break is a **P1**. |

### 23.3 Detection and alerting

| Signal | Threshold | Response |
|---|---|---|
| Authorization denials per account | > 50 in 10 min | Auto-throttle, alert |
| Distinct usernames searched per account | > 100 / day | Step-up challenge, then restrict |
| Signups per /24 or ASN | > 100 / hour | Mandatory challenge for that range |
| Friend requests per account | Above cap, or acceptance ratio < 10% over 50 requests | Throttle, then restrict |
| Platform-wide export volume | > 3× the 7-day baseline in 1 hour | **Page on-call** |
| Export from a session on a new ASN < 24 h old | Any | Alert; step-up required; notify user |
| Failed logins per account / per IP | > 10 per hour / > 100 per hour | Backoff, challenge, alert |
| Failed logins across > 10 accounts from one IP | 15 min window | WAF block 1 hour — password-spray signature |
| Rows returned to a single actor | > 10,000 in one request, or > 1M/day | Alert, investigate |
| Rate-limit rejections globally | > 1,000 / hour | Investigate — probable attack or scraping |
| 5xx rate | > 1% for 5 min | Page on-call |
| **Egress to a non-allowlisted destination** | Any | **P1 — probable supply-chain compromise** |
| **Audit-log write failure or chain break** | Any | **P1** |
| **200 response on an `AUTH_REQUIRED` route with no session** | Any | **P1 — structurally impossible; investigate immediately** |
| Cross-user identifier collision during import | Any | Security event; investigate |

### 23.4 Analytics privacy

| ID | Requirement |
|---|---|
| **AN-01** | Analytics events are defined by a **schema allowlist**: event name plus a fixed, reviewed set of non-content properties (e.g. `module`, `chartType`, bucketed `entityCount`). **Free-form property bags are prohibited.** |
| **AN-02** | User identifiers in analytics are **pseudonymous** — a salted hash of `userId`, with the salt held only by the System and never shared with any vendor. |
| **AN-03** | **No entity names, tags, note text, values, usernames, or email addresses are ever sent to analytics.** |
| **AN-04** | Analytics is self-hosted or covered by a data-processing agreement with EU residency, and is disabled entirely where consent is required and withheld. |
| **AN-05** | A CI check validates every analytics call site against the schema allowlist. |

---

## 24. Abuse Prevention and Anti-Automation Controls

> **Friction principle applied here specifically.** Anti-abuse controls are the place where security most often taxes honest users. The rule for this section: **friction escalates with risk, and starts at zero.** A first-time legitimate user encounters no challenge. Controls become visible only as risk signals accumulate.

### 24.1 Account creation

| ID | Control |
|---|---|
| **AB-01** | **Email verification gates social capability only** — searchability, sending and accepting requests. It never gates data entry, reading, charting, or export (AU-02). |
| **AB-02** | **Disposable / temporary email domains** are blocked against a maintained list refreshed weekly, with an appeal path. MX validation rejects non-deliverable domains. |
| **AB-03** | Plus-addressing and dot-variant normalisation are applied when evaluating **velocity** (not uniqueness), so `a+1@`, `a+2@` count as one identity for rate-limiting. |
| **AB-04** | **Progressive challenge.** No challenge for a first signup from a clean network. A **privacy-preserving proof-of-work** token is required once velocity or reputation signals are elevated, escalating to an interactive CAPTCHA (**Cloudflare Turnstile or hCaptcha — not a tracking-based provider**) only at high risk. *Proof-of-work first because it requires no third-party script on the authentication page (FE-06), tracks nobody, works on a small touch screen (C-9), and still imposes real cost on mass registration.* |
| **AB-05** | **Velocity limits:** 5 signups per IP per hour and 20 per day; 20 per /24 per hour; near-zero for datacenter, VPN, and Tor ASNs, which receive a mandatory interactive challenge. *Merged decision: one source specified 3 accounts per IP per 24 hours. On shared IPs — universities, offices, carrier NAT, which is the majority of mobile traffic — that limit blocks legitimate users while a distributed attacker rotates addresses trivially. The higher per-IP limit paired with subnet, ASN, and reputation signals is both more effective and less harmful.* |
| **AB-06** | **Honeypot fields** on the registration form; submissions filling them are silently rejected. |
| **AB-07** | **New-account probation** for 24 hours or until first meaningful use: reduced social caps only. **Probation never restricts data entry or export.** |
| **AB-08** | **Reputation score.** Starts at 0. Increases: email verified +10, first entity created +5, 7-day activity +10, first accepted partnership +10, 30-day activity +10. Decreases: rate-limit hit −5, blocked by another user −10, reported −10, flagged for abuse −20. **Below −20:** social features restricted (no requests, no search). **Never below zero for data access** — a user's own data is never withheld on a reputation basis (PRD A-37). |
| **AB-09** | Risk scoring inputs: email-domain reputation, IP/ASN reputation, signup velocity on the same network, challenge outcome, behavioural signals (time-to-first-action, request patterning), and outcome history. **Scores must be explainable and appealable; automated permanent bans are prohibited.** |
| **AB-10** | **Fake-account-ring detection:** cluster accounts by shared network, signup timing, request-graph shape (rings that only befriend each other), and identical behavioural fingerprints. Clusters over threshold are flagged for human review, **never auto-deleted**. |

### 24.2 Social-graph abuse

| ID | Control |
|---|---|
| **AB-11** | Request caps: 20 pending outbound at any time; 30 per 24 hours; 100 per 7 days. Lower during probation. |
| **AB-12** | **Acceptance-ratio throttling:** if the accepted-request ratio falls below 10% over the last 50 requests, the daily cap drops sharply and a challenge is required. *Mass social engineering depends on volume; ratio-based throttling targets it precisely without affecting normal users, whose requests are accepted almost always.* |
| **AB-13** | **Mass-request detection:** more than 5 requests in one hour causes subsequent requests to be **silently throttled** — accepted by the API but not delivered — so the attacker receives no signal to adapt. |
| **AB-14** | Cooldowns: 30 days after a decline; 7 days after the other party ends a partnership; never after a block. |
| **AB-15** | Accounts must be ≥ 24 hours old and email-verified to send requests. |
| **AB-16** | **No free-text on first contact** removes the phishing payload from the request itself (SH-09). |
| **AB-17** | Report and block is one action, always available, immediate, and never notifies the reported party. |
| **AB-18** | Nudges and reactions between partners are rate-limited to a small fixed number per partner per day, preventing harassment through legitimate features. |
| **AB-19** | **A specific detection rule for the pattern `request → grant obtained → immediate export attempt`**, which is the signature of a social-engineering data grab. |
| **AB-20** | **Blocking propagates synchronously to every subsystem** — search, requests, grants, notifications, digests, queued jobs — within the same request cycle. A test asserts each subsystem honours a block immediately. |

### 24.3 Scraping and enumeration

| ID | Control |
|---|---|
| **AB-21** | Edge bot management with challenges on anonymous and low-reputation traffic, never a blanket block that breaks assistive technology. |
| **AB-22** | Per-endpoint budgets tuned to human behaviour (§28), with search and availability checks the tightest. |
| **AB-23** | Detection of **"wide but shallow"** access patterns — many distinct object identifiers, few repeats — as a scraping signature, distinct from normal usage, which is few objects with many repeats. |
| **AB-24** | **Honeytokens:** a small number of decoy usernames and object identifiers that no legitimate client would request. Any access is a **high-confidence enumeration signal and pages security.** |
| **AB-25** | No endpoint returns a global count of users, entities, or activity (API-19). |
| **AB-26** | **Consistent response-time floors (200 ms)** on search, login, friend-request, and object-lookup endpoints, so timing cannot distinguish outcomes. |
| **AB-27** | Requests missing expected headers, or presenting known automation user-agents, are not blocked but are **rate-limited more aggressively** and contribute to the risk score. |
| **AB-28** | Device fingerprinting, where used, is a **coarse first-party signal only** — never canvas fingerprinting, never a third-party tracking library — and is used as a rate-limiting input, never as a blocker. |

### 24.4 Credential attacks

| ID | Control |
|---|---|
| **AB-29** | Login throttling per §7.7; breached-password rejection per §7.2. |
| **AB-30** | Account-lockout notification emails include the coarse geolocation of the failed attempts. |
| **AB-31** | Password-spray detection: failures against > 10 distinct accounts from one IP in 15 minutes → WAF block for 1 hour, plus alert. |
| **AB-32** | Credential-stuffing detection: a spike in successful logins with a **high proportion of new device fingerprints** across many accounts triggers platform-wide step-up on sensitive actions. |
