"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { PALETTE, resolveSwatch } from "@/lib/palette";
import { bookCount, isDue, todayIso } from "@/lib/schedule";
import type { Db } from "@/lib/store";

const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="border-border bg-surface rounded-2xl border p-4">
      <p className="text-foreground-faint text-[10px] tracking-[0.18em] uppercase">{label}</p>
      <p className="mt-1.5 font-serif text-2xl tabular-nums">{value}</p>
      {hint && <p className="text-foreground-faint mt-0.5 text-xs">{hint}</p>}
    </div>
  );
}

/** Reviews per day for the last N days. */
function ActivityBars({
  activity,
  days = 30,
}: {
  activity: Record<string, number>;
  days?: number;
}) {
  const reduce = useReducedMotion() ?? false;
  // Pinned once per mount — reading the clock during render is impure.
  const [now] = useState(() => Date.now());

  const series = useMemo(
    () =>
      Array.from({ length: days }, (_, i) => {
        const key = iso(now - (days - 1 - i) * DAY);
        return { key, value: activity[key] ?? 0 };
      }),
    [activity, days, now],
  );

  const max = Math.max(1, ...series.map((s) => s.value));

  return (
    <div>
      <div
        className="flex h-28 items-end gap-[3px]"
        role="img"
        aria-label={`Reviews per day for the last ${days} days`}
      >
        {series.map((s, i) => {
          const pct = s.value === 0 ? 0 : Math.max(6, (s.value / max) * 100);
          return (
            <motion.span
              key={s.key}
              className="min-w-0 flex-1 rounded-t-[3px]"
              style={{
                background:
                  s.value === 0
                    ? "var(--border)"
                    : "linear-gradient(180deg, var(--sunset-amber), var(--sunset-orange))",
              }}
              initial={reduce ? false : { height: 0 }}
              animate={{ height: s.value === 0 ? 3 : `${pct}%` }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", visualDuration: 0.5, bounce: 0.2, delay: i * 0.012 }
              }
              title={`${s.key}: ${s.value}`}
            />
          );
        })}
      </div>
      <div className="text-foreground-faint mt-2 flex justify-between text-[10px]">
        <span>{days} days ago</span>
        <span>today</span>
      </div>
    </div>
  );
}

/** How many cards fall due on each of the next N days. */
function ForecastBars({ db, days = 14 }: { db: Db; days?: number }) {
  const reduce = useReducedMotion() ?? false;
  const [now] = useState(() => Date.now());

  const series = useMemo(() => {
    const buckets = Array.from({ length: days }, () => 0);
    let overdue = 0;
    for (const c of db.cards) {
      if (c.due <= now) {
        overdue += 1;
        continue;
      }
      const offset = Math.floor((c.due - now) / DAY);
      if (offset < days) buckets[offset] = (buckets[offset] ?? 0) + 1;
    }
    return { buckets, overdue };
  }, [db.cards, days, now]);

  const max = Math.max(1, series.overdue, ...series.buckets);

  return (
    <div>
      <div
        className="flex h-24 items-end gap-1"
        role="img"
        aria-label={`Cards due over the next ${days} days`}
      >
        <motion.span
          className="min-w-0 flex-1 rounded-t-[3px]"
          style={{ backgroundColor: "var(--sunset-pink)" }}
          initial={reduce ? false : { height: 0 }}
          animate={{
            height: series.overdue === 0 ? 3 : `${Math.max(6, (series.overdue / max) * 100)}%`,
          }}
          transition={
            reduce ? { duration: 0 } : { type: "spring", visualDuration: 0.5, bounce: 0.2 }
          }
          title={`Due now: ${series.overdue}`}
        />
        {series.buckets.map((v, i) => (
          <motion.span
            key={i}
            className="min-w-0 flex-1 rounded-t-[3px]"
            style={{ backgroundColor: v === 0 ? "var(--border)" : "var(--sunset-amber)" }}
            initial={reduce ? false : { height: 0 }}
            animate={{ height: v === 0 ? 3 : `${Math.max(6, (v / max) * 100)}%` }}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", visualDuration: 0.5, bounce: 0.2, delay: 0.03 + i * 0.02 }
            }
            title={`+${i + 1}d: ${v}`}
          />
        ))}
      </div>
      <div className="text-foreground-faint mt-2 flex justify-between text-[10px]">
        <span>due now</span>
        <span>in {days} days</span>
      </div>
    </div>
  );
}

/** Share of cards by maturity, as a single stacked bar. */
function MaturityBar({ db }: { db: Db }) {
  const reduce = useReducedMotion() ?? false;

  const buckets = useMemo(() => {
    let fresh = 0;
    let young = 0;
    let mature = 0;
    for (const c of db.cards) {
      if (c.reps === 0) fresh += 1;
      else if (c.stability < 21) young += 1;
      else mature += 1;
    }
    return [
      { label: "New", value: fresh, color: "var(--border-strong)" },
      { label: "Learning", value: young, color: "var(--sunset-amber)" },
      { label: "Mature", value: mature, color: "var(--sunset-orange)" },
    ];
  }, [db.cards]);

  const total = Math.max(
    1,
    buckets.reduce((s, b) => s + b.value, 0),
  );

  return (
    <div>
      <div
        className="bg-border flex h-3 w-full overflow-hidden rounded-full"
        role="img"
        aria-label="Card maturity mix"
      >
        {buckets.map((b, i) => (
          <motion.span
            key={b.label}
            style={{ backgroundColor: b.color }}
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${(b.value / total) * 100}%` }}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", visualDuration: 0.55, bounce: 0.15, delay: i * 0.06 }
            }
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {buckets.map((b) => (
          <span key={b.label} className="text-foreground-weak flex items-center gap-1.5 text-xs">
            <span className="size-2 rounded-full" style={{ backgroundColor: b.color }} />
            {b.label}
            <span className="text-foreground-faint tabular-nums">{b.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Cards per folder, as a ranked list of bars in each folder's own colour. */
function FolderBreakdown({ db }: { db: Db }) {
  const reduce = useReducedMotion() ?? false;

  const rows = useMemo(() => {
    const out = db.folders
      .filter((f) => f.parentId === null)
      .map((f) => {
        const childIds = new Set([
          f.id,
          ...db.folders.filter((x) => x.parentId === f.id).map((x) => x.id),
        ]);
        const deckIds = new Set(
          db.decks.filter((d) => d.folderId && childIds.has(d.folderId)).map((d) => d.id),
        );
        const cards = db.cards.filter((c) => deckIds.has(c.deckId));
        return {
          id: f.id,
          name: f.name,
          count: cards.length,
          due: cards.filter((c) => isDue(c)).length,
          color: resolveSwatch(f.id, f.color).bg,
        };
      })
      .sort((a, b) => b.count - a.count);
    return out;
  }, [db.folders, db.decks, db.cards]);

  const max = Math.max(1, ...rows.map((r) => r.count));

  if (rows.length === 0) {
    return <p className="text-foreground-faint text-sm">No folders yet.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r, i) => (
        <li key={r.id}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate">{r.name}</span>
            <span className="text-foreground-faint shrink-0 tabular-nums">
              {r.count} card{r.count === 1 ? "" : "s"}
              {r.due > 0 && <span style={{ color: "var(--sunset-orange)" }}> · {r.due} due</span>}
            </span>
          </div>
          <div className="bg-border h-2 w-full overflow-hidden rounded-full">
            <motion.span
              className="block h-full rounded-full"
              style={{ backgroundColor: r.color }}
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${(r.count / max) * 100}%` }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", visualDuration: 0.5, bounce: 0.18, delay: i * 0.05 }
              }
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

export function Dashboard({ db, streak }: { db: Db; streak: number }) {
  const today = todayIso();
  const totalReviews = useMemo(
    () => Object.values(db.activity).reduce((s, n) => s + n, 0),
    [db.activity],
  );
  const activeDays = useMemo(
    () => Object.values(db.activity).filter((n) => n > 0).length,
    [db.activity],
  );
  const dueNow = useMemo(() => db.cards.filter((c) => isDue(c)).length, [db.cards]);
  const best = useMemo(() => Math.max(0, ...Object.values(db.activity)), [db.activity]);

  return (
    <div className="flex flex-col gap-8">
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Streak" value={streak} hint={streak === 1 ? "day" : "days"} />
        <StatTile label="Due now" value={dueNow} hint={`${db.cards.length} total`} />
        <StatTile label="Reviews" value={totalReviews} hint={`${activeDays} active days`} />
        <StatTile
          label="Best day"
          value={best}
          hint={db.activity[today] ? `${db.activity[today]} today` : "—"}
        />
      </section>

      <section>
        <h2 className="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">
          Reviews, last 30 days
        </h2>
        <div className="border-border bg-surface rounded-2xl border p-4">
          <ActivityBars activity={db.activity} />
        </div>
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">
            Upcoming workload
          </h2>
          <div className="border-border bg-surface rounded-2xl border p-4">
            <ForecastBars db={db} />
          </div>
        </section>

        <section>
          <h2 className="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">
            Card maturity
          </h2>
          <div className="border-border bg-surface rounded-2xl border p-4">
            <MaturityBar db={db} />
          </div>
        </section>
      </div>

      <section>
        <h2 className="text-foreground-faint mb-3 text-[11px] tracking-[0.18em] uppercase">
          By folder
        </h2>
        <div className="border-border bg-surface rounded-2xl border p-4">
          <FolderBreakdown db={db} />
        </div>
      </section>
    </div>
  );
}

export { bookCount, PALETTE };
