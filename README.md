# ALGM, Advanced Learning Guidance Management

Know the door before you walk through it.

Ask what you want to do, for example "I want to swarm with Claude", and ALGM tells you whether that model, at that door, can do it. Not whether the brand can. Not whether the marketing says so. Whether that door can.

ALGM runs on this computer. It answers from a written atlas of 8 models and 16 doors across 13 capabilities. It reads what Honesty Local, HONESTY's watcher, sees in use on this computer and sets it beside that atlas. Nothing you type into ALGM leaves the computer.

## The three rules, which are not settings

- No gates: ALGM never locks a door. It tells you where the door goes.
- No off: the advisor, the Honesty page and Watch cannot be switched off.
- No craziness: no silent updates, no dark patterns, no pretend swarms.

ALGM does not encrypt, tunnel or block traffic. It tells you the path so you can choose a different door.

## Running it

Needs Node 22 or newer.

```
npm ci
npm run dev
```

Then open http://127.0.0.1:9099. Or run `sh startup.sh`, which starts the dev server only if nothing is already answering on 9099, and prints the log if it fails.

Commands:

- `npm run dev`: dev server on 127.0.0.1:9099
- `npm run build`: the built app, as static files in dist/
- `npm run preview`: serve dist/ on 127.0.0.1:9099
- `npm test`: every test in src/lib/**tests**
- `npm run typecheck`: TypeScript, strict, over src and vite.config.ts
- `npm run lint`: ESLint
- `npm run check`: all four of the above in order, stopping at the first failure
- `npm run format`: Prettier

Both the dev server and the preview listen on 127.0.0.1 only, on port 9099, and fail rather than move if the port is taken.

For the Honesty page and the live origin on Command, start Honesty Local from the HONESTY repo (honesty-local/honesty.py). It serves what it sees at http://127.0.0.1:8787/api/models. That address is the only network call ALGM makes.

## The atlas

The atlas is written by hand into this release, in src/lib/catalog.ts. It is not live: it does not fetch vendor terms or model lists, and the app says so wherever it shows it. Check the vendor's current terms before you lean on an entry.

Models: Claude Opus 4 and Claude Sonnet 4 (Anthropic), GPT-5 (OpenAI), Gemini 2.5 Pro (Google), Llama 3.3 70B run locally, Qwen 2.5 72B run locally, Mistral Large, and DeepSeek V3.

Capabilities: multi-agent swarm, tool use, computer use, vision, image generation, video generation, voice, code execution, web search, long context, fine-tune, offline, on-device.

Every door states every capability as yes, limited or no, never blank. Every door carries a data policy: whether the path leaves the device, the training stance, retention, subprocessors, and a written honesty score from 0 to 100 with the reason for it. The score is a written judgement, not a measurement.

## The pages

- Command: the doors in the atlas, honesty drift, what is held on Watch, and the live origin from Honesty Local.
- Advisor: type a question or pick a model, door and capability. You get a verdict (allowed, partial, not this door, the doors that can, the path, or not placed), the reason, steps, and other doors that can do it. It is worked out on this computer.
- Honesty: every model Honesty Local reports in use or configured, shown by the name Honesty Local gave it, with the observed path beside the atlas claim and drift where they disagree.
- Learn: short briefings.
- Rules: the three rules.
- Stack: every door in the atlas.
- Watch: paste a model card, changelog or policy excerpt. It is held unread with its size and SHA-256. Opening it checks it for a claim that contradicts the atlas and for signs it is cut off. Clear it or quarantine it. A paste never changes the atlas.

## What it is not

- It does not make a model more capable. A chat website will not grow a swarm because you asked.
- It does not protect traffic. No encryption, no tunnel, no blocking. Naming the path is the product.
- It does not watch anything itself. Honesty Local does the watching; ALGM reads it.
- The advisor matches words, not meaning. The same question always gets the same answer, and a question it cannot place gets "not placed" rather than a guess.

## For maintainers

The line that must hold: ALGM does not overclaim. The tests in src/lib/**tests** hold it, among other things:

- No consumer website is credited with a swarm, full or partial.
- On-device and offline are granted only to a local runtime.
- A local runtime never claims to leave the device; a hosted door never claims to stay.
- A picked door is answered about that exact door, every model, every door, every capability.
- Alternatives only point at doors that can do it, and never back at the door just ruled on.
- A blocked verdict reads as a refusal.
- A model Honesty Local reports is named as an atlas model only when it is that exact model, version included. A Sonnet 5 session is never shown as Sonnet 4.
- The only network address in the app is 127.0.0.1:8787.
- Watch fingerprints are real SHA-256, and nothing reads a paste until it is opened.

Never route a picked door back through text matching. The label "Anthropic API" names Opus's "anthropic" alias as strongly as "Sonnet 4" names Sonnet, so a question about Sonnet once came back answered about Opus. adviseStructured uses the ids directly.

To add a model or door: give each door a label, kind, region, facility, notes, all thirteen capability levels, and a full data policy with an honesty score and the reason for it. Keep aliases lowercase. The catalog tests check all of it.

Before any commit, run `npm run check`. All four steps, every time.

Layout:

- src/lib/catalog.ts: the atlas and its lookups
- src/lib/advisor.ts: question to verdict
- src/lib/text.ts: whole-word matching
- src/lib/honesty-local.ts: the link to Honesty Local and how its rows meet the atlas
- src/lib/watch.ts: holding, fingerprinting and checking pastes
- src/lib/store.ts: what ALGM keeps in this browser
- src/lib/types.ts: the shapes
- src/routes: Command, Advisor, Honesty, Learn, Rules, Stack, Watch
- src/components: the shell, the mark, the verdict card, the small UI pieces
