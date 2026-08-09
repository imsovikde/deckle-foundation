"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ChromeControls, LogoCorner, SunsetAura } from "@/components/Chrome";
import { BottomBar } from "@/components/BottomBar";
import { useAppNav } from "@/components/AppNav";
import { Dashboard } from "@/components/Dashboard";
import { StampCluster } from "@/components/StampCluster";
import { ArrowLeftIcon, CheckIcon, DownloadIcon, UploadIcon } from "@/components/icons";
import { useSound, useTheme } from "@/components/providers";
import { HoldToDelete } from "@/components/pickers";
import { useLibrary, type Db } from "@/lib/store";
import { todayIso } from "@/lib/schedule";
import { BRAND } from "@/lib/brand";

type Status = { kind: "idle" } | { kind: "ok"; text: string } | { kind: "error"; text: string };

/** Validate an imported payload before letting it near the store. */
function parseDb(raw: string): { ok: true; db: Db } | { ok: false; reason: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "That file isn't valid JSON." };
  }
  if (typeof parsed !== "object" || parsed === null)
    return { ok: false, reason: "Expected a JSON object." };

  const p = parsed as Partial<Db>;
  const arrays: (keyof Db)[] = ["folders", "decks", "cards"];
  for (const key of arrays) {
    if (!Array.isArray(p[key])) return { ok: false, reason: `Missing or invalid "${key}" array.` };
  }
  if (p.activity !== undefined && (typeof p.activity !== "object" || p.activity === null)) {
    return { ok: false, reason: `Invalid "activity" map.` };
  }

  // Normalise so a partial export still imports cleanly.
  const db: Db = {
    folders: (p.folders ?? []).map((f) => ({
      ...f,
      color: f.color ?? null,
      texture: f.texture ?? null,
      parentId: f.parentId ?? null,
      icon: f.icon || "folder",
      createdAt: f.createdAt ?? Date.now(),
    })),
    decks: (p.decks ?? []).map((d) => ({
      ...d,
      color: d.color ?? null,
      texture: d.texture ?? null,
      folderId: d.folderId ?? null,
      icon: d.icon || "card",
      createdAt: d.createdAt ?? Date.now(),
    })),
    cards: (p.cards ?? []).map((c) => ({
      ...c,
      due: c.due ?? Date.now(),
      stability: c.stability ?? 0,
      difficulty: c.difficulty ?? 0,
      reps: c.reps ?? 0,
      lapses: c.lapses ?? 0,
      lastReview: c.lastReview ?? null,
      state: (c.state ?? 0) as Db["cards"][number]["state"],
    })),
    activity: p.activity ?? {},
    version: 1,
  };

  return { ok: true, db };
}

export default function ProfilePage() {
  const db = useLibrary(false);
  // Profile is a destination, not a screen with tools — tier 2 is absent here.
  const { destinations, streak, onStreak, calendar } = useAppNav({ basePath: "/app" });
  const { play } = useSound();
  const { theme, toggle } = useTheme();
  const fileInput = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  // The streak comes from `useAppNav`, which already derives it for the chrome
  // chip. Computing it a second time here was the same reduction written twice.

  const snapshot: Db = useMemo(
    () => ({
      folders: db.folders,
      decks: db.decks,
      cards: db.cards,
      activity: db.activity,
      version: 1,
    }),
    [db.folders, db.decks, db.cards, db.activity],
  );

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${BRAND.name}-library-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    play("success");
    setStatus({ kind: "ok", text: "Exported. Keep that file somewhere safe." });
  };

  const onFile = async (file: File) => {
    const text = await file.text();
    const result = parseDb(text);
    if (!result.ok) {
      play("poof");
      setStatus({ kind: "error", text: result.reason });
      return;
    }
    db.importDb(result.db);
    play("success");
    setStatus({
      kind: "ok",
      text: `Imported ${result.db.folders.length} folders, ${result.db.decks.length} decks, ${result.db.cards.length} cards.`,
    });
  };

  return (
    <main className="pad-bottom-bar relative min-h-dvh w-full pt-16">
      <SunsetAura />
      <LogoCorner />
      {/*
        Profile was the one destination with no top chrome at all, so the
        theme toggle, the search and the streak simply vanished on arriving
        here. Global controls that exist on four screens and not the fifth
        are worse than ones that do not exist: you learn where they are and
        then they are gone (P1, A2).
      */}
      <ChromeControls onSearch={() => {}} streak={streak} onStreak={onStreak} />

      <div className="mx-auto w-full max-w-3xl px-6">
        <Link
          href="/app"
          onClick={() => play("back")}
          className="group text-foreground-faint hover:text-foreground inline-flex min-h-11 items-center gap-1.5 text-sm transition-colors"
        >
          <span className="transition-transform group-hover:-translate-x-0.5">
            <ArrowLeftIcon size={13} />
          </span>
          Library
        </Link>

        <header className="mt-6 text-center">
          <StampCluster className="mb-3" />
          <h1 className="font-serif text-3xl tracking-tight">Your profile</h1>
          <p className="text-foreground-weak mx-auto mt-2 max-w-md text-sm leading-relaxed">
            Everything lives in this browser. Export it to move devices or keep a backup — the file
            is plain JSON.
          </p>
        </header>

        {/* ---------------- dashboard ---------------- */}
        <section className="mt-10">
          <Dashboard db={snapshot} streak={streak} />
        </section>

        {/* ---------------- data ---------------- */}
        <section className="mt-12">
          <h2 className="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">
            Your data
          </h2>

          <div className="border-border bg-surface rounded-2xl border p-5">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={exportJson}
                data-tactile="commit"
                className="bg-foreground text-background inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
              >
                <DownloadIcon size={15} /> Export JSON
              </button>

              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="border-border hover:border-border-strong inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]"
              >
                <UploadIcon size={15} /> Import JSON
              </button>

              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void onFile(file);
                  e.target.value = "";
                }}
              />
            </div>

            {status.kind !== "idle" && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-3 flex items-center gap-1.5 text-xs ${
                  status.kind === "ok" ? "text-token-sunset-orange" : "text-token-danger"
                }`}
              >
                {status.kind === "ok" && <CheckIcon size={13} />}
                {status.text}
              </motion.p>
            )}

            <p className="text-foreground-faint mt-4 text-xs leading-relaxed">
              Importing replaces your current library. The format is the same one Export produces —
              <code className="font-mono"> folders</code>, <code className="font-mono">decks</code>,{" "}
              <code className="font-mono">cards</code> and{" "}
              <code className="font-mono">activity</code>.
            </p>
          </div>
        </section>

        {/* ---------------- preferences ---------------- */}
        <section className="mt-8">
          <h2 className="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">
            Preferences
          </h2>
          <div className="border-border bg-surface flex items-center justify-between gap-4 rounded-2xl border p-5">
            <div>
              <p className="text-sm font-medium">Appearance</p>
              <p className="text-foreground-faint mt-0.5 text-xs">Currently {theme}.</p>
            </div>
            <button
              type="button"
              onClick={toggle}
              className="border-border hover:border-border-strong inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors"
            >
              Switch to {theme === "dark" ? "light" : "dark"}
            </button>
          </div>
        </section>

        {/* ---------------- danger ---------------- */}
        <section className="mt-8">
          <h2 className="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">
            Danger zone
          </h2>
          <div className="border-border bg-surface flex items-center justify-between gap-4 rounded-2xl border p-5">
            <div className="min-w-0">
              <p className="text-sm font-medium">Erase everything</p>
              <p className="text-foreground-faint mt-0.5 text-xs">
                Deletes every folder, deck, card and review. Export first — this cannot be undone.
              </p>
            </div>
            <HoldToDelete
              onDelete={() => {
                db.resetAll();
                setStatus({ kind: "ok", text: "Library erased." });
              }}
              label="Erase library"
              hint="hold to erase"
              size={36}
            />
          </div>
        </section>
      </div>

      <BottomBar destinations={destinations} />
      {calendar}
    </main>
  );
}
