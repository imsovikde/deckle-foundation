# Architecture

Source of truth: `TRD_Anneal.md` §4 and `PRD_Anneal.md` §16. This file is the working summary — read the originals before implementing.

## The shape

```
Browser / (future) React Native
        │  httpOnly cookie session          bearer token
        ▼
   apps/web  ── Next.js on Vercel AND Cloudflare Workers
             ── Backend-for-Frontend ONLY. Holds a session cookie and an API
                base URL. Holds NO database credential, NO object-storage write
                key, NO email-provider key.
        │  HTTPS, per-request user token
        ▼
   apps/api  ── long-running Node service. AUTHORITATIVE.
             ── the only tier with database credentials.
        │  private network only, no public IPs below this line
        ▼
   PostgreSQL 15+ (primary + replica) · Redis · queue · object storage · audit log
                                                              ▲
                                                     apps/worker (own creds)
```

## Why the API is separate (TRD §4.3 — resolved decision)

Collapsing the web tier and the data plane into one Vercel deployment would make a single compromised frontend dependency a direct database compromise. It also means every pull-request preview is live compute that can inherit production environment variables. The extra operational complexity is accepted deliberately; blast-radius reduction wins.

**Consequence you will hit in practice:** you cannot "just add a Prisma call" in an `apps/web` route handler. Data goes `apps/web` → HTTP → `apps/api` → repository → Postgres. Always.

## Package boundaries

| Package | Contains | Must never |
|---|---|---|
| `packages/domain` | Streaks, occurrence-state derivation, recurrence expansion, FSRS scheduler + optimiser, metric-event construction, validation | Import `fs`/`node:*`/`react`/`next`; touch `window`, `document`, `process`, `Buffer`, `fetch`; call `Date.now()` or `Math.random()` |
| `packages/contracts` | Zod schemas for every request and response, inferred types, OpenAPI generation | Contain business logic or platform code |
| `packages/policy` | Sharing-permission definitions and the evaluation engine | Be treated as authoritative on the client |
| `packages/sdk` | Generated typed API client | Contain hand-written business rules |
| `apps/web` | Rendering, interaction, BFF route handlers | Hold a secret beyond the requesting user's scope; contain logic a mobile client would need |
| `apps/api` | Services, repositories, the authorization choke point | Let a route handler touch the database directly |
| `apps/worker` | Purge, export, FSRS parameter fitting | Share credentials with `apps/api` |

### The ten rules that keep React Native possible (PRD §16.1)

`AR-01` package boundary · `AR-02` domain imports nothing platform-specific · `AR-03` domain compiles and tests for the RN target in CI **from day one, before any mobile client exists** · `AR-04` domain is pure and deterministic, time and randomness injected · `AR-05` the API is the only data path · `AR-06` contracts are shared, never duplicated · `AR-07` storage sits behind an adapter · `AR-08` no local-only state the server cannot reconstruct · `AR-09` presentation separated from logic · `AR-10` API versioned from v1, additive-only within a version.

`AR-03` is the one that silently dies if nobody watches it. The `build:rn` task in `packages/domain` exists for exactly this reason — keep it in CI.

`AR-04` is what makes three separate things work: identical results on web/server/mobile, event replay, and derived-data rebuild. Injected `Clock` and `IdSource` interfaces are already declared in `packages/domain/src/index.ts`.

## Request pipeline in `apps/api` (TRD §4.2)

Ten ordered layers, none skippable, none allowed to assume a previous layer ran:

1. Edge/WAF → 2. Rate limiter → 3. CORS → 4. Authentication → 5. Route policy check (deny-by-default manifest) → 6. Request validation → 7. **Authorization choke point** → 8. Business logic → 9. Repository (authorization predicate embedded in the query) → 10. Response serialization through explicit DTOs.

Authentication is verified in middleware **and again** in the handler. Middleware gets bypassed by routing edge cases, rewrites, and framework CVEs.

The choke point returns `{ rowFilter, fieldMask }` or denies. There is no path around it.

## Data model invariants (TRD §11.1)

- UUID v7 primary keys, client-generated.
- Every user-owned table has a non-nullable `ownerId`. There is no nullable-owner table.
- Every query on a user-owned table carries `ownerId` in its predicate.
- Composite indexes lead with `ownerId` — an accidental unfiltered scan is then visibly slow, which is a deliberate performance canary for a missing predicate.
- Cross-entity foreign keys are composite on `(ownerId, parentId)` → `(ownerId, id)`, making cross-tenant references **structurally impossible at the database level**.
- `createdAt` / `recordedAt` are always server-generated. Client times live in separate `client*` / `occurredAt` columns and never drive a security decision.
- Soft delete via `deletedAt` + `deletionBatchId`. The repository base class excludes them by default.
- **No `ON DELETE CASCADE`.** Cascades run in the application layer so they are audited, permission-checked, batch-tagged, and restorable.
- Event and log tables are append-only at the application layer: corrections write a new row with `supersedesId`. Hard deletion belongs solely to the purge worker under a separate role.
- Every record carries `revision`, `schemaVersion`, and a reserved `syncMeta` — established now so the v2 sync engine needs no migration.

## Derived, never stored

Streaks, adherence, "overdue", review debt, and retention are **computed from the event log**. They are never the source of truth. Any correction to history must produce a fully consistent recomputation. If you find yourself adding a `currentStreak` column, stop and re-read PRD §1.4 principle 3.
