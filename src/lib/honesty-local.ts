/**
 * The link to Honesty Local, HONESTY's watcher on this computer
 * (EverettNC/HONESTY, honesty-local/honesty.py).
 *
 * Honesty Local does the watching: running programs, live sockets to the
 * datacenters, Ollama and NIM on loopback, the model each app has selected.
 * It serves what it sees at GET http://127.0.0.1:8787/api/models, and the AI sites
 * its browser tab watch matched at /api/tabs.
 *
 * ALGM observes nothing itself. It reads that list and sets each row beside the
 * atlas. When Honesty Local is not running there are no sessions, and the pages
 * say so. Nothing here is seeded or sampled.
 *
 * The page always shows the model by the name Honesty Local gave it. An atlas
 * model is named only when it is that exact model, version included: a
 * Sonnet 5 session is never shown as Sonnet 4.
 */

import { getEnv, getModel, honestyTone } from "./catalog.ts";
import type {
  DoorRef,
  EnvKind,
  Environment,
  HonestyFeed,
  HonestyRow,
  HonestySession,
} from "./types.ts";

export const HONESTY_LOCAL_URL = "http://127.0.0.1:8787";

const BROWSERS = ["chrome", "safari", "firefox", "brave", "edge", "chromium"];
/** Hosts that are a vendor's consumer website, whatever program reached them. */
const WEB_HOSTS = [
  "claude.ai",
  "chatgpt.com",
  "chat.openai.com",
  "gemini.google.com",
  "bard.google.com",
  "chat.mistral.ai",
  "chat.deepseek.com",
  "grok.com",
];
const LOCAL_PROVIDERS = ["ollama", "lm studio", "nvidia nim"];

/**
 * The version an id names right after `family`.
 *
 * "claude-opus-4-5" -> "4.5", "claude-opus-4-20250514" -> "4" (a date is not a version),
 * "gemini-2.5-pro" -> "2.5", "llama3.3:70b" -> "3.3", "deepseek-v3" -> "3".
 * Undefined when the id names the family but no version.
 */
export function versionIn(id: string, family: string): string | undefined {
  const m = new RegExp(`${family}[^0-9]{0,3}(\\d+)(?:[.-](\\d{1,2})(?!\\d))?`).exec(id);
  if (!m) return undefined;
  return m[2] ? `${m[1]}.${m[2]}` : m[1];
}

type ExactRule = {
  atlasId: string;
  family: string;
  /** Left out when the atlas entry names no version, like "Mistral Large". */
  version?: string;
  /** Words that must also appear, like "70b" for the 70B weights. */
  needs?: string[];
  /** Words that make it a different model, like "mini". */
  excludes?: string[];
};

function exactly(text: string, rule: ExactRule): boolean {
  if (!text.includes(rule.family)) return false;
  if (rule.version !== undefined && versionIn(text, rule.family) !== rule.version) return false;
  if (rule.needs?.some((w) => !text.includes(w))) return false;
  if (rule.excludes?.some((w) => text.includes(w))) return false;
  return true;
}

const HOSTED_RULES: Record<string, ExactRule[]> = {
  anthropic: [
    { atlasId: "claude-opus-4", family: "opus", version: "4" },
    { atlasId: "claude-sonnet-4", family: "sonnet", version: "4" },
  ],
  openai: [{ atlasId: "gpt-5", family: "gpt", version: "5", excludes: ["mini", "nano"] }],
  google: [{ atlasId: "gemini-2.5", family: "gemini", version: "2.5", needs: ["pro"] }],
  gemini: [{ atlasId: "gemini-2.5", family: "gemini", version: "2.5", needs: ["pro"] }],
  mistral: [{ atlasId: "mistral-large", family: "mistral-large" }],
  deepseek: [{ atlasId: "deepseek-v3", family: "deepseek", version: "3" }],
};

const LOCAL_RULES: ExactRule[] = [
  { atlasId: "llama-70b-local", family: "llama", version: "3.3", needs: ["70b"] },
  { atlasId: "qwen-local", family: "qwen", version: "2.5", needs: ["72b"] },
  { atlasId: "deepseek-v3", family: "deepseek", version: "3" },
];

/** Which atlas model owns the doors for a vendor, when the row names no model the atlas carries. */
const HOSTED_DOOR_OWNER: Record<string, string> = {
  anthropic: "claude-opus-4",
  openai: "gpt-5",
  google: "gemini-2.5",
  gemini: "gemini-2.5",
  mistral: "mistral-large",
  deepseek: "deepseek-v3",
  xai: "grok",
  nvidia: "nvidia-nim",
};

const LOCAL_DOOR_OWNER: [string, string][] = [
  ["llama", "llama-70b-local"],
  ["qwen", "qwen-local"],
  ["deepseek", "deepseek-v3"],
];

function isLocalProvider(row: HonestyRow): boolean {
  return LOCAL_PROVIDERS.includes((row.provider || "").toLowerCase());
}

function isOllama(row: HonestyRow): boolean {
  return (row.provider || "").toLowerCase() === "ollama";
}

/** A NIM container answering on a port of this computer, as honesty.py names it. */
function isLocalNim(row: HonestyRow): boolean {
  return (row.provider || "").toLowerCase() === "nvidia nim";
}

function viaBrowser(row: HonestyRow): boolean {
  const via = (row.via || "").toLowerCase();
  return BROWSERS.some((b) => via.includes(b));
}

function rowText(row: HonestyRow): string {
  return `${row.id} ${row.name}`.toLowerCase();
}

/** The atlas model this row is, exactly, version included. Otherwise nothing. */
export function atlasModelFor(row: HonestyRow): string | undefined {
  const text = rowText(row);
  const rules = isLocalProvider(row)
    ? LOCAL_RULES
    : (HOSTED_RULES[(row.provider || "").toLowerCase()] ?? []);
  return rules.find((rule) => exactly(text, rule))?.atlasId;
}

/** The atlas model whose doors this row's path goes through, when the model itself is not in the atlas. */
function doorOwnerFor(row: HonestyRow): string | undefined {
  // Ollama answering from ollama.com is Ollama's cloud, whatever family the model is.
  if (isOllama(row) && row.where !== "local") return "ollama";
  // A NIM on loopback answers through NIM's own door on this computer, whatever model it serves.
  if (isLocalNim(row)) return "nvidia-nim";
  if (isLocalProvider(row)) {
    const text = rowText(row);
    const family = LOCAL_DOOR_OWNER.find(([name]) => text.includes(name))?.[1];
    // Any other model Ollama runs here goes through Ollama's own local door.
    return family ?? (isOllama(row) ? "ollama" : undefined);
  }
  return HOSTED_DOOR_OWNER[(row.provider || "").toLowerCase()];
}

/** The kind of door the observed path is, from what Honesty Local saw. */
export function observedKind(row: HonestyRow): EnvKind {
  const host = (row.host || "").toLowerCase();
  if (row.where === "local") return "local";
  if (
    host.includes("bedrock") ||
    host.includes("azure") ||
    host.includes("aiplatform") ||
    host.includes("vertex")
  ) {
    return "enterprise";
  }
  if (viaBrowser(row)) return "web";
  if (WEB_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) return "web";
  return "api";
}

function envOfKind(modelId: string, kind: EnvKind): Environment | undefined {
  return getModel(modelId)?.environments.find((e) => e.kind === kind);
}

function describeKind(kind: EnvKind): string {
  switch (kind) {
    case "local":
      return "a runtime on this computer";
    case "web":
      return "a browser session";
    case "enterprise":
      return "an enterprise endpoint";
    case "api":
      return "an API path";
  }
}

export function observedPath(row: HonestyRow): string[] {
  const hops = ["This device"];
  if (row.via) hops.push(`via ${row.via}`);
  if (row.host) hops.push(row.host);
  hops.push(
    `${row.provider} · ${row.where === "local" ? "on this computer" : "at the datacenter"}`,
  );
  return hops;
}

/** "Google Chrome · claude.ai", "Ollama · on this computer": where it was seen, without arrows. */
export function placeOf(row: HonestyRow): string {
  // A loopback address means nothing to a person; on this computer is what it says.
  if (row.where === "local") return `${row.via || row.provider} · on this computer`;
  const parts = [row.via, row.host].filter((p): p is string => typeof p === "string" && p !== "");
  return parts.length ? parts.join(" · ") : row.provider;
}

function stamp(at: string | null | undefined, fallback: number): number {
  if (!at) return fallback;
  const t = Date.parse(at);
  return Number.isFinite(t) ? t : fallback;
}

function sessionId(row: HonestyRow): string {
  return `hl-${row.provider}-${row.id}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function ref(modelId: string, env: Environment): DoorRef {
  return { modelId, envId: env.id };
}

/**
 * One row becomes one session. The claim comes from the atlas, the path from
 * Honesty Local, and drift is where the two disagree. A row the atlas has no
 * door for is still shown, unscored, with no drift call.
 */
export function sessionFromRow(row: HonestyRow, now = Date.now()): HonestySession {
  const kind = observedKind(row);
  const common = {
    id: sessionId(row),
    observed: row.name || row.id,
    provider: row.provider,
    observedPath: observedPath(row),
    inUse: row.status === "in_use",
    place: placeOf(row),
    at: stamp(row.at, now),
  };

  const exact = atlasModelFor(row);
  if (exact) {
    const model = getModel(exact);
    const env = envOfKind(exact, kind) ?? (model ? getEnv(exact, model.defaultEnv) : undefined);
    if (model && env) {
      const observedLocal = row.where === "local";
      const drift = env.kind !== kind || (env.kind === "local") !== observedLocal;
      const host = row.host ? ` to ${row.host}` : "";
      return {
        ...common,
        atlasModelId: exact,
        door: ref(exact, env),
        claimedOrigin: env.facility,
        honesty: env.data.honesty,
        scored: true,
        drift,
        note: drift
          ? `The atlas door for ${model.short} nearest to this is ${env.label} (${env.kind}), but Honesty Local saw ${describeKind(kind)}${host}. The claim and the path do not agree.`
          : `The path matches the atlas door ${env.label}. ${env.data.honestyWhy}`,
      };
    }
  }

  const owner = doorOwnerFor(row);
  const env = owner ? envOfKind(owner, kind) : undefined;
  if (owner && env) {
    const vendorOnly = row.id.toLowerCase().endsWith("-live");
    return {
      ...common,
      door: ref(owner, env),
      claimedOrigin: env.facility,
      honesty: env.data.honesty,
      scored: true,
      drift: false,
      note: vendorOnly
        ? `Honesty Local saw ${row.provider} answering through ${env.label}, but not which model, so no model is named. The score is for the door: ${env.data.honestyWhy}`
        : `Honesty Local named ${common.observed}. The atlas has no entry for that model, so ALGM makes no claim about what it can do. The score is for the door it came through, ${env.label}: ${env.data.honestyWhy}`,
    };
  }

  const where = row.where === "local" ? "on this computer" : "at the datacenter";
  return {
    ...common,
    claimedOrigin: "Not in the atlas",
    honesty: 0,
    scored: false,
    drift: false,
    note: `Honesty Local saw ${common.observed} (${row.provider}, ${row.status.replace("_", " ")}, ${where}). The atlas has no door for it, so there is nothing to compare and no score.`,
  };
}

function isRow(r: unknown): r is HonestyRow {
  if (!r || typeof r !== "object") return false;
  const o = r as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.name === "string" &&
    typeof o.provider === "string" &&
    typeof o.where === "string" &&
    typeof o.status === "string"
  );
}

/**
 * A model Ollama is answering from ollama.com right now: a :cloud model Ollama lists as loaded.
 * Honesty Local reports these from Ollama's own /api/ps, not from the wire.
 */
function ollamaCloudAnswering(rows: HonestyRow[]): boolean {
  return rows.some(
    (r) =>
      isOllama(r) &&
      r.status === "in_use" &&
      r.where !== "local" &&
      r.source !== "wire" &&
      r.id.toLowerCase().includes(":cloud"),
  );
}

/**
 * The Ollama program itself holding a connection to ollama.com while no cloud model is answering.
 * The Ollama app checks ollama.com for updates every hour and for the signed-in account. That
 * connection carries no prompt: the models it runs here answer on this computer.
 */
export function ollamaAppSession(row: HonestyRow, now = Date.now()): HonestySession {
  const env = getEnv("ollama", "ollama-local");
  const host = row.host || "ollama.com";
  return {
    id: sessionId(row),
    observed: row.name || row.id,
    provider: row.provider,
    observedPath: [
      "This device",
      `via ${row.via || "Ollama"}`,
      `${row.provider} · on this computer`,
    ],
    inUse: row.status === "in_use",
    place: `${row.via || "Ollama"} · on this computer`,
    at: stamp(row.at, now),
    door: { modelId: "ollama", envId: "ollama-local" },
    claimedOrigin: env?.facility ?? "Ollama runtime on this computer",
    honesty: env?.data.honesty ?? 0,
    scored: Boolean(env),
    drift: false,
    note: `The Ollama app on this computer reached ${host}, but no cloud model was answering, so nothing you typed went there. Ollama checks ${host} for updates and your account on its own. Its models answer on this computer.`,
  };
}

/** Rows in use or configured become sessions, newest first. Rows only reachable from a catalog do not. */
export function sessionsFromRows(rows: unknown, now = Date.now()): HonestySession[] {
  if (!Array.isArray(rows)) return [];
  const all = rows.filter(isRow);
  const cloud = ollamaCloudAnswering(all);
  return all
    .filter((r) => r.status === "in_use" || r.status === "configured")
    .map((r) =>
      // A browser on ollama.com is the website, not the Ollama app's own update check.
      isOllama(r) && r.source === "wire" && !cloud && !viaBrowser(r)
        ? ollamaAppSession(r, now)
        : sessionFromRow(r, now),
    )
    .sort((a, b) => b.at - a.at);
}

/** A session answering on this computer, which is never the same path as a website in a tab. */
function onThisComputer(s: HonestySession): boolean {
  const env = s.door ? getEnv(s.door.modelId, s.door.envId) : undefined;
  return env ? env.kind === "local" : s.place.endsWith("· on this computer");
}

/** One AI site the Honesty tab watch matched in the browser, as honesty-extension sends it. */
type TabMatch = { name: string; provider: string; host: string; tabCount: number };

/**
 * The company a matched site belongs to. The tab watch files the sites of programs that run
 * models on a computer (Ollama, LM Studio, Open WebUI) under the provider "Local". Their sites
 * are those companies' own, so the site's name is the company: ollama.com is Ollama's.
 */
function tabProvider(m: TabMatch): string {
  return m.provider.toLowerCase() === "local" ? m.name : m.provider;
}

/** The tab watch reports every minute; a snapshot older than this is not "right now". */
const TAB_FRESH_MS = 3 * 60_000;

/**
 * When the Honesty Tab Watch extension last reported to Honesty Local, or null when it has
 * not reported within TAB_FRESH_MS. The extension reports at least once a minute while
 * Chrome is open, so null means it is not loaded, Chrome is closed, or it cannot reach 8787.
 */
export function tabWatchReportedAt(tabs: unknown, now = Date.now()): number | null {
  if (!tabs || typeof tabs !== "object") return null;
  const at = (tabs as Record<string, unknown>).receivedAt;
  const received = typeof at === "string" ? Date.parse(at) : NaN;
  if (!Number.isFinite(received) || now - received > TAB_FRESH_MS) return null;
  return received;
}

function isTabMatch(m: unknown): m is TabMatch {
  if (!m || typeof m !== "object") return false;
  const o = m as Record<string, unknown>;
  return (
    typeof o.name === "string" &&
    typeof o.provider === "string" &&
    typeof o.host === "string" &&
    o.name !== "" &&
    o.provider !== ""
  );
}

/**
 * AI sites open in the browser, from the Honesty tab watch (GET /api/tabs on Honesty Local).
 *
 * The wire alone cannot see Gemini: Google answers mail, search and Gemini from the same
 * addresses, so a Chrome connection to Google proves nothing. The tab watch sees the site
 * itself. Only the sites it matched are read here, never the other tabs.
 *
 * A site is added only when no session from the wire or a config already covers that company.
 * A runtime on this computer does not cover it: Ollama answering here and ollama.com open in a
 * tab are two different doors, so both are shown.
 */
export function sessionsFromTabs(
  tabs: unknown,
  covered: HonestySession[],
  now = Date.now(),
): HonestySession[] {
  if (!tabs || typeof tabs !== "object") return [];
  const o = tabs as Record<string, unknown>;
  const received = typeof o.receivedAt === "string" ? Date.parse(o.receivedAt) : NaN;
  if (!Number.isFinite(received) || now - received > TAB_FRESH_MS) return [];
  if (!Array.isArray(o.matched)) return [];
  const browser = typeof o.browser === "string" && o.browser !== "" ? o.browser : "the browser";
  const have = new Set(
    covered.filter((s) => !onThisComputer(s)).map((s) => s.provider.toLowerCase()),
  );
  const out: HonestySession[] = [];
  for (const m of o.matched.filter(isTabMatch)) {
    const company = tabProvider(m);
    const provider = company.toLowerCase();
    if (have.has(provider)) continue;
    have.add(provider);
    const row: HonestyRow = {
      id: `${provider}-tab`,
      name: m.name,
      provider: company,
      where: "datacenter",
      role: "chat",
      status: "in_use",
      source: "tabs",
      host: m.host,
      via: browser,
      at: new Date(received).toISOString(),
    };
    const s = sessionFromRow(row, now);
    const tabsWord = m.tabCount > 1 ? `${m.tabCount} tabs` : "a tab";
    out.push({
      ...s,
      openTab: true,
      note: s.scored
        ? `${m.name} is open in ${tabsWord} in ${browser} on ${m.host}. The tab watch names the site, not the model, so no model is named. The score is for the door.`
        : `${m.name} is open in ${tabsWord} in ${browser} on ${m.host}. The atlas has no door for it, so there is nothing to compare and no score.`,
    });
  }
  return out;
}

/** The tab watch's latest snapshot. An older Honesty Local without /api/tabs gives nothing. */
async function fetchTabs(base: string): Promise<unknown> {
  try {
    const res = await fetch(`${base}/api/tabs`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Ask Honesty Local. Never throws: an unreachable watcher is a state to report, not a crash. */
export async function fetchHonestySessions(
  base = HONESTY_LOCAL_URL,
): Promise<{ feed: HonestyFeed; sessions: HonestySession[] }> {
  const checkedAt = Date.now();
  try {
    const res = await fetch(`${base}/api/models`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      return {
        feed: { state: "offline", checkedAt, error: `Honesty Local answered ${res.status}` },
        sessions: [],
      };
    }
    const data = (await res.json()) as { models?: unknown; last_scan?: unknown; machine?: unknown };
    const sessions = sessionsFromRows(data.models, checkedAt);
    const tabs = await fetchTabs(base);
    const fromTabs = sessionsFromTabs(tabs, sessions, checkedAt);
    return {
      feed: {
        state: "ok",
        checkedAt,
        lastScan: typeof data.last_scan === "string" ? data.last_scan : null,
        machine: typeof data.machine === "string" ? data.machine : null,
        tabWatchAt: tabWatchReportedAt(tabs, checkedAt),
      },
      sessions: [...sessions, ...fromTabs].sort((a, b) => b.at - a.at),
    };
  } catch (err) {
    return {
      feed: {
        state: "offline",
        checkedAt,
        error: err instanceof Error ? err.message : String(err),
      },
      sessions: [],
    };
  }
}

/** The colour a session is drawn in: red when its claim and path disagree, grey when ALGM has no score. */
export function sessionTone(s: HonestySession): "good" | "warn" | "bad" | "mute" {
  if (s.drift) return "bad";
  if (!s.scored) return "mute";
  return honestyTone(s.honesty);
}
