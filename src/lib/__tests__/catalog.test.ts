import test from "node:test";
import assert from "node:assert/strict";
import {
  ATLAS_NOTE,
  CAPABILITIES,
  CAPABILITY_IDS,
  MODELS,
  atlasDoors,
  capOf,
  defaultEnvOf,
  getEnv,
  getModel,
  honestyTone,
  trainingLabel,
} from "../catalog.ts";
import type { CapLevel, TrainingPolicy } from "../types.ts";

const LEVELS: CapLevel[] = ["yes", "limited", "no"];

test("every model is complete and has a unique id", () => {
  assert.ok(MODELS.length > 0, "the atlas is empty");
  const seen = new Set<string>();
  for (const m of MODELS) {
    assert.ok(!seen.has(m.id), `${m.id} is defined twice`);
    seen.add(m.id);
    for (const field of ["name", "short", "family", "provider", "summary", "origin"] as const) {
      assert.ok(m[field].trim().length > 0, `${m.id} has no ${field}`);
    }
    assert.ok(m.aliases.length > 0, `${m.id} has no aliases, so no question can name it`);
    assert.ok(m.environments.length > 0, `${m.id} has no doors`);
  }
});

test("every model's default door exists on that model", () => {
  for (const m of MODELS) {
    assert.ok(
      defaultEnvOf(m),
      `${m.id} defaults to ${m.defaultEnv}, which is not one of its doors`,
    );
  }
});

test("door ids are unique within a model, and every door explains itself", () => {
  for (const m of MODELS) {
    const seen = new Set<string>();
    for (const e of m.environments) {
      assert.ok(!seen.has(e.id), `${m.id}/${e.id} is defined twice`);
      seen.add(e.id);
      assert.ok(e.label.trim().length > 0, `${m.id}/${e.id} has no label`);
      assert.ok(e.notes.trim().length > 0, `${m.id}/${e.id} has no notes`);
      assert.ok(e.region.trim().length > 0, `${m.id}/${e.id} has no region`);
      assert.ok(e.facility.trim().length > 0, `${m.id}/${e.id} has no facility`);
      assert.ok(
        ["web", "api", "local", "enterprise"].includes(e.kind),
        `${m.id}/${e.id} kind ${e.kind}`,
      );
    }
  }
});

test("every door states every capability, and only as yes, limited or no", () => {
  for (const { model, env } of atlasDoors()) {
    for (const cap of CAPABILITY_IDS) {
      const level = env.capabilities[cap];
      assert.ok(level !== undefined, `${model.id}/${env.id} leaves ${cap} blank`);
      assert.ok(LEVELS.includes(level), `${model.id}/${env.id}/${cap} is ${level}`);
    }
    for (const cap of Object.keys(env.capabilities)) {
      assert.ok(
        CAPABILITY_IDS.includes(cap as never),
        `${model.id}/${env.id} names an unknown capability ${cap}`,
      );
    }
  }
});

test("every honesty score is 0 to 100 and comes with its reason", () => {
  for (const { model, env } of atlasDoors()) {
    const h = env.data.honesty;
    assert.ok(Number.isInteger(h) && h >= 0 && h <= 100, `${model.id}/${env.id} honesty is ${h}`);
    assert.ok(
      env.data.honestyWhy.trim().length > 10,
      `${model.id}/${env.id} scores ${h} with no reason`,
    );
    assert.ok(
      env.data.retention.trim().length > 0,
      `${model.id}/${env.id} has no retention statement`,
    );
  }
});

test("a local runtime never claims to leave the device, and a hosted door never claims to stay", () => {
  for (const { model, env } of atlasDoors()) {
    assert.equal(
      env.data.leavesDevice,
      env.kind !== "local",
      `${model.id}/${env.id} is ${env.kind} but leavesDevice is ${env.data.leavesDevice}`,
    );
    if (env.kind === "local")
      assert.deepEqual(env.data.subprocessors, [], `${model.id}/${env.id} names subprocessors`);
  }
});

test("on-device and offline are only ever granted to a local runtime", () => {
  for (const { model, env } of atlasDoors()) {
    for (const cap of ["on_device", "offline"] as const) {
      if (env.capabilities[cap] !== "no") {
        assert.equal(env.kind, "local", `${model.id}/${env.id} is ${env.kind} but grants ${cap}`);
      }
    }
  }
});

test("no consumer website is credited with a swarm, full or partial", () => {
  for (const { model, env } of atlasDoors()) {
    if (env.kind === "web")
      assert.equal(env.capabilities.swarm, "no", `${model.id}/${env.id} is credited with a swarm`);
  }
});

test("every capability has a label, a blurb and lowercase aliases", () => {
  for (const id of CAPABILITY_IDS) {
    const meta = CAPABILITIES[id];
    assert.ok(meta.label.trim().length > 0, `${id} has no label`);
    assert.ok(meta.blurb.trim().length > 10, `${id} has no blurb`);
    assert.ok(meta.aliases.length > 0, `${id} has no aliases`);
    for (const a of meta.aliases)
      assert.equal(a, a.toLowerCase(), `${id} alias "${a}" is not lowercase`);
  }
});

test("model aliases are lowercase", () => {
  for (const m of MODELS) {
    for (const a of m.aliases)
      assert.equal(a, a.toLowerCase(), `${m.id} alias "${a}" is not lowercase`);
  }
});

test("lookups agree with the atlas and miss cleanly", () => {
  for (const m of MODELS) {
    assert.equal(getModel(m.id), m);
    for (const e of m.environments) assert.equal(getEnv(m.id, e.id), e);
  }
  assert.equal(getModel("no-such-model"), undefined);
  assert.equal(getEnv("no-such-model", "no-such-door"), undefined);
});

test("capOf answers no for an unknown door, never undefined", () => {
  assert.equal(capOf("no-such-model", "no-such-door", "swarm"), "no");
  for (const { model, env } of atlasDoors()) {
    for (const cap of CAPABILITY_IDS) assert.ok(LEVELS.includes(capOf(model.id, env.id, cap)));
  }
});

test("every training policy has a plain-words label", () => {
  const policies: TrainingPolicy[] = ["never", "opt_out", "opt_in", "default_on", "unknown"];
  for (const p of policies) assert.ok(trainingLabel(p).length > 0, `${p} has no label`);
});

test("score bands: 80 and up good, 60 to 79 warn, below 60 bad", () => {
  assert.equal(honestyTone(80), "good");
  assert.equal(honestyTone(79), "warn");
  assert.equal(honestyTone(60), "warn");
  assert.equal(honestyTone(59), "bad");
});

test("the atlas says plainly that it is a written snapshot, not live", () => {
  assert.match(ATLAS_NOTE, /not live/);
});
