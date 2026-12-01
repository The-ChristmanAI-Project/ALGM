import test from "node:test";
import assert from "node:assert/strict";
import { hrefFor, isCurrent, match } from "../navigation.ts";

test("a page with no parts matches only its own address, trailing slash or not", () => {
  assert.deepEqual(match("/advisor", "/advisor"), {});
  assert.deepEqual(match("/advisor", "/advisor/"), {});
  assert.equal(match("/advisor", "/advisor/x"), null);
  assert.equal(match("/learn", "/learn/the-rules"), null);
  assert.deepEqual(match("/", "/"), {});
  assert.equal(match("/", "/rules"), null);
});

test("a lesson address gives back its name, decoded", () => {
  assert.deepEqual(match("/learn/$slug", "/learn/the-rules"), { slug: "the-rules" });
  assert.deepEqual(match("/learn/$slug", "/learn/a%20b"), { slug: "a b" });
  assert.equal(match("/learn/$slug", "/learn"), null);
  assert.equal(match("/learn/$slug", "/learn/"), null);
  assert.equal(match("/learn/$slug", "/learn/a/b"), null);
  assert.equal(match("/learn/$slug", "/learn/%E0%A4%A"), null);
});

test("addresses are built with the name filled in and the question written out", () => {
  assert.equal(hrefFor({ to: "/learn/$slug", params: { slug: "the-rules" } }), "/learn/the-rules");
  assert.equal(
    hrefFor({ to: "/advisor", search: { q: "swarm with Claude" } }),
    "/advisor?q=swarm+with+Claude",
  );
  assert.equal(hrefFor({ to: "/advisor", search: {} }), "/advisor");
  assert.equal(hrefFor({ to: "/" }), "/");
});

test("a link is current on its page and on the pages under it; home only on home", () => {
  assert.equal(isCurrent("/", "/"), true);
  assert.equal(isCurrent("/honesty", "/"), false);
  assert.equal(isCurrent("/learn/the-rules", "/learn"), true);
  assert.equal(isCurrent("/learn/the-rules", "/learn/the-path"), false);
  assert.equal(isCurrent("/learning", "/learn"), false);
  assert.equal(isCurrent("/advisor", "/advisor?q=x"), true);
});
