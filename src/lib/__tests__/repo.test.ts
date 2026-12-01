import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Checks on the repository itself: what ships in it, and what it must never say.
 * They read every text file in the repo except dependencies, build output and the lockfile.
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SKIP_DIRS = new Set(["node_modules", "dist", ".git"]);
const SKIP_FILES = new Set(["package-lock.json"]);
const TEXT = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".json",
  ".md",
  ".html",
  ".css",
  ".svg",
  ".yml",
  ".sh",
  "",
]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return SKIP_DIRS.has(name) ? [] : files(path);
    return SKIP_FILES.has(name) || !TEXT.has(extname(name)) ? [] : [path];
  });
}

const ALL = files(ROOT).map((path) => ({
  path: relative(ROOT, path),
  text: readFileSync(path, "utf8"),
}));
const SELF = relative(ROOT, fileURLToPath(import.meta.url));

/** Words this file must check for but must not contain, assembled from parts. */
const word = (...parts: string[]) => parts.join("");

/** Files that match `pattern`. This file is left out unless `withSelf`, because it holds the patterns. */
function offenders(pattern: RegExp, only?: (path: string) => boolean, withSelf = false): string[] {
  return ALL.filter(
    (f) => (withSelf || f.path !== SELF) && (!only || only(f.path)) && pattern.test(f.text),
  ).map((f) => f.path);
}

/** Source with its comments taken out, so a comment saying "nothing is seeded" is not read as seeding. */
function code(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

test("the repo has files to check", () => {
  assert.ok(ALL.some((f) => f.path === "package.json"));
  assert.ok(ALL.some((f) => f.path.startsWith("src/routes/")));
});

test("no file names the vendor that was removed", () => {
  // The two names are assembled here so that this file does not contain them either.
  const names = new RegExp(
    `\\b(${word("gr", "ok")}|${word("x", "ai")}|${word("x", "\\.ai")})\\b`,
    "i",
  );
  assert.deepEqual(offenders(names, undefined, true), []);
});

test("nothing claims to explain a verdict somewhere else, or to send it anywhere", () => {
  assert.deepEqual(offenders(/explain with|sends? the verdict|leaves the device — it sends/i), []);
});

test("the only network address in the app is Honesty Local on 127.0.0.1:8787", () => {
  const urls = ALL.filter(
    (f) => f.path.startsWith("src/") && !f.path.includes("__tests__"),
  ).flatMap((f) =>
    [...code(f.text).matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => `${f.path}: ${m[0]}`),
  );
  assert.deepEqual(urls, ["src/lib/honesty-local.ts: http://127.0.0.1:8787"]);
});

test("nothing listens on every interface", () => {
  assert.deepEqual(offenders(/0\.0\.0\.0/), []);
});

test("dev and preview both run on 127.0.0.1:9099 and refuse to move", () => {
  const vite = readFileSync(join(ROOT, "vite.config.ts"), "utf8");
  assert.match(vite, /const HOST = "127\.0\.0\.1";/);
  assert.match(vite, /const PORT = 9099;/);
  assert.match(vite, /server: \{ host: HOST, port: PORT, strictPort: true \}/);
  assert.match(vite, /preview: \{ host: HOST, port: PORT, strictPort: true \}/);
});

test("the package is ALGM's own, with no builder template name", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { name: string };
  assert.equal(pkg.name, "algm");
  assert.deepEqual(offenders(/app-builder|\/workspace\b/), []);
});

test("forbidden words stay out", () => {
  for (const w of [word("heur", "istic"), word("harn", "ess"), word("Advanced ", "Level")]) {
    assert.deepEqual(offenders(new RegExp(`\\b${w}`, "i"), undefined, true), [], w);
  }
});

test("no stand-ins: nothing seeded, sampled or placeholder ships in the app", () => {
  const hits = ALL.filter((f) => f.path.startsWith("src/") && !f.path.includes("__tests__"))
    .filter((f) =>
      /\b(seed|seeded|demo data|sample data|placeholder data|mock)\b/i.test(code(f.text)),
    )
    .map((f) => f.path);
  assert.deepEqual(hits, []);
});

test("the README's counts match the atlas", async () => {
  const { MODELS, CAPABILITY_IDS, atlasDoors } = await import("../catalog.ts");
  const readme = readFileSync(join(ROOT, "README.md"), "utf8");
  assert.ok(
    readme.includes(
      `${MODELS.length} models and ${atlasDoors().length} doors across ${CAPABILITY_IDS.length} capabilities`,
    ),
    "README.md states a different number of models, doors or capabilities than the atlas holds",
  );
});
