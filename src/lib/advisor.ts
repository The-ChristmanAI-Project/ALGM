import {
  CAPABILITIES,
  CAPABILITY_IDS,
  MODELS,
  capOf,
  defaultEnvOf,
  getEnv,
  getModel,
} from "./catalog.ts";
import { countPhrases, hasPhrase, norm } from "./text.ts";
import type {
  Alternative,
  CapabilityId,
  EnvKind,
  Environment,
  Model,
  Verdict,
  VerdictKind,
} from "./types.ts";

/**
 * The advisor. It reads a question on this device and answers from the atlas.
 *
 * It matches words, not meaning: the same question always gets the same answer,
 * and a question it cannot place gets "unknown", never a guess. It sends nothing
 * anywhere.
 */

const PRIVACY_WORDS = [
  "train",
  "training",
  "trained",
  "retain",
  "retention",
  "privacy",
  "private",
  "data center",
  "datacenter",
  "origin",
  "honest",
  "honesty",
  "subprocessor",
  "subprocessors",
  "where does",
  "where is my data",
  "my data",
  "gdpr",
  "china",
  "prc",
  "leave the device",
  "leaves the device",
];

const KIND_WORDS: [EnvKind, string[]][] = [
  ["enterprise", ["bedrock", "azure", "vertex", "enterprise", "vpc"]],
  ["api", ["api", "sdk", "endpoint"]],
  ["local", ["ollama", "lm studio", "local", "on device", "on-device"]],
  ["web", ["claude.ai", "chatgpt", "website", "web ui", "in the app", "le chat", "gemini app"]],
];

export function detectCapability(query: string): CapabilityId | undefined {
  const q = norm(query);
  let best: { id: CapabilityId; n: number } | undefined;
  for (const id of CAPABILITY_IDS) {
    const n = countPhrases(q, CAPABILITIES[id].aliases);
    if (n > 0 && (!best || n > best.n)) best = { id, n };
  }
  return best?.id;
}

/** Models the question names, strongest match first, atlas order on a tie. */
export function detectModels(query: string): Model[] {
  const q = norm(query);
  return MODELS.map((m) => ({ m, n: countPhrases(q, m.aliases) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.m);
}

export function detectKind(query: string): EnvKind | undefined {
  const q = norm(query);
  for (const [kind, words] of KIND_WORDS) {
    if (countPhrases(q, words) > 0) return kind;
  }
  return undefined;
}

/** The door a question points at: one it names, else one of the kind it names, else the default. */
function pickEnv(model: Model, query: string): Environment | undefined {
  const q = norm(query);
  const named = model.environments.find((e) => hasPhrase(q, e.label));
  if (named) return named;
  const kind = detectKind(query);
  const ofKind = kind ? model.environments.find((e) => e.kind === kind) : undefined;
  return ofKind ?? defaultEnvOf(model);
}

function capLower(cap: CapabilityId): string {
  return CAPABILITIES[cap].label.toLowerCase();
}

function doorName(a: { modelId: string; envId: string }): string {
  const m = getModel(a.modelId);
  const e = getEnv(a.modelId, a.envId);
  return `${m?.short ?? a.modelId} in ${e?.label ?? a.envId}`;
}

/**
 * Doors that can do `cap`, full support first, one per model, at most four.
 * Never a door that cannot, and never the door `skip` just ruled on.
 */
export function alternatives(
  cap: CapabilityId,
  skip?: { modelId: string; envId: string },
): Alternative[] {
  const full: Alternative[] = [];
  const partial: Alternative[] = [];
  for (const model of MODELS) {
    for (const env of model.environments) {
      if (skip && skip.modelId === model.id && skip.envId === env.id) continue;
      const level = env.capabilities[cap] ?? "no";
      if (level === "no") continue;
      const why =
        level === "yes"
          ? `${model.short} in ${env.label} can do this.`
          : `${model.short} in ${env.label} can do part of this. You supply the rest.`;
      (level === "yes" ? full : partial).push({ modelId: model.id, envId: env.id, level, why });
    }
  }
  const seen = new Set<string>();
  return [...full, ...partial]
    .filter((a) => {
      if (seen.has(a.modelId)) return false;
      seen.add(a.modelId);
      return true;
    })
    .slice(0, 4);
}

export function teachFor(cap: CapabilityId): string {
  switch (cap) {
    case "swarm":
      return "A swarm is your loop, not the model's personality. Consumer chat sites run one assistant. To swarm, you call an API or a local runtime many times from a coordinator you control.";
    case "computer_use":
      return "Computer use means the model is driving a GUI. That needs an environment with a desktop it can control, not a normal chat box. If the door does not have that desktop, the model cannot click for you.";
    case "on_device":
    case "offline":
      return "On-device means the weights sit on hardware you control. A 'private' cloud tab is still someone else's computer. If the work cannot leave the room, only a local runtime qualifies.";
    case "fine_tune":
      return "Fine-tuning is a separate product surface: usually API-only, often paid, never the chat homepage.";
    default:
      return "Capabilities are per door, not per brand name. Claude on claude.ai is not Claude on Bedrock. Always name the door you are walking through.";
  }
}

function base(query: string, kind: VerdictKind): Pick<Verdict, "id" | "at" | "query" | "kind"> {
  return { id: crypto.randomUUID(), at: Date.now(), query, kind };
}

function emptyVerdict(query: string): Verdict {
  return {
    ...base(query, "unknown"),
    headline: "Tell ALGM what you want to do",
    body: "For example: “swarm with Claude”, “computer use on ChatGPT”, “keep this on-device”.",
    teach: teachFor("swarm"),
    alternatives: [],
    honestyNote: "No question yet.",
    steps: [],
  };
}

function unknownVerdict(query: string): Verdict {
  return {
    ...base(query, "unknown"),
    headline: "ALGM could not place that question",
    body: "Name the move (swarm, computer use, fine-tune, on-device, image generation) and the model (Claude, GPT, Gemini, local Llama). ALGM matches words it knows; it will not guess.",
    teach: "The more specific the door, the more honest the answer.",
    alternatives: [],
    honestyNote: "Nothing matched, so no door was chosen.",
    steps: ["Use the pickers if you would rather choose than type."],
  };
}

function privacyVerdict(query: string, model: Model | undefined): Verdict {
  const env = model ? pickEnv(model, query) : undefined;
  if (!model || !env) {
    return {
      ...base(query, "privacy"),
      headline: "Name the door to see the path",
      body: "ALGM can only describe a path you name. Say who you are about to talk to, and where: the website, the API, an enterprise region, or a local runtime.",
      teach:
        "ALGM does not encrypt, tunnel, or block traffic. It tells you the path so you can choose a different door.",
      alternatives: [],
      honestyNote: "No door named, so no path described.",
      steps: ["Open Stack and pick the door you are about to use."],
    };
  }
  const data = env.data;
  const training =
    data.training === "never"
      ? "not used for training by default."
      : data.training === "opt_out"
        ? "may be used to improve the product unless you opt out."
        : data.training === "opt_in"
          ? "used for training only if you opt in."
          : data.training === "default_on"
            ? "used for training by default."
            : "the vendor does not make training clear enough to trust.";
  return {
    ...base(query, "privacy"),
    headline: `${model.short} in ${env.label}: honesty ${data.honesty}`,
    body: `${data.honestyWhy} Training: ${training} Retention: ${data.retention}. ${
      data.leavesDevice ? "This path leaves the device." : "This path stays on the device."
    }`,
    teach:
      "ALGM does not encrypt, tunnel, or block traffic. It tells you the path so you can choose a different door.",
    modelId: model.id,
    envId: env.id,
    alternatives: [],
    honestyNote: data.honestyWhy,
    steps: [
      data.leavesDevice
        ? "If the work is sensitive, use a local runtime instead."
        : "Keep tools that call the network off, or the on-device claim does not hold.",
      "Read the training control on that product before you paste anything you would not email to the vendor.",
      "Check again when the vendor changes its terms. The atlas does not update itself.",
    ],
  };
}

function doorsVerdict(query: string, cap: CapabilityId): Verdict {
  const alts = alternatives(cap);
  const label = CAPABILITIES[cap].label;
  if (alts.length === 0) {
    return {
      ...base(query, "blocked"),
      headline: `Nothing in the atlas can do ${label.toLowerCase()}`,
      body: `No door in the atlas offers ${label.toLowerCase()}, fully or in part.`,
      teach: teachFor(cap),
      capability: cap,
      alternatives: [],
      honestyNote: "Every door in the atlas was checked. There is no hidden list.",
      steps: ["Open Stack to see every door ALGM knows."],
    };
  }
  return {
    ...base(query, "doors"),
    headline: `No model named. These doors can do ${label.toLowerCase()}`,
    body: `You did not name a model, so here are the doors in the atlas that offer ${label.toLowerCase()}, full support first.`,
    teach: teachFor(cap),
    capability: cap,
    alternatives: alts,
    honestyNote: "Every door in the atlas was checked. There is no hidden list.",
    steps: alts.map((a) => `${doorName(a)}: ${a.level === "yes" ? "full" : "partial"}.`),
  };
}

/**
 * The verdict for one known door. Typed questions and picked doors both land here,
 * so the two can never disagree about the same path.
 */
function verdictFor(model: Model, env: Environment, cap: CapabilityId, query: string): Verdict {
  const level = capOf(model.id, env.id, cap);
  const meta = CAPABILITIES[cap];
  const alts = alternatives(cap, { modelId: model.id, envId: env.id });
  const fullAlt = alts.find((a) => a.level === "yes");
  const common = {
    modelId: model.id,
    envId: env.id,
    capability: cap,
    alternatives: alts,
    honestyNote: env.data.honestyWhy,
    teach: teachFor(cap),
  };

  if (level === "yes") {
    return {
      ...base(query, "allowed"),
      ...common,
      headline: `${model.short} in ${env.label} can do ${capLower(cap)}`,
      body: `${env.notes} Being able to do it does not make it the right door, so check the data path below.`,
      steps: [
        `Stay in ${env.label}. The same model at another door may not have this.`,
        env.data.leavesDevice
          ? "This path leaves the device. If that is unacceptable, pick a local runtime in Stack."
          : "Keep tools that call the network off, or the on-device claim does not hold.",
      ],
    };
  }

  if (level === "limited") {
    return {
      ...base(query, "limited"),
      ...common,
      headline: `${model.short} in ${env.label} only partly supports ${capLower(cap)}`,
      body: `${env.notes} ${meta.blurb} At this door it is partial, so you supply what the door leaves out.`,
      steps: [
        `Check what ${env.label} leaves out before you rely on ${capLower(cap)} there.`,
        fullAlt
          ? `For full ${capLower(cap)}, ${doorName(fullAlt)} has it.`
          : `No door in the atlas offers full ${capLower(cap)}.`,
      ],
    };
  }

  const firstAlt = alts[0];
  return {
    ...base(query, "blocked"),
    ...common,
    headline: `This version of ${model.short} in ${env.label} does not allow ${capLower(cap)}`,
    body: env.notes,
    steps: [
      firstAlt
        ? `Use ${doorName(firstAlt)} instead. ALGM will not stop you opening ${env.label}; it just cannot do this there.`
        : `No door in the atlas can do ${capLower(cap)}.`,
      `Retrying in ${env.label} will not add ${capLower(cap)}. The door decides what is possible.`,
    ],
  };
}

/** Answer a typed question. */
export function advise(query: string): Verdict {
  const q = query.trim();
  if (!q) return emptyVerdict(q);

  const cap = detectCapability(q);
  const named = detectModels(q);
  const model = named[0];

  if (!cap) {
    const n = norm(q);
    if (model || countPhrases(n, PRIVACY_WORDS) > 0) return privacyVerdict(q, model);
    return unknownVerdict(q);
  }
  if (!model) return doorsVerdict(q, cap);

  const env = pickEnv(model, q);
  if (!env) return unknownVerdict(q);
  return verdictFor(model, env, cap, q);
}

/**
 * Answer about a door the caller already picked, by id.
 *
 * Never rebuild a sentence from the ids and send it back through `advise`: the
 * label "Anthropic API" names Opus's "anthropic" alias as strongly as "Sonnet 4"
 * names Sonnet, so a question about Sonnet once came back answered about Opus.
 */
export function adviseStructured(modelId: string, envId: string, cap: CapabilityId): Verdict {
  const model = getModel(modelId);
  const env = getEnv(modelId, envId);
  const query = `${CAPABILITIES[cap].label} with ${model?.short ?? modelId} in ${env?.label ?? envId}`;
  if (!model || !env) {
    return {
      ...base(query, "unknown"),
      headline: "ALGM does not know that door",
      body: `There is no door "${envId}" on model "${modelId}" in the atlas.`,
      teach: teachFor(cap),
      alternatives: [],
      honestyNote: "Nothing matched, so no door was chosen.",
      steps: ["Pick a model and a door from the atlas."],
    };
  }
  return verdictFor(model, env, cap, query);
}
