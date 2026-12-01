import test from "node:test";
import assert from "node:assert/strict";
import {
  advise,
  adviseStructured,
  alternatives,
  detectCapability,
  detectKind,
  detectModels,
} from "../advisor.ts";
import { CAPABILITIES, CAPABILITY_IDS, MODELS, atlasDoors, capOf, getModel } from "../catalog.ts";
import type { Verdict } from "../types.ts";

/** Everything about a verdict except its id and time, which differ on every call. */
function stable(v: Verdict) {
  const { id: _id, at: _at, ...rest } = v;
  return rest;
}

test("an empty question asks for one instead of answering", () => {
  for (const q of ["", "   ", "\n\t "]) {
    const v = advise(q);
    assert.equal(v.kind, "unknown");
    assert.equal(v.modelId, undefined);
    assert.equal(v.alternatives.length, 0);
  }
});

test("words the atlas does not know are not placed, and no door is chosen", () => {
  const v = advise("zzzz qqqq vvvv");
  assert.equal(v.kind, "unknown");
  assert.equal(v.modelId, undefined);
  assert.equal(v.envId, undefined);
});

test("capability detection finds the move being asked about", () => {
  const cases: [string, string][] = [
    ["I want to swarm with Claude", "swarm"],
    ["can it do computer use", "computer_use"],
    ["fine-tune GPT", "fine_tune"],
    ["orchestration across five agents", "swarm"],
    ["can it see my screenshot", "vision"],
  ];
  for (const [q, expected] of cases) assert.equal(detectCapability(q), expected, q);
  assert.equal(detectCapability("zzzz qqqq"), undefined);
});

test("matching is on whole words: DeepSeek is not the word 'see'", () => {
  assert.equal(detectCapability("where does DeepSeek send my data"), undefined);
  const v = advise("where does DeepSeek send my data");
  assert.equal(v.kind, "privacy");
  assert.equal(v.modelId, "deepseek-v3");
  assert.equal(v.capability, undefined);
});

test("model detection finds the named model first", () => {
  assert.equal(detectModels("swarm with Claude")[0]?.id, "claude-opus-4");
  assert.equal(detectModels("swarm with Sonnet")[0]?.id, "claude-sonnet-4");
  assert.equal(detectModels("swarm with GPT")[0]?.id, "gpt-5");
  assert.deepEqual(detectModels("zzzz qqqq"), []);
});

test("door kind detection reads the door the question names", () => {
  assert.equal(detectKind("on the API"), "api");
  assert.equal(detectKind("through Bedrock"), "enterprise");
  assert.equal(detectKind("in ChatGPT"), "web");
  assert.equal(detectKind("on my local box"), "local");
  assert.equal(detectKind("hello"), undefined);
});

test("a typed question lands on the door it names", () => {
  const v = advise("fine-tune GPT on the API");
  assert.equal(v.modelId, "gpt-5");
  assert.equal(v.envId, "openai-api");
  assert.equal(v.kind, "allowed");
});

test("every verdict is complete: headline, body, teaching point and honesty note", () => {
  const qs = [
    "",
    "swarm with Claude",
    "computer use on GPT in ChatGPT",
    "keep this on-device",
    "where does my data go",
    "zzzz",
    "Claude",
  ];
  for (const q of qs) {
    const v = advise(q);
    for (const field of ["headline", "body", "teach", "honestyNote"] as const) {
      assert.ok(v[field].trim().length > 0, `"${q}" has no ${field}`);
    }
  }
});

test("the same question always gets the same answer", () => {
  for (const q of [
    "swarm with Claude",
    "keep this on-device",
    "computer use on GPT",
    "where does my data go",
  ]) {
    assert.deepEqual(stable(advise(q)), stable(advise(q)), q);
  }
});

test("each verdict carries its own id and time", () => {
  const a = advise("swarm with Claude");
  const b = advise("swarm with Claude");
  assert.notEqual(a.id, b.id);
  assert.ok(a.at > 0 && b.at > 0);
});

test("a privacy question that names no model names no door", () => {
  for (const q of [
    "where does my data go",
    "is this used for training",
    "what is the retention",
    "is this private",
  ]) {
    const v = advise(q);
    assert.equal(v.kind, "privacy", q);
    assert.equal(v.modelId, undefined, `"${q}" picked ${v.modelId} without being asked about it`);
    assert.equal(v.envId, undefined, q);
  }
});

test("naming a model with no capability answers about its path", () => {
  const v = advise("Claude");
  assert.equal(v.kind, "privacy");
  assert.equal(v.modelId, "claude-opus-4");
  assert.ok(v.envId);
});

test("a capability with no model named lists the doors that can do it", () => {
  const v = advise("keep this on-device");
  assert.equal(v.kind, "doors");
  assert.equal(v.modelId, undefined);
  assert.ok(v.alternatives.length > 0);
  for (const a of v.alternatives) assert.notEqual(capOf(a.modelId, a.envId, "on_device"), "no");
});

test("every picked door gets the verdict the atlas grants there", () => {
  for (const { model, env } of atlasDoors()) {
    for (const cap of CAPABILITY_IDS) {
      const v = adviseStructured(model.id, env.id, cap);
      const level = capOf(model.id, env.id, cap);
      const expected = level === "yes" ? "allowed" : level === "limited" ? "limited" : "blocked";
      assert.equal(v.kind, expected, `${model.id}/${env.id}/${cap}`);
      assert.equal(v.modelId, model.id, `${model.id}/${env.id}/${cap} answered about ${v.modelId}`);
      assert.equal(v.envId, env.id, `${model.id}/${env.id}/${cap} answered about ${v.envId}`);
      assert.equal(v.capability, cap);
    }
  }
});

test("alternatives only point at doors that can do it, full support first", () => {
  for (const cap of CAPABILITY_IDS) {
    const alts = alternatives(cap);
    let sawPartial = false;
    for (const a of alts) {
      assert.equal(
        capOf(a.modelId, a.envId, cap),
        a.level,
        `${cap}: ${a.modelId}/${a.envId} disagrees with the atlas`,
      );
      assert.ok(getModel(a.modelId));
      assert.ok(a.why.trim().length > 0);
      if (a.level === "limited") sawPartial = true;
      else assert.ok(!sawPartial, `${cap}: a full door is listed after a partial one`);
    }
  }
});

test("alternatives never repeat a model, never exceed four, never point back at the door ruled on", () => {
  for (const { model, env } of atlasDoors()) {
    for (const cap of CAPABILITY_IDS) {
      const v = adviseStructured(model.id, env.id, cap);
      assert.ok(v.alternatives.length <= 4);
      const ids = v.alternatives.map((a) => a.modelId);
      assert.equal(new Set(ids).size, ids.length, `${cap}: a model is offered twice`);
      assert.ok(
        !v.alternatives.some((a) => a.modelId === model.id && a.envId === env.id),
        `${model.id}/${env.id}/${cap}`,
      );
    }
  }
});

test("a blocked verdict reads as a refusal, never as permission", () => {
  for (const { model, env } of atlasDoors()) {
    for (const cap of CAPABILITY_IDS) {
      const v = adviseStructured(model.id, env.id, cap);
      if (v.kind === "blocked")
        assert.match(v.headline, /does not allow/, `${model.id}/${env.id}/${cap}`);
    }
  }
});

test("a step only talks about the capability it was asked about", () => {
  for (const { model, env } of atlasDoors()) {
    for (const cap of CAPABILITY_IDS) {
      if (cap === "swarm") continue;
      const v = adviseStructured(model.id, env.id, cap);
      for (const line of [...v.steps, v.body]) {
        assert.ok(
          !/\bswarm/i.test(line) || /\bswarm/i.test(env.notes),
          `${model.id}/${env.id}/${cap}: "${line}"`,
        );
      }
    }
  }
});

test("ALGM never claims to encrypt, tunnel or anonymise", () => {
  const overclaim =
    /\b(?<!not )(?<!never )(?:ALGM|we|it)\s+(?:will\s+)?(?:encrypts?|tunnels?|anonymi[sz]es?)\b/i;
  for (const q of [
    "where does my data go",
    "keep this on-device",
    "swarm with Claude",
    "is this private",
    "computer use on GPT",
  ]) {
    const v = advise(q);
    for (const line of [v.headline, v.body, v.teach, v.honestyNote, ...v.steps]) {
      assert.ok(!overclaim.test(line), `"${q}" produced an overclaim: ${line}`);
    }
  }
});

test("an unknown door is refused, not rerouted", () => {
  const v = adviseStructured("no-such-model", "no-such-door", "swarm");
  assert.equal(v.kind, "unknown");
  assert.equal(v.modelId, undefined);
  assert.equal(v.alternatives.length, 0);
});

test("every capability can be reached by its own first alias", () => {
  for (const cap of CAPABILITY_IDS) {
    const alias = CAPABILITIES[cap].aliases[0] ?? "";
    assert.equal(
      detectCapability(alias.replace(/\*$/, "")),
      cap,
      `"${alias}" does not reach ${cap}`,
    );
  }
});

test("the advisor knows every model in the atlas by at least one alias", () => {
  for (const m of MODELS) {
    assert.ok(
      m.aliases.some((a) => detectModels(a)[0]?.id === m.id),
      `no alias reaches ${m.id} first`,
    );
  }
});
