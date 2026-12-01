import type { Lesson } from "./types.ts";

export const LESSONS: Lesson[] = [
  {
    slug: "the-rules",
    title: "No gates. No off. No craziness.",
    kicker: "Covenant",
    minutes: 3,
    applies: ["every door in the atlas"],
    body: [
      "ALGM has three rules. They are not settings. They are not a plan. They cannot be switched off.",
      "No gates: ALGM never locks a door. It will not hide a model, demand a toggle, or refuse to show a path. If Claude on claude.ai cannot swarm, ALGM says so and names another door. You can still open the website. That is your call. ALGM is not a cop.",
      "No off: the advisor, the Honesty page and Watch stay on. There is no pause, no “don’t show this again,” no kill switch. If you do not want the answer, close the app.",
      "No craziness: no silent updates, no dark patterns, no pretending a consumer chat box is a swarm. When you paste a model card that is broken or lying, it is held. You open it. That is the whole of it.",
    ],
    takeaway:
      "Guidance without a gate, honesty without an off switch, and no theater. That is ALGM.",
  },
  {
    slug: "the-path",
    title: "Where a prompt actually goes",
    kicker: "Honesty",
    minutes: 4,
    applies: ["every hosted model"],
    body: [
      "When you type into a chat site, the text leaves the device. It hits an edge, then a control plane, then a cluster the vendor named in a policy three links deep. ALGM’s job is to say that path in plain language before you paste something you would not email to that company.",
      "“Private” on a marketing page usually means “not published to the internet.” It does not mean “never stored,” “never logged,” or “never routed through another country.” Those are three different claims. Ask for all three.",
      "On-device is the only path that does not leave. The moment you bolt on web search, a hosted fallback, or a sync folder, the claim is void for that turn.",
    ],
    takeaway:
      "Name the door (website, API, enterprise region, local runtime) before you name the model. The door is what decides the path.",
  },
  {
    slug: "swarms",
    title: "Why Claude will not swarm in the chat box",
    kicker: "Capability",
    minutes: 5,
    applies: ["claude-opus-4", "claude-sonnet-4", "gpt-5"],
    body: [
      "A swarm is several agents with jobs, a shared board, and a coordinator that decides who speaks. That coordinator is software you run. It is not a personality setting.",
      "claude.ai, ChatGPT, the Gemini app, and Le Chat are single-assistant products. They will not spawn workers because you typed “act as a swarm.” They may role-play one. Role-play is not a swarm: there is no isolation, no parallel tool use, no honest audit trail.",
      "The doors that can swarm are the ones that let you call the model many times: an API, a local runtime, or a coordinator you installed. ALGM will keep telling you this until it is boring. Boring is the point.",
    ],
    takeaway:
      "If the product has one text box and one reply, it cannot swarm. Move to an API or a local runtime, then write the loop.",
  },
  {
    slug: "on-device",
    title: "On-device versus “private cloud”",
    kicker: "Safety",
    minutes: 4,
    applies: ["llama-70b-local", "qwen-local", "deepseek-v3"],
    body: [
      "On-device means the weights and the inference live on hardware you can unplug. Ollama, LM Studio, a local vLLM box: those count. A vendor VPC in “your region” is still someone else’s computer with a better contract.",
      "Local open weights of DeepSeek or Qwen are a different product from the hosted chat with the same name. The atlas lists them as separate doors on purpose. Do not let the brand bleed across the path.",
      "The honesty drop on hosted DeepSeek is not a vibe. The prompts go to infrastructure in the PRC, and retention is not independently auditable from this device. If that is unacceptable, run the weights at home or pick another model.",
    ],
    takeaway:
      "Same name, two products. Always check whether the door is local or hosted before you paste.",
  },
  {
    slug: "training",
    title: "Training, logs, and the opt-out you forgot",
    kicker: "Honesty",
    minutes: 4,
    applies: ["gpt-5", "claude-opus-4", "gemini-2.5"],
    body: [
      "Three layers get confused constantly: training (weights may learn from you), retention (they keep a copy), and monitoring (a human or classifier may read it). A vendor can say “we do not train” and still keep logs for 30 days and still scan for abuse. That can be fine. It is not the same sentence.",
      "Consumer websites are usually opt-out. APIs and enterprise regions are usually never-train. If the work is sensitive, do not fight the consumer toggle: change the door.",
      "ALGM shows the training policy written in the atlas. Policies move and the atlas does not update itself, so check the vendor’s current terms. A pasted policy never rewrites a score.",
    ],
    takeaway:
      "For anything you would not put in a support ticket, use an API, an enterprise region, or a local runtime, not the free website.",
  },
  {
    slug: "right-model",
    title: "Picking the right model for the job",
    kicker: "Craft",
    minutes: 5,
    applies: ["claude-opus-4", "gpt-5", "llama-70b-local"],
    body: [
      "People collect subscriptions and then use the last tab they opened. That is how a swarm request ends up in claude.ai and a private medical note ends up in a consumer Gemini.",
      "A working default: local for anything that must not travel; the Claude API for tools and long reasoning; ChatGPT when you specifically need its agent or image tools; Vertex, Bedrock or Azure when the company already bought the region lock.",
      "ALGM’s advisor is deliberately blunt about this. It will not invent a capability so you feel successful. If that door cannot do the thing, it says so and points at the next one. It will not lock you out.",
    ],
    takeaway:
      "Choose the door first, the model second, the prompt third. Reverse that and you leak or you stall.",
  },
  {
    slug: "watch",
    title: "Why Watch holds a paste unread",
    kicker: "Watch",
    minutes: 3,
    applies: ["anything you paste"],
    body: [
      "Model cards, changelogs and policy pages make claims about what a model can do and where your words go. Some are wrong, some are cut off, and some are marketing.",
      "When you paste one into Watch, ALGM stores it unread, with its size and its SHA-256 fingerprint. It is not read until you open it, so a bad file does nothing just by landing.",
      "When you open it, ALGM checks it for a claim that contradicts the atlas, like a chat website that can swarm, and for signs that it is cut off. Then you clear it or quarantine it. A paste never changes the atlas.",
    ],
    takeaway: "A held paste is a feature. Open it, read the finding, then decide.",
  },
  {
    slug: "computer-use",
    title: "Computer use: the model with hands",
    kicker: "Capability",
    minutes: 4,
    applies: ["claude-opus-4", "claude-sonnet-4", "gpt-5"],
    body: [
      "Computer use is a desktop the model can click. It is not “write me a Selenium script.” If the door does not include that desktop, the model can only describe clicks.",
      "In the atlas, Claude’s computer use is an API and enterprise feature, and ChatGPT Agent is a plan-gated product surface. Neither is in the default website chat.",
      "Hands plus network is a data event. Everything on that desktop can leave. Treat computer-use sessions like sharing your screen with the vendor.",
    ],
    takeaway:
      "If you need hands, use the door that actually has a desktop. Then assume the screen is being read.",
  },
  {
    slug: "get-more",
    title: "Getting more out of the stack you already pay for",
    kicker: "Craft",
    minutes: 5,
    applies: ["claude-opus-4", "gpt-5", "llama-70b-local"],
    body: [
      "Most waste is about the door: using a website when you needed an API, using a 70B local model for a two-line rewrite, using hosted DeepSeek for a private repo.",
      "Give each model a job. For example: local Llama drafts against private files; the Opus API does computer use and careful tools; ChatGPT only when you want its agent.",
      "Write the job down. Then ask the advisor before you open a new tab. Two extra seconds. Fewer impossible requests. Fewer quiet leaks.",
    ],
    takeaway:
      "The stack you have is enough if you stop asking the wrong door to be a different product.",
  },
];

export function getLesson(slug: string): Lesson | undefined {
  return LESSONS.find((l) => l.slug === slug);
}
