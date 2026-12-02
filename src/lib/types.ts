/** What one door can do with one capability. Never blank: a missing entry reads as "no". */
export type CapLevel = "yes" | "limited" | "no";

export type CapabilityId =
  | "swarm"
  | "tools"
  | "computer_use"
  | "vision"
  | "image_gen"
  | "video"
  | "voice"
  | "code_exec"
  | "web_search"
  | "long_context"
  | "fine_tune"
  | "offline"
  | "on_device";

/** The kind of door: a consumer website, a vendor API, an enterprise cloud region, or this computer. */
export type EnvKind = "web" | "api" | "local" | "enterprise";

export type TrainingPolicy = "never" | "opt_out" | "opt_in" | "default_on" | "unknown";

export type DataPolicy = {
  leavesDevice: boolean;
  training: TrainingPolicy;
  retention: string;
  subprocessors: string[];
  /** A written 0-100 judgement of how well the vendor's claim matches the path. Not a measurement. */
  honesty: number;
  honestyWhy: string;
};

/** One door into a model: where it runs and what it can do there. */
export type Environment = {
  id: string;
  label: string;
  kind: EnvKind;
  region: string;
  facility: string;
  capabilities: Partial<Record<CapabilityId, CapLevel>>;
  notes: string;
  data: DataPolicy;
};

export type Model = {
  id: string;
  name: string;
  short: string;
  family: string;
  provider: string;
  /** Lowercase words or phrases that name this model in a question. */
  aliases: string[];
  summary: string;
  origin: string;
  defaultEnv: string;
  environments: Environment[];
};

/**
 * allowed / limited / blocked: a named model at a named door, and what the atlas grants there.
 * doors: no model was named, so the answer is the list of doors that can do it.
 * privacy: a question about where the words go, answered from the door's data policy.
 * unknown: the question did not name anything the atlas knows.
 */
export type VerdictKind = "allowed" | "limited" | "blocked" | "doors" | "privacy" | "unknown";

export type Alternative = {
  modelId: string;
  envId: string;
  why: string;
  level: Exclude<CapLevel, "no">;
};

export type Verdict = {
  id: string;
  at: number;
  query: string;
  kind: VerdictKind;
  headline: string;
  body: string;
  teach: string;
  modelId?: string;
  envId?: string;
  capability?: CapabilityId;
  alternatives: Alternative[];
  honestyNote: string;
  steps: string[];
};

/** One row of HONESTY's GET /api/models, as honesty.py model_row() writes it. */
export type HonestyRow = {
  id: string;
  name: string;
  provider: string;
  where: "local" | "datacenter" | string;
  role: string;
  status: "in_use" | "configured" | "reachable" | string;
  source: string;
  host?: string | null;
  via?: string | null;
  at?: string | null;
};

/** An atlas door, by id. */
export type DoorRef = { modelId: string; envId: string };

/**
 * One model HONESTY reported in use or configured on this computer.
 *
 * `observed` is the name HONESTY gave, word for word. It is what the page shows as the model.
 * `atlasModelId` is set only when that exact model, version included, is in the atlas.
 * `door` is the atlas door the path came through, when the atlas has one of that kind.
 */
export type HonestySession = {
  id: string;
  observed: string;
  provider: string;
  atlasModelId?: string;
  door?: DoorRef;
  claimedOrigin: string;
  observedPath: string[];
  /** Honesty Local saw it answering just now, not only set up on this computer. */
  inUse: boolean;
  /** Where Honesty Local saw it, in a person's words: the program and the site, when it named them. */
  place: string;
  /** Seen as an AI site open in a browser tab by the Honesty tab watch, not on the wire. */
  openTab?: boolean;
  /** The door's written honesty score. Meaningless when `scored` is false. */
  honesty: number;
  scored: boolean;
  /** The atlas claim and the observed path disagree. */
  drift: boolean;
  note: string;
  at: number;
};

export type HonestyFeed =
  | { state: "idle" }
  | {
      state: "ok";
      checkedAt: number;
      lastScan: string | null;
      machine: string | null;
      /** When the Honesty Tab Watch extension last reported, if that was recent enough to count. */
      tabWatchAt: number | null;
    }
  | { state: "offline"; checkedAt: number; error: string };

/**
 * Watch: text pasted on this device is held unread. It is checked only when the person
 * opens it, and a paste never changes the atlas.
 */
export type WatchStatus = "held" | "opened" | "cleared" | "quarantined";

export type WatchFinding = "contradiction" | "cut-off" | "no-contradiction";

export type WatchCheck = {
  finding: WatchFinding;
  title: string;
  detail: string;
  recommendation: string;
};

export type WatchItem = {
  id: string;
  pastedAt: number;
  bytes: number;
  /** Hex SHA-256 of the pasted text, UTF-8. */
  sha256: string;
  text: string;
  status: WatchStatus;
  check?: WatchCheck;
};

export type Lesson = {
  slug: string;
  title: string;
  kicker: string;
  minutes: number;
  /** Atlas model ids, or a plain description of who the lesson is for. */
  applies: string[];
  body: string[];
  takeaway: string;
};
