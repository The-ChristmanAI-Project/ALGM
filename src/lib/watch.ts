import type { WatchCheck, WatchItem, WatchStatus } from "./types.ts";

/**
 * Watch holds text a person pasted: a model card, a changelog, a policy excerpt.
 *
 * Pasting stores the text unread, with its size and SHA-256. Nothing reads it
 * until the person opens it. Opening runs the check below. Neither step changes
 * the atlas: a paste can be cleared or quarantined, never applied.
 *
 * Watch starts empty. Nothing arrives on its own and nothing is seeded.
 */

const CONSUMER_SITES = ["claude.ai", "chatgpt", "gemini app", "le chat", "deepseek chat"];

/** Hex SHA-256 of the text as UTF-8, by the platform's own Web Crypto. */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Store a paste, unread. Returns undefined for an empty paste. */
export async function holdPaste(text: string, now = Date.now()): Promise<WatchItem | undefined> {
  if (!text.trim()) return undefined;
  return {
    id: crypto.randomUUID(),
    pastedAt: now,
    bytes: byteLength(text),
    sha256: await sha256Hex(text),
    text,
    status: "held",
  };
}

/**
 * Read a held paste and say what it is. This is the only place its contents are read.
 *
 * It looks for two things: a claim that a consumer chat website can swarm, which
 * contradicts the atlas's central rule, and signs that the text is cut off or a
 * placeholder. Anything else is noted as a paste with no contradiction found.
 */
export function checkPaste(text: string): WatchCheck {
  const raw = text.trim();
  const lower = raw.toLowerCase();

  const claimsSwarm = /\bswarm/.test(lower) && /\b(true|yes|enabled|supported)\b/.test(lower);
  const site = CONSUMER_SITES.find((s) => lower.includes(s));
  if (claimsSwarm && site) {
    return {
      finding: "contradiction",
      title: "Claims a swarm on a consumer website",
      detail: `The text says ${site} can swarm. A consumer chat website runs one assistant; a file saying otherwise does not change that.`,
      recommendation:
        "Quarantine it. If a vendor sent it, treat it as marketing, not a capability.",
    };
  }

  const cutOff =
    raw.length < 80 ||
    raw.endsWith("…") ||
    raw.endsWith("...") ||
    /\b(tbd|lorem ipsum|todo)\b/i.test(raw);
  if (cutOff) {
    return {
      finding: "cut-off",
      title: "Looks cut off or unfinished",
      detail:
        raw.length < 80
          ? `Only ${raw.length} characters. Too short to be a whole model card or policy.`
          : "It ends mid-sentence or carries placeholder words.",
      recommendation: "Paste the whole document, or quarantine this one.",
    };
  }

  return {
    finding: "no-contradiction",
    title: "No contradiction found",
    detail: "Nothing in it contradicts the atlas's rules. It is kept as a note.",
    recommendation: "Clear it when you are done with it. The atlas is never changed from a paste.",
  };
}

/** Open one held paste: the only step that reads it. Anything not held is left as it is. */
export function openWatchItem(items: WatchItem[], id: string): WatchItem[] {
  return items.map((w) =>
    w.id === id && w.status === "held" ? { ...w, status: "opened", check: checkPaste(w.text) } : w,
  );
}

/** Clear or quarantine a paste. This does not read it: a held paste can be quarantined unread. */
export function resolveWatchItem(
  items: WatchItem[],
  id: string,
  status: Extract<WatchStatus, "cleared" | "quarantined">,
): WatchItem[] {
  return items.map((w) => (w.id === id ? { ...w, status } : w));
}
