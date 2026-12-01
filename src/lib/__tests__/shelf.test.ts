import test from "node:test";
import assert from "node:assert/strict";
import { makeShelf } from "../shelf.ts";

/** A stand-in for the browser's local storage, kept in this test's memory. */
function fakeBrowser(start: Record<string, string> = {}) {
  const items = new Map(Object.entries(start));
  const localStorage = {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
  };
  (globalThis as { window?: unknown }).window = { localStorage };
  return items;
}

type Count = { n: number; label: string; bump: () => void };

test("set merges a change in and tells every listener", () => {
  delete (globalThis as { window?: unknown }).window;
  const shelf = makeShelf<Count>((set) => ({
    n: 0,
    label: "a",
    bump: () => set((s) => ({ n: s.n + 1 })),
  }));
  let heard = 0;
  const stop = shelf.subscribe(() => heard++);
  shelf.get().bump();
  shelf.set({ label: "b" });
  assert.equal(shelf.get().n, 1);
  assert.equal(shelf.get().label, "b");
  assert.equal(heard, 2);
  stop();
  shelf.set({ n: 5 });
  assert.equal(heard, 2);
});

test("what is kept is written in the saved format after every change", () => {
  const items = fakeBrowser();
  const shelf = makeShelf<Count>(() => ({ n: 0, label: "a", bump: () => {} }), {
    name: "t",
    version: 0,
    keep: (s) => ({ n: s.n }),
  });
  shelf.set({ n: 3, label: "not kept" });
  assert.deepEqual(JSON.parse(items.get("t") ?? ""), { state: { n: 3 }, version: 0 });
});

test("a saved copy is read back when the shelf is made", () => {
  fakeBrowser({ t: JSON.stringify({ state: { n: 7 }, version: 0 }) });
  const shelf = makeShelf<Count>(() => ({ n: 0, label: "a", bump: () => {} }), {
    name: "t",
    version: 0,
    keep: (s) => ({ n: s.n }),
  });
  assert.equal(shelf.get().n, 7);
  assert.equal(shelf.get().label, "a");
});

test("a saved copy from another version, or one that cannot be read, is left out", () => {
  const keep = (s: Count) => ({ n: s.n });
  const build = () => ({ n: 0, label: "a", bump: () => {} });
  fakeBrowser({ t: JSON.stringify({ state: { n: 7 }, version: 1 }) });
  assert.equal(makeShelf<Count>(build, { name: "t", version: 0, keep }).get().n, 0);
  fakeBrowser({ t: "{not json" });
  assert.equal(makeShelf<Count>(build, { name: "t", version: 0, keep }).get().n, 0);
  delete (globalThis as { window?: unknown }).window;
});
