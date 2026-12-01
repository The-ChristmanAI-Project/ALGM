/**
 * ALGM's style helper.
 *
 * Every box and button carries a list of Tailwind style words. `cn` joins the
 * lists it is given, drops the empty ones, and settles clashes: when two words
 * set the same thing (two heights, two text sizes, two background colors), the
 * one given later wins and the earlier one is taken out. That is how a caller
 * overrides a built-in look: `buttonClass("outline", "h-9")` comes out with h-9,
 * not with both h-9 and the button's own h-11.
 *
 * Words under a variant are their own thing: `hover:bg-raised` does not clash
 * with `bg-raised`, only with another `hover:bg-…`. Words this file does not
 * know are kept as they are.
 */

export type ClassPart = string | false | null | undefined;

/** Words that are a whole setting on their own. */
const WHOLE: Record<string, string> = {
  block: "display",
  "inline-block": "display",
  inline: "display",
  flex: "display",
  "inline-flex": "display",
  grid: "display",
  "inline-grid": "display",
  hidden: "display",
  contents: "display",
  table: "display",
  "flow-root": "display",
  static: "position",
  fixed: "position",
  absolute: "position",
  relative: "position",
  sticky: "position",
  "sr-only": "sr",
  "not-sr-only": "sr",
  uppercase: "text-transform",
  lowercase: "text-transform",
  capitalize: "text-transform",
  "normal-case": "text-transform",
  truncate: "text-overflow",
  "text-ellipsis": "text-overflow",
  "text-clip": "text-overflow",
  "tabular-nums": "num-spacing",
  "proportional-nums": "num-spacing",
  shrink: "shrink",
  grow: "grow",
  transition: "transition",
  border: "border-w",
  "border-t": "border-w-t",
  "border-r": "border-w-r",
  "border-b": "border-w-b",
  "border-l": "border-w-l",
  "border-x": "border-w-x",
  "border-y": "border-w-y",
  rounded: "rounded",
  "rounded-t": "rounded-t",
  "rounded-r": "rounded-r",
  "rounded-b": "rounded-b",
  "rounded-l": "rounded-l",
  shadow: "shadow",
  ring: "ring-width",
  outline: "outline",
  underline: "decoration-line",
  "no-underline": "decoration-line",
};

/** Words that start with one of these set that thing. Longest first, so min-w wins over min. */
const HEADS = [
  "pointer-events",
  "underline-offset",
  "backdrop-blur",
  "line-clamp",
  "grid-cols",
  "grid-rows",
  "col-span",
  "row-span",
  "overflow-x",
  "overflow-y",
  "whitespace",
  "rounded-t",
  "rounded-r",
  "rounded-b",
  "rounded-l",
  "border-t",
  "border-r",
  "border-b",
  "border-l",
  "border-x",
  "border-y",
  "transition",
  "duration",
  "overflow",
  "tracking",
  "inset-x",
  "inset-y",
  "leading",
  "opacity",
  "rounded",
  "content",
  "justify",
  "space-x",
  "space-y",
  "outline",
  "border",
  "cursor",
  "select",
  "shadow",
  "stroke",
  "shrink",
  "bottom",
  "min-w",
  "max-w",
  "min-h",
  "max-h",
  "gap-x",
  "gap-y",
  "items",
  "place",
  "order",
  "scale",
  "break",
  "inset",
  "right",
  "delay",
  "aspect",
  "grow",
  "self",
  "flex",
  "size",
  "text",
  "font",
  "fill",
  "ring",
  "ease",
  "left",
  "gap",
  "top",
  "bg",
  "px",
  "py",
  "pt",
  "pr",
  "pb",
  "pl",
  "ps",
  "pe",
  "mx",
  "my",
  "mt",
  "mr",
  "mb",
  "ml",
  "ms",
  "me",
  "p",
  "m",
  "w",
  "h",
  "z",
];

const FONT_SIZE = /^(xs|sm|base|lg|\d*xl)$/;
const LENGTH = /^\[(length:|[\d.]+(px|rem|em|%|vh|vw|dvh|ch)\]|calc\(|max\(|min\(|clamp\()/;
const WIDTH = /^(\d+|\[[\d.]+px\])$/;

/** The thing a style word sets (without its variants), or undefined if this file does not know it. */
export function groupOf(word: string): string | undefined {
  const w = word.replace(/^!/, "").replace(/^-/, "");
  const whole = WHOLE[w];
  if (whole) return whole;

  const head = HEADS.find((h) => w.startsWith(`${h}-`));
  if (!head) return undefined;
  const rest = w.slice(head.length + 1);

  switch (head) {
    case "flex":
      if (/^(row|col|row-reverse|col-reverse)$/.test(rest)) return "flex-direction";
      if (/^(wrap|wrap-reverse|nowrap)$/.test(rest)) return "flex-wrap";
      return "flex";
    case "text":
      if (FONT_SIZE.test(rest) || LENGTH.test(rest)) return "font-size";
      if (/^(left|center|right|justify|start|end)$/.test(rest)) return "text-align";
      return "text-color";
    case "font":
      return /^(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/.test(rest)
        ? "font-weight"
        : "font-family";
    case "bg":
      if (/^(fixed|local|scroll)$/.test(rest)) return "bg-attachment";
      if (/^(cover|contain|auto)$/.test(rest)) return "bg-size";
      if (/^(no-)?repeat/.test(rest)) return "bg-repeat";
      return "bg-color";
    case "ring":
      return WIDTH.test(rest) ? "ring-width" : "ring-color";
    case "stroke":
      return WIDTH.test(rest) ? "stroke-width" : "stroke-color";
    case "border":
      if (/^(solid|dashed|dotted|double|none|hidden)$/.test(rest)) return "border-style";
      if (WIDTH.test(rest)) return "border-w";
      return "border-color";
    case "border-t":
    case "border-r":
    case "border-b":
    case "border-l":
    case "border-x":
    case "border-y":
      return `${WIDTH.test(rest) ? "border-w" : "border-color"}-${head.slice(-1)}`;
    default:
      return head;
  }
}

const PADDING = ["p", "px", "py", "pt", "pr", "pb", "pl", "ps", "pe"];
const MARGIN = ["m", "mx", "my", "mt", "mr", "mb", "ml", "ms", "me"];

/**
 * When a word in the left group is added, earlier words in these groups go too.
 * Some words set several things at once: a text size carries its own line
 * height, sr-only sets size, padding, margin, position and overflow, line-clamp
 * sets display and overflow, and flex-1 sets grow and shrink.
 */
const CLEARS: Record<string, string[]> = {
  "font-size": ["leading"],
  sr: [
    "position",
    "w",
    "h",
    "size",
    ...PADDING,
    ...MARGIN,
    "overflow",
    "overflow-x",
    "overflow-y",
    "whitespace",
    "border-w",
  ],
  "line-clamp": ["display", "overflow", "overflow-x", "overflow-y"],
  flex: ["grow", "shrink"],
  p: ["px", "py", "pt", "pr", "pb", "pl", "ps", "pe"],
  px: ["pr", "pl", "ps", "pe"],
  py: ["pt", "pb"],
  m: ["mx", "my", "mt", "mr", "mb", "ml", "ms", "me"],
  mx: ["mr", "ml", "ms", "me"],
  my: ["mt", "mb"],
  size: ["w", "h"],
  inset: ["inset-x", "inset-y", "top", "right", "bottom", "left"],
  "inset-x": ["right", "left"],
  "inset-y": ["top", "bottom"],
  gap: ["gap-x", "gap-y"],
  rounded: ["rounded-t", "rounded-r", "rounded-b", "rounded-l"],
  "border-w": ["border-w-t", "border-w-r", "border-w-b", "border-w-l", "border-w-x", "border-w-y"],
  "border-w-x": ["border-w-r", "border-w-l"],
  "border-w-y": ["border-w-t", "border-w-b"],
  overflow: ["overflow-x", "overflow-y"],
};

/** Splits a word into its variants (up to the last ':' outside brackets) and the rest. */
function split(word: string): [string, string] {
  let depth = 0;
  let cut = -1;
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    if (c === "[" || c === "(") depth++;
    else if (c === "]" || c === ")") depth--;
    else if (c === ":" && depth === 0) cut = i;
  }
  return cut < 0 ? ["", word] : [word.slice(0, cut + 1), word.slice(cut + 1)];
}

/** Joins style words, drops empty parts, and lets a later word win a clash. */
export function cn(...parts: ClassPart[]): string {
  const words = parts
    .filter((p): p is string => typeof p === "string" && p.length > 0)
    .join(" ")
    .split(/\s+/)
    .filter(Boolean);

  const kept: (string | undefined)[] = [];
  const at = new Map<string, number>();

  for (const word of words) {
    const [variants, base] = split(word);
    const group = groupOf(base);
    if (group) {
      const scope = `${variants}${base.startsWith("!") ? "!" : ""}`;
      for (const g of [group, ...(CLEARS[group] ?? [])]) {
        const earlier = at.get(scope + g);
        if (earlier !== undefined) {
          kept[earlier] = undefined;
          at.delete(scope + g);
        }
      }
      at.set(scope + group, kept.length);
    }
    kept.push(word);
  }
  return kept.filter((w): w is string => w !== undefined).join(" ");
}
