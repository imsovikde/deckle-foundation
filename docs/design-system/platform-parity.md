# Anneal — Design Requirements Document: Web + Android Parity

> **The requirement.** Anneal ships as a **mobile-first responsive web app and an Android app,
> side by side, from day one**, with the **same UI, the same placement, and the same feel** on
> both. Desktop is supported and complete, but mobile is the reference implementation.
> TypeScript everywhere; React on the web, React Native on Android.

> **Provenance.** The design system being carried across platforms is transplanted from a prior
> local project by the same author (see [`design.md`](./design.md)). This document is about how
> that system survives the crossing.

**Document set:** [`README.md`](./README.md) · [`design.md`](./design.md) ·
[`design-tokens.md`](./design-tokens.md) · [`motion.md`](./motion.md) ·
[`UI-UX.md`](./UI-UX.md) · [`data-visualization.md`](./data-visualization.md) ·
**`platform-parity.md`** (this file)

---

## Table of contents

1. [Scope, and an honest conflict with the PRD](#1-scope-and-an-honest-conflict-with-the-prd)
2. [Repository shape](#2-repository-shape)
3. [The token bridge](#3-the-token-bridge)
4. [The layout bridge](#4-the-layout-bridge)
5. [The web-only inventory](#5-the-web-only-inventory)
6. [The motion bridge](#6-the-motion-bridge)
7. [The sound bridge](#7-the-sound-bridge)
8. [Component mapping](#8-component-mapping)
9. [Navigation & the dock](#9-navigation--the-dock)
10. [What must be true on day one](#10-what-must-be-true-on-day-one)
11. [Divergences that are acceptable](#11-divergences-that-are-acceptable)
12. [Verification](#12-verification)

---

## 1. Scope, and an honest conflict with the PRD

**This document records a decision that goes beyond the current PRD, and the conflict should be
resolved explicitly rather than absorbed silently.**

| Source | Position |
|---|---|
| `PRD_Anneal.md` `NG5` | *"No native mobile app in this phase. v1 is a responsive web application (G7). Architecture must not preclude it (G8)."* |
| `PRD_Anneal.md` `AR-03` | The domain package *"is compiled for the React Native target in CI from day one… before any mobile client exists."* |
| **This requirement** | An Android client ships **alongside** the web app, not after it. |

`AR-01`–`AR-10` were written precisely so this is possible without a rewrite, and `AR-03`
already mandates the RN build in CI from day one. **What changes is the timeline, not the
architecture.**

> **Recommended action:** update `PRD_Anneal.md` `NG5` and §17.2 to reflect that the Android
> client is in scope for v1, and update `TRD_Anneal.md` §2.1 (in scope) and §4.1 (deployment
> topology) to add the mobile client as a first-class API consumer with its own session model.
> Until that edit is made, this document and `NG5` disagree, and **the PRD is formally
> authoritative.** Flagged, not silently overridden.

The TRD consequences worth naming now, because they are not free:

- **Session model.** `FE-09` puts session tokens in `httpOnly` cookies only. React Native has no
  cookie jar in the same sense; the mobile client needs a **bearer-token model backed by the OS
  keystore** (`expo-secure-store` / Android Keystore), with rotation and revocation. `TRD §7.8`
  (device and session tracking) must gain a mobile device class.
- **`FE-10`** — encrypted per-user local storage, destroyed on logout — maps to SQLite via
  `expo-sqlite` with SQLCipher, or MMKV with an encryption key held in the keystore.
- **`FE-11`** — **partner data is never persisted offline.** This is *harder* on mobile, where
  offline caching is the default expectation. It must be an explicit denylist in the mobile
  cache layer, mirroring the service-worker denylist in [`UI-UX.md`](./UI-UX.md) §11.4.
- **`FE-01`/`FE-02`** (CSP, Trusted Types) are web-only concepts; the mobile equivalent is
  disabling remote code loading and pinning the API host.

---

## 2. Repository shape

The monorepo already has the right bones (`AR-01`). One package is added:

```
packages/domain      Pure logic. ZERO I/O, no DOM, no React. Time + randomness INJECTED.
                     Builds for the React Native target in CI from day one (AR-03).
packages/contracts   Zod schemas. Shared by both clients, never duplicated (AR-06).
packages/policy      Sharing/authorization policy. Client-side UX prediction ONLY.
packages/sdk         Typed API client. Web today, mobile too — unchanged (AR-05).

packages/design      ★ NEW — the single source of truth for tokens, springs, and sound
                     presets, as plain TypeScript data. No CSS, no StyleSheet, no
                     platform imports. Consumed by both clients.

apps/web             Next.js. Vercel + Cloudflare Workers.
apps/mobile          ★ NEW — Expo / React Native. Android first, iOS later.
```

**`packages/design` is the mechanism that makes parity possible.** Every value in
[`design-tokens.md`](./design-tokens.md) lives there once, as data:

```ts
// packages/design/src/tokens.ts — no CSS, no StyleSheet, no platform imports
export const light = {
  background: "#f7f6f2", surface: "#ffffff", surfaceRaised: "#fbfaf7",
  border: "#e8e4da", borderStrong: "#d9d4c7",
  foreground: "#1a1a18", foregroundWeak: "#6b6863", foregroundFaint: "#9c978c",
  accentOrange: "#f07216", accentAmber: "#ffb26b", accentPink: "#ff5e8a",
  accentBlush: "#f9c3d2", accentLilac: "#d6c5db", accentInk: "#a8480a",
} as const;

export const dark = { /* … */ } as const;

export const spring = {
  enter:  { visualDuration: 0.5, bounce: 0.3 },
  settle: { visualDuration: 0.4, bounce: 0.15 },
  press:  { stiffness: 520, damping: 20 },
  control:{ stiffness: 420, damping: 32 },
  /* … */
} as const;
```

- The **web** generates `globals.css` custom properties from this at build time.
- The **mobile** app consumes it directly, or feeds it to NativeWind.
- **A colour changed in one place changes on both platforms.** A hex code written twice is a
  parity defect.

Same package holds the entity palette, `fnv1a`, `mixHex`, `resolveSwatch`, `resolveTextureIndex`
— all already pure (`design-tokens.md` §3) — and the sound preset table (§7).

---

## 3. The token bridge

| Web | Mobile | Notes |
|---|---|---|
| CSS custom properties in `:root` / `.dark` | A theme object from `packages/design`, provided by context | Same values, same names |
| Tailwind v4 `@theme inline` | **NativeWind v4** — same utility class names | `bg-surface`, `text-foreground-weak`, `rounded-2xl` all work on both |
| `color-mix(in srgb, …)` | **Precompute at build time** | No `color-mix` in RN. The Activity Grid intensity ramp and `.accent-tint` must be flattened to hex arrays |
| `linear-gradient` | `expo-linear-gradient` | `.accent-fill` becomes a `<LinearGradient>` with the same three stops and angle |
| `conic-gradient` (`.beam-accent`) | `react-native-skia` sweep gradient | See §5 |
| `box-shadow` | `elevation` (Android) + `shadowColor/Offset/Opacity/Radius` | Android elevation is coarser; map `shadow-lg` → `elevation: 6`, `shadow-2xl` → `elevation: 16` |

**NativeWind v4 is the recommendation**, because it lets the same utility class strings appear
in both codebases. That is what keeps "same UI" cheap to maintain rather than a promise
re-litigated every sprint.

---

## 4. The layout bridge

Every layout number in [`UI-UX.md`](./UI-UX.md) survives, but the *mechanism* changes.

| Web | Mobile |
|---|---|
| `min-h-dvh`, `pt-14 pb-28` | `SafeAreaView` + `contentInset` on the scroll view |
| `env(safe-area-inset-*)` | `react-native-safe-area-context` — same mental model, better API |
| `position: fixed` chrome | Absolutely positioned siblings **outside** the scroll view |
| `max-w-5xl mx-auto` | `maxWidth: 1024, alignSelf: "center"` — matters on tablets and foldables |
| Media queries / `@custom-variant` | `useWindowDimensions()` + a `useBreakpoint()` hook from `packages/design` |
| `hover-hover` | `Platform.OS === "web"` — a compile-time constant |
| `coarse` | Always true on mobile |

> **The rule that keeps this honest (`AR-09`):** presentation components **receive** their
> environment as props or context. A component calling `window.matchMedia` inline is a
> portability defect, not a shortcut. Write `useBreakpoint()` once in `packages/design` with a
> web implementation and an RN implementation behind one signature.

**Scroll padding is the highest-frequency bug** on both platforms: the fixed dock hides the
last row. Web uses `pb-28`; mobile uses `contentInset`/`contentContainerStyle.paddingBottom`.
Both must be derived from the same `DOCK_HEIGHT` constant in `packages/design`.

---

## 5. The web-only inventory

Every web-only primitive used in the design system, its RN equivalent, and the risk. This is
the `AR-09` flagging the brief requires.

| Web primitive | Used for | RN equivalent | Risk |
|---|---|---|---|
| `backdrop-filter: blur()` | Dock, scrims (`design.md` §9.1) | `expo-blur` (`BlurView`) | **Low** — legibility never depends on it |
| CSS `mask-image` | Entity doodle icons (`design.md` §11.2) | `react-native-svg` with `fill={color}`, or `MaskedView` | **Low** — but the icon pipeline must emit SVG components, not `.svg` URLs. Use `react-native-svg-transformer` |
| `conic-gradient` + `@property` | `.beam-accent` | `react-native-skia` `SweepGradient` + a shared value for the angle | **Medium** — the only fully bespoke port. It appears once per screen |
| Canvas 2D | The five entity textures (`design.md` §4.3) | **`react-native-skia`** — same imperative drawing model, so the five renderers port nearly 1:1 | **Medium** — the shared 30 fps ticker becomes a Skia clock |
| `color-mix()` | Intensity ramp, `.accent-tint` | Precompute at build time (§3) | **Low** |
| `env(safe-area-inset-*)` | Fixed chrome | `react-native-safe-area-context` | **Low** |
| `content-visibility` | Long lazy lists | `FlashList` windowing | **Low** — RN's answer is better |
| `position: fixed` | Dock, chrome | Absolute siblings outside the scroll view | **Low** |
| `prefers-reduced-motion` media query | The whole reduced-motion contract | `AccessibilityInfo.isReduceMotionEnabled()` + `addEventListener` | **Low** — same semantics, event-based |
| `prefers-color-scheme` | Theme default | `useColorScheme()` | **Low** |
| `navigator.vibrate` | Haptics | **`expo-haptics`** | **Low** — RN's is richer |
| **Web Audio API** | The entire sound engine | **None.** See §7 | **HIGH** |
| View Transitions API | — | — | **N/A — not used**, deliberately |
| `dangerouslySetInnerHTML` | — | — | **N/A — banned** (`FE-03`) |
| Service worker | Offline shell | RN is offline by nature; the cache layer replaces it | **Low**, but see `FE-11` in §1 |

---

## 6. The motion bridge

| Web | Mobile |
|---|---|
| `motion/react` | **Reanimated 3** + **React Native Gesture Handler** |
| `spring.press = { stiffness: 520, damping: 20 }` | `withSpring(v, { stiffness: 520, damping: 20 })` — **identical constants** |
| `{ visualDuration, bounce }` | Convert once in `packages/design` (see below) |
| `layoutId` shared layout | `SharedTransition` / a measured `layout` prop |
| `AnimatePresence` | `entering` / `exiting` layout animations |
| `whileHover` | Omitted — no hover on touch |
| `whileTap={{ scale: 0.92 }}` | `Gesture.Tap()` driving a shared value |
| `useReducedMotion()` | `AccessibilityInfo.isReduceMotionEnabled()` |

**Stiffness/damping springs port with identical numbers.** The `visualDuration`/`bounce` form
does not exist in Reanimated, so `packages/design` exports both forms:

```ts
// packages/design/src/springs.ts
export const spring = {
  enter: {
    web:    { type: "spring", visualDuration: 0.5, bounce: 0.3 },
    native: { stiffness: 190, damping: 17, mass: 1 },   // fitted to the same response
  },
  press: {
    web:    { type: "spring", stiffness: 520, damping: 20 },
    native: { stiffness: 520, damping: 20, mass: 1 },   // identical
  },
} as const;
```

**The `native` values for `visualDuration`/`bounce` springs must be fitted and then verified by
recording both platforms**, not converted by formula and assumed. `motion.md` §13.6 requires a
trace; the mobile equivalent is a Reanimated performance trace at 4× throttle.

**Two RN rules from `vercel-react-native-skills` that apply directly:**

- `animation-gpu-properties` — animate only `transform` and `opacity` on the UI thread.
  **This makes the chart-bar `height` animation** (`motion.md` §11 note 1) **web-only.** On
  mobile, bars animate `transform: scaleY()` from a bottom origin. Visually identical, and it
  runs on the UI thread instead of triggering layout.
- `animation-derived-value` — use `useDerivedValue` for computed animations rather than
  recomputing in render.

Also applicable: `list-performance-virtualize` (FlashList for the log-entry lists and Trash),
`ui-pressable` (`Pressable` over `TouchableOpacity`), and `navigation-native-navigators`.

---

## 7. The sound bridge — the highest-risk item

The web engine synthesises every sound at play time from oscillators and filtered noise
(`motion.md` §8.1). **React Native has no Web Audio API and cannot do this.**

### 7.1 The decision

**Pre-render at build time.** A build script runs the *same* preset definitions through an
`OfflineAudioContext` under Node, and emits short audio files as RN assets.

```
packages/design/src/sound/presets.ts   ← plain data, NO Web Audio types in the signature
        │
        ├─ web:    rendered live at play time (Web Audio)
        └─ mobile: rendered at build time → assets/sound/*.m4a → expo-audio
```

**Loses:** per-play jitter. **Mitigation:** render **4 variants per preset** with different
jitter seeds and cycle them at play time. Indistinguishable in practice from live jitter, and
the whole catalogue is well under 400 KB at 64 kbps mono.

**Rejected alternatives:** a native synthesis module (highest fidelity, highest cost — revisit
only if the pre-rendered set proves audibly mechanical); and a reduced mobile catalogue
(**rejected outright** — it would break `F-01`'s four-way completion/partial/skip/slip
distinction on the platform where most logging happens).

### 7.2 The constraint that keeps this option open

> **The preset table must contain no Web Audio types in its signature.**
> A table typed against `OscillatorType` or `BiquadFilterType` has already made the choice by
> accident and will not import into `packages/design` under the domain-purity check.

Use plain string unions instead:

```ts
type Waveform   = "sine" | "square" | "sawtooth" | "triangle";
type FilterKind = "lowpass" | "highpass" | "bandpass" | "notch";
```

### 7.3 Haptics

`expo-haptics` covers `motion.md` §8.4 directly and is **richer than the web API** — it exposes
impact styles (`Light`/`Medium`/`Heavy`) and notification types rather than raw millisecond
patterns. Map:

| Anneal pattern | Web | Expo |
|---|---|---|
| `8 ms` | `vibrate(8)` | `impactAsync(Light)` |
| `14 ms` | `vibrate(14)` | `impactAsync(Medium)` |
| `[6, 30, 6]` | `vibrate([6,30,6])` | `notificationAsync(Warning)` |
| `[10, 40, 10]` | `vibrate([10,40,10])` | `notificationAsync(Success)` |

### 7.4 The tactile layer

The document-level pointer binder (`motion.md` §8.1) has no RN equivalent — there is no
document. **On mobile it becomes a wrapped `Pressable`** exported from `packages/design`:

```tsx
<Tactile onPress={…} commit>   {/* plays ui.press on pressIn, ui.release on pressOut */}
```

Every interactive element in the mobile app uses it. Same sounds, same feel, different
plumbing. On web, `<Tactile>` renders a plain element and the document binder handles it — one
component name, two implementations.

---

## 8. Component mapping

| Anneal component | Web | Mobile |
|---|---|---|
| Dock | `fixed` pill + `backdrop-blur-xl` | Absolute `BlurView` pill above the tab area |
| Top chrome | `fixed` chips | Header row inside `SafeAreaView` |
| House card | `div.rounded-2xl.border` | `View` with `borderRadius: 16`, elevation |
| Stat tile | `div` + `font-serif` numeral | Same, Fraunces via `expo-font` |
| Bottom sheet | `motion` drag + `AnimatePresence` | `@gorhom/bottom-sheet` — native feel, snap points |
| Centred dialog | Portal + scrim | `Modal` with a custom backdrop (**not** an OS alert) |
| Command palette | Full-height sheet below `md` | A screen, pushed on the native stack |
| Activity Grid | SVG `role="grid"` | `react-native-svg`, same geometry |
| Charts | Recharts | **`victory-native` (Skia)** or hand-built Skia — see below |
| Entity textures | Canvas 2D | `react-native-skia` |
| Doodle icons | `mask-image` | `react-native-svg` |
| Hold-to-confirm | SVG ring + `motion` value | `react-native-svg` + Reanimated shared value |
| Undo strip | `fixed` + countdown rail | Absolute view + Reanimated width |
| Toasts / alerts | Custom only (`F-11`) | Custom only — **never `Alert.alert()`** |

> **`F-11` on mobile.** The rule bans `window.alert/confirm/prompt`. Its mobile counterpart is
> **`Alert.alert()` and any OS-provided action sheet used for confirmation.** They cannot be
> contextualised, cannot state a concrete consequence (`F-14`), and cannot control focus order
> (`F-15`). **Add `Alert.alert` to the CI ban list** alongside the web dialogs when
> `apps/mobile` lands.

**Charts** are the largest mobile port. Recharts is DOM/SVG and does not run on RN.
`victory-native` (Skia-backed) is the recommendation. The five specimens in
[`data-visualization.md`](./data-visualization.md) §5 — stat tile, daily bars, stacked bar,
ranked breakdown, forecast bars — are **flex + animated spans, not Recharts**, so they port
almost directly and cover most of the product. Only the Insights builder's chart types need
`victory-native`.

---

## 9. Navigation & the dock

The dock is the product's identity and its `ZF-7` guarantee, so it must survive.

| Concern | Web | Mobile |
|---|---|---|
| Dock | Floating pill, `fixed` | **A custom floating pill**, not a stock tab bar |
| Router | Next.js App Router | **Expo Router** — file-based, same mental model |
| Back | Browser/gesture back | Hardware and gesture back, mapped to the same route stack |
| Deep links | URLs | `anneal://` scheme + App Links, **carrying intent only, never identifiers** (`FE-15`) |
| Nav rail at 320 px | `.rail` horizontal scroll | `ScrollView horizontal` with `snapToAlignment` |

**Do not use the stock Android bottom tab bar.** It would be the one place the two platforms
visibly diverge, and the dock — with its streak indicator, quick-add, action orb, and companion
glyph — is not expressible as a tab bar. Build the pill as a custom component from
`packages/design` and mount it above the navigator.

`navigation-native-navigators` from the Vercel RN skill still applies to the *stack* underneath
(use native stack for screen transitions); it is the tab bar specifically that is replaced.

---

## 10. What must be true on day one

These are the parity gates. Each is checkable.

1. **`packages/design` exists** and every token, spring, and sound preset lives there once.
   A hex code written twice is a defect.
2. **`packages/domain` builds and its full test suite passes for the RN target in CI**
   (`AR-03`) — this already exists as `build:rn` and must stay green.
3. **`packages/contracts` is consumed by both clients** (`AR-06`). No duplicated schema.
4. **`packages/sdk` is the only data path for both** (`AR-05`). No business rule lives in
   `apps/web` or `apps/mobile` alone.
5. **The mobile session model is specified in the TRD** before the first authenticated mobile
   screen ships (§1).
6. **`FE-11` is enforced in the mobile cache layer** — partner data never persisted, explicit
   denylist.
7. **`Alert.alert` is on the CI ban list** alongside `window.alert/confirm/prompt`.
8. **The dock renders identically** on web at 375 px and on an Android device of the same
   width — same order, same sizes, same colours.
9. **One screenshot pair per screen** is committed to the repo as a parity baseline
   (§12).
10. **Fraunces and Inter are bundled** on mobile via `expo-font` with a config plugin
    (`fonts-config-plugin`), not fetched at runtime.

---

## 11. Divergences that are acceptable

Parity means *the same design*, not pixel-identical rendering. These differences are expected
and must not be "fixed":

| Divergence | Why it is fine |
|---|---|
| Font rasterisation and hinting | OS-level. Same face, same metrics |
| Shadow softness | Android `elevation` is coarser than CSS `box-shadow`. Match the *level*, not the blur radius |
| Scroll physics and overscroll | Native scroll must feel native. Never override it |
| Keyboard avoidance | Handled by the OS. The `short` variant's web behaviour is the web's answer to the same problem |
| Native back gesture | An improvement, not a divergence |
| Text selection and context menus | OS-level |
| Ripple on Android press | **Suppress it.** The press transform + `ui.press` sound is the feedback; a Material ripple on top would be a second, foreign feedback language |

**Not acceptable:** different colours, different spacing, different component order, a feature
present on one platform and absent on the other (PRD `G7` — no feature hidden or degraded on
any viewport, extended here to any platform), or a different navigation model.

---

## 12. Verification

1. **Token diff** — assert at build time that the generated web CSS custom properties and the
   mobile theme object have identical keys and values. A unit test in `packages/design`.
2. **Screenshot parity** — one pair per screen (web at 375 × 812, Android at the same logical
   size), committed as a baseline. Reviewed on every design change. This is the only reliable
   defence against slow drift.
3. **Spring parity** — record both platforms performing the same interaction and compare
   settle time and overshoot. Fitted `native` values are verified, never assumed (§6).
4. **Sound parity** — pre-rendered assets A/B'd against live web synthesis. If a preset sounds
   mechanical after 20 repeats, add jitter variants (§7.1).
5. **Muted parity, both platforms** — sound and haptics off; every `motion.md` §8.3 event still
   produces a visible change (`F-09`).
6. **Reduced motion, both platforms** — OS setting on; no flash of the pre-animation state.
7. **`AR-03` gate** — `packages/domain` RN build and tests green in CI. If this ever goes red,
   parity is already broken even if both apps still run.
8. **Feature parity checklist** — every area in [`UI-UX.md`](./UI-UX.md) §5 reachable and fully
   functional on both, with the same number of interactions.

> `AR-03` is the rule that silently dies if nobody watches it. Everything in this document
> depends on it staying green.
