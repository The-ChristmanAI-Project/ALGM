import test from "node:test";
import assert from "node:assert/strict";
import {
  HONESTY_LOCAL_URL,
  atlasModelFor,
  fetchHonestySessions,
  observedKind,
  sessionFromRow,
  sessionsFromRows,
  sessionsFromTabs,
  versionIn,
} from "../honesty-local.ts";
import type { HonestyRow } from "../types.ts";
import { getEnv } from "../catalog.ts";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const NOW = Date.UTC(2026, 11, 1, 14, 0, 0);

/** A row in the shape honesty.py model_row() writes. */
function row(over: Partial<HonestyRow>): HonestyRow {
  return {
    id: "x",
    name: "x",
    provider: "Ollama",
    where: "local",
    role: "chat",
    status: "in_use",
    source: "ollama-ps",
    host: "127.0.0.1:11434",
    via: "Ollama",
    at: new Date(NOW - 60_000).toISOString(),
    ...over,
  };
}

const anthropic = (id: string, over: Partial<HonestyRow> = {}) =>
  row({
    id,
    name: id,
    provider: "Anthropic",
    where: "datacenter",
    source: "wire+config",
    host: "api.anthropic.com",
    via: "Claude",
    ...over,
  });

test("ALGM reads Honesty Local where honesty.py serves it: 127.0.0.1:8787", () => {
  assert.equal(HONESTY_LOCAL_URL, "http://127.0.0.1:8787");
});

test("versions are read the way vendors write them, and a date is not a version", () => {
  assert.equal(versionIn("claude-opus-4-5", "opus"), "4.5");
  assert.equal(versionIn("claude-opus-4-20250514", "opus"), "4");
  assert.equal(versionIn("claude-opus-5-5", "opus"), "5.5");
  assert.equal(versionIn("claude-sonnet-4-5-20250929", "sonnet"), "4.5");
  assert.equal(versionIn("gemini-2.5-pro", "gemini"), "2.5");
  assert.equal(versionIn("llama3.3:70b", "llama"), "3.3");
  assert.equal(versionIn("deepseek-v3", "deepseek"), "3");
  assert.equal(versionIn("anthropic-live", "opus"), undefined);
});

test("an atlas model is named only when it is that exact model, version included", () => {
  assert.equal(atlasModelFor(anthropic("claude-opus-4-20250514")), "claude-opus-4");
  assert.equal(atlasModelFor(anthropic("claude-sonnet-4-20250514")), "claude-sonnet-4");
  for (const id of [
    "claude-opus-4-5",
    "claude-opus-5-5",
    "claude-sonnet-4-5",
    "claude-sonnet-5",
    "claude-fable-5-2",
  ]) {
    assert.equal(atlasModelFor(anthropic(id)), undefined, `${id} was claimed as an atlas model`);
  }
  assert.equal(
    atlasModelFor(row({ id: "gpt-5", name: "gpt-5", provider: "OpenAI", where: "datacenter" })),
    "gpt-5",
  );
  assert.equal(
    atlasModelFor(
      row({ id: "gpt-5-mini", name: "gpt-5-mini", provider: "OpenAI", where: "datacenter" }),
    ),
    undefined,
  );
  assert.equal(
    atlasModelFor(row({ id: "gpt-5.1", name: "gpt-5.1", provider: "OpenAI", where: "datacenter" })),
    undefined,
  );
  assert.equal(
    atlasModelFor(
      row({
        id: "gemini-2.5-pro",
        name: "gemini-2.5-pro",
        provider: "Google",
        where: "datacenter",
      }),
    ),
    "gemini-2.5",
  );
  assert.equal(
    atlasModelFor(
      row({
        id: "gemini-2.5-flash",
        name: "gemini-2.5-flash",
        provider: "Google",
        where: "datacenter",
      }),
    ),
    undefined,
  );
  assert.equal(atlasModelFor(row({ id: "llama3.3:70b", name: "llama3.3:70b" })), "llama-70b-local");
  assert.equal(atlasModelFor(row({ id: "llama3.1:8b", name: "llama3.1:8b" })), undefined);
  assert.equal(atlasModelFor(row({ id: "qwen2.5:72b", name: "qwen2.5:72b" })), "qwen-local");
  assert.equal(atlasModelFor(row({ id: "qwen2.5:7b", name: "qwen2.5:7b" })), undefined);
});

test("an Opus 5.5 session is shown as Opus 5.5, never as Opus 4", () => {
  const s = sessionFromRow(anthropic("claude-opus-5-5"), NOW);
  assert.equal(s.observed, "claude-opus-5-5");
  assert.equal(s.atlasModelId, undefined);
  assert.equal(s.door?.envId, "claude-api", "the door it came through is still known");
  assert.equal(s.scored, true);
  assert.match(s.note, /named claude-opus-5-5/);
  assert.match(s.note, /no entry for that model/);
  assert.doesNotMatch(s.note, /not which model/, "Honesty Local did name the model");
});

test("a consumer website host is the web door even when the program that reached it is not named", () => {
  // honesty.py wire_row can report claude.ai with no via when the browser process name is not recognised.
  assert.equal(observedKind(row({ where: "datacenter", via: null, host: "claude.ai" })), "web");
  assert.equal(
    observedKind(row({ where: "datacenter", via: null, host: "ws.chatgpt.com" })),
    "web",
  );
  assert.equal(
    observedKind(row({ where: "datacenter", via: null, host: "api.anthropic.com" })),
    "api",
  );
  const s = sessionFromRow(
    row({
      id: "anthropic-live",
      name: "Anthropic live session",
      provider: "Anthropic",
      where: "datacenter",
      source: "wire",
      host: "claude.ai",
      via: null,
    }),
    NOW,
  );
  assert.equal(s.door?.envId, "claude-web");
});

test("a vendor-only row names no model, but the door still scores", () => {
  const s = sessionFromRow(
    row({
      id: "anthropic-live",
      name: "Anthropic live session",
      provider: "Anthropic",
      where: "datacenter",
      source: "wire",
      host: "claude.ai",
      via: "Chrome",
    }),
    NOW,
  );
  assert.equal(s.atlasModelId, undefined);
  assert.equal(s.door?.envId, "claude-web");
  assert.equal(s.scored, true);
  assert.equal(s.drift, false);
  assert.match(s.note, /but not which model/);
});

test("an exact local model on this computer matches its local door with no drift", () => {
  const s = sessionFromRow(row({ id: "llama3.3:70b", name: "llama3.3:70b" }), NOW);
  assert.equal(s.atlasModelId, "llama-70b-local");
  assert.equal(s.door?.envId, "ollama");
  assert.equal(s.drift, false);
  assert.deepEqual(s.observedPath[0], "This device");
  assert.match(s.observedPath.at(-1) ?? "", /on this computer/);
});

test("a local model served from a datacenter is drift: the atlas door is local, the path is not", () => {
  const s = sessionFromRow(
    row({
      id: "llama3.3:70b:cloud",
      name: "llama3.3:70b:cloud",
      where: "datacenter",
      host: "ollama.com",
    }),
    NOW,
  );
  assert.equal(s.atlasModelId, "llama-70b-local");
  assert.equal(s.drift, true);
  assert.match(s.note, /do not agree/);
});

test("a local model the atlas does not carry is shown by its own name, scored only for the door", () => {
  const s = sessionFromRow(row({ id: "llama3.1:8b", name: "llama3.1:8b" }), NOW);
  assert.equal(s.observed, "llama3.1:8b");
  assert.equal(s.atlasModelId, undefined);
  assert.equal(s.door?.envId, "ollama");
  assert.equal(s.drift, false);
});

test("a browser path is a web door; a Bedrock or Vertex host is an enterprise door", () => {
  assert.equal(observedKind(row({ where: "datacenter", via: "Chrome", host: "claude.ai" })), "web");
  assert.equal(
    observedKind(
      row({ where: "datacenter", via: "Cursor", host: "bedrock-runtime.us-east-1.amazonaws.com" }),
    ),
    "enterprise",
  );
  assert.equal(
    observedKind(
      row({ where: "datacenter", via: "Claude", host: "us-east5-aiplatform.googleapis.com" }),
    ),
    "enterprise",
  );
  assert.equal(
    observedKind(row({ where: "datacenter", via: "Cursor", host: "api.openai.com" })),
    "api",
  );
  assert.equal(observedKind(row({ where: "local" })), "local");
  const s = sessionFromRow(
    anthropic("claude-opus-4", { via: "Cursor", host: "bedrock-runtime.us-east-1.amazonaws.com" }),
    NOW,
  );
  assert.equal(s.door?.envId, "claude-bedrock");
  assert.equal(s.drift, false);
});

test("a vendor the atlas has no door for is shown unscored, with no invented number", () => {
  const s = sessionFromRow(
    row({
      id: "openrouter-live",
      name: "OpenRouter live session",
      provider: "OpenRouter",
      where: "datacenter",
      source: "wire",
      host: "openrouter.ai",
      via: "Chrome",
    }),
    NOW,
  );
  assert.equal(s.observed, "OpenRouter live session");
  assert.equal(s.scored, false);
  assert.equal(s.honesty, 0);
  assert.equal(s.drift, false);
  assert.equal(s.door, undefined);
  assert.equal(s.claimedOrigin, "Not in the atlas");
  assert.match(s.note, /no door for it/);
});

test("only rows in use or configured become sessions, newest first; malformed rows are dropped", () => {
  const out = sessionsFromRows(
    [
      row({
        id: "llama3.3:70b",
        name: "llama3.3:70b",
        status: "in_use",
        at: new Date(NOW - 120_000).toISOString(),
      }),
      row({ id: "qwen2.5:72b", name: "qwen2.5:72b", status: "reachable" }),
      row({
        id: "mistral-large-latest",
        name: "mistral-large-latest",
        provider: "Mistral",
        where: "datacenter",
        status: "configured",
        via: "Continue",
        at: new Date(NOW - 10_000).toISOString(),
      }),
      "garbage",
      null,
      { id: 7 },
    ],
    NOW,
  );
  assert.deepEqual(
    out.map((s) => s.observed),
    ["mistral-large-latest", "llama3.3:70b"],
  );
  assert.equal(sessionsFromRows("not a list", NOW).length, 0);
});

test("an unreachable watcher is reported offline, never as data", async () => {
  const { feed, sessions } = await fetchHonestySessions("http://127.0.0.1:1");
  assert.equal(feed.state, "offline");
  assert.equal(sessions.length, 0);
});

test("a session says whether it is running now or only set up, and where it was seen", () => {
  const running = sessionFromRow(
    anthropic("claude-opus-4-20250514", { via: "Google Chrome", host: "claude.ai" }),
    NOW,
  );
  assert.equal(running.inUse, true);
  assert.equal(running.place, "Google Chrome · claude.ai");

  const setUp = sessionFromRow(
    row({ id: "llama3.3:70b", name: "llama3.3:70b", status: "configured", via: null, host: null }),
    NOW,
  );
  assert.equal(setUp.inUse, false);
  assert.equal(setUp.place, "Ollama · on this computer");
});

test("an xAI session on grok.com is scored against the grok.com door", () => {
  const s = sessionFromRow(
    row({
      id: "xai-live",
      name: "xAI live session",
      provider: "xAI",
      where: "datacenter",
      source: "wire",
      host: "grok.com",
      via: "Chrome",
    }),
    NOW,
  );
  assert.equal(s.door?.modelId, "grok");
  assert.equal(s.door?.envId, "grok-web");
  assert.equal(s.scored, true);
  assert.equal(s.drift, false);
  assert.equal(s.atlasModelId, undefined, "no Grok version is claimed");
});

test("the Ollama app reaching ollama.com with no cloud model answering reads as on this computer", () => {
  const live = row({
    id: "ollama-live",
    name: "Ollama live session",
    provider: "Ollama",
    where: "datacenter",
    source: "wire",
    host: "ollama.com",
    via: "Ollama",
  });
  const tagged = row({
    id: "kimi-k2.6:cloud",
    name: "kimi-k2.6:cloud",
    where: "datacenter",
    status: "reachable",
    source: "ollama-tags",
  });
  const [s] = sessionsFromRows([live, tagged], NOW);
  assert.ok(s);
  assert.equal(s.door?.envId, "ollama-local");
  assert.equal(s.scored, true);
  assert.equal(s.place, "Ollama · on this computer");
  assert.match(s.observedPath.at(-1) ?? "", /on this computer/);
  assert.match(s.note, /nothing you typed went there/);
});

test("the same connection while a :cloud model is answering reads as Ollama's cloud", () => {
  const live = row({
    id: "ollama-live",
    name: "Ollama live session",
    provider: "Ollama",
    where: "datacenter",
    source: "wire",
    host: "ollama.com",
    via: "Ollama",
  });
  const answering = row({
    id: "kimi-k2.6:cloud",
    name: "kimi-k2.6:cloud",
    where: "datacenter",
    status: "in_use",
    source: "ollama-ps",
  });
  const out = sessionsFromRows([live, answering], NOW);
  assert.equal(out.length, 2);
  for (const s of out) {
    assert.equal(s.door?.envId, "ollama-cloud", `${s.observed} should be the cloud door`);
    assert.equal(s.scored, true);
  }
});

test("a model Ollama runs here that the atlas does not carry scores on Ollama's local door", () => {
  const s = sessionFromRow(row({ id: "alphavox-aac:latest", name: "alphavox-aac:latest" }), NOW);
  assert.equal(s.door?.envId, "ollama-local");
  assert.equal(s.scored, true);
  assert.equal(s.drift, false);
});

test("an AI site open in a tab shows when the wire does not already cover that company", () => {
  const tabs = {
    browser: "Chrome",
    receivedAt: new Date(NOW - 30_000).toISOString(),
    matched: [
      { name: "Claude", provider: "Anthropic", host: "claude.ai", tabCount: 4 },
      { name: "Gemini", provider: "Google", host: "gemini.google.com", tabCount: 1 },
      { name: "Grok", provider: "xAI", host: "grok.com", tabCount: 1 },
    ],
    tabs: [{ host: "mail.google.com", url: "https://mail.google.com/" }],
  };
  const covered = sessionsFromRows(
    [
      anthropic("claude-opus-5-5"),
      row({
        id: "xai-live",
        name: "xAI live session",
        provider: "xAI",
        where: "datacenter",
        source: "wire",
        host: "grok.com",
        via: "Chrome",
      }),
    ],
    NOW,
  );
  const out = sessionsFromTabs(tabs, covered, NOW);
  assert.deepEqual(
    out.map((s) => s.observed),
    ["Gemini"],
  );
  const [g] = out;
  assert.ok(g);
  assert.equal(g.openTab, true);
  assert.equal(g.door?.envId, "gemini-app");
  assert.equal(g.place, "Chrome · gemini.google.com");
  assert.match(g.note, /open in a tab in Chrome/);
});

test("a stale or missing tab snapshot adds nothing", () => {
  const old = {
    browser: "Chrome",
    receivedAt: new Date(NOW - 10 * 60_000).toISOString(),
    matched: [{ name: "Gemini", provider: "Google", host: "gemini.google.com", tabCount: 1 }],
  };
  assert.equal(sessionsFromTabs(old, [], NOW).length, 0);
  assert.equal(sessionsFromTabs(null, [], NOW).length, 0);
  assert.equal(sessionsFromTabs({ receivedAt: "nope", matched: [] }, [], NOW).length, 0);
});

/** The tab watch's own matcher, from the extension ALGM carries, so these tests use its real output. */
type TabWatchHit = { name: string; provider: string; host: string } | null;
async function tabWatchMatcher(): Promise<(url: string) => TabWatchHit> {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
  const file = join(root, "honesty", "honesty-local", "honesty-extension", "catalog.js");
  const mod = (await import(pathToFileURL(file).href)) as {
    matchTabUrl: (url: string) => TabWatchHit;
  };
  return mod.matchTabUrl;
}

/** Group matched tabs the way the extension's background.js does: one entry per site name and host. */
function snapshotOf(hits: TabWatchHit[]) {
  const grouped = new Map<
    string,
    { name: string; provider: string; host: string; tabCount: number }
  >();
  for (const ai of hits) {
    if (!ai) continue;
    const key = `${ai.name}|${ai.host}`;
    const e = grouped.get(key) ?? {
      name: ai.name,
      provider: ai.provider,
      host: ai.host,
      tabCount: 0,
    };
    e.tabCount += 1;
    grouped.set(key, e);
  }
  return {
    browser: "Chrome",
    receivedAt: new Date(NOW - 30_000).toISOString(),
    matched: [...grouped.values()],
  };
}

test("NVIDIA NIM and Ollama open in Chrome tabs land on their doors in ALGM's guide", async () => {
  const match = await tabWatchMatcher();
  const tabs = snapshotOf([
    match("https://build.nvidia.com/moonshotai/kimi-k3_1-pro"),
    match("https://ollama.com/dashboard"),
    match("https://ollama.com/library/qwen3.8"),
  ]);
  const out = sessionsFromTabs(tabs, [], NOW);
  const nim = out.find((s) => s.observed === "NVIDIA NIM");
  const ollama = out.find((s) => s.observed === "Ollama");
  assert.ok(nim, "the NIM tab was dropped");
  assert.ok(ollama, "the Ollama tabs were dropped");

  assert.deepEqual(nim.door, { modelId: "nvidia-nim", envId: "nim-web" });
  assert.equal(nim.scored, true);
  assert.equal(nim.openTab, true);
  assert.equal(nim.honesty, getEnv("nvidia-nim", "nim-web")?.data.honesty);
  assert.equal(nim.place, "Chrome · build.nvidia.com");

  assert.deepEqual(ollama.door, { modelId: "ollama", envId: "ollama-web" });
  assert.equal(ollama.provider, "Ollama");
  assert.equal(ollama.scored, true);
  assert.match(ollama.note, /open in 2 tabs in Chrome on ollama\.com/);
});

test("a site the tab watch files as Local is its own company, so LM Studio is never folded into Ollama", async () => {
  const match = await tabWatchMatcher();
  const out = sessionsFromTabs(
    snapshotOf([match("https://ollama.com/library"), match("https://lmstudio.ai/models")]),
    [],
    NOW,
  );
  assert.deepEqual(out.map((s) => s.provider).sort(), ["LM Studio", "Ollama"]);
  const lm = out.find((s) => s.provider === "LM Studio");
  assert.ok(lm);
  // The guide has no LM Studio entry, so it stays unscored rather than borrowing Ollama's door.
  assert.equal(lm.scored, false);
  assert.equal(lm.door, undefined);
});

test("ollama.com in a tab shows beside Ollama running here, since they are two doors", async () => {
  const match = await tabWatchMatcher();
  const covered = sessionsFromRows([row({ id: "llama3.2:3b", name: "llama3.2:3b" })], NOW);
  const out = sessionsFromTabs(snapshotOf([match("https://ollama.com/dashboard")]), covered, NOW);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0]?.door, { modelId: "ollama", envId: "ollama-web" });
});

test("an Ollama tab adds nothing when the wire already shows Chrome on ollama.com", async () => {
  const match = await tabWatchMatcher();
  const covered = sessionsFromRows(
    [
      row({
        id: "ollama-live",
        name: "Ollama live session",
        where: "datacenter",
        source: "wire",
        host: "ollama.com",
        via: "Google Chrome",
      }),
    ],
    NOW,
  );
  const out = sessionsFromTabs(snapshotOf([match("https://ollama.com/dashboard")]), covered, NOW);
  assert.equal(out.length, 0);
});

test("a NIM on this computer goes through NIM's own door, whatever model it serves", () => {
  const s = sessionFromRow(
    row({
      id: "moonshotai/kimi-k3.1-pro",
      name: "moonshotai/kimi-k3.1-pro",
      provider: "NVIDIA NIM",
      where: "local",
      status: "reachable",
      source: "nim-local",
      host: "127.0.0.1:8000",
      via: "NVIDIA NIM",
    }),
    NOW,
  );
  assert.deepEqual(s.door, { modelId: "nvidia-nim", envId: "nim-local" });
  assert.equal(s.scored, true);
  assert.equal(s.drift, false);
  assert.equal(s.place, "NVIDIA NIM · on this computer");
});

test("NVIDIA's hosted API on the wire lands on the API catalog door", () => {
  const s = sessionFromRow(
    row({
      id: "nvidia-live",
      name: "NVIDIA live session",
      provider: "NVIDIA",
      where: "datacenter",
      source: "wire",
      host: "integrate.api.nvidia.com",
      via: "python3",
    }),
    NOW,
  );
  assert.deepEqual(s.door, { modelId: "nvidia-nim", envId: "nim-api" });
  assert.equal(s.scored, true);
});

test("Chrome on ollama.com is the website, not the Ollama app checking for updates", () => {
  const [s] = sessionsFromRows(
    [
      row({
        id: "ollama-live",
        name: "Ollama live session",
        where: "datacenter",
        source: "wire",
        host: "ollama.com",
        via: "Google Chrome",
      }),
    ],
    NOW,
  );
  assert.ok(s);
  assert.deepEqual(s.door, { modelId: "ollama", envId: "ollama-web" });
  assert.doesNotMatch(s.note, /Ollama app/);
});
