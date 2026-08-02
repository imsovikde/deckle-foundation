"use client";

import { useCallback, useSyncExternalStore } from "react";
import { isLayoutMode, type LayoutMode } from "./poses";

/* ------------------------------------------------------------------ */
/* Mount gate                                                          */
/* ------------------------------------------------------------------ */

const noopSubscribe = () => () => {};

/**
 * `false` during SSR and the hydration pass, `true` afterwards.
 * Motion-driven subtrees read this so the server never emits transform values
 * the client immediately overwrites.
 */
export const useMounted = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

/* ------------------------------------------------------------------ */
/* Viewport                                                            */
/* ------------------------------------------------------------------ */

const SSR_VIEWPORT = { vw: 1440, vh: 900 };
let viewportSnapshot = SSR_VIEWPORT;

const subscribeViewport = (onChange: () => void) => {
  const handle = () => {
    const next = { vw: window.innerWidth, vh: window.innerHeight };
    if (next.vw !== viewportSnapshot.vw || next.vh !== viewportSnapshot.vh) {
      viewportSnapshot = next;
      onChange();
    }
  };
  handle();
  window.addEventListener("resize", handle);
  return () => window.removeEventListener("resize", handle);
};

const getViewport = () => {
  if (typeof window !== "undefined") {
    const { innerWidth: vw, innerHeight: vh } = window;
    // Keep the cached object identity stable so React doesn't loop.
    if (vw !== viewportSnapshot.vw || vh !== viewportSnapshot.vh) viewportSnapshot = { vw, vh };
  }
  return viewportSnapshot;
};

/** Live viewport size, SSR-safe. */
export const useViewport = () =>
  useSyncExternalStore(subscribeViewport, getViewport, () => SSR_VIEWPORT);

/* ------------------------------------------------------------------ */
/* localStorage-backed value                                           */
/* ------------------------------------------------------------------ */

const localListeners = new Map<string, Set<() => void>>();
const localCache = new Map<string, string | null>();

const notify = (key: string) => {
  for (const fn of localListeners.get(key) ?? []) fn();
};

/**
 * Storage keys the previous owner's build wrote, mapped to Anneal's.
 *
 * The keys were renamed when the source product's name was purged from the
 * codebase (P1, A5). Renaming alone would silently orphan an existing local
 * library, so the first read of each key adopts the old value and removes it.
 * The rule is not "the name must go", it is "the name must go and nothing may
 * be lost doing it" (PRD ZF-6).
 *
 * This can be deleted once no installed browser can still hold the old keys.
 *
 * brand-leak-allow: legacy-key-migration
 */
const LEGACY_KEYS: Record<string, string> = {
  "anneal-db": "recall-db", // brand-leak-allow: legacy-key-migration
  "anneal-theme": "recall-theme", // brand-leak-allow: legacy-key-migration
  "anneal-sound": "recall-sound", // brand-leak-allow: legacy-key-migration
  "anneal-mode": "recall-mode", // brand-leak-allow: legacy-key-migration
};

const adoptLegacy = (key: string): string | null => {
  const legacy = LEGACY_KEYS[key];
  if (!legacy) return null;
  try {
    const value = localStorage.getItem(legacy);
    if (value === null) return null;
    localStorage.setItem(key, value);
    localStorage.removeItem(legacy);
    return value;
  } catch {
    return null;
  }
};

const readRaw = (key: string) => {
  if (typeof window === "undefined") return null;
  if (!localCache.has(key)) {
    try {
      localCache.set(key, localStorage.getItem(key) ?? adoptLegacy(key));
    } catch {
      localCache.set(key, null);
    }
  }
  return localCache.get(key) ?? null;
};

export function writeLocal(key: string, value: string) {
  localCache.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode — stay in memory */
  }
  notify(key);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (!e.key) return;
    localCache.delete(e.key);
    notify(e.key);
  });
}

/**
 * A value persisted in localStorage, exposed as external-store state so it
 * hydrates without a setState-in-effect round trip.
 *
 * `parse` must return a stable value for a given raw string.
 */
export function usePersisted<T>(
  key: string,
  parse: (raw: string | null) => T,
  serverValue: T,
): readonly [T, (next: string) => void] {
  const subscribe = useCallback(
    (onChange: () => void) => {
      let set = localListeners.get(key);
      if (!set) {
        set = new Set();
        localListeners.set(key, set);
      }
      set.add(onChange);
      return () => {
        set.delete(onChange);
      };
    },
    [key],
  );

  const value = useSyncExternalStore(
    subscribe,
    () => parse(readRaw(key)),
    () => serverValue,
  );

  const set = useCallback((next: string) => writeLocal(key, next), [key]);

  return [value, set] as const;
}

/* ------------------------------------------------------------------ */
/* Library layout mode                                                 */
/* ------------------------------------------------------------------ */

const MODE_KEY = "anneal-mode";

/** The chosen library layout, shared across pages and persisted. */
export function useLayoutMode() {
  const [mode, write] = usePersisted<LayoutMode>(
    MODE_KEY,
    (raw) => (isLayoutMode(raw) ? raw : "fan"),
    "fan",
  );
  const set = useCallback((next: LayoutMode) => write(next), [write]);
  return [mode, set] as const;
}
