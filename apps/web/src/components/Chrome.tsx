"use client";

import Link from "next/link";
import { useSound, useTheme } from "./providers";
import { Doodle } from "./primitives";
import { LogoMark, MoonIcon, SearchIcon, SoundOffIcon, SoundOnIcon, SunIcon } from "./icons";
import { BRAND } from "@/lib/brand";

/**
 * Fixed mark, top-left. The 44 x 44 target is the tap area; the mark inside it
 * stays 34px, so nothing looks different but the control is reachable.
 */
export function LogoCorner() {
  return (
    <div className="chrome-corner-left z-top-chrome fixed">
      <Link
        href="/"
        aria-label={`${BRAND.name} — home`}
        className="flex size-11 items-center justify-center rounded-full transition-transform active:scale-95"
      >
        <LogoMark size={34} />
      </Link>
    </div>
  );
}

const chipBase =
  "flex h-11 items-center justify-center rounded-full border backdrop-blur transition-token-colors border-transparent bg-transparent text-foreground-faint hover:border-border hover:bg-surface/80 hover:text-foreground";

const chipClass = `${chipBase} w-11`;

/** The streak chip carries a count, so it grows sideways but keeps the 44px height. */
const chipWideClass = `${chipBase} min-w-11 px-2.5`;

/**
 * The GLOBAL toggles — search, sound, theme — top-right and nowhere else.
 *
 * These live here exactly once (P1, A2). The bottom bar carried a duplicate
 * sound toggle before this slice; a control that exists in two places is a
 * control the user has to think about.
 */
/**
 * @param streak Current streak. Renders the streak chip when supplied — it moved
 *   here out of the bottom bar, which is for DESTINATIONS, and a control that
 *   opens an overlay over the current screen is not one. This is where the other
 *   global readouts and toggles already live.
 */
export function ChromeControls({
  onSearch,
  streak,
  onStreak,
}: {
  onSearch: () => void;
  streak?: number;
  onStreak?: () => void;
}) {
  const { muted, toggleMuted, mounted } = useSound();
  const { theme, toggle, mounted: themeMounted } = useTheme();

  return (
    <div className="chrome-corner-right z-top-chrome fixed flex items-center gap-1">
      {onStreak && (
        <button
          type="button"
          // A streak of zero is still a fact and still says the calendar is
          // here, so the count is always spoken rather than hidden at 0.
          aria-label={`Streak, ${streak ?? 0} days. Open the calendar`}
          onClick={onStreak}
          className={chipWideClass}
        >
          <Doodle slug="fire" size={16} />
          <span className="ml-1 text-xs tabular-nums">{streak ?? 0}</span>
        </button>
      )}
      <button type="button" aria-label="Search decks (⌘K)" onClick={onSearch} className={chipClass}>
        <SearchIcon size={16} />
      </button>
      <button
        type="button"
        aria-label={muted ? "Unmute sounds" : "Mute sounds"}
        onClick={toggleMuted}
        className={chipClass}
      >
        {mounted && muted ? <SoundOffIcon size={16} /> : <SoundOnIcon size={16} />}
      </button>
      <button
        type="button"
        aria-label="Toggle light and dark"
        onClick={toggle}
        className={chipClass}
      >
        {themeMounted && theme === "dark" ? <MoonIcon size={16} /> : <SunIcon size={16} />}
      </button>
    </div>
  );
}

/** The drifting background blobs. */
export const SunsetAura = () => (
  <div aria-hidden className="sunset-aura">
    <i />
    <i />
    <i />
  </div>
);

/*
 * THE SEARCH PALETTE MOVED to `Search.tsx` and is mounted once by `useAppNav`.
 *
 * The version that lived here searched folders and decks only, and three
 * destinations passed it `() => {}` — a live-looking button that did nothing.
 * Leaving a second implementation behind is how that comes back, so it is gone
 * rather than deprecated.
 */
