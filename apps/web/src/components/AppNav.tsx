"use client";

import { useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { focusedByDay, habitCompletionsByDay, streakFromDays } from "@anneal/domain";
import { ModuleCalendar } from "./Streak";
import { useLibrary } from "@/lib/store";
import { computeStreak, isDue, todayIso } from "@/lib/schedule";
import { appDestinations } from "@/lib/navigation";
import { useHabits } from "@/lib/habits-client";
import { formatMinutes } from "@/lib/study-client";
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
 * `module` IS NOT COSMETIC — it is `P2-S-36`. Habits, Study and Cards each have
 * their OWN activity calendar and their own streak, and the three are never
 * merged, because completions, focused hours and card recalls are incomparable
 * quantities. Before this parameter existed the top-chrome streak showed the
 * CARD streak on the habits screen, which is the merge the rule forbids wearing
 * a different costume. Each screen now declares what it measures and gets the
 * calendar that measures it.
 *
 * `calendar` is the overlay — drop it at the end of the screen.
 */
export type NavModule = "habits" | "study" | "cards";

export function useAppNav({
  basePath,
  demo = false,
  /** The library scopes its due count to a folder; everything else counts all. */
  dueCountOverride,
  module = "cards",
}: {
  basePath: string;
  demo?: boolean;
  dueCountOverride?: number;
  module?: NavModule;
}): { destinations: Destination[]; streak: number; onStreak: () => void; calendar: ReactNode } {
  const pathname = usePathname();
  const db = useLibrary(demo);
  const habits = useHabits();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const today = todayIso();

  const dueCount = useMemo(
    () => dueCountOverride ?? db.cards.filter((c) => isDue(c)).length,
    [dueCountOverride, db.cards],
  );

  /*
   * Three independent activity maps. Each is derived on read from its own
   * source (`P2-S-47`), and no branch below can see more than one of them.
   */
  const activity = useMemo(() => {
    if (module === "habits") return habitCompletionsByDay(habits.events);
    if (module === "study") return focusedByDay(habits.events);
    return db.activity;
  }, [module, habits.events, db.activity]);

  const streak = useMemo(() => {
    const active = new Set(
      Object.entries(activity)
        .filter(([, n]) => n > 0)
        .map(([d]) => d),
    );
    /*
     * Cards keep `computeStreak` from `lib/schedule`, which carries the
     * freeze/mend mechanic the card streak already shipped with. Habits and
     * Study use the domain's `streakFromDays`, which is the same walk over a
     * different day set — shared definition, separate records.
     */
    return module === "cards"
      ? computeStreak(active, today).current
      : streakFromDays(active, today).current;
  }, [activity, module, today]);

  const destinations = useMemo(
    () => appDestinations({ basePath, pathname, demo, dueCount }),
    [basePath, pathname, demo, dueCount],
  );

  return {
    destinations,
    streak,
    onStreak: () => setCalendarOpen(true),
    calendar: (
      <ModuleCalendar
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        activity={activity}
        module={module}
        format={
          module === "study"
            ? formatMinutes
            : module === "habits"
              ? (n) => `${n} done`
              : (n) => `${n} card${n === 1 ? "" : "s"}`
        }
      />
    ),
  };
}
