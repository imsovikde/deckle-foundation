"use client";

import type { SVGProps } from "react";

/**
 * The row under the hero. Each mark is a simple geometric glyph in
 * `currentColor`, and tilts on hover.
 *
 * It used to list MCP clients and note sources — Claude, ChatGPT, Notion,
 * Obsidian and the rest — none of which this build connects to. That was the
 * previous owner's product being advertised on Anneal's landing page. The
 * glyphs and the layout are unchanged; the claims are now things the
 * application actually does (P1, A5).
 */

const g = (p: SVGProps<SVGSVGElement>) => ({
  width: 15,
  height: 15,
  viewBox: "0 0 20 20",
  "aria-hidden": true as const,
  ...p,
});

const Burst = (p: SVGProps<SVGSVGElement>) => (
  <svg {...g(p)} fill="currentColor">
    <path d="M10 2.2 11.6 8 17 6.1l-3.6 4.4L18 13l-5.7.5 1 5.6-3.3-4.7-3.3 4.7 1-5.6L2 13l4.6-2.5L3 6.1 8.4 8z" />
  </svg>
);

const Knot = (p: SVGProps<SVGSVGElement>) => (
  <svg {...g(p)} fill="none" stroke="currentColor" strokeWidth={1.6}>
    <circle cx="10" cy="10" r="6.4" />
    <path d="M10 3.6c3 2 3 10.8 0 12.8M10 3.6c-3 2-3 10.8 0 12.8" />
  </svg>
);

const Page = (p: SVGProps<SVGSVGElement>) => (
  <svg {...g(p)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
    <path d="M5 3h6.5L15 6.5V17H5z" />
    <path d="M11 3v4h4" />
  </svg>
);

const Waves = (p: SVGProps<SVGSVGElement>) => (
  <svg {...g(p)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
    <path d="M3.5 12q3-6 6.5 0t6.5 0" />
    <path d="M3.5 7.5q3-4 6.5 0t6.5 0" />
  </svg>
);

const Gem = (p: SVGProps<SVGSVGElement>) => (
  <svg {...g(p)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
    <path d="M10 2.8 17 10l-7 7.2L3 10z" />
    <path d="M6.5 10h7" />
  </svg>
);

const Doc = (p: SVGProps<SVGSVGElement>) => (
  <svg {...g(p)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
    <rect x="4.5" y="3" width="11" height="14" rx="1.6" />
    <path d="M7.5 7.5h5M7.5 10.5h5M7.5 13.5h3" />
  </svg>
);

const Bookmark = (p: SVGProps<SVGSVGElement>) => (
  <svg {...g(p)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
    <path d="M6 3h8v14l-4-3.4L6 17z" />
  </svg>
);

const TOOLS = [
  { label: "Spaced repetition", Icon: Waves },
  { label: "Streaks", Icon: Burst },
  { label: "Four layouts", Icon: Gem },
  { label: "Works offline", Icon: Knot },
  { label: "Light & dark", Icon: Page },
  { label: "Export anytime", Icon: Doc },
  { label: "No account", Icon: Bookmark },
];

export function ToolStrip() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 max-sm:gap-x-4">
      {TOOLS.map(({ label, Icon }) => (
        <span
          key={label}
          className="group/tool text-foreground-faint flex shrink-0 items-center gap-1.5"
        >
          <span className="inline-flex transition-transform duration-200 ease-out group-hover/tool:-rotate-6 group-hover/tool:scale-110">
            <Icon />
          </span>
          <span className="text-xs font-medium whitespace-nowrap">{label}</span>
        </span>
      ))}
    </div>
  );
}
