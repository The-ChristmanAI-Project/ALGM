/**
 * How ALGM reads a typed question.
 *
 * Matching is on whole words and whole phrases, never on letters inside a word.
 * Reading "see" inside "DeepSeek" once turned "where does DeepSeek send my data"
 * into a question about vision. An alias that ends in "*" is a word stem, so
 * "orchestrat*" matches "orchestrate" and "orchestration", but still only from
 * the start of a word.
 */

export function norm(s: string): string {
  return s.toLowerCase().replace(/[_/]+/g, " ").replace(/\s+/g, " ").trim();
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** True when `alias` appears in `normalised` as a whole word or phrase (or as a stem, with "*"). */
export function hasPhrase(normalised: string, alias: string): boolean {
  const stem = alias.endsWith("*");
  const core = norm(stem ? alias.slice(0, -1) : alias);
  if (!core) return false;
  const tail = stem ? "" : "(?![a-z0-9])";
  return new RegExp(`(?<![a-z0-9])${escape(core)}${tail}`).test(normalised);
}

/** How many of `aliases` the question names. */
export function countPhrases(normalised: string, aliases: readonly string[]): number {
  return aliases.filter((a) => hasPhrase(normalised, a)).length;
}
