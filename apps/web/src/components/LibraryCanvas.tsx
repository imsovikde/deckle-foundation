"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CardShell, type Flight } from "./CardShell";
import { HoldToDelete, IconPicker, LookPicker, useSurprise, type Look } from "./pickers";
import { Doodle, IconGlyph, TextureCanvas, textureSeed } from "./primitives";
import { staticColors } from "@anneal/design";
import { cn } from "@/lib/utils";
import { useMounted, useViewport } from "@/lib/client-state";
import { useSound } from "./providers";
import { ArrowRightIcon, CloseIcon, PencilIcon } from "./icons";
import { mixHex, resolveSwatch, resolveTextureIndex, swatchClass } from "@/lib/palette";
import {
  MODES,
  carouselPoses,
  fanHeight,
  fanPoses,
  gridHeight,
  gridPoses,
  metricsFor,
  modDist,
  selectedPose,
  selectedScale,
  signedDist,
  stackHeight,
  stackPoses,
  type LayoutMode,
  type Pose,
} from "@/lib/poses";

export type LibraryItem = {
  id: string;
  title: string;
  icon: string;
  color: string | null;
  texture: string | null;
  /** e.g. "6 decks · 6 due" */
  meta: string;
  dueCount: number;
};

type Props = {
  items: LibraryItem[];
  mode: LayoutMode;
  activeIndex: number;
  onActiveIndex: (i: number) => void;
  onOpen: (id: string) => void;
  onReview: (id: string) => void;
  onEdit: (
    id: string,
    patch: { name: string; icon: string; color: string | null; texture: string | null },
  ) => void;
  onDelete: (id: string) => void;
  onCreate: (input: {
    name: string;
    icon: string;
    color: string | null;
    texture: string | null;
  }) => void;
  emptyHint: string;
  createLabel: string;
  /** Doodle for the create tile — a primary action, so never a line icon (P1, A3). */
  createDoodle: string;
};

/** Card surface: texture panel on top, title + meta below. */
function CardFace({ item, selected }: { item: LibraryItem; selected: boolean }) {
  const swatch = resolveSwatch(item.id, item.color);
  const texture = resolveTextureIndex(item.id, item.texture);
  const ink = mixHex(swatch.bg, swatch.fg);

  return (
    <div className={cn("swatch-ink flex h-full w-full flex-col", swatchClass(item.id, item.color))}>
      <div className="aspect-card-art w-full overflow-hidden rounded-t-[6px]">
        <TextureCanvas textureIndex={texture} ink={ink} seed={textureSeed(item.id)} />
      </div>
      <div className="mt-3 flex min-h-0 flex-1 flex-col">
        <h3
          className={`flex items-center gap-2 font-serif leading-tight ${selected ? "text-2xl" : "text-lg"}`}
        >
          <IconGlyph value={item.icon} size={selected ? 24 : 19} />
          <span className="truncate">{item.title}</span>
        </h3>
        <p className="mt-1 text-sm opacity-70">{item.meta}</p>
      </div>
    </div>
  );
}

export function LibraryCanvas({
  items,
  mode,
  activeIndex,
  onActiveIndex,
  onOpen,
  onReview,
  onEdit,
  onDelete,
  onCreate,
  emptyHint,
  createLabel,
  createDoodle,
}: Props) {
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const mounted = useMounted();
  const { vw, vh } = useViewport();
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [flightKind, setFlightKind] = useState<Flight>(null);
  const [lastMode, setLastMode] = useState(mode);
  const canvasRef = useRef<HTMLDivElement>(null);

  // A mode switch replays the deal with a rotation flourish. Adjusting state
  // during render (rather than in an effect) avoids a wasted paint at the old pose.
  if (lastMode !== mode) {
    setLastMode(mode);
    setFlightKind(reduce ? null : { kind: "mode", delay: 0, midRotate: 6 });
  }

  // Retire the flourish once it has played.
  useEffect(() => {
    if (!flightKind) return;
    const t = window.setTimeout(() => setFlightKind(null), 700);
    return () => window.clearTimeout(t);
  }, [flightKind]);

  // The "new" tile is always the last slot.
  const slots = items.length + 1;

  // Card geometry is derived from the live viewport, so every mode has to be
  // told which viewport it is laying out for.
  const metrics = metricsFor(vw);

  const poses: Pose[] = useMemo(() => {
    const contentW = Math.min(vw, 1600);
    switch (mode) {
      case "grid":
        return gridPoses(slots, contentW - 48, vh);
      case "stack":
        return stackPoses(slots, activeIndex, vw);
      case "carousel":
        return carouselPoses(slots, activeIndex, contentW, vh);
      case "fan":
      default:
        return fanPoses(slots, contentW);
    }
  }, [mode, slots, vw, vh, activeIndex]);

  const height = useMemo(() => {
    switch (mode) {
      case "grid":
        return gridHeight(slots, Math.min(vw, 1600) - 48, vh);
      case "stack":
        return stackHeight(slots, vw) + 120;
      case "carousel":
        return metrics.cardH + 120;
      case "fan":
      default:
        return fanHeight(slots, Math.min(vw, 1600));
    }
  }, [mode, slots, vw, vh, metrics.cardH]);

  const selScale = selectedScale(vw, vh);
  const selPose = selectedPose(selScale, vw);

  const step = useCallback(
    (dir: -1 | 1) => {
      play("flip");
      onActiveIndex((activeIndex + dir + slots) % slots);
    },
    [activeIndex, slots, onActiveIndex, play],
  );

  // Arrow keys drive stack / carousel.
  useEffect(() => {
    if (mode !== "stack" && mode !== "carousel") return;
    const onKey = (e: KeyboardEvent) => {
      if (selected || creating) return;
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, selected, creating, step]);

  const close = () => {
    play("back");
    setSelected(null);
    setCreating(false);
  };

  const anyOpen = selected !== null || creating;

  /*
   * An expanded card is positioned inside the canvas, and the canvas starts
   * below the page header — so on a short viewport (a phone with the on-screen
   * keyboard open is the case that matters) the card can open below the fold.
   * Bring it to the middle of the viewport instead of asking the user to go
   * looking for the thing they just tapped.
   */
  useEffect(() => {
    if (!anyOpen) return;
    const el = canvasRef.current;
    if (!el) return;
    const top =
      el.getBoundingClientRect().top + window.scrollY + selPose.y - window.innerHeight / 2;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
    // `selPose.y` is derived from the same viewport measurements as `anyOpen`'s
    // trigger, so re-running on its identity would loop; the open edge is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anyOpen, reduce]);

  // Cards are laid out from live viewport measurements, so they only exist client-side.
  if (!mounted) return <div className="relative isolate w-full" style={{ height }} />;

  return (
    <div ref={canvasRef} className="relative isolate w-full" style={{ height }}>
      {/* click-away backdrop */}
      <AnimatePresence>
        {anyOpen && (
          <motion.button
            type="button"
            aria-label="Close"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="bg-background/55 fixed inset-0 z-[70] backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="popLayout">
        {items.map((item, i) => {
          const isSelected = selected === item.id;
          // Invariant: `poses` has one slot per item plus the trailing "new" tile
          // (slots = items.length + 1), so poses[i] is always defined for i < items.length.
          const pose = isSelected ? selPose : (poses[i] ?? selPose);
          const hidden = anyOpen && !isSelected;
          const depth =
            mode === "stack"
              ? modDist(i, activeIndex, slots)
              : Math.abs(signedDist(i, activeIndex, slots));

          return (
            <CardShell
              key={item.id}
              metrics={metrics}
              pose={pose}
              state={isSelected ? "selected" : "idle"}
              interactive={!anyOpen}
              draggable={mode === "fan" || mode === "grid"}
              dragNav={mode === "carousel" || mode === "stack"}
              onDragNav={step}
              focusable={!anyOpen}
              inert={hidden}
              reduce={reduce}
              dealDelay={reduce ? 0 : Math.min(i * 0.035, 0.4)}
              flight={
                flightKind ? ({ ...flightKind, delay: Math.min(i * 0.02, 0.3) } as Flight) : null
              }
              onSelect={() => {
                play("click");
                onActiveIndex(i);
                setSelected(item.id);
              }}
              ariaLabel={item.title}
              className={cn(
                "grain swatch-surface rounded-card transition-token-surface border shadow-lg shadow-black/[0.1] dark:shadow-black/40",
                swatchClass(item.id, item.color),
                hidden && (mode === "stack" && depth > 3 ? "card-buried" : "card-dimmed"),
                isSelected && "z-selected-card",
              )}
            >
              {isSelected ? (
                <SelectedFace
                  item={item}
                  onClose={close}
                  onOpen={() => onOpen(item.id)}
                  onReview={() => onReview(item.id)}
                  onDelete={() => {
                    onDelete(item.id);
                    setSelected(null);
                  }}
                  onSave={(patch) => {
                    onEdit(item.id, patch);
                    setSelected(null);
                  }}
                />
              ) : (
                <CardFace item={item} selected={false} />
              )}
            </CardShell>
          );
        })}

        {/* The dashed "new" tile */}
        <CardShell
          key="__new__"
          metrics={metrics}
          // Invariant: poses[items.length] is the trailing "new" tile slot, always defined
          // (slots = items.length + 1).
          pose={creating ? selPose : (poses[items.length] ?? selPose)}
          state={creating ? "selected" : "idle"}
          interactive={!anyOpen}
          focusable={!anyOpen}
          inert={anyOpen && !creating}
          reduce={reduce}
          dealDelay={reduce ? 0 : Math.min(items.length * 0.035, 0.4)}
          onSelect={() => {
            play("click");
            onActiveIndex(items.length);
            setCreating(true);
          }}
          ariaLabel={createLabel}
          className={cn(
            "rounded-card",
            creating
              ? "border-border bg-surface text-foreground z-selected-card border shadow-xl shadow-black/[0.08] dark:shadow-black/40"
              : "border-border bg-surface/70 text-foreground-faint border border-dashed",
            anyOpen && !creating && "card-dimmed",
          )}
        >
          {creating ? (
            <CreateFace
              label={createLabel}
              onCancel={close}
              onCreate={(input) => {
                onCreate(input);
                setCreating(false);
              }}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-center">
              <Doodle slug={createDoodle} size={26} />
              <span className="text-sm">{createLabel}</span>
              {items.length === 0 && (
                <span className="max-w-[80%] text-xs opacity-70">{emptyHint}</span>
              )}
            </div>
          )}
        </CardShell>
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Selected card — view + inline edit                                  */
/* ------------------------------------------------------------------ */

function SelectedFace({
  item,
  onClose,
  onOpen,
  onReview,
  onDelete,
  onSave,
}: {
  item: LibraryItem;
  onClose: () => void;
  onOpen: () => void;
  onReview: () => void;
  onDelete: () => void;
  onSave: (patch: {
    name: string;
    icon: string;
    color: string | null;
    texture: string | null;
  }) => void;
}) {
  const { play } = useSound();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.title);
  const [icon, setIcon] = useState(item.icon);
  const [look, setLook] = useState<Look>({ color: item.color, texture: item.texture });
  const [pickerOpen, setPickerOpen] = useState(false);

  const swatch = resolveSwatch(item.id, look.color ?? item.color);
  const texture = resolveTextureIndex(item.id, look.texture ?? item.texture);
  const ink = mixHex(swatch.bg, swatch.fg);

  const { shuffle } = useSurprise(({ color, texture: tex, icon: ic }) => {
    setLook({ color, texture: tex });
    setIcon(ic);
  });

  if (editing) {
    return (
      <div
        className={cn(
          "swatch-ink relative flex h-full flex-col gap-3",
          swatchClass(item.id, look.color ?? item.color),
        )}
      >
        <div className="h-14 shrink-0 overflow-hidden rounded-md">
          <TextureCanvas
            textureIndex={texture}
            ink={ink}
            seed={textureSeed(item.id)}
            observe={false}
          />
        </div>

        <h2 className="font-serif text-xl">Edit folder</h2>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Change icon"
            onClick={() => {
              play("click");
              setPickerOpen(true);
            }}
            className="swatch-border flex size-10 shrink-0 items-center justify-center rounded-lg border"
          >
            <IconGlyph value={icon} size={20} />
          </button>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Folder name"
            className="swatch-border min-w-0 flex-1 rounded-lg border bg-transparent px-3 py-2 text-sm outline-none"
          />
        </div>

        <LookPicker value={look} onChange={setLook} inheritInk onSurprise={shuffle} />

        <div className="mt-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              play("back");
              setEditing(false);
            }}
            className="text-sm opacity-70 hover:opacity-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              play("success");
              onSave({
                name: name.trim() || item.title,
                icon,
                color: look.color,
                texture: look.texture,
              });
            }}
            className="swatch-invert rounded-full px-4 py-2 text-sm font-medium"
          >
            Save
          </button>
        </div>

        <IconPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={setIcon} />
      </div>
    );
  }

  return (
    <div
      className={cn("swatch-ink relative flex h-full flex-col", swatchClass(item.id, item.color))}
    >
      <div className="absolute -top-1 -left-1 z-10">
        <button
          type="button"
          aria-label="Edit"
          onClick={() => {
            play("click");
            setEditing(true);
          }}
          className="swatch-border flex size-8 items-center justify-center rounded-full border transition-transform hover:scale-110"
        >
          <PencilIcon size={13} />
        </button>
      </div>
      <div className="absolute -top-1 -right-1 z-10">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex size-8 items-center justify-center rounded-full transition-transform hover:scale-110"
        >
          <CloseIcon size={15} />
        </button>
      </div>

      <div className="aspect-card-art mt-6 w-full overflow-hidden rounded-md">
        <TextureCanvas
          textureIndex={texture}
          ink={ink}
          seed={textureSeed(item.id)}
          observe={false}
        />
      </div>

      <h2 className="mt-4 flex items-center gap-2 font-serif text-2xl leading-tight">
        <IconGlyph value={item.icon} size={24} />
        <span className="truncate">{item.title}</span>
      </h2>
      <p className="mt-1 text-sm opacity-70">{item.meta}</p>

      <div className="mt-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onReview}
          disabled={item.dueCount === 0}
          className="swatch-invert rounded-full px-4 py-2 text-sm font-medium disabled:opacity-40"
        >
          {item.dueCount > 0 ? `Review ${item.dueCount} due` : "Nothing due"}
        </button>
        <button
          type="button"
          onClick={onOpen}
          className="swatch-border inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm"
        >
          Open <ArrowRightIcon size={13} />
        </button>
        <span className="ml-auto">
          <HoldToDelete
            onDelete={onDelete}
            label={`Delete ${item.title}`}
            hint="hold to delete"
            tint="inherit"
          />
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Create card                                                         */
/* ------------------------------------------------------------------ */

function CreateFace({
  label,
  onCancel,
  onCreate,
}: {
  label: string;
  onCancel: () => void;
  onCreate: (input: {
    name: string;
    icon: string;
    color: string | null;
    texture: string | null;
  }) => void;
}) {
  const { play } = useSound();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("folder");
  const [look, setLook] = useState<Look>({ color: null, texture: null });
  const [pickerOpen, setPickerOpen] = useState(false);

  const swatch = look.color ? resolveSwatch("preview", look.color) : null;
  const ink = swatch ? mixHex(swatch.bg, swatch.fg) : staticColors["ink-untinted"];
  const texIndex = look.texture ? resolveTextureIndex("preview", look.texture) : 0;

  const { shuffle } = useSurprise(({ color, texture, icon: ic }) => {
    setLook({ color, texture });
    setIcon(ic);
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    play("success");
    onCreate({ name: name.trim(), icon, color: look.color, texture: look.texture });
  };

  return (
    <form onSubmit={submit} className="relative flex h-full flex-col gap-3">
      <div className="border-token-border h-14 shrink-0 overflow-hidden rounded-md border">
        {look.texture && (
          <TextureCanvas textureIndex={texIndex} ink={ink} seed={11} observe={false} />
        )}
      </div>

      <h2 className="font-serif text-xl">{label}</h2>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Choose icon"
          onClick={() => {
            play("click");
            setPickerOpen(true);
          }}
          className="border-border flex size-10 shrink-0 items-center justify-center rounded-lg border"
        >
          <IconGlyph value={icon} size={20} />
        </button>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name it…"
          aria-label="Name"
          className="border-border focus:border-border-strong min-w-0 flex-1 rounded-lg border bg-transparent px-3 py-2 text-sm outline-none"
        />
      </div>

      <LookPicker value={look} onChange={setLook} onSurprise={shuffle} />

      <div className="mt-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="text-foreground-faint hover:text-foreground text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!name.trim()}
          className="sunset-fill rounded-full px-4 py-2 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
        >
          Create
        </button>
      </div>

      <IconPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={setIcon} />
    </form>
  );
}

export { MODES };
export type { LayoutMode };
