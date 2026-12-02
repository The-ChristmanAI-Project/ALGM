import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tabWatchReportedAt } from "../honesty-local.ts";

/**
 * ALGM carries Honesty Local and the Honesty Tab Watch extension inside it, so one ALGM
 * download runs with nothing else to install. HONESTY stays its own repo: the copy in
 * honesty/ is taken unchanged from one commit there, and these checks hold it to that.
 */

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const HONESTY = join(ROOT, "honesty");
const source = JSON.parse(readFileSync(join(HONESTY, "SOURCE.json"), "utf8")) as {
  repo: string;
  commit: string;
  files: Record<string, string>;
  renamed: Record<string, string>;
};

/** Undo the one intended change, the extension's display name, to get the upstream text back. */
function upstream(text: string): string {
  return text
    .replaceAll("ALGM Tab Watch", "Honesty Tab Watch")
    .replaceAll("ALGM · CHROME TABS", "HONESTY · CHROME TABS");
}

const sha256 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");

test("the copy names the HONESTY repo on GitHub and one exact commit", () => {
  assert.match(source.repo, /^[\w.-]+\/HONESTY$/);
  assert.match(source.commit, /^[0-9a-f]{40}$/);
});

test("every carried file is exactly the file at that commit, apart from the display name", () => {
  for (const [path, sum] of Object.entries(source.files)) {
    const file = join(HONESTY, path);
    assert.ok(existsSync(file), `honesty/${path} is missing`);
    if (path in source.renamed) {
      const text = readFileSync(file, "utf8");
      assert.equal(sha256(text), source.renamed[path], `honesty/${path} changed beyond the rename`);
      assert.equal(
        sha256(upstream(text)),
        sum,
        `honesty/${path} differs from HONESTY beyond the name`,
      );
    } else {
      assert.equal(sha256(readFileSync(file)), sum, `honesty/${path} no longer matches HONESTY`);
    }
  }
  for (const path of Object.keys(source.renamed)) {
    assert.ok(path in source.files, `${path} is renamed but not carried`);
  }
});

test("ALGM's copy shows in Chrome as ALGM Tab Watch, so it can be told from Honesty Tab Watch", () => {
  const manifest = JSON.parse(
    readFileSync(join(HONESTY, "honesty-local/honesty-extension/manifest.json"), "utf8"),
  ) as { name: string; action: { default_title: string } };
  assert.equal(manifest.name, "ALGM Tab Watch");
  assert.equal(manifest.action.default_title, "ALGM Tab Watch");
  const popup = readFileSync(join(HONESTY, "honesty-local/honesty-extension/popup.html"), "utf8");
  assert.match(popup, /ALGM · CHROME TABS/);
  assert.doesNotMatch(popup, /HONESTY · CHROME TABS/);
});

test("ALGM carries Honesty Local, Tab Watch, and Honesty's Apache 2.0 license", () => {
  for (const path of [
    "LICENSE",
    "honesty-local/honesty.py",
    "honesty-local/bench.py",
    "honesty-local/honesty-extension/manifest.json",
    "honesty-local/honesty-extension/background.js",
  ]) {
    assert.ok(path in source.files, `${path} is not carried`);
  }
  assert.match(readFileSync(join(HONESTY, "LICENSE"), "utf8"), /Apache License\s+Version 2\.0/);
});

test("Tab Watch reports to Honesty Local on 127.0.0.1:8787", () => {
  const manifest = JSON.parse(
    readFileSync(join(HONESTY, "honesty-local/honesty-extension/manifest.json"), "utf8"),
  ) as { manifest_version: number; host_permissions: string[] };
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.host_permissions.includes("http://127.0.0.1:8787/*"));
});

test("startup.sh starts the Honesty Local inside ALGM before ALGM, and names the Tab Watch folder", () => {
  const sh = readFileSync(join(ROOT, "startup.sh"), "utf8");
  const honesty = sh.indexOf("python3 honesty/honesty-local/honesty.py --no-browser");
  const algm = sh.indexOf("npm run dev");
  assert.ok(honesty > 0, "startup.sh does not start honesty/honesty-local/honesty.py");
  assert.ok(algm > honesty, "Honesty Local must start before ALGM");
  assert.match(sh, /http:\/\/127\.0\.0\.1:8787\/api\/status/);
  assert.match(sh, /honesty\/honesty-local\/honesty-extension/);
});

test("the sync script copies from GitHub, never from a folder on the computer", () => {
  const sync = readFileSync(join(ROOT, "scripts/sync-honesty.sh"), "utf8");
  assert.match(sync, /git clone [^\n]*"https:\/\/github\.com\/\$REPO\.git"/);
  for (const path of [...Object.keys(source.files), ...Object.keys(source.renamed)]) {
    assert.ok(sync.includes(path), `sync-honesty.sh does not handle ${path}`);
  }
});

test("what Honesty Local writes when ALGM starts it is never committed", () => {
  const ignore = readFileSync(join(ROOT, ".gitignore"), "utf8");
  for (const f of ["honesty-ledger.json", "conductor-hook.json", "conductor-outbox.json"]) {
    assert.ok(ignore.includes(`honesty/honesty-local/${f}`), `${f} is not ignored`);
  }
});

test("the carried Honesty Local passes its own self-test", (t) => {
  const python = spawnSync("python3", ["--version"]);
  if (python.status !== 0) return t.skip("python3 is not on this computer");
  const run = spawnSync("python3", ["honesty.py", "--self-test"], {
    cwd: join(HONESTY, "honesty-local"),
    encoding: "utf8",
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  assert.match(run.stdout, /self-test ok/);
});

test("Tab Watch counts as on only for a recent report", () => {
  const now = Date.parse("2026-12-02T04:00:00Z");
  assert.equal(tabWatchReportedAt(null, now), null);
  assert.equal(tabWatchReportedAt({ ok: true }, now), null);
  assert.equal(tabWatchReportedAt({ receivedAt: "2026-12-02T03:50:00Z" }, now), null);
  assert.equal(
    tabWatchReportedAt({ receivedAt: "2026-12-02T03:59:00Z" }, now),
    Date.parse("2026-12-02T03:59:00Z"),
  );
});
