import { useSyncExternalStore } from "react";

/**
 * ALGM's memory shelf: one object of state that every page reads from, and
 * that tells the pages showing it to redraw when it changes.
 *
 * With `save`, the parts named by `keep` are written to this browser's local
 * storage after every change, as `{ "state": …, "version": … }` under `name`,
 * and read back when the shelf is made. A saved copy with a different version,
 * or one that cannot be read, is left out and the shelf starts fresh.
 */

export type Change<T> = Partial<T> | ((state: T) => Partial<T>);

export type Shelf<T> = {
  get: () => T;
  set: (change: Change<T>) => void;
  subscribe: (listener: () => void) => () => void;
};

type Save<T> = {
  name: string;
  version: number;
  keep: (state: T) => Partial<T>;
};

function readSaved<T>(save: Save<T>): Partial<T> | undefined {
  try {
    const raw = window.localStorage.getItem(save.name);
    if (!raw) return undefined;
    const saved = JSON.parse(raw) as { state?: Partial<T>; version?: number };
    if (saved.version !== save.version || typeof saved.state !== "object" || !saved.state)
      return undefined;
    return saved.state;
  } catch {
    return undefined;
  }
}

function writeSaved<T>(save: Save<T>, state: T): void {
  try {
    window.localStorage.setItem(
      save.name,
      JSON.stringify({ state: save.keep(state), version: save.version }),
    );
  } catch {
    // Storage full or switched off: ALGM keeps working, it just does not remember.
  }
}

export function makeShelf<T extends object>(
  build: (set: Shelf<T>["set"], get: Shelf<T>["get"]) => T,
  save?: Save<T>,
): Shelf<T> {
  const listeners = new Set<() => void>();
  let state: T;

  const get = () => state;
  const set = (change: Change<T>) => {
    const part = typeof change === "function" ? change(state) : change;
    state = { ...state, ...part };
    if (save) writeSaved(save, state);
    for (const listener of listeners) listener();
  };

  state = build(set, get);
  const saved = save && typeof window !== "undefined" ? readSaved(save) : undefined;
  if (saved) state = { ...state, ...saved };

  return {
    get,
    set,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Reads one thing off the shelf, and redraws the component when that thing changes. */
export function useShelf<T, U>(shelf: Shelf<T>, pick: (state: T) => U): U {
  return useSyncExternalStore(
    shelf.subscribe,
    () => pick(shelf.get()),
    () => pick(shelf.get()),
  );
}
