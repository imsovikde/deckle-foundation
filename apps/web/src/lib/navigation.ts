import type { Route } from "next";
import type { Destination } from "@/components/BottomBar";

/**
 * Tier 1 of the bottom bar — the application's destinations.
 *
 * Built in ONE place so the bar is identical on every screen. A navigation bar
 * whose contents shift between screens is not a navigation bar; it is a toolbar
 * that lies about being one.
 *
 * Doodles carry navigation identity (P1, A3). Line icons are reserved for sizes
 * below 16 px, where a hand-drawn form does not resolve.
 */
export function appDestinations({
  basePath,
  pathname,
  demo,
  dueCount,
}: {
  /** "/app" or "/demo" — every destination is built from this. */
  basePath: string;
  pathname: string;
  demo: boolean;
  dueCount: number;
}): Destination[] {
  const isLibrary = pathname === basePath || pathname.startsWith(`${basePath}/folders`);
  const isReview = pathname.endsWith("/review");

  const destinations: Destination[] = [
    {
      key: "habits",
      label: "Habits",
      doodle: "checklist",
      href: `${basePath}/habits` as Route,
      active: pathname.startsWith(`${basePath}/habits`),
    },
    {
      key: "library",
      label: "Library",
      doodle: "folder",
      href: basePath as Route,
      active: isLibrary || pathname.startsWith(`${basePath}/decks`),
    },
    {
      key: "review",
      label: "Review",
      doodle: "card",
      href: `${basePath}/review` as Route,
      active: isReview,
      badge: dueCount,
    },
    /*
     * STREAK IS NOT A DESTINATION AND NO LONGER SITS HERE.
     *
     * It was the only entry in tier 1 that navigated nowhere — it opened an
     * overlay on top of wherever you already were. That made the bar's promise
     * ("these are the places this application has") untrue for one fifth of it,
     * and it spent a thumb-sized slot on a number rather than on a place.
     *
     * It is a global READOUT, which is precisely what the top chrome already
     * holds (sound, theme, search) — so that is where it went. Same overlay,
     * same count, one fewer thing competing for the one-handed arc.
     */
  ];

  // The demo has no account, so it has nothing to profile.
  if (!demo) {
    destinations.push({
      key: "profile",
      label: "Profile",
      doodle: "user",
      href: "/profile" as Route,
      active: pathname === "/profile",
    });
  }

  return destinations;
}
