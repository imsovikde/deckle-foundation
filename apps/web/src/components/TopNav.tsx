"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "home" },
  { href: "/docs", label: "docs" },
  { href: "/pricing", label: "pricing" },
];

/**
 * The centred pill nav. The active link carries a small sunset dot that slides
 * between items via a shared layoutId.
 */
export function TopNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label={BRAND.name}
      className="pointer-events-none fixed inset-x-0 top-4 z-40 flex h-9 items-center justify-center"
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
                  "relative rounded-full px-2 py-0.5 transition-colors duration-200",
                  active ? "text-foreground" : "text-foreground-faint hover:text-foreground",
                )}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="nav-dot"
                    className="absolute inset-x-0 -bottom-1 mx-auto size-[3px] rounded-full"
                    style={{ backgroundColor: "var(--sunset-orange)" }}
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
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
      <p className="mt-2">
        <Link href="/docs" className="hover:text-foreground transition-colors">
          docs
        </Link>
        <span className="px-2 opacity-50">·</span>
        <Link href="/pricing" className="hover:text-foreground transition-colors">
          pricing
        </Link>
        <span className="px-2 opacity-50">·</span>
        <Link href="/demo" className="hover:text-foreground transition-colors">
          demo
        </Link>
        <span className="px-2 opacity-50">·</span>
        <a
          href={`mailto:${BRAND.supportEmail}`}
          className="hover:text-foreground transition-colors"
        >
          contact
        </a>
      </p>
    </footer>
  );
}
