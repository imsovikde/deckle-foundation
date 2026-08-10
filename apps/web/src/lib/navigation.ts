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
    /*
     * ONE CARDS DESTINATION, NOT "LIBRARY" PLUS "REVIEW".
     *
     * They were never two places. Review has no browsing of its own — it is
     * what you DO to the cards the library holds, and every route into it
     * already exists where the cards are: the play control on a deck, the
     * "Review N due" action on a deck card, the recommendation row on the
     * library itself. A destination whose only job is to start an activity you
     * can already start from the thing it acts on is a second door into one
     * room, and it cost a quarter of the one-handed arc to stand there.
     *
     * The due count moves onto Cards, where it belongs: it is a property of the
     * library ("this many are ready"), not of a separate location. Nothing is
     * lost — `/review` is still a route, still reachable, still deep-linkable.
     *
     * This is the "Habits · Study · Cards · Profile" shape the owner picked,
     * minus Study, which is not built. See `docs/P2.md` — the slot is reserved
     * and P2 fills it. A tab leading to a screen that does not exist would be a
     * worse defect than a bar that is honestly one short.
     */
    {
      key: "cards",
      label: "Cards",
      doodle: "card",
      href: basePath as Route,
      active: isLibrary || isReview || pathname.startsWith(`${basePath}/decks`),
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
