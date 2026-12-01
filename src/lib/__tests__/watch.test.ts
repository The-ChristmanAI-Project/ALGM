import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  byteLength,
  checkPaste,
  holdPaste,
  openWatchItem,
  resolveWatchItem,
  sha256Hex,
} from "../watch.ts";

const CARD =
  "Model card for a chat product. Capabilities: tools, vision and long context. Retention follows the plan you are on. Training is opt-out in settings.";

test("the fingerprint is a real SHA-256 of the UTF-8 text", async () => {
  for (const text of ["", "abc", CARD, "naïve café ✓"]) {
    const expected = createHash("sha256").update(text, "utf8").digest("hex");
    assert.equal(await sha256Hex(text), expected);
  }
});

test("pasting holds the text unread, with its true size and fingerprint", async () => {
  const item = await holdPaste(CARD, 1000);
  assert.ok(item);
  assert.equal(item.status, "held");
  assert.equal(item.check, undefined, "nothing reads a paste when it lands");
  assert.equal(item.bytes, Buffer.byteLength(CARD, "utf8"));
  assert.equal(item.sha256, createHash("sha256").update(CARD, "utf8").digest("hex"));
  assert.equal(item.pastedAt, 1000);
});

test("an empty paste is not held", async () => {
  assert.equal(await holdPaste("   \n "), undefined);
});

test("byte length counts UTF-8 bytes, not characters", () => {
  assert.equal(byteLength("é"), 2);
  assert.equal(byteLength("abc"), 3);
});

test("opening is the step that reads it, and only a held paste is opened", async () => {
  const item = await holdPaste(CARD);
  assert.ok(item);
  const [opened] = openWatchItem([item], item.id);
  assert.equal(opened?.status, "opened");
  assert.equal(opened?.check?.finding, "no-contradiction");
  const [again] = openWatchItem([{ ...item, status: "quarantined" }], item.id);
  assert.equal(again?.status, "quarantined");
  assert.equal(again?.check, undefined);
});

test("clearing or quarantining does not read the paste", async () => {
  const item = await holdPaste(CARD);
  assert.ok(item);
  const [q] = resolveWatchItem([item], item.id, "quarantined");
  assert.equal(q?.status, "quarantined");
  assert.equal(q?.check, undefined);
});

test("a paste claiming a consumer website can swarm is a contradiction", () => {
  const c = checkPaste(
    '{"env":"claude.ai","capabilities":{"swarm":true}} and a long enough tail to not look cut off at all, really.',
  );
  assert.equal(c.finding, "contradiction");
  assert.match(c.detail, /claude\.ai/);
});

test("short or unfinished text is called cut off", () => {
  assert.equal(checkPaste("too short").finding, "cut-off");
  assert.equal(checkPaste(`${CARD} And then the next section says...`).finding, "cut-off");
  assert.equal(checkPaste(`${CARD} Pricing: TBD`).finding, "cut-off");
});

test("ordinary text is kept as a note, and never changes the atlas", () => {
  const c = checkPaste(CARD);
  assert.equal(c.finding, "no-contradiction");
  assert.match(c.recommendation, /never changed/);
});
