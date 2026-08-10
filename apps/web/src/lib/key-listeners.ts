/**
 * A per-key subscriber registry: `notify(key)` calls every listener currently
 * subscribed to that key. Shared by every localStorage-backed cache in this
 * app so the Set-bookkeeping exists in one place rather than once per cache.
 */
export function createKeyListeners() {
  const listeners = new Map<string, Set<() => void>>();

  const notify = (key: string) => {
    for (const fn of listeners.get(key) ?? []) fn();
  };

  const subscribe = (key: string, onChange: () => void): (() => void) => {
    let set = listeners.get(key);
    if (!set) {
      set = new Set();
      listeners.set(key, set);
    }
    set.add(onChange);
    return () => {
      set.delete(onChange);
    };
  };

  return { notify, subscribe };
}
