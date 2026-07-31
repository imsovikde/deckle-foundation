# Anneal — Design Requirements Document: Web + Android Parity

> **This file supersedes the transplant-era version of `platform-parity.md`.** §1's PRD conflict was
> **resolved on 2026-07-31** — `NG5` is withdrawn and `AR-11` puts Android in v1; §1 is kept as the
> decision record. The security delta in §1.2 is still outstanding.
> What changed: the `packages/design` shape and its token values (§2–§3), the web-only inventory
> (§5, two entries removed and three added), the sound bridge now binding the sound *design* as
> well as the build (§7), and the mobile verification gates (§12).

> **The requirement.** Anneal ships as a **mobile-first responsive web app and an Android app,
> side by side, from day one**, with the **same UI, the same placement and the same feel** on both.
> Desktop is supported and complete, but mobile is the reference implementation and wins every
> trade-off. TypeScript everywhere; React on the web, React Native on Android.

> **What is being carried across.** Anneal's **visual identity is its own**, authored in
> [`design.md`](./design.md). Its **motion physics and layout mechanics are inherited** from a
> shipped reference model by the same author. This document is about how both survive the crossing
> — and about the one place where they cannot (§7).

**Document set:** [`README.md`](./README.md) · [`design.md`](./design.md) ·
[`design-tokens.md`](./design-tokens.md) · [`motion.md`](./motion.md) ·
[`UI-UX.md`](./UI-UX.md) · [`data-visualization.md`](./data-visualization.md) ·
**`platform-parity.md`** (this file)

---

## Table of contents

1. [Scope — the PRD conflict, now resolved](#1-scope--the-prd-conflict-now-resolved)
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

## 1. Scope — the PRD conflict, now resolved

> ## ✅ RESOLVED 2026-07-31. Android ships in v1. This section is kept as the decision record.

**This document once recorded an intention that went beyond the PRD. The PRD has since been amended
to match it.**

| Source | Position |
|---|---|
| ~~`PRD_Anneal.md` `NG5`~~ | ~~*"No native mobile app in this phase."*~~ **Withdrawn** — `PRD_Anneal.md` §2.3 |
| **`PRD_Anneal.md` `AR-11`** | **`apps/mobile` (Expo / React Native) is a v1 target** — same features, same placement, same feel, no capability hidden or degraded on either platform |
| `PRD_Anneal.md` `AR-03` | The domain package *"is compiled for the React Native target in CI from day one… before any mobile client exists."* Unchanged, and still the gate that keeps `AR-11` honest |
| **This document** | An Android client ships **alongside** the web app. No longer aspirational |

**Status: resolved.** `AR-11` supersedes `NG5`. `PRD_Anneal.md` §17.2 is relabelled *promoted to v1*.
Build sequencing lives in [`docs/roadmap.md`](../roadmap.md) — Android is **slice S18**, trailing the
web slices it mirrors, which is a scheduling choice and not a downgrade of `AR-11`.

### 1.1 The distinction that still matters

The two asks inside "Android from day one" both hold now, but they are still *separately verifiable*
and the first remains the precondition for the second:

| Ask | Status |
|---|---|
| **Architecture readiness** — the domain builds and tests for RN in CI; tokens, springs and sounds live in one shared package; no web-only assumption leaks into shared code | ✅ Required by `AR-01`–`AR-10`; `AR-03` mandates the CI gate *before any mobile client exists*. Everything in §2–§9 is this ask, and it is enforced from slice S5 onward |
| **`apps/mobile` shipping in v1** — a real Android client in the v1 release | ✅ **Required by `AR-11`.** Delivered in slice S18 |

**Nothing in this document changed when the conflict closed** — which was the point of writing it as
a split. The architecture was already ready; the amendment only removed the prohibition.

### 1.2 What the TRD amendment must still cover

**⚠ Still outstanding.** `AR-11` resolved the *product* question. The *security* delta below has not
been written into the TRD, and `TRD_Anneal.md` §35 — *Future Mobile / React Native Compatibility* —
is one of the fifteen sections missing from the truncated TRD (see [`docs/roadmap.md`](../roadmap.md)
`OD-1`). **Slice S18 is marked `BLOCKED-ON-TRD §35` for exactly this reason.** Recorded here so the
decision is informed rather than discovered:

- **Session model.** `FE-09` puts session tokens in `httpOnly` cookies only. React Native has no
  cookie jar in the same sense; the mobile client needs a **bearer-token model backed by the OS
  keystore** (`expo-secure-store` / Android Keystore), with rotation and revocation.
  `TRD §7.8` (device and session tracking) must gain a mobile device class.
- **`FE-10`** — encrypted per-user local storage, destroyed on logout — maps to SQLite via
  `expo-sqlite` with SQLCipher, or MMKV with an encryption key held in the keystore.
- **`FE-11`** — **partner data is never persisted offline.** This is *harder* on mobile, where
  offline caching is the default expectation. It must be an explicit denylist in the mobile cache
  layer, mirroring the service-worker denylist in [`UI-UX.md`](./UI-UX.md) §11.4.
- **`FE-01`/`FE-02`** (CSP, Trusted Types) are web-only concepts; the mobile equivalent is
  disabling remote code loading and pinning the API host.
- **`F-11`** must extend to `Alert.alert()` and OS action sheets (§8).

**None of these are design decisions.** They are security and architecture decisions, they belong
to the TRD, and this document does not make them.

---

## 2. Repository shape

The monorepo already has the right bones (`AR-01`). One package is added:

```
packages/domain      Pure logic. ZERO I/O, no DOM, no React. Time + randomness INJECTED.
                     Builds for the React Native target in CI from day one (AR-03).
packages/contracts   Zod schemas. Shared by both clients, never duplicated (AR-06).
packages/policy      Sharing/authorization policy. Client-side UX prediction ONLY.
packages/sdk         Typed API client. Web today, mobile too — unchanged (AR-05).

packages/design      ★ NEW — the single source of truth for every colour, spring, radius,
                     spacing step, breakpoint and sound preset, as plain TypeScript data.
                     No CSS, no StyleSheet, no platform imports. Consumed by both clients.

apps/web             Next.js. Vercel + Cloudflare Workers.
apps/mobile          ★ Expo / React Native. Android first, iOS later. Gated on §1.
```

**`packages/design` is the mechanism that makes parity possible**, and it is now the *first*
landing point for the colour system rather than a downstream consumer of it. Full module layout and
contents in [`design-tokens.md`](./design-tokens.md) §1:

```
packages/design/
  src/  color.ts · motion.ts · space.ts · sound.ts · type.ts · index.ts
  scripts/
    emit-css.ts     → apps/web/src/app/globals.css     (build step, never hand-edited)
    emit-native.ts  → apps/mobile/theme.ts             (NativeWind v4 consumption)
```

- The **web** generates its `globals.css` custom properties from this at build time.
- The **mobile** app consumes it directly, or feeds it to NativeWind.
- **A colour changed in one place changes on both platforms. A hex code written twice is a parity
  defect.**

The same package holds the entity palette, `fnv1a`, `mixHex`, `resolveSwatch`,
`resolveTextureIndex` — all already pure — the quantity-ramp function (§3), and the sound preset
table (§7).

> **`pnpm verify` fails if `globals.css` differs from the emitter's output.** That check is what
> makes "never hand-edit" enforceable rather than aspirational (§12 gate 1).

---

## 3. The token bridge

| Web | Mobile | Notes |
|---|---|---|
| CSS custom properties in `:root` / `.dark` | A theme object from `packages/design`, provided by context | Same values, same names |
| Tailwind v4 `@theme inline` | **NativeWind v4** — same utility class names | `bg-surface`, `text-foreground-weak`, `rounded-2xl` all work on both |
| `color-mix(in oklab, …)` | **The exported pure function** `rampColor(i, theme)` | No `color-mix` in RN. The quantity ramp and `.accent-tint` resolve through the same function on both platforms — see below |
| `mask-image` + `currentColor` (`.grain-field`) | `react-native-svg` `<Svg>` with a `fill` prop | The motif is one static asset; it ports as an SVG component |
| `box-shadow` | `elevation` (Android) + `shadowColor/Offset/Opacity/Radius` | Android elevation is coarser; map `shadow-lg` → `elevation: 6`, `shadow-2xl` → `elevation: 16` |
| `font-variation-settings: "wdth"` | `fontVariationSettings` on Android API 26+ | The narrow-instead-of-truncate behaviour ([`design.md`](./design.md) §6.1). See §11 for the fallback |

**NativeWind v4 is the recommendation**, because it lets the same utility class strings appear in
both codebases. That is what keeps "same UI" cheap to maintain rather than a promise re-litigated
every sprint.

### 3.1 The quantity ramp is a function, not a CSS feature

This is the single most-used derived colour in the product — every Activity Grid cell depends on it
— and it is the one place where a naïve port would silently produce a different picture on each
platform.

```ts
// packages/design — ONE implementation, both platforms.
// The formula is INHERITED VERBATIM. The OKLab interpolation is Anneal's.
export const intensity  = (n, max) => n === 0 ? 0 : Math.min(1, 0.25 + (n / Math.max(1, max)) * 0.75);
export const rampColor  = (i, theme) => mixOklab(color[theme]["accent-ember"], color[theme].border, i);
```

Web may use `color-mix(in oklab, …)` for the common case **only because it produces the same
result**; the five golden bucket values in [`design-tokens.md`](./design-tokens.md) §1.2 are
asserted by a test in `packages/design`, so a divergence between the CSS path and the function path
fails CI rather than shipping.

**Why this matters more than it looks:** `srgb-linear` interpolation collapses the dark theme's top
two buckets to ΔE2000 **3.37** — below perceptibility ([`design.md`](./design.md) §3.7). A mobile
implementation that reached for a naïve `mix()` would make a 4-of-5 day and a 5-of-5 day identical
on Android and distinct on web. That is exactly the class of drift this package exists to prevent.

---

## 4. The layout bridge

Every layout number in [`UI-UX.md`](./UI-UX.md) survives, but the *mechanism* changes.

| Web | Mobile |
|---|---|
| `min-h-dvh`, `pt-14 pb-28` | `SafeAreaView` + `contentInset` on the scroll view |
| `env(safe-area-inset-*)`, **all four** ([`UI-UX.md`](./UI-UX.md) §9.3) | `react-native-safe-area-context` — same mental model, better API, all four insets by default |
| `--vvh` from the VisualViewport API ([`UI-UX.md`](./UI-UX.md) §9.1) | `KeyboardAvoidingView` + `useAnimatedKeyboard()` — the OS solves this properly |
| `position: fixed` chrome | Absolutely positioned siblings **outside** the scroll view |
| `max-w-5xl mx-auto` | `maxWidth: 1024, alignSelf: "center"` — matters on tablets and foldables |
| Media queries / `@custom-variant` | `useWindowDimensions()` + a `useBreakpoint()` hook from `packages/design` |
| `hover-hover` | `Platform.OS === "web"` — a compile-time constant |
| `coarse` | Always true on mobile |
| `.rail` + the 24 px back-gesture guard ([`UI-UX.md`](./UI-UX.md) §9.4) | `ScrollView horizontal` with the same inline padding; Android's system gesture insets come from `react-native-safe-area-context` |

> **The rule that keeps this honest (`AR-09`):** presentation components **receive** their
> environment as props or context. A component calling `window.matchMedia` inline is a portability
> defect, not a shortcut. Write `useBreakpoint()` once in `packages/design` with a web
> implementation and an RN implementation behind one signature.

**Scroll padding is the highest-frequency bug** on both platforms: the fixed dock hides the last
row. Web uses `pb-28`; mobile uses `contentInset` / `contentContainerStyle.paddingBottom`. **Both
must be derived from the same `DOCK_HEIGHT` constant** in `packages/design`.

---

## 5. The web-only inventory

Every web-only primitive used in the design system, its RN equivalent, and the risk. This is the
`AR-09` flagging.

| Web primitive | Used for | RN equivalent | Risk |
|---|---|---|---|
| `backdrop-filter: blur()` | Dock, scrims ([`design.md`](./design.md) §9.1) | `expo-blur` (`BlurView`) | **Low** — legibility never depends on it, and an opaque fallback already exists |
| CSS `mask-image` + `currentColor` | The grain field (§2.1 of `design.md`) and entity icons | `react-native-svg` with a `fill` prop, or `MaskedView` | **Low** — but the icon pipeline must emit SVG *components*, not `.svg` URLs. Use `react-native-svg-transformer` |
| Canvas 2D | The five entity textures ([`design.md`](./design.md) §4.3) | **`react-native-skia`** — same imperative drawing model, so the five renderers port nearly 1:1 | **Medium** — the shared 30 fps ticker becomes a Skia clock |
| `color-mix(in oklab, …)` | The quantity ramp, `.accent-tint` | The exported `rampColor()` function (§3.1) | **Low**, *provided* the function is used rather than re-derived |
| `env(safe-area-inset-*)` | Fixed chrome, all four sides | `react-native-safe-area-context` | **Low** |
| VisualViewport API (`--vvh`) | 320 px with the keyboard open | `KeyboardAvoidingView` / `useAnimatedKeyboard()` | **Low** — the OS handles it better than the web does |
| `font-variation-settings: "wdth"` | Narrow-instead-of-truncate at ≤ 360 px | `fontVariationSettings` (Android API 26+) | **Medium** — needs a static condensed instance as a fallback below API 26. See §11 |
| `content-visibility` | Long lazy lists | `FlashList` windowing | **Low** — RN's answer is better |
| `position: fixed` | Dock, chrome | Absolute siblings outside the scroll view | **Low** |
| `prefers-reduced-motion` | The reduced-motion contract | `AccessibilityInfo.isReduceMotionEnabled()` + listener | **Low** — same semantics, event-based |
| `prefers-color-scheme` | Theme default | `useColorScheme()` | **Low** |
| `prefers-reduced-transparency` | Opaque-surface fallback | `AccessibilityInfo.isReduceTransparencyEnabled()` | **Low** |
| `navigator.vibrate` | Haptics | **`expo-haptics`** | **Low** — RN's is richer |
| **Web Audio API** | The entire sound engine | **None.** See §7 | **HIGH** |
| Service worker | Offline shell | RN is offline by nature; the cache layer replaces it | **Low**, but see `FE-11` in §1.2 |
| `conic-gradient` + `@property` | — | — | **N/A — removed.** The spinning beam border was dropped ([`design.md`](./design.md) §2.2); dropping it removed the only fully bespoke Skia port in the system |
| `mix-blend-mode` | — | — | **N/A — removed** with the paper-grain overlay |
| View Transitions API | — | — | **N/A — not used**, deliberately |
| `dangerouslySetInnerHTML` | — | — | **N/A — banned** (`FE-03`) |

> **Two entries in this table say "removed", and that is a parity result, not a footnote.**
> Choosing one static motif over three animated ones ([`design.md`](./design.md) §2) deleted the
> highest-risk visual port in the system. The remaining `Medium` rows are the entity textures
> (which port nearly 1:1 to Skia) and the width axis (which has a clean fallback).

---

## 6. The motion bridge

| Web | Mobile |
|---|---|
| `motion/react` | **Reanimated 3** + **React Native Gesture Handler** |
| `spring.press = { stiffness: 520, damping: 20 }` | `withSpring(v, { stiffness: 520, damping: 20 })` — **identical constants** |
| `{ visualDuration, bounce }` | Fitted per spring in `packages/design` — see below |
| `layoutId` shared layout | `SharedTransition` / a measured `layout` prop |
| `AnimatePresence` | `entering` / `exiting` layout animations |
| `whileHover` | Omitted — no hover on touch |
| `whileTap={{ scale: 0.92 }}` | `Gesture.Tap()` driving a shared value |
| `useReducedMotion()` | `AccessibilityInfo.isReduceMotionEnabled()` |

**Stiffness/damping springs port with identical numbers.** The `visualDuration`/`bounce` form does
not exist in Reanimated, so `packages/design` exports both forms:

```ts
export const spring = {
  enter: {
    web:    { type: "spring", visualDuration: 0.5, bounce: 0.3 },
    native: { stiffness: 190, damping: 17, mass: 1 },   // FITTED — see the warning below
  },
  press: {
    web:    { type: "spring", stiffness: 520, damping: 20 },
    native: { stiffness: 520, damping: 20, mass: 1 },   // identical
  },
} as const;
```

> ⚠ **The `native` values for `visualDuration`/`bounce` springs must be fitted and then verified by
> recording both platforms — not converted by formula and assumed.** The value shown above is a
> starting point, not a result. [`README.md`](./README.md) records this as unverified.

**Two RN rules from `vercel-react-native-skills` that apply directly:**

- `animation-gpu-properties` — animate only `transform` and `opacity` on the UI thread. **This
  makes the chart-bar `height` animation** ([`motion.md`](./motion.md) §11.2 note 1) **web-only.**
  On mobile, bars animate `transform: scaleY()` from a bottom origin. Visually identical, and it
  runs on the UI thread instead of triggering layout.
- `animation-derived-value` — use `useDerivedValue` for computed animations rather than recomputing
  in render.

Also applicable: `list-performance-virtualize` (FlashList for the log-entry lists and Trash),
`ui-pressable` (`Pressable` over `TouchableOpacity`), and `navigation-native-navigators`.

**The frame budget in [`motion.md`](./motion.md) §11.1 is stated for mid-tier Android in the first
place**, so it does not need translating — the web app is being held to the mobile target, not the
other way round. The degradation order applies identically on both platforms.

---

## 7. The sound bridge — the highest-risk item

The web engine synthesises every sound at play time from oscillators and filtered noise
([`motion.md`](./motion.md) §8.1). **React Native has no Web Audio API and cannot do this.**

### 7.1 The decision

**Pre-render at build time.** A build script runs the *same* preset definitions through an
`OfflineAudioContext` under Node, and emits short audio files as RN assets.

```
packages/design/src/sound.ts            ← plain data, NO Web Audio types in the signature
        │
        ├─ web:    rendered live at play time (Web Audio)
        └─ mobile: rendered at build time → assets/sound/*.m4a → expo-audio
```

**Loses:** per-play jitter. **Mitigation:** render **4 variants per preset** with different jitter
seeds and cycle them at play time. Indistinguishable in practice from live jitter, and the whole
catalogue is well under 400 KB at 64 kbps mono.

**Rejected alternatives:** a native synthesis module (highest fidelity, highest cost — revisit only
if the pre-rendered set proves audibly mechanical); and a reduced mobile catalogue (**rejected
outright** — it would break `F-01`'s four-way completion/partial/skip/slip distinction on the
platform where most logging happens).

### 7.2 This decision binds the sound *design*, not just the build

> **Every preset must be a pure function of its own static parameters.** A preset whose parameters
> depend on live interaction state — velocity, elapsed time, a running count, the current streak
> length, a scroll position — **cannot be pre-rendered, therefore cannot ship to Android, therefore
> must not be specified.**

[`motion.md`](./motion.md) §8.3 is written to this constraint and states it inline, so the
catalogue cannot drift out of compliance without someone noticing. Two consequences already baked
in there:

- **`task.subtask` is its own preset**, not `task.completed` scaled at runtime — a runtime gain
  multiplier is a live parameter.
- **No preset may be pitched by a value.** A "higher note for a longer streak" would be
  unshippable — and would independently violate `F-01`'s prohibition on encoding judgement into
  feedback.

### 7.3 The constraint that keeps the option open

> **The preset table must contain no Web Audio types in its signature.** A table typed against
> `OscillatorType` or `BiquadFilterType` has already made the choice by accident and will not
> import into `packages/design` under the domain-purity check.

```ts
type Waveform   = "sine" | "square" | "sawtooth" | "triangle";
type FilterKind = "lowpass" | "highpass" | "bandpass" | "notch";
```

### 7.4 Haptics

`expo-haptics` covers [`motion.md`](./motion.md) §8.4 directly and is **richer than the web API**.
Map:

| Anneal pattern | Web | Expo |
|---|---|---|
| `8 ms` | `vibrate(8)` | `impactAsync(Light)` |
| `14 ms` | `vibrate(14)` | `impactAsync(Medium)` |
| `[6, 30, 6]` | `vibrate([6,30,6])` | `notificationAsync(Warning)` |
| `[10, 40, 10]` | `vibrate([10,40,10])` | `notificationAsync(Success)` |

### 7.5 The tactile layer

The document-level pointer binder ([`motion.md`](./motion.md) §8.1) has no RN equivalent — there is
no document. **On mobile it becomes a wrapped `Pressable`** exported from `packages/design`:

```tsx
<Tactile onPress={…} commit>   {/* plays ui.press on pressIn, ui.release on pressOut */}
```

Every interactive element in the mobile app uses it. Same sounds, same feel, different plumbing. On
web, `<Tactile>` renders a plain element and the document binder handles it — one component name,
two implementations.

---

## 8. Component mapping

| Anneal component | Web | Mobile |
|---|---|---|
| Dock | `fixed` pill + `backdrop-blur-xl` | Absolute `BlurView` pill above the tab area |
| Top chrome | `fixed` chips | Header row inside `SafeAreaView` |
| House card | `div.rounded-2xl.border` | `View` with `borderRadius: 16`, elevation |
| Stat tile | `div` + `font-serif` numeral | Same, **Literata** via `expo-font` |
| **The grain field** | `mask-image` on a fixed `div` | A single `react-native-svg` node behind the root view |
| **The day cell** | Inline SVG | `react-native-svg`, same geometry ([`design-tokens.md`](./design-tokens.md) §7) |
| Progress disc | CSS `linear-gradient` stop at `--fill` | `react-native-svg` `<Rect>` clip, same fraction |
| Bottom sheet | `motion` drag + `AnimatePresence` | `@gorhom/bottom-sheet` — native feel, snap points |
| Centred dialog | Portal + scrim | `Modal` with a custom backdrop (**not** an OS alert) |
| Command palette | Full-height sheet below `md` | A screen, pushed on the native stack |
| Activity Grid | SVG `role="grid"` | `react-native-svg`, same geometry; `accessibilityRole="grid"` |
| Charts | Recharts | **`victory-native` (Skia)** or hand-built Skia — see below |
| Entity textures | Canvas 2D | `react-native-skia` |
| Entity icons | `mask-image` | `react-native-svg` |
| Hold-to-confirm | SVG ring + `motion` value | `react-native-svg` + Reanimated shared value |
| Undo strip | `fixed` + countdown rail | Absolute view + Reanimated width |
| Toasts / alerts | Custom only (`F-11`) | Custom only — **never `Alert.alert()`** |

> **`F-11` on mobile.** The rule bans `window.alert/confirm/prompt`. Its mobile counterpart is
> **`Alert.alert()` and any OS-provided action sheet used for confirmation.** They cannot be
> contextualised, cannot state a concrete consequence (`F-14`) and cannot control focus order
> (`F-15`). **Add `Alert.alert` to the CI ban list** alongside the web dialogs when `apps/mobile`
> lands.

**Charts** are the largest mobile port. Recharts is DOM/SVG and does not run on RN.
`victory-native` (Skia-backed) is the recommendation. The five specimens in
[`data-visualization.md`](./data-visualization.md) §5 — stat tile, daily bars, stacked bar, ranked
breakdown, forecast bars — are **flex + animated spans, not Recharts**, so they port almost
directly and cover most of the product. Only the Insights builder's chart types need
`victory-native`.

**Fonts.** **Literata** (display serif, `opsz`) and **Archivo** (UI sans, `wght` + `wdth`) are
bundled via `expo-font` with a config plugin, **never fetched at runtime**. Variable-font axis
support on Android is API 26+; see §11 for the fallback.

---

## 9. Navigation & the dock

The dock is the product's identity and its `ZF-7` guarantee, so it must survive.

| Concern | Web | Mobile |
|---|---|---|
| Dock | Floating pill, `fixed` | **A custom floating pill**, not a stock tab bar |
| Router | Next.js App Router | **Expo Router** — file-based, same mental model |
| Back | Browser/gesture back | Hardware and gesture back, mapped to the same route stack |
| Deep links | URLs | `anneal://` scheme + App Links, **carrying intent only, never identifiers** (`FE-15`) |
| Nav rail at 320 px | `.rail` horizontal scroll + 24 px gesture guard | `ScrollView horizontal` with `snapToAlignment` and the same guard, sized from system gesture insets |

**Do not use the stock Android bottom tab bar.** It would be the one place the two platforms
visibly diverge, and the dock — with its progress disc, quick-add, primary action and companion
glyph — is not expressible as a tab bar. Build the pill as a custom component from
`packages/design` and mount it above the navigator.

`navigation-native-navigators` from the Vercel RN skill still applies to the *stack* underneath
(use native stack for screen transitions); it is the tab bar specifically that is replaced.

---

## 10. What must be true on day one

These are the parity gates. Each is checkable. **Gates 1–4 and 7 apply now, under `NG5`** — they
are the architecture-readiness ask from §1.1 and need no amendment.

1. **`packages/design` exists** and every colour, spring, radius, spacing step, breakpoint and
   sound preset lives there once. A hex code written twice is a defect.
2. **`globals.css` is generated, and CI fails if it drifts** from the emitter's output.
3. **`packages/domain` builds and its full test suite passes for the RN target in CI** (`AR-03`) —
   this already exists as `build:rn` and must stay green.
4. **`packages/contracts` is consumed by both clients** (`AR-06`); **`packages/sdk` is the only
   data path for both** (`AR-05`). No business rule lives in one client alone.
5. **The mobile session model is specified in the TRD** before the first authenticated mobile
   screen ships (§1.2).
6. **`FE-11` is enforced in the mobile cache layer** — partner data never persisted, explicit
   denylist.
7. **The sound preset table carries no Web Audio types** (§7.3), so the pre-render path stays
   available.
8. **`Alert.alert` is on the CI ban list** alongside `window.alert/confirm/prompt`.
9. **The dock renders identically** on web at 375 px and on an Android device of the same logical
   width — same order, same sizes, same colours.
10. **One screenshot pair per screen** is committed as a parity baseline (§12).

---

## 11. Divergences that are acceptable

Parity means *the same design*, not pixel-identical rendering. These differences are expected and
must not be "fixed":

| Divergence | Why it is fine |
|---|---|
| Font rasterisation and hinting | OS-level. Same face, same metrics |
| **The `wdth` axis below Android API 26** | Ship a **static condensed instance** of the UI sans as the ≤ 360 px face. The *behaviour* (narrow rather than truncate) is preserved; only the interpolation is discrete. Truncating instead is **not** acceptable |
| Shadow softness | Android `elevation` is coarser than CSS `box-shadow`. Match the *level*, not the blur radius |
| Scroll physics and overscroll | Native scroll must feel native. Never override it |
| Keyboard avoidance | Handled by the OS, and better than the web's `--vvh` workaround |
| Native back gesture | An improvement, not a divergence |
| Text selection and context menus | OS-level |
| Ripple on Android press | **Suppress it.** The press transform + `ui.press` sound is the feedback; a Material ripple on top would be a second, foreign feedback language |

**Not acceptable:** different colours, different spacing, different component order, a feature
present on one platform and absent on the other (PRD `G7` — no feature hidden or degraded on any
viewport, extended here to any platform), a different navigation model, or **a different quantity
ramp** (§3.1).

---

## 12. Verification

### 12.1 Parity gates

1. **Token diff** — assert at build time that the generated web CSS custom properties and the
   mobile theme object have identical keys and values, and that `globals.css` matches the emitter
   byte for byte. A unit test in `packages/design`.
2. **Ramp golden values** — assert `rampColor()` reproduces the ten golden bucket hexes in
   [`design-tokens.md`](./design-tokens.md) §1.2 on both platforms (§3.1).
3. **Screenshot parity** — one pair per screen (web at 375 × 812, Android at the same logical
   size), committed as a baseline. Reviewed on every design change. This is the only reliable
   defence against slow drift.
4. **Spring parity** — record both platforms performing the same interaction and compare settle
   time and overshoot. Fitted `native` values are verified, never assumed (§6).
5. **Sound parity** — pre-rendered assets A/B'd against live web synthesis. If a preset sounds
   mechanical after 20 repeats, add jitter variants (§7.1).
6. **Pre-render dry run** — every preset renders through `OfflineAudioContext` under Node and
   produces a finite buffer with no dependency on live state (§7.2).
7. **Muted parity, both platforms** — sound and haptics off; every [`motion.md`](./motion.md) §8.3
   event still produces a visible change (`F-09`).
8. **Reduced motion, both platforms** — OS setting on; no flash of the pre-animation state.
9. **`AR-03` gate** — `packages/domain` RN build and tests green in CI.
10. **Feature parity checklist** — every area in [`UI-UX.md`](./UI-UX.md) §5 reachable and fully
    functional on both, with the same number of interactions.

> `AR-03` is the rule that silently dies if nobody watches it. Everything in this document depends
> on it staying green.

### 12.2 Mobile gates — automated, and run on web today

These are **not** deferred until `apps/mobile` exists. They are the mobile-first contract in
[`UI-UX.md`](./UI-UX.md) §9, and the web app is held to them now.

| # | Gate | How |
|---|---|---|
| 11 | **Zero horizontal page overflow** — `document.documentElement.scrollWidth <= window.innerWidth` at **320, 375, 768, 1024, 1440, 2560 px**, **including mid-animation** | Playwright, asserted in CI. Mid-animation sampling is what catches a 30 px entrance transient |
| 12 | **320 px with the on-screen keyboard open** — no overflow, primary action reachable, focused input inside the visual viewport, at 200 % zoom | Emulated keyboard inset + a real device pass before release |
| 13 | **Thumb-zone compliance** — every `ZF-1` primary action's bounding box intersects the comfortable arc ([`UI-UX.md`](./UI-UX.md) §9.2) at 320, 375 and 430 px | `getBoundingClientRect()` assertion per screen |
| 14 | **All four safe-area insets** — non-zero insets injected on each side in turn; no chrome, dock or rail content lands underneath | Emulated insets in CI; landscape-phone pass on a real device with a cutout |
| 15 | **The rail does not eat the back gesture** — an edge swipe over a `.rail` navigates back; a swipe 32 px in scrolls the rail | **Manual, on a real device.** This cannot be asserted in a headless browser, and it is listed as manual rather than pretended to be automated |
| 16 | **Touch targets ≥ 44 px with no overlap** between adjacent expanded hit areas, at 320 px | Computed from `.tap-expand` geometry per screen |
| 17 | **No hover-only affordance** — every `hover:` utility appears inside `hover-hover`, and every entry in [`UI-UX.md`](./UI-UX.md) §9.8's table has a verified touch and keyboard path | A lint rule for the first half; a manual matrix for the second |
| 18 | **Frame budget on the target device class** ([`motion.md`](./motion.md) §11.1) — Today mount, a completion tap, the year-view mount, a grid sweep, a chart range change | Real-device trace. **Not** a desktop-browser throttle, which flatters the result |
| 19 | **Zero frames at rest** — load each screen, idle 30 s, trace. Any repaint is a defect | Real-device trace ([`motion.md`](./motion.md) §13 gate 2) |
| 20 | **Colour-coverage re-measure** — screenshot Today and Insights, count pixels at `C* ≥ 12`, confirm ≤ 8 % ([`design.md`](./design.md) §3.6) | Replaces the computed areal budget with a real measurement the moment a UI exists |

> **None of gates 11–20 has been run.** No Anneal UI exists yet. They are specified so they can be
> automated on the day one does, and gates 15, 18 and 19 are honestly marked as requiring a real
> device rather than an emulator.
