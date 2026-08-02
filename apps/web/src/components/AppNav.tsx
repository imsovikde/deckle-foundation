"use client";

import { useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { StreakCalendar } from "./Streak";
import { useLibrary } from "@/lib/store";
import { computeStreak, isDue, todayIso } from "@/lib/schedule";
import { appDestinations } from "@/lib/navigation";
import type { Destination } from "./BottomBar";

/**
 * Everything tier 1 needs, in one call.
 *
 * The destination bar is identical on every application screen, so the due
 * count, the streak and the calendar overlay are derived HERE rather than in
 * each screen. A screen that computed its own would eventually disagree with
 * its neighbours, and a navigation bar that disagrees with itself is worse than
 * no navigation bar.
 *
 * `render` is the calendar overlay — drop it at the end of the screen.
 */
export function useAppNav({
  basePath,
  demo = false,
  /** The library scopes its due count to a folder; everything else counts all. */
  dueCountOverride,
}: {
  basePath: string;
  demo?: boolean;
  dueCountOverride?: number;
}): { destinations: Destination[]; calendar: ReactNode } {
  const pathname = usePathname();
  const db = useLibrary(demo);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const dueCount = useMemo(
    () => dueCountOverride ?? db.cards.filter((c) => isDue(c)).length,
    [dueCountOverride, db.cards],
  );

  const streak = useMemo(() => {
    const active = new Set(
      Object.entries(db.activity)
        .filter(([, n]) => n > 0)
        .map(([d]) => d),
    );
    return computeStreak(active, todayIso()).current;
  }, [db.activity]);

  const destinations = useMemo(
    () =>
      appDestinations({
        basePath,
        pathname,
        demo,
        dueCount,
        streak,
        onStreak: () => setCalendarOpen(true),
      }),
    [basePath, pathname, demo, dueCount, streak],
  );

  return {
    destinations,
    calendar: (
      <StreakCalendar
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        activity={db.activity}
      />
    ),
  };
}
