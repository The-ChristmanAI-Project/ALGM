import test from "node:test";
import assert from "node:assert/strict";
import { getModel } from "../catalog.ts";
import { LESSONS, getLesson } from "../lessons.ts";
import { RULES } from "../rules.ts";

test("lesson slugs are unique and every lesson can be found by its slug", () => {
  const slugs = LESSONS.map((l) => l.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const l of LESSONS) assert.equal(getLesson(l.slug), l);
  assert.equal(getLesson("no-such-lesson"), undefined);
});

test("every lesson is complete", () => {
  for (const l of LESSONS) {
    assert.ok(l.title && l.kicker && l.takeaway, l.slug);
    assert.ok(l.minutes > 0, l.slug);
    assert.ok(l.body.length > 0 && l.body.every((p) => p.trim().length > 0), l.slug);
    assert.equal(new Set(l.body).size, l.body.length, `${l.slug} repeats a paragraph`);
  }
});

test("a lesson only names atlas models that exist; anything else is plain words", () => {
  for (const l of LESSONS) {
    for (const a of l.applies) {
      assert.ok(
        getModel(a) || a.includes(" "),
        `${l.slug} applies to "${a}", which is not in the atlas`,
      );
    }
  }
});

test("there are three rules, numbered in order", () => {
  assert.deepEqual(
    RULES.map((r) => r.numeral),
    ["01", "02", "03"],
  );
});
