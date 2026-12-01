import test from "node:test";
import assert from "node:assert/strict";
import { cn, groupOf } from "../classes.ts";

test("empty and false parts are dropped, the rest joined in order", () => {
  assert.equal(cn("a-1", false, undefined, null, "", "  b-2  "), "a-1 b-2");
  assert.equal(cn(), "");
});

test("a later word wins a clash, and the earlier one is taken out", () => {
  // The side menu's "Clear" button: its own h-11, px-4 and text-sm give way.
  const base = "inline-flex h-11 items-center px-4 text-sm font-medium";
  assert.equal(
    cn(base, "mb-4 h-9 px-3 text-xs"),
    "inline-flex items-center font-medium mb-4 h-9 px-3 text-xs",
  );
});

test("words that set different things are all kept", () => {
  assert.equal(cn("text-xs text-muted", "text-center"), "text-xs text-muted text-center");
  assert.equal(cn("border-t border-line"), "border-t border-line");
  assert.equal(cn("ring-2 ring-accent/50"), "ring-2 ring-accent/50");
});

test("a variant only clashes with the same variant", () => {
  assert.equal(cn("bg-raised hover:bg-raised/70", "bg-accent"), "hover:bg-raised/70 bg-accent");
  assert.equal(cn("md:flex hidden", "md:hidden"), "hidden md:hidden");
  assert.equal(cn("[&_svg]:size-4", "[&_svg]:size-5"), "[&_svg]:size-5");
});

test("the menu links: the phone row's spacing replaces the rail's", () => {
  assert.equal(
    cn("flex items-center gap-3", "flex-col justify-center gap-0.5"),
    "flex items-center flex-col justify-center gap-0.5",
  );
});

test("a word that sets several things clears each of them", () => {
  assert.equal(cn("px-3 py-2", "p-4"), "p-4");
  assert.equal(cn("w-4 h-4", "size-5"), "size-5");
  assert.equal(cn("leading-relaxed", "text-lg"), "text-lg");
  assert.equal(cn("h-11 px-3 fixed", "sr-only"), "sr-only");
  assert.equal(cn("shrink-0", "flex-1"), "flex-1");
});

test("text sizes, lengths and colors are told apart", () => {
  assert.equal(groupOf("text-xs"), "font-size");
  assert.equal(groupOf("text-[0.625rem]"), "font-size");
  assert.equal(groupOf("text-accent-fg"), "text-color");
  assert.equal(groupOf("font-display"), "font-family");
  assert.equal(groupOf("font-medium"), "font-weight");
  assert.equal(groupOf("min-w-0"), "min-w");
  assert.equal(groupOf("live-pip"), undefined);
});
