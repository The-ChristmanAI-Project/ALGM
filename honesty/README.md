# Honesty, inside ALGM

ALGM is nothing without Honesty. ALGM reads what Honesty Local sees; it does not watch anything itself. So ALGM carries Honesty inside it, and one ALGM download runs with nothing else to install.

HONESTY is still its own entity and its own repo. Some people run Honesty alone, some run ALGM. These files are an exact copy of Honesty Local and the Honesty Tab Watch extension, taken from one commit of the HONESTY repo on GitHub and never edited here. honesty/SOURCE.json names the repo, the commit, and the SHA-256 of every file, and ALGM's tests fail if any file here stops matching it.

HONESTY is licensed under the Apache License 2.0. Its license travels with the copy, in honesty/LICENSE.

## What is here

- honesty-local/honesty.py and honesty-local/bench.py: Honesty Local, one Python 3 program with the standard library only. It listens on 127.0.0.1:8787.
- honesty-local/honesty-extension: Honesty Tab Watch, the Chrome extension that tells Honesty Local which AI sites are open in browser tabs.

## How ALGM starts it

`sh startup.sh` (or `npm start`) starts Honesty Local from this folder on 8787 if nothing is answering there yet, then ALGM on 9099. If Honesty is already running on its own, ALGM leaves it alone and reads it.

When Honesty Local runs from here, it writes its ledger next to honesty.py, as it always does. Those files stay on the computer and are never committed.

## The one step for Tab Watch

Chrome does not let any program install an extension by itself. Load it once, by hand:

1. Open chrome://extensions in Chrome.
2. Turn on Developer mode, top right.
3. Click Load unpacked and pick the honesty/honesty-local/honesty-extension folder inside ALGM.

If Tab Watch is already loaded from a HONESTY folder, that works too. Keep only one copy loaded.

## Updating

To carry a newer Honesty, run this from the ALGM folder. It clones HONESTY from GitHub, copies the same files unchanged, and rewrites SOURCE.json:

```
sh scripts/sync-honesty.sh
```

Give it a commit to pin an exact one: `sh scripts/sync-honesty.sh 760f978`. After loading a newer Tab Watch, press reload on its card in chrome://extensions.
