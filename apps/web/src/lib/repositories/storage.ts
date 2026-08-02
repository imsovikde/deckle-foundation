/**
 * The storage seam.
 *
 * Everything above this line speaks `StorageAdapter`; everything below it is
 * replaceable. Today the only implementation is browser-local, because there is
 * no server and no authentication yet (P1 excludes both). When Supabase arrives
 * it implements this interface and NO business logic changes — which is the
 * whole reason the seam exists rather than the repositories calling
 * `localStorage` directly.
 *
 * WHAT THIS SEAM IS NOT. It is not the authorization boundary. Authorization is
 * `authorize()` and the repositories that require its row filter. An adapter is
 * dumb storage: it is handed a key and it returns bytes, and it is never asked
 * a question about who may see them.
 */

export interface StorageAdapter {
  read<T>(key: string, fallback: T): T;
  write<T>(key: string, value: T): void;
  /** Notifies on cross-tab writes as well as local ones. */
  subscribe(key: string, onChange: () => void): () => void;
}

const listeners = new Map<string, Set<() => void>>();
const cache = new Map<string, unknown>();

const notify = (key: string) => {
  for (const fn of listeners.get(key) ?? []) fn();
};

/**
 * The browser-local adapter. Reads are cached so a `useSyncExternalStore`
 * snapshot is referentially stable between writes; without that React re-renders
 * forever.
 */
export const localStorageAdapter: StorageAdapter = {
  read<T>(key: string, fallback: T): T {
    if (!cache.has(key)) {
      try {
        // No `window` during SSR and in tests. The cache alone is then the
        // whole store, which is correct: a server render holds no user data,
        // and a test gets a clean one per module load.
        const raw = typeof window === "undefined" ? null : localStorage.getItem(key);
        cache.set(key, raw === null ? fallback : (JSON.parse(raw) as T));
      } catch {
        // Unparseable or unavailable storage must not take the app down. The
        // fallback is used and the bad value is left alone rather than
        // overwritten, so nothing is destroyed on a transient failure.
        cache.set(key, fallback);
      }
    }
    return cache.get(key) as T;
  },

  write<T>(key: string, value: T): void {
    cache.set(key, value);
    try {
      if (typeof window !== "undefined") localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* private mode, or quota — stay in memory rather than lose the write */
    }
    notify(key);
  },

  subscribe(key: string, onChange: () => void): () => void {
    let set = listeners.get(key);
    if (!set) {
      set = new Set();
      listeners.set(key, set);
    }
    set.add(onChange);
    return () => {
      set.delete(onChange);
    };
  },
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (!e.key) return;
    cache.delete(e.key);
    notify(e.key);
  });
}

/**
 * A memory-only adapter, for tests and for anywhere a real store would be a
 * lie. Deliberately separate from the browser one rather than a flag on it: a
 * flag is something that can be set wrongly in production.
 */
export function createMemoryAdapter(): StorageAdapter {
  const store = new Map<string, unknown>();
  const subs = new Map<string, Set<() => void>>();
  return {
    read<T>(key: string, fallback: T): T {
      return store.has(key) ? (store.get(key) as T) : fallback;
    },
    write<T>(key: string, value: T): void {
      store.set(key, value);
      for (const fn of subs.get(key) ?? []) fn();
    },
    subscribe(key: string, onChange: () => void): () => void {
      let set = subs.get(key);
      if (!set) {
        set = new Set();
        subs.set(key, set);
      }
      set.add(onChange);
      return () => {
        set.delete(onChange);
      };
    },
  };
}
