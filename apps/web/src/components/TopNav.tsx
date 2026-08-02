"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { springs } from "@anneal/design";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

/*
 * No pricing entry: monetisation is explicitly out of scope (PRD NG7), so the
 * route was removed rather than left as a page with nothing on it (P1, A5).
 */
const LINKS = [
  { href: "/", label: "home" },
  { href: "/docs", label: "docs" },
  { href: "/demo", label: "demo" },
] as const;

const FOOTER_LINKS = [
  { href: "/docs", label: "docs" },
  { href: "/demo", label: "demo" },
  { href: "/app", label: "app" },
] as const;

/**
 * The centred pill nav. The active link carries a small sunset dot that slides
 * between items via a shared layoutId.
 */
export function TopNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label={BRAND.name}
      className="chrome-top-nav pointer-events-none fixed inset-x-0 z-40 flex items-center justify-center"
    >
      <div className="pointer-events-auto flex items-center gap-0.5 text-[13px]">
        {LINKS.map((link, i) => {
          const active = pathname === link.href;
          return (
            <span key={link.href} className="flex items-center gap-0.5">
              {i > 0 && <span className="text-foreground-faint/50 select-none">|</span>}
              <Link
                href={link.href}
                className={cn(
                  // 44px tall so the target clears the P1 minimum at 320px; the
                  // extra height is transparent padding, so nothing looks taller.
                  "relative inline-flex min-h-11 items-center rounded-full px-3 transition-colors duration-200",
                  active ? "text-foreground" : "text-foreground-faint hover:text-foreground",
                )}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="nav-dot"
                    className="bg-token-sunset-orange absolute inset-x-0 -bottom-1 mx-auto size-[3px] rounded-full"
                    transition={springs.navDot}
                  />
                )}
              </Link>
            </span>
          );
        })}
      </div>
    </nav>
  );
}

/** Small footer used on the long marketing pages. */
export function MarketingFooter() {
  return (
    <footer className="text-foreground-faint mx-auto w-full max-w-3xl px-6 pt-16 pb-12 text-center text-xs">
      <p className="font-serif lowercase">{BRAND.name}</p>
      <p className="mt-1 flex flex-wrap items-center justify-center">
        {FOOTER_LINKS.map((link, i) => (
          <span key={link.href} className="inline-flex items-center">
            {i > 0 && <span className="opacity-50">·</span>}
            <Link
              href={link.href}
              className="hover:text-foreground inline-flex min-h-11 items-center px-3 transition-colors"
            >
              {link.label}
            </Link>
          </span>
        ))}
        <span className="opacity-50">·</span>
        <a
          href={`mailto:${BRAND.supportEmail}`}
          className="hover:text-foreground inline-flex min-h-11 items-center px-3 transition-colors"
        >
          contact
        </a>
      </p>
    </footer>
  );
}
