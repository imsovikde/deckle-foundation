"use client";

/**
 * Local-first data layer. The real library persists to localStorage; the demo
 * library is an identical store that lives only in memory, so nothing a visitor
 * does on /demo is ever saved.
 */

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { buildDemoDb } from "./demo-data";

export type Folder = {
  id: string;
  name: string;
  icon: string;
  color: string | null;
  texture: string | null;
  parentId: string | null;
  createdAt: number;
};

export type Card = {
  id: string;
  deckId: string;
  front: string;
  back: string;
  /** FSRS state */
  due: number;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  lastReview: number | null;
  state: 0 | 1 | 2 | 3; // new / learning / review / relearning
};

export type Deck = {
  id: string;
  title: string;
  icon: string;
  color: string | null;
  texture: string | null;
  folderId: string | null;
  createdAt: number;
};

export type Db = {
  folders: Folder[];
  decks: Deck[];
  cards: Card[];
  /** ISO yyyy-mm-dd -> number of cards reviewed that day */
  activity: Record<string, number>;
  version: 1;
};

export const EMPTY_DB: Db = { folders: [], decks: [], cards: [], activity: {}, version: 1 };

export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* ------------------------------------------------------------------ */
/* Store factory                                                       */
/* ------------------------------------------------------------------ */

type StoreOptions = {
  /** localStorage key, or `null` for a memory-only store. */
  key: string | null;
  /** Initial contents when nothing is stored yet. */
  seed: () => Db;
};

function createStore({ key, seed }: StoreOptions) {
  let db: Db = EMPTY_DB;
  let hydrated = false;
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const fn of listeners) fn();
  };

  const persist = () => {
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(db));
    } catch {
      /* quota or private mode — keep working in memory */
    }
  };

  const hydrate = () => {
    if (hydrated || typeof window === "undefined") return;
    hydrated = true;
    if (!key) {
      db = seed();
      emit();
      return;
    }
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Db>;
        db = {
          folders: parsed.folders ?? [],
          decks: parsed.decks ?? [],
          cards: parsed.cards ?? [],
          activity: parsed.activity ?? {},
          version: 1,
        };
      } else {
        db = seed();
      }
    } catch {
      db = seed();
    }
    emit();
  };

  const subscribe = (fn: () => void) => {
    hydrate();
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  };

  function mutate(fn: (draft: Db) => Db | void) {
    const next = fn(db);
    if (next) db = next;
    // Mutations edit the collections in place, so clone every one of them here.
    // Without fresh references, `useMemo` consumers that depend on `db.folders`
    // (etc.) would never see the change.
    db = {
      ...db,
      folders: [...db.folders],
      decks: [...db.decks],
      cards: [...db.cards],
      activity: { ...db.activity },
    };
    persist();
    emit();
  }

  if (key && typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key !== key) return;
      hydrated = false;
      hydrate();
    });
  }

  return {
    subscribe,
    hydrate,
    getSnapshot: () => db,
    mutate,
    replace: (next: Db) => mutate(() => next),
  };
}

const realStore = createStore({ key: "recall-db", seed: () => EMPTY_DB });
const demoStore = createStore({ key: null, seed: () => buildDemoDb() });

const getServerSnapshot = () => EMPTY_DB;

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */

export type LibraryApi = ReturnType<typeof useLibrary>;

export function useLibrary(demo = false) {
  const store = demo ? demoStore : realStore;
  const data = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot);

  useEffect(() => {
    store.hydrate();
  }, [store]);

  const { mutate, replace } = store;

  const createFolder = useCallback(
    (input: {
      name: string;
      icon?: string;
      color?: string | null;
      texture?: string | null;
      parentId?: string | null;
    }) => {
      const folder: Folder = {
        id: newId("f"),
        name: input.name.trim(),
        icon: input.icon || "folder",
        color: input.color ?? null,
        texture: input.texture ?? null,
        parentId: input.parentId ?? null,
        createdAt: Date.now(),
      };
      mutate((d) => {
        d.folders.push(folder);
      });
      return folder;
    },
    [mutate],
  );

  const updateFolder = useCallback(
    (id: string, patch: Partial<Omit<Folder, "id">>) => {
      mutate((d) => {
        const f = d.folders.find((x) => x.id === id);
        if (f) Object.assign(f, patch);
      });
    },
    [mutate],
  );

  const deleteFolder = useCallback(
    (id: string) => {
      mutate((d) => {
        const doomedFolders = new Set<string>([id]);
        for (const f of d.folders)
          if (f.parentId && doomedFolders.has(f.parentId)) doomedFolders.add(f.id);
        const doomedDecks = new Set(
          d.decks.filter((x) => x.folderId && doomedFolders.has(x.folderId)).map((x) => x.id),
        );
        d.folders = d.folders.filter((x) => !doomedFolders.has(x.id));
        d.decks = d.decks.filter((x) => !doomedDecks.has(x.id));
        d.cards = d.cards.filter((x) => !doomedDecks.has(x.deckId));
      });
    },
    [mutate],
  );

  const createDeck = useCallback(
    (input: {
      title: string;
      icon?: string;
      color?: string | null;
      texture?: string | null;
      folderId?: string | null;
    }) => {
      const deck: Deck = {
        id: newId("d"),
        title: input.title.trim(),
        icon: input.icon || "card",
        color: input.color ?? null,
        texture: input.texture ?? null,
        folderId: input.folderId ?? null,
        createdAt: Date.now(),
      };
      mutate((d) => {
        d.decks.push(deck);
      });
      return deck;
    },
    [mutate],
  );

  const updateDeck = useCallback(
    (id: string, patch: Partial<Omit<Deck, "id">>) => {
      mutate((d) => {
        const deck = d.decks.find((x) => x.id === id);
        if (deck) Object.assign(deck, patch);
      });
    },
    [mutate],
  );

  const deleteDeck = useCallback(
    (id: string) => {
      mutate((d) => {
        d.decks = d.decks.filter((x) => x.id !== id);
        d.cards = d.cards.filter((x) => x.deckId !== id);
      });
    },
    [mutate],
  );

  const createCard = useCallback(
    (deckId: string, front: string, back: string) => {
      const card: Card = {
        id: newId("c"),
        deckId,
        front: front.trim(),
        back: back.trim(),
        due: Date.now(),
        stability: 0,
        difficulty: 0,
        reps: 0,
        lapses: 0,
        lastReview: null,
        state: 0,
      };
      mutate((d) => {
        d.cards.push(card);
      });
      return card;
    },
    [mutate],
  );

  const updateCard = useCallback(
    (id: string, patch: Partial<Omit<Card, "id">>) => {
      mutate((d) => {
        const c = d.cards.find((x) => x.id === id);
        if (c) Object.assign(c, patch);
      });
    },
    [mutate],
  );

  const deleteCard = useCallback(
    (id: string) => {
      mutate((d) => {
        d.cards = d.cards.filter((x) => x.id !== id);
      });
    },
    [mutate],
  );

  const recordReview = useCallback(
    (card: Card, isoDay: string) => {
      mutate((d) => {
        const existing = d.cards.find((x) => x.id === card.id);
        if (existing) Object.assign(existing, card);
        d.activity[isoDay] = (d.activity[isoDay] ?? 0) + 1;
      });
    },
    [mutate],
  );

  const resetAll = useCallback(() => replace({ ...EMPTY_DB, activity: {} }), [replace]);

  /** Wholesale replace — used by JSON import. */
  const importDb = useCallback((next: Db) => replace(next), [replace]);

  return useMemo(
    () => ({
      ...data,
      demo,
      createFolder,
      updateFolder,
      deleteFolder,
      createDeck,
      updateDeck,
      deleteDeck,
      createCard,
      updateCard,
      deleteCard,
      recordReview,
      resetAll,
      importDb,
    }),
    [
      data,
      demo,
      createFolder,
      updateFolder,
      deleteFolder,
      createDeck,
      updateDeck,
      deleteDeck,
      createCard,
      updateCard,
      deleteCard,
      recordReview,
      resetAll,
      importDb,
    ],
  );
}

/** Back-compat alias for the persisted library. */
export const useDb = () => useLibrary(false);
