"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { playSound, primeAudio, setSoundEnabled, type SoundName } from "@/lib/sound";
import { useMounted, usePersisted, writeLocal } from "@/lib/client-state";

/* ------------------------------------------------------------------ */
/* Sound                                                               */
/* ------------------------------------------------------------------ */

type SoundApi = {
  play: (name: SoundName) => void;
  muted: boolean;
  toggleMuted: () => void;
  mounted: boolean;
};

const SoundCtx = createContext<SoundApi | null>(null);
const SOUND_KEY = "recall-sound";

const FALLBACK: SoundApi = { play: () => {}, muted: false, toggleMuted: () => {}, mounted: false };

export function SoundProvider({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  const [muted] = usePersisted(SOUND_KEY, (raw) => raw === "off", false);
  const primed = useRef(false);

  // Mirror the React-side flag into the synth module (an external system).
  useEffect(() => {
    setSoundEnabled(!muted);
  }, [muted]);

  // Browsers only allow audio after a gesture — warm the context on the first one.
  useEffect(() => {
    const unlock = () => {
      if (primed.current) return;
      primed.current = true;
      primeAudio();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const toggleMuted = useCallback(() => {
    const next = !muted;
    setSoundEnabled(!next);
    writeLocal(SOUND_KEY, next ? "off" : "on");
    if (!next) {
      primeAudio();
      playSound("click");
    }
  }, [muted]);

  return (
    <SoundCtx.Provider value={{ play: playSound, muted, toggleMuted, mounted }}>
      {children}
    </SoundCtx.Provider>
  );
}

export const useSound = () => useContext(SoundCtx) ?? FALLBACK;

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

type ThemeApi = { theme: "light" | "dark"; toggle: () => void; mounted: boolean };
const ThemeCtx = createContext<ThemeApi | null>(null);
const THEME_KEY = "recall-theme";

/**
 * The `<html class="dark">` attribute is the source of truth — the blocking
 * `/public/theme-init.js` script (loaded via next/script in layout.tsx) sets it
 * before first paint, so React reads it rather than duplicating it.
 */
const themeListeners = new Set<() => void>();

const subscribeTheme = (onChange: () => void) => {
  themeListeners.add(onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => {
    themeListeners.delete(onChange);
    observer.disconnect();
  };
};

const getTheme = (): "light" | "dark" =>
  typeof document !== "undefined" && document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "light" as const);

  const toggle = useCallback(() => {
    const next = getTheme() === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    writeLocal(THEME_KEY, next);
    for (const fn of themeListeners) fn();
  }, []);

  return <ThemeCtx.Provider value={{ theme, toggle, mounted }}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () =>
  useContext(ThemeCtx) ?? { theme: "light" as const, toggle: () => {}, mounted: false };
