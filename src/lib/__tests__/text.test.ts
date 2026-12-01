import test from "node:test";
import assert from "node:assert/strict";
import { countPhrases, hasPhrase, norm } from "../text.ts";

test("normalising lowercases, turns _ and / into spaces, and squeezes whitespace", () => {
  assert.equal(norm("  Ollama / LM_Studio  "), "ollama lm studio");
});

test("a phrase matches only as whole words", () => {
  assert.equal(hasPhrase("where does deepseek send my data", "see"), false);
  assert.equal(hasPhrase("can it see this", "see"), true);
  assert.equal(hasPhrase("use claude.ai today", "claude.ai"), true);
  assert.equal(hasPhrase("tools please", "tool"), false);
  assert.equal(hasPhrase("multi agent swarm", "multi agent"), true);
});

test("a stem ending in * matches from the start of a word", () => {
  assert.equal(hasPhrase("orchestration layer", "orchestrat*"), true);
  assert.equal(hasPhrase("reorchestrate", "orchestrat*"), false);
});

test("countPhrases counts each alias once", () => {
  assert.equal(countPhrases("swarm swarm crew", ["swarm", "crew", "autogen"]), 2);
  assert.equal(countPhrases("anything", []), 0);
});
