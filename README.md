# ALGM, Advanced Learning Guidance Management

![ALGM, know who's at your table](docs/algm-title.png)

Know who's at your table.

Ask what you want to do, for example "I want to swarm with Claude", and ALGM tells you whether that model, through that door, can do it. Not whether the brand can. Not whether the marketing says so. Whether that door can.

ALGM runs on your computer and nowhere else. Nothing you type into it leaves the computer. It answers from an AI guide written by hand into this release, and it shows the AI that Honesty Local, HONESTY's watcher, reports running on the computer, set beside that guide.

## How it works with HONESTY

ALGM does not watch anything itself. HONESTY does the watching, through Honesty Local, and ALGM reads what Honesty Local reports. ALGM is nothing without Honesty, so ALGM carries it inside: one ALGM download runs with nothing else to install.

- The honesty/ folder holds a copy of Honesty Local and the Tab Watch extension, taken from one commit of the HONESTY repo on GitHub, with Honesty's Apache 2.0 license. The one change is the extension's name: it shows in Chrome as ALGM Tab Watch, so it can be told from Honesty Tab Watch. honesty/SOURCE.json names the commit and every file's SHA-256, and the tests fail if any file drifts from it beyond that name. HONESTY stays its own repo; `sh scripts/sync-honesty.sh` brings in a newer commit. See honesty/README.md.
- `sh startup.sh` starts that Honesty Local on 127.0.0.1:8787, then ALGM. A Honesty that is already running on its own is left alone and read.
- ALGM Tab Watch needs one step by hand, because Chrome does not let any program add an extension by itself: open chrome://extensions, turn on Developer mode, click Load unpacked, and pick honesty/honesty-local/honesty-extension. The side panel and Where it runs show whether Tab Watch is reporting.

- ALGM asks Honesty Local at http://127.0.0.1:8787/api/models, and /api/tabs for the AI sites its tab extension matched, when it opens and again every 15 seconds. Those are the only network calls ALGM makes, and they never leave the computer.
- When HONESTY's browser tab extension is installed, Honesty Local reports which AI sites are open in browser tabs too. ALGM shows one as "Open in a tab" when nothing on the wire already covers that company. This is how Gemini shows: Google answers mail, search and Gemini from the same addresses, so the wire alone cannot tell Gemini apart.
- When Honesty Local is not running, ALGM shows nothing as running and says so. Nothing is made up or filled in.
- The side panel shows whether ALGM can see Honesty Local right now, on or off.

## The pages

- **Right now:** a radar of the AI Honesty Local sees on the computer, with a count of how many are running.
- **Ask ALGM:** type a question, or pick a model, a door and a capability. You get a verdict (allowed, partial, not this door, the doors that can, the path, or not placed), the reason, the steps, and other doors that can do it. It is worked out on the computer.
- **Where it runs:** every model Honesty Local reports in use or configured, shown by the name Honesty Local gave it, with the path it took beside what the AI guide says about that door.
- **AI guide:** every door in the guide, with what each one can do and what happens to your words there.
- **Learn:** short lessons on where a prompt goes, on-device versus cloud, training and logs, picking a model, and more.
- **Check a claim:** paste a model card, changelog or policy excerpt. It is held unread with its size and a SHA-256 fingerprint. Opening it checks it for a claim that contradicts the guide and for signs it was cut off. You can clear it or quarantine it. A paste never changes the guide.
- **Our promise:** the three rules below.

## Our promise, which is not a setting

- **No gates:** ALGM never locks a door. It tells you where the door goes.
- **No off:** Ask ALGM, Where it runs and Check a claim cannot be switched off.
- **No craziness:** no silent updates, no dark patterns, no pretend swarms.

These are written into the app, not stored as settings, so nothing can switch them off.

## The AI guide

The guide is written by hand, in src/lib/catalog.ts. Inside the app and the code it is also called the atlas. It is not live. It does not fetch anyone's terms or model lists, and the app says so wherever it shows the guide. Check the current terms before you lean on an entry.

It covers these models: Claude Opus 4, Claude Sonnet 4, GPT-5, Gemini 2.5 Pro, Grok, Mistral Large, DeepSeek V3, two that run on the computer, Llama 3.3 70B and Qwen 2.5 72B, Ollama itself, on the computer, on its cloud or as ollama.com in the browser, and NVIDIA NIM, on build.nvidia.com, through NVIDIA's API catalog, or as a container on the computer. In all, the guide holds 11 models and 24 doors across 13 capabilities. A door is one way in to a model, such as a chat website, an API, an enterprise cloud, or a runtime on the computer.

Capabilities: multi-agent swarm, tool use, computer use, vision, image generation, video generation, voice, code execution, web search, long context, fine-tune, offline, on-device.

Every door states every capability as yes, limited or no, never blank. Every door also carries a data policy: whether the path leaves the device, the training stance, how long words are kept, who else handles them, and an honesty score from 0 to 100 with the reason for it. The score is a written judgement, not a measurement.

A model that Honesty Local reports is named as a guide model only when it is that exact model, version included. A newer model the guide does not carry is shown by its own name with "This model is not in the atlas," and ALGM makes no claim about what it can do.

When the path Honesty Local saw is a different kind of door from the one the guide lists for that model, Where it runs marks it as Drift. The guide does not list every door, so that mark means the guide and the path disagree. It is not proof that anyone broke a promise.

## What it is not

- It does not make a model more capable. A chat website will not grow a swarm because you asked.
- It does not protect traffic. No encryption, no tunnel, no blocking. Naming the path is the product.
- It does not watch anything itself. Honesty Local does the watching; ALGM reads it.
- Ask ALGM matches words, not meaning. The same question always gets the same answer, and a question it cannot place gets "not placed" rather than a guess.

## What ALGM keeps

ALGM keeps its state in this browser only, under the key algm-v4. That includes your pastes on Check a claim. Clearing or quarantining a paste marks it, but keeps its text. The "Clear what ALGM stored here" button in the side panel erases everything ALGM stored.

## Running it

Needs Node 22 or newer, and Python 3 for Honesty Local.

The quickest way, from the ALGM folder:

```
sh startup.sh
```

It starts Honesty Local on 8787 and ALGM on 9099, each only if nothing is already answering there, installs ALGM's packages the first time, and prints the log if either fails. `npm start` does the same. Then open http://127.0.0.1:9099 and load Tab Watch once, as above.

To run ALGM's parts by hand:

```
npm ci
```

```
npm run dev
```

Then open http://127.0.0.1:9099. Started this way, Honesty Local is not started for you: run `python3 honesty/honesty-local/honesty.py --no-browser` too.

Commands:

- `npm run dev`: dev server on 127.0.0.1:9099
- `npm run build`: the built app, as static files in dist/
- `npm run preview`: serve dist/ on 127.0.0.1:9099
- `npm start`: Honesty Local and ALGM together, through startup.sh
- `npm run sync-honesty`: bring in Honesty Local and Tab Watch from the newest HONESTY commit on GitHub
- `npm test`: every test in src/lib/\_\_tests\_\_
- `npm run typecheck`: TypeScript, strict, over src and vite.config.ts
- `npm run lint`: ESLint
- `npm run check`: test, typecheck, lint and build in order, stopping at the first failure
- `npm run format`: Prettier

Both the dev server and the preview listen on 127.0.0.1 only, on port 9099, and fail rather than move if the port is taken.

To see anything on Right now and Where it runs, start Honesty Local from the HONESTY repo (honesty-local/honesty.py).

## What ALGM is built from

ALGM's own code does its store, its page router, its icons, its dialog and its class merging. It is built on React, Tailwind and Vite, and it ships the Inter font, which is under the SIL Open Font License (public/fonts/INTER-LICENSE.txt).

## For maintainers

The line that must hold: ALGM does not overclaim. The tests in src/lib/\_\_tests\_\_ hold it, among other things:

- No consumer website is credited with a swarm, full or partial.
- On-device and offline are granted only to a runtime on the computer.
- A runtime on the computer never claims to leave the device; a hosted door never claims to stay.
- A picked door is answered about that exact door, for every model, door and capability.
- Alternatives only point at doors that can do it, and never back at the door just ruled on.
- A blocked verdict reads as a refusal.
- A model Honesty Local reports is named as a guide model only when it is that exact model, version included. A Sonnet 5 session is never shown as Sonnet 4.
- The only network address in the app is 127.0.0.1:8787.
- Check a claim fingerprints are real SHA-256, and nothing reads a paste until it is opened.

Never route a picked door back through text matching. A door's label can match another model's alias as strongly as a model's own name does, so a question about Sonnet once came back answered about Opus. adviseStructured uses the ids directly.

To add a model or door: give each door a label, kind, region, facility, notes, all thirteen capability levels, and a full data policy with an honesty score and the reason for it. Keep aliases lowercase. The catalog tests check all of it.

Before any commit, run `npm run check`. All four steps, every time.

Layout:

- src/lib/catalog.ts: the AI guide and its lookups
- src/lib/advisor.ts: question to verdict, for Ask ALGM
- src/lib/text.ts: whole-word matching
- src/lib/honesty-local.ts: the link to Honesty Local and how its rows meet the guide
- src/lib/watch.ts: holding, fingerprinting and checking pastes, for Check a claim
- src/lib/store.ts and src/lib/shelf.ts: what ALGM keeps in this browser
- src/lib/navigation.ts: the page router
- src/lib/classes.ts: class merging
- src/lib/lessons.ts and src/lib/rules.ts: the Learn lessons and Our promise
- src/lib/types.ts: the shapes
- src/routes: Right now (index.tsx), Ask ALGM (advisor.tsx), Where it runs (honesty.tsx), AI guide (stack.tsx), Learn (learn.index.tsx, learn.$slug.tsx), Check a claim (watch.tsx), Our promise (rules.tsx)
- src/components: the shell, the radar, the marks, the verdict card, the icons and the small UI pieces
