#!/bin/sh
# Bring Honesty Local and the Honesty Tab Watch extension into ALGM, from GitHub only.
#
# HONESTY stays its own repo and its own entity. ALGM carries an exact copy of the
# files it needs, so one ALGM download runs with nothing else to install.
# This script copies those files, unchanged, from one commit of the HONESTY repo,
# and writes honesty/SOURCE.json with the commit and each file's SHA-256.
#
#   sh scripts/sync-honesty.sh            # newest commit on main
#   sh scripts/sync-honesty.sh 760f978    # one exact commit
#
# HONESTY_REPO picks the repo (default: The-ChristmanAI-Project/HONESTY on GitHub).
# It never reads a local folder: the copy always comes from a fresh clone.
#
# One change is made on purpose, and only one: the extension's display name.
# ALGM's copy shows in Chrome as "ALGM Tab Watch", so it can be told apart from
# "Honesty Tab Watch" loaded from HONESTY. SOURCE.json keeps the upstream SHA-256 of
# those files under "files" and the renamed SHA-256 under "renamed", and the tests
# check that undoing the rename gives back the upstream file exactly.
set -eu

cd "$(dirname "$0")/.."
REPO="${HONESTY_REPO:-The-ChristmanAI-Project/HONESTY}"
REF="${1:-main}"
DEST=honesty

# Every file ALGM carries, by its path inside the HONESTY repo.
FILES="LICENSE
honesty-local/honesty.py
honesty-local/bench.py
honesty-local/honesty-extension/manifest.json
honesty-local/honesty-extension/background.js
honesty-local/honesty-extension/catalog.js
honesty-local/honesty-extension/popup.html
honesty-local/honesty-extension/popup.js"

# The display name, in the two files that show it.
RENAMED="honesty-local/honesty-extension/manifest.json
honesty-local/honesty-extension/popup.html"

rename() {
  sed -e 's/Honesty Tab Watch/ALGM Tab Watch/g' -e 's/HONESTY · CHROME TABS/ALGM · CHROME TABS/g' "$1" >"$1.tmp"
  mv "$1.tmp" "$1"
}

WORK="$(mktemp -d "${TMPDIR:-/tmp}/algm-honesty-sync.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

git clone --quiet --filter=blob:none --no-checkout "https://github.com/$REPO.git" "$WORK/src"
git -C "$WORK/src" checkout --quiet "$REF"
COMMIT="$(git -C "$WORK/src" rev-parse HEAD)"
DATE="$(git -C "$WORK/src" log -1 --format=%cI)"

sha() {
  if command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | cut -d' ' -f1; else sha256sum "$1" | cut -d' ' -f1; fi
}

{
  printf '{\n  "repo": "%s",\n  "commit": "%s",\n  "committed": "%s",\n  "files": {\n' "$REPO" "$COMMIT" "$DATE"
  first=1
  echo "$FILES" | while IFS= read -r f; do
    [ -f "$WORK/src/$f" ] || { echo "HONESTY $COMMIT has no $f" >&2; exit 1; }
    mkdir -p "$DEST/$(dirname "$f")"
    cp "$WORK/src/$f" "$DEST/$f"
    [ "$first" -eq 1 ] || printf ',\n'
    first=0
    printf '    "%s": "%s"' "$f" "$(sha "$DEST/$f")"
  done
  printf '\n  },\n  "renamed": {\n'
  first=1
  echo "$RENAMED" | while IFS= read -r f; do
    rename "$DEST/$f"
    [ "$first" -eq 1 ] || printf ',\n'
    first=0
    printf '    "%s": "%s"' "$f" "$(sha "$DEST/$f")"
  done
  printf '\n  }\n}\n'
} >"$WORK/SOURCE.json"
mv "$WORK/SOURCE.json" "$DEST/SOURCE.json"

echo "ALGM now carries HONESTY $COMMIT from github.com/$REPO"
