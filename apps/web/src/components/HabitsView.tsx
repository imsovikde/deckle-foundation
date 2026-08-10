"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, Reorder, motion, useReducedMotion } from "motion/react";
import { durations, springs } from "@anneal/design";
import type { CreateHabitInput, HabitDto } from "@anneal/contracts";
import type { LoggedEvent } from "@anneal/domain";
import { ChromeControls, LogoCorner, SunsetAura } from "./Chrome";
import { BottomBar, ToolButton } from "./BottomBar";
import { useAppNav } from "./AppNav";
import { HabitRow, isSatisfied } from "./HabitRow";
import { Doodle, TextureCanvas, textureSeed } from "./primitives";
import { HoldToDelete, IconPicker, LookPicker, useSurprise, type Look } from "./pickers";
import { ArrowLeftIcon, CloseIcon } from "./icons";
import { useSound } from "./providers";
import { cn } from "@/lib/utils";
import { mixHex, resolveSwatch, resolveTextureIndex, swatchClass } from "@/lib/palette";
import { recentDays, useHabits } from "@/lib/habits-client";

/**
 * Habits — the Today surface (PRD §5, `H-01` … `H-51`).
 *
 * The list is the product. Everything else is a sheet over it, so logging never
 * costs a navigation and the row you just tapped is still where you left it.
 *
 * Full CRUD, all of it through the repository boundary — nothing here touches
 * storage, and nothing here decides who may see what. Create, read, update,
 * archive, restore and soft-delete are habit operations; edit and delete of an
 * individual log entry are separate (PRD H-07) and both APPEND, because the log
 * is append-only.
 */

const TYPES: { value: HabitDto["type"]; label: string; hint: string; icon: string }[] = [
  { value: "BINARY", label: "Done or not", hint: "Make the bed", icon: "checklist" },
  { value: "QUANTITATIVE", label: "A number", hint: "8 glasses of water", icon: "calculator" },
  { value: "DURATION", label: "A length of time", hint: "Meditate 15 min", icon: "clock" },
  { value: "CHECKLIST", label: "A set of steps", hint: "Morning routine", icon: "list" },
  { value: "AVOIDANCE", label: "Something to avoid", hint: "No doomscrolling", icon: "cross" },
];

const STRIP_DAYS = 14;

export function HabitsView() {
  const habits = useHabits();
  const { play } = useSound();
  const reduce = useReducedMotion() ?? false;
  const { destinations, streak, onStreak, onSearch, calendar, search } = useAppNav({
    basePath: "/app",
    module: "habits",
  });

  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const open = habits.habits.find((h) => h.id === openId) ?? null;
  const days = useMemo(() => recentDays(habits.today, STRIP_DAYS), [habits.today]);

  const dueCount = habits.habits.filter(
    (h) => !isSatisfied(h, habits.entryFor(h.id, habits.today)?.payload),
  ).length;

  return (
    <main className="pad-bottom-bar-tools relative min-h-dvh w-full pt-14">
      <SunsetAura />
      <LogoCorner />
      <ChromeControls onSearch={onSearch} streak={streak} onStreak={onStreak} />

      <header className="mx-auto w-full max-w-2xl px-5 text-center">
        <h1 className="font-serif text-3xl tracking-tight xl:text-4xl">
          {!habits.ready
            ? "Today"
            : habits.habits.length === 0
              ? "Start a habit"
              : dueCount === 0
                ? "All done today"
                : "Today"}
        </h1>
        <p className="text-foreground-faint mt-8 text-center text-[11px] tracking-[0.18em] uppercase">
          Habits
        </p>
        <p className="text-foreground-faint mt-1 text-center text-sm">
          {!habits.ready
            ? " "
            : habits.habits.length === 0
              ? "nothing here yet"
              : `${habits.habits.length} habit${habits.habits.length === 1 ? "" : "s"} · ${dueCount} left`}
        </p>
      </header>

      <div className="mx-auto mt-6 w-full max-w-2xl px-5">
        {habits.ready && habits.habits.length === 0 ? (
          <EmptyState onCreate={() => setCreating(true)} />
        ) : (
          /*
            REORDERING PERSISTS AS IT HAPPENS, not on drop (ZF-5 — a reversible
            arrangement is never confirmed). `onReorder` fires on each swap, not
            each frame, so this is a few writes per gesture and the list the
            gesture is moving is the list that is stored.
          */
          <Reorder.Group
            as="ul"
            axis="y"
            values={habits.habits}
            onReorder={(next) => habits.reorder(next.map((h) => h.id))}
            className="flex flex-col gap-2"
          >
            {habits.habits.map((habit, i) => (
              <HabitRow
                key={habit.id}
                habit={habit}
                index={i}
                total={habits.habits.length}
                streak={habits.streakFor(habit.id)}
                strip={days.map((d) => habits.entryFor(habit.id, d))}
                entry={habits.entryFor(habit.id, habits.today)}
                timer={habits.timerFor(habit.id)}
                onLog={(payload, supersedesId) =>
                  habits.log({
                    habitId: habit.id,
                    attributedDay: habits.today,
                    payload,
                    ...(supersedesId !== undefined ? { supersedesId } : {}),
                  })
                }
                onUndo={(eventId) => habits.deleteEntry(eventId)}
                onStartTimer={() => habits.startTimer(habit.id)}
                onStopTimer={() => habits.stopTimer(habit.id)}
                onOpen={() => setOpenId(habit.id)}
                onNudge={(delta) => {
                  const ids = habits.habits.map((h) => h.id);
                  const [moved] = ids.splice(i, 1);
                  if (moved) ids.splice(i + delta, 0, moved);
                  habits.reorder(ids);
                }}
              />
            ))}
          </Reorder.Group>
        )}

        {habits.archived.length > 0 && (
          <section className="mt-8">
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              aria-expanded={showArchived}
              className="text-foreground-faint hover:text-foreground inline-flex min-h-11 items-center gap-2 text-[11px] tracking-[0.18em] uppercase"
            >
              Archived · {habits.archived.length}
            </button>
            {showArchived && (
              <ul className="mt-2 flex flex-col gap-2">
                {habits.archived.map((h) => (
                  <li
                    key={h.id}
                    className="border-border bg-surface flex items-center gap-3 rounded-2xl border p-3"
                  >
                    <Doodle slug={h.icon} size={20} />
                    <span className="min-w-0 flex-1 truncate text-sm">{h.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        play("click");
                        habits.unarchive(h.id);
                      }}
                      className="border-border hover:border-border-strong inline-flex min-h-11 items-center rounded-full border px-3 text-xs"
                    >
                      Unarchive
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      <BottomBar
        destinations={destinations}
        tools={
          <ToolButton label="New habit" emphasis="primary" onSelect={() => setCreating(true)}>
            <Doodle slug="folder-add" size={20} />
          </ToolButton>
        }
      />
      {calendar}
      {search}

      {/*
        AnimatePresence tracks its children BY KEY. Two sibling conditionals
        without keys are indistinguishable to it, so the leaving one is never
        matched to an exit and never unmounts — the sheet stays on screen
        forever. Caught by driving the real flow in a browser; every automated
        check was green.
      */}
      <AnimatePresence>
        {creating && (
          <Sheet key="create" onClose={() => setCreating(false)} reduce={reduce} title="New habit">
            <CreateHabit
              onCancel={() => setCreating(false)}
              onCreate={(input) => {
                play("success");
                habits.create(input);
                setCreating(false);
              }}
            />
          </Sheet>
        )}

        {open && (
          <Sheet key={open.id} onClose={() => setOpenId(null)} reduce={reduce} title={open.name}>
            <HabitDetail
              habit={open}
              history={habits.historyFor(open.id)}
              streak={habits.streakFor(open.id)}
              adherence={habits.adherenceFor(open.id, 30)}
              onSave={(patch) => habits.update(open.id, patch)}
              onArchive={() => {
                habits.archive(open.id);
                setOpenId(null);
              }}
              onDelete={() => {
                habits.remove(open.id);
                setOpenId(null);
              }}
              onDeleteEntry={(id) => habits.deleteEntry(id)}
              onClose={() => setOpenId(null)}
            />
          </Sheet>
        )}
      </AnimatePresence>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Shell pieces                                                        */
/* ------------------------------------------------------------------ */

/**
 * A conditional section of the creation form, arriving and leaving as a section
 * rather than appearing instantly.
 *
 * THE OPEN HEIGHT IS CONTENT-DRIVEN, NEVER MEASURED, and that is the whole
 * point of the grid.
 *
 * This used to animate `height: 0 -> auto`. Motion resolves `auto` by MEASURING
 * the content once and animating to that pixel value, which it then leaves on
 * the element. The moment the content changed size afterwards — "Add a step" is
 * exactly that — the container kept the stale height while its children kept
 * their real one, and `overflow: hidden` did not save it: the step inputs
 * carried on painting straight through the colour preview and the picker below.
 * Measured at 375px: a 0px-tall box holding 201px of content, step 1 ending at
 * y=620 over a card starting at y=599. That was the reported "step 1 / step 2 /
 * step 3 borders overlapping", and it was never a z-index or a border.
 *
 * `grid-template-rows: 0fr -> 1fr` has no measurement in it. `1fr` floors at
 * `auto`, so the row is re-resolved against the real content on every layout
 * pass and a step added after the spring settles simply makes the section
 * taller. There is nothing left to go stale.
 */
function Reveal({ show, children }: { show: boolean; children: React.ReactNode }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={reduce ? false : { opacity: 0, gridTemplateRows: "0fr" }}
          animate={{ opacity: 1, gridTemplateRows: "1fr" }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, gridTemplateRows: "0fr" }}
          transition={reduce ? { duration: durations.none } : springs.panel}
          className="grid"
        >
          {/* `min-h-0` is what lets the row collapse below its content. */}
          <div className="min-h-0 overflow-hidden">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * What the habit will look like in the list, built from the row's own material —
 * the same `.habit-row`, the same swatch, the same live `TextureCanvas`. A
 * preview drawn in anything other than the real thing is a preview that can
 * disagree with it.
 */
function LookPreview({ name, icon, look }: { name: string; icon: string; look: Look }) {
  const swatch = resolveSwatch("preview", look.color);
  const textureIndex = resolveTextureIndex("preview", look.texture);
  return (
    <div className={cn("habit-row grain", `swatch-${swatch.slug}`)}>
      <TextureCanvas
        className="habit-row-texture"
        textureIndex={textureIndex}
        ink={mixHex(swatch.bg, swatch.fg)}
        seed={textureSeed(look.texture ?? "preview")}
        observe={false}
      />
      <span className="habit-row-tile grid size-11 shrink-0 place-items-center rounded-xl">
        <Doodle slug={icon} size={24} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="swatch-ink block truncate text-sm font-medium">
          {name.trim() || "Your new habit"}
        </span>
        <span className="swatch-ink mt-0.5 block text-xs opacity-70">not yet today</span>
      </span>
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="border-border bg-surface/70 flex flex-col items-center gap-3 rounded-2xl border border-dashed p-8 text-center">
      <Doodle slug="checklist" size={30} />
      <p className="text-foreground-weak text-sm">
        A habit is anything you want to keep doing. Start with one.
      </p>
      <button
        type="button"
        onClick={onCreate}
        className="sunset-fill inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset"
      >
        New habit
      </button>
    </div>
  );
}

/**
 * The overlay every habit sheet uses. Same material and the same spring as the
 * search palette and the streak calendar — a habit sheet is not a new kind of
 * surface.
 */
function Sheet({
  title,
  onClose,
  reduce,
  children,
}: {
  title: string;
  onClose: () => void;
  reduce: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="z-overlay fixed inset-0 flex items-end justify-center sm:items-center"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="bg-background/60 absolute inset-0 backdrop-blur-sm"
      />
      <motion.div
        role="dialog"
        aria-label={title}
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
        transition={reduce ? { duration: durations.fast } : springs.overlay}
        className="border-border bg-surface pad-sheet-bottom relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-y-auto rounded-t-2xl border p-5 shadow-2xl sm:rounded-2xl"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Create                                                              */
/* ------------------------------------------------------------------ */

function CreateHabit({
  onCreate,
  onCancel,
}: {
  onCreate: (input: CreateHabitInput) => void;
  onCancel: () => void;
}) {
  const { play } = useSound();
  const [name, setName] = useState("");
  const [type, setType] = useState<HabitDto["type"]>("BINARY");
  const [icon, setIcon] = useState("checklist");
  const [look, setLook] = useState<Look>({ color: null, texture: null });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [target, setTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [atMost, setAtMost] = useState(false);
  const [items, setItems] = useState<string[]>([""]);

  /*
   * The slot machine, on habits too.
   *
   * `LookPicker` takes `onSurprise` and falls back to CLEARING the look when it
   * is absent — so the habit sheet, which never passed one, had a "✨ surprise
   * me" button that reset the colour and texture to nothing and picked no icon.
   * The library passed `useSurprise` from the day it shipped; habits simply
   * never got the wire. Same hook, same cadence, same sounds — one behaviour.
   */
  const { shuffle } = useSurprise(({ color, texture, icon: ic }) => {
    setLook({ color, texture });
    setIcon(ic);
  });

  const numeric = type === "QUANTITATIVE" || type === "DURATION";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // Quick-create: a name is the ONLY requirement and everything else has a
    // working default (PRD H-01, H-02, ZF-3).
    if (!name.trim()) return;

    const config: CreateHabitInput["config"] = {};
    if (numeric) {
      const parsed = Number(target);
      if (Number.isFinite(parsed) && parsed > 0) config.target = parsed;
      config.comparator = atMost ? "AT_MOST" : "AT_LEAST";
      if (type === "QUANTITATIVE") config.unit = unit.trim() || "times";
    }
    if (type === "CHECKLIST") {
      const labels = items.map((i) => i.trim()).filter(Boolean);
      config.items = labels.map((label, i) => ({ id: `i${i}`, label, required: true }));
    }

    // `look.texture` used to be collected here and then dropped on the floor —
    // the picker offered a choice the habit could not store.
    onCreate({
      name: name.trim(),
      type,
      icon,
      colour: look.color,
      texture: look.texture,
      config,
    });
  };

  return (
    <form onSubmit={submit} className="relative flex flex-col gap-4">
      <h2 className="font-serif text-xl">New habit</h2>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Choose icon"
          onClick={() => {
            play("click");
            setPickerOpen(true);
          }}
          className="border-border grid size-11 shrink-0 place-items-center rounded-lg border"
        >
          <Doodle slug={icon} size={22} />
        </button>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="What do you want to keep doing?"
          aria-label="Habit name"
          maxLength={100}
          className="border-border focus:border-border-strong min-h-11 min-w-0 flex-1 rounded-lg border bg-transparent px-3 text-sm outline-none"
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-foreground-weak mb-2 text-[10px] tracking-wide uppercase">
          kind
        </legend>
        <div className="grid grid-cols-1 gap-1.5">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={type === t.value}
              onClick={() => {
                play("click");
                setType(t.value);
              }}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl border px-3 py-2 text-left transition-token-colors",
                type === t.value
                  ? "border-border-strong bg-surface-raised"
                  : "border-border hover:border-border-strong",
              )}
            >
              <Doodle slug={t.icon} size={18} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm">{t.label}</span>
                <span className="text-foreground-faint block text-xs">{t.hint}</span>
              </span>
              {type === t.value && (
                <span className="bg-token-sunset-orange size-1.5 rounded-full" />
              )}
            </button>
          ))}
        </div>
      </fieldset>

      <Reveal show={numeric}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAtMost((v) => !v)}
            aria-pressed={atMost}
            className="border-border hover:border-border-strong inline-flex min-h-11 items-center rounded-full border px-3 text-xs"
          >
            {atMost ? "at most" : "at least"}
          </button>
          <input
            value={target}
            onChange={(e) => setTarget(e.target.value.replace(/[^0-9.]/g, ""))}
            inputMode="decimal"
            placeholder="target"
            aria-label="Target"
            className="border-border focus:border-border-strong min-h-11 w-24 rounded-lg border bg-transparent px-3 text-sm outline-none"
          />
          {type === "QUANTITATIVE" ? (
            <input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="glasses"
              aria-label="Unit"
              maxLength={24}
              className="border-border focus:border-border-strong min-h-11 min-w-0 flex-1 rounded-lg border bg-transparent px-3 text-sm outline-none"
            />
          ) : (
            <span className="text-foreground-faint text-sm">minutes</span>
          )}
        </div>
      </Reveal>

      <Reveal show={type === "CHECKLIST"}>
        <div className="flex flex-col gap-2">
          {items.map((value, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={value}
                onChange={(e) =>
                  setItems((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))
                }
                placeholder={`Step ${i + 1}`}
                aria-label={`Step ${i + 1}`}
                className="border-border focus:border-border-strong min-h-11 min-w-0 flex-1 rounded-lg border bg-transparent px-3 text-sm outline-none"
              />
              <button
                type="button"
                aria-label={`Remove step ${i + 1}`}
                onClick={() => setItems((prev) => prev.filter((_, j) => j !== i))}
                className="text-foreground-faint hover:text-foreground grid size-11 shrink-0 place-items-center rounded-full"
              >
                <CloseIcon size={14} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setItems((prev) => [...prev, ""])}
            className="border-border hover:border-border-strong inline-flex min-h-11 items-center justify-center rounded-lg border border-dashed text-xs"
          >
            Add a step
          </button>
        </div>
      </Reveal>

      <LookPreview name={name} icon={icon} look={look} />
      <LookPicker value={look} onChange={setLook} onSurprise={shuffle} />

      <div className="mt-2 flex items-center justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="text-foreground-faint hover:text-foreground inline-flex min-h-11 items-center text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!name.trim()}
          className="sunset-fill inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset disabled:opacity-40"
        >
          Create
        </button>
      </div>

      <IconPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={setIcon} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Detail — edit, archive, delete, and the log history                 */
/* ------------------------------------------------------------------ */

function HabitDetail({
  habit,
  history,
  streak,
  adherence,
  onSave,
  onArchive,
  onDelete,
  onDeleteEntry,
  onClose,
}: {
  habit: HabitDto;
  history: LoggedEvent[];
  streak: number;
  adherence: number;
  onSave: (patch: Partial<CreateHabitInput>) => void;
  onArchive: () => void;
  onDelete: () => void;
  onDeleteEntry: (eventId: string) => void;
  onClose: () => void;
}) {
  const { play } = useSound();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(habit.name);
  const [icon, setIcon] = useState(habit.icon);
  const [look, setLook] = useState<Look>({ color: habit.colour, texture: habit.texture });
  const [pickerOpen, setPickerOpen] = useState(false);
  const { shuffle } = useSurprise(({ color, texture, icon: ic }) => {
    setLook({ color, texture });
    setIcon(ic);
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Back"
          onClick={onClose}
          className="text-foreground-faint hover:text-foreground grid size-11 shrink-0 place-items-center rounded-full"
        >
          <ArrowLeftIcon size={16} />
        </button>
        <span
          className={cn(
            "habit-row-tile grid size-11 shrink-0 place-items-center rounded-xl",
            swatchClass(habit.id, habit.colour),
          )}
        >
          <Doodle slug={habit.icon} size={22} />
        </span>
        <h2 className="min-w-0 flex-1 truncate font-serif text-xl">{habit.name}</h2>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label="streak" value={`${streak}`} />
        <Stat label="30-day" value={`${Math.round(adherence * 100)}%`} />
        <Stat label="entries" value={`${history.length}`} />
      </div>

      {editing ? (
        <div className="border-border flex flex-col gap-3 rounded-xl border p-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Change icon"
              onClick={() => setPickerOpen(true)}
              className="border-border grid size-11 shrink-0 place-items-center rounded-lg border"
            >
              <Doodle slug={icon} size={22} />
            </button>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label="Habit name"
              maxLength={100}
              className="border-border focus:border-border-strong min-h-11 min-w-0 flex-1 rounded-lg border bg-transparent px-3 text-sm outline-none"
            />
          </div>
          <LookPreview name={name} icon={icon} look={look} />
          <LookPicker value={look} onChange={setLook} onSurprise={shuffle} />
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                play("back");
                setEditing(false);
                setName(habit.name);
                setIcon(habit.icon);
              }}
              className="text-foreground-faint hover:text-foreground inline-flex min-h-11 items-center text-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                play("success");
                onSave({
                  name: name.trim() || habit.name,
                  icon,
                  colour: look.color,
                  texture: look.texture,
                });
                setEditing(false);
              }}
              className="sunset-fill inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium shadow-sm ring-1 ring-white/25 ring-inset"
            >
              Save
            </button>
          </div>
          <IconPicker open={pickerOpen} onClose={() => setPickerOpen(false)} onPick={setIcon} />
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              play("click");
              setEditing(true);
            }}
            className="border-border hover:border-border-strong inline-flex min-h-11 items-center rounded-full border px-4 text-sm"
          >
            Edit
          </button>
          {/* Archiving is reversible and instant — no confirmation (PRD H-05, ZF-5). */}
          <button
            type="button"
            onClick={() => {
              play("click");
              onArchive();
            }}
            className="border-border hover:border-border-strong inline-flex min-h-11 items-center rounded-full border px-4 text-sm"
          >
            Archive
          </button>
          {/*
            Delete is soft and reversible, and PRD H-06 asks for it to be
            confirmed once. Hold-to-delete IS that confirmation — it is the
            pattern this application already uses, and it is not a dialog.
          */}
          <span className="ml-auto">
            <HoldToDelete
              onDelete={onDelete}
              label={`Delete ${habit.name}`}
              hint="hold to delete"
              size={30}
            />
          </span>
        </div>
      )}

      <section>
        <h3 className="text-foreground-faint mb-2 text-[10px] tracking-[0.18em] uppercase">
          Log history
        </h3>
        {history.length === 0 ? (
          <p className="text-foreground-faint text-sm">Nothing logged yet.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {history.slice(0, 40).map((e) => (
              <li
                key={e.id}
                className="border-border flex items-center gap-3 rounded-lg border px-3 py-2"
              >
                <span className="text-foreground-faint shrink-0 text-xs tabular-nums">
                  {e.attributedDay}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{describe(e)}</span>
                {/* Every entry is independently deletable, at any age (PRD H-07). */}
                <HoldToDelete
                  onDelete={() => onDeleteEntry(e.id)}
                  label={`Delete the entry for ${e.attributedDay}`}
                  size={24}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-border bg-surface-raised rounded-xl border p-3 text-center">
      <p className="font-serif text-xl tabular-nums">{value}</p>
      <p className="text-foreground-faint mt-0.5 text-[10px] tracking-wide uppercase">{label}</p>
    </div>
  );
}

const describe = (e: LoggedEvent): string => {
  const p = e.payload;
  switch (p.type) {
    case "completed":
      return "completed";
    case "skipped":
      return p.note ? `skipped — ${p.note}` : "skipped";
    case "quantity":
      return `${p.value} ${p.unit}`;
    case "duration":
      return `${Math.round(p.seconds / 60)} min`;
    case "checklist":
      return `${p.done.length} of ${p.total} steps`;
    case "avoided":
      return "held";
    case "lapsed":
      return "slipped";
    default:
      return p.type;
  }
};
