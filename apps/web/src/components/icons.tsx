/** Inline SVG chrome icons, transcribed from the target bundle. */

import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const stroked = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const SearchIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <circle cx="9" cy="9" r="5.5" />
    <path d="M13.2 13.2 17 17" />
  </svg>
);

export const SoundOnIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="M4 7.5h2.5L10 4.5v11L6.5 12.5H4z" />
    <path d="M13 7.2a4 4 0 0 1 0 5.6" />
    <path d="M15.4 5.2a7 7 0 0 1 0 9.6" />
  </svg>
);

export const SoundOffIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="M4 7.5h2.5L10 4.5v11L6.5 12.5H4z" />
    <path d="m13.5 8 4 4M17.5 8l-4 4" />
  </svg>
);

export const SunIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <circle cx="10" cy="10" r="3.4" />
    <path d="M10 2.2v1.6M10 16.2v1.6M2.2 10h1.6M16.2 10h1.6M4.5 4.5l1.1 1.1M14.4 14.4l1.1 1.1M15.5 4.5l-1.1 1.1M5.6 14.4l-1.1 1.1" />
  </svg>
);

export const MoonIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="M16 11.4A6.6 6.6 0 0 1 8.6 4a6.6 6.6 0 1 0 7.4 7.4Z" />
  </svg>
);

export const PlusIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="M10 4.5v11M4.5 10h11" />
  </svg>
);

export const PlayIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden {...p}>
    <path d="M7 4.6c0-.7.75-1.13 1.35-.78l7.2 4.2a.9.9 0 0 1 0 1.56l-7.2 4.2A.9.9 0 0 1 7 13V4.6Z" />
  </svg>
);

export const StopIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden {...p}>
    <rect x="5.5" y="5.5" width="9" height="9" rx="2" />
  </svg>
);

export const CloseIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="m5.5 5.5 9 9M14.5 5.5l-9 9" />
  </svg>
);

export const ChevronDownIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="m5.5 8 4.5 4.5L14.5 8" />
  </svg>
);

export const ArrowLeftIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="M15.5 10h-11M8.5 6 4.5 10l4 4" />
  </svg>
);

export const ArrowRightIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="M4.5 10h11M11.5 6l4 4-4 4" />
  </svg>
);

export const PencilIcon = ({ size = 16, ...p }: IconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.4}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    {...p}
  >
    <path d="M33 6.5a4.24 4.24 0 0 1 6 6L14 37.5l-8 2 2-8L33 6.5Z" />
    <path d="M29.5 10l6 6" />
  </svg>
);

export const TrashIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="M4.5 6h11M8 6V4.5h4V6M6 6l.7 9.2h6.6L14 6" />
  </svg>
);

export const ProfileIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <circle cx="10" cy="7.2" r="3.1" />
    <path d="M4.2 16.2a5.9 5.9 0 0 1 11.6 0" />
  </svg>
);

export const DownloadIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="M10 3.5v9M6.5 9.5 10 13l3.5-3.5M4 15.5h12" />
  </svg>
);

export const UploadIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="M10 13V4M6.5 7.5 10 4l3.5 3.5M4 15.5h12" />
  </svg>
);

export const CheckIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <path d="m4.5 10.5 3.5 3.5 7.5-8" />
  </svg>
);

export const CalendarIcon = ({ size = 16, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" {...stroked} aria-hidden {...p}>
    <rect x="3.5" y="5" width="13" height="11" rx="2" />
    <path d="M3.5 8.5h13M7 3.5V6M13 3.5V6" />
  </svg>
);

/* ---- Layout-mode glyphs, copied verbatim from the bundle ---- */

export const FanModeIcon = ({ size = 18, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden {...p}>
    <g fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round">
      <rect x={2.3} y={5.2} width={3.7} height={7.4} rx={1} transform="rotate(-16 4.15 8.9)" />
      <rect x={7.15} y={4} width={3.7} height={7.8} rx={1} />
      <rect x={12} y={5.2} width={3.7} height={7.4} rx={1} transform="rotate(16 13.85 8.9)" />
    </g>
  </svg>
);

export const StackModeIcon = ({ size = 18, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden {...p}>
    <g fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round">
      <line x1={6} y1={4} x2={12} y2={4} />
      <line x1={5.2} y1={6.2} x2={12.8} y2={6.2} />
      <rect x={4} y={8} width={10} height={6.5} rx={1.6} strokeLinejoin="round" />
    </g>
  </svg>
);

export const GridModeIcon = ({ size = 18, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden {...p}>
    <g fill="currentColor">
      <rect x={4} y={4} width={4} height={4} rx={1} />
      <rect x={10} y={4} width={4} height={4} rx={1} />
      <rect x={4} y={10} width={4} height={4} rx={1} />
      <rect x={10} y={10} width={4} height={4} rx={1} />
    </g>
  </svg>
);

export const CarouselModeIcon = ({ size = 18, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden {...p}>
    <g fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round">
      <rect x={6.5} y={4.5} width={5} height={9} rx={1.4} />
      <rect x={2.5} y={6} width={2.4} height={6} rx={1} />
      <rect x={13.1} y={6} width={2.4} height={6} rx={1} />
    </g>
  </svg>
);

export const MODE_ICONS = {
  fan: FanModeIcon,
  grid: GridModeIcon,
  stack: StackModeIcon,
  carousel: CarouselModeIcon,
} as const;

export const MODE_LABELS = {
  fan: "Fan",
  stack: "Stack",
  grid: "Grid",
  carousel: "Carousel",
} as const;

/**
 * Anneal's PROVISIONAL mark — three stacked cards with torn edges, tilted like a
 * hand being squared up. Stroke uses the page background so the gaps read as
 * paper edges in both themes.
 *
 * Anneal has no real mark yet, and designing one is the owner's decision, not
 * this slice's (P1, A5). Nothing anywhere encodes this shape or its proportions,
 * so replacing it stays a file swap. Its three card faces are tokens
 * (`--mark-card-*`) rather than literals, for the same reason.
 */
export const LogoMark = ({ size = 34, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden {...p}>
    <g transform="rotate(-13 32 32)">
      <rect
        x={20}
        y={15}
        width={30}
        height={40}
        rx={5}
        fill="var(--mark-card-back)"
        stroke="var(--background)"
        strokeWidth={2.4}
      />
      <rect
        x={17}
        y={13}
        width={30}
        height={40}
        rx={5}
        fill="var(--mark-card-mid)"
        stroke="var(--background)"
        strokeWidth={2.4}
      />
      <rect
        x={14}
        y={11}
        width={30}
        height={40}
        rx={5}
        fill="var(--mark-card-front)"
        stroke="var(--background)"
        strokeWidth={2.4}
      />
    </g>
  </svg>
);

/** The little streak buddy. */
export const Mascot = ({ size = 26, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 26 26" fill="none" aria-hidden {...p}>
    <rect
      x={3}
      y={6}
      width={20}
      height={15}
      rx={4}
      fill="var(--surface)"
      stroke="var(--foreground)"
      strokeWidth={1.6}
    />
    <circle cx={10} cy={13} r={1.7} fill="var(--foreground)" />
    <circle cx={16.5} cy={13} r={1.7} fill="var(--foreground)" />
    <path
      d="M10.5 17c.9.7 4.1.7 5 0"
      stroke="var(--foreground)"
      strokeWidth={1.4}
      strokeLinecap="round"
    />
    <path
      d="M7.5 6V4.4M18.5 6V4.4"
      stroke="var(--foreground)"
      strokeWidth={1.5}
      strokeLinecap="round"
    />
  </svg>
);
