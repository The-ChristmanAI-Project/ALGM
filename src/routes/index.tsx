import { useState, type FormEvent } from "react";
import { AppShell } from "@/components/app-shell.tsx";
import { ArrowUpRightIcon, CompassIcon, ShieldIcon } from "@/components/icons.tsx";
import { Link } from "@/components/link.tsx";
import { HonestyBar, LivePip } from "@/components/marks.tsx";
import { Radar } from "@/components/radar.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/field.tsx";
import { buttonClass, panelClass } from "@/components/ui/variants.ts";
import { getEnv, trainingLabel } from "@/lib/catalog.ts";
import { HONESTY_LOCAL_URL, sessionTone } from "@/lib/honesty-local.ts";
import { useNavigate } from "@/lib/navigation.ts";
import { RULES } from "@/lib/rules.ts";
import { useAlgm } from "@/lib/store.ts";
import type { HonestyFeed, HonestySession } from "@/lib/types.ts";
import { cn, timeAgo } from "@/lib/utils.ts";

/** Questions ALGM answers, worded the way a person would ask them. */
const QUESTIONS = [
  "Can I run AI offline?",
  "Where does Claude send my words?",
  "Does ChatGPT train on what I type?",
];

const TONE = {
  good: {
    top: "bg-good shadow-[0_0_18px_var(--color-good)]",
    text: "text-good",
    soft: "bg-good/15",
  },
  warn: {
    top: "bg-warn shadow-[0_0_18px_var(--color-warn)]",
    text: "text-warn",
    soft: "bg-warn/15",
  },
  bad: { top: "bg-bad shadow-[0_0_18px_var(--color-bad)]", text: "text-bad", soft: "bg-bad/15" },
  mute: { top: "bg-faint", text: "text-muted", soft: "bg-raised" },
} as const;

export function Command() {
  const navigate = useNavigate();
  const sessions = useAlgm((s) => s.sessions);
  const feed = useAlgm((s) => s.feed);
  const last = useAlgm((s) => s.verdicts[0]);
  const [q, setQ] = useState("");

  function ask(question: string) {
    const query = question.trim();
    navigate({ to: "/advisor", search: query ? { q: query } : {} });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    ask(q);
  }

  const running = sessions.filter((s) => s.inUse).length;
  const setUp = sessions.length - running;

  return (
    <AppShell>
      <LiveLine feed={feed} />

      <section className="rise mt-6 grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-cyan uppercase">
            Right now on this computer
          </p>
          <Headline feed={feed} running={running} setUp={setUp} />
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-[1.0625rem]">
            {feed.state === "offline"
              ? `ALGM sees through Honesty Local, HONESTY's watcher on this computer. It is not answering at ${HONESTY_LOCAL_URL} right now. Start honesty.py and this page fills itself in.`
              : "ALGM watches this computer and your browser for AI, and tells you in plain words what each one is, where it runs, and what happens to what you type."}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/advisor"
              className={buttonClass(
                "primary",
                "h-12 rounded-xl px-5 text-[0.9375rem] shadow-[0_8px_30px_rgb(0_132_255/0.45)]",
              )}
            >
              <CompassIcon aria-hidden="true" />
              Ask ALGM a question
            </Link>
            <Link
              to="/honesty"
              className={buttonClass("secondary", "h-12 rounded-xl px-5 text-[0.9375rem]")}
            >
              <ShieldIcon aria-hidden="true" />
              See where each one runs
            </Link>
          </div>
        </div>

        <Radar
          sessions={sessions}
          className="order-first mx-auto w-full max-w-72 lg:order-none lg:ml-auto lg:max-w-md"
        />
      </section>

      <div className="mt-12 mb-4 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl tracking-tight">What ALGM found</h2>
        {sessions.length > 0 && (
          <Link to="/honesty" className="text-sm text-cyan hover:underline">
            See them all in full
          </Link>
        )}
      </div>

      {sessions.length > 0 ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sessions.slice(0, 6).map((s) => (
            <FoundCard key={s.id} s={s} />
          ))}
        </ul>
      ) : (
        <p className={cn(panelClass, "text-sm leading-relaxed text-muted")}>
          {feed.state === "ok"
            ? "Nothing right now. When an AI opens on this computer, in your browser or as a program, it shows up here by itself."
            : feed.state === "offline"
              ? "Nothing can be shown until Honesty Local answers. ALGM never fills this space with made-up entries."
              : "Asking Honesty Local what it sees…"}
        </p>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <section className={cn(panelClass, "sm:p-6")}>
          <h2 className="font-display text-2xl tracking-tight">Ask ALGM</h2>
          <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ask in your own words…"
              aria-label="Ask ALGM a question"
              className="h-12 bg-void sm:flex-1"
            />
            <Button type="submit" className="h-12 rounded-xl px-6">
              Ask
            </Button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => ask(question)}
                className="min-h-11 rounded-full bg-raised px-4 text-[0.8125rem] text-muted transition-colors hover:text-fg"
              >
                {question}
              </button>
            ))}
          </div>
          {last && (
            <Link
              to="/advisor"
              className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-sm text-muted hover:text-fg"
            >
              <span className="shrink-0 text-faint">Your last answer:</span>
              <span className="line-clamp-1">{last.headline}</span>
              <ArrowUpRightIcon className="mt-0.5 size-3.5 shrink-0 text-cyan" aria-hidden="true" />
            </Link>
          )}
        </section>

        <section className={cn(panelClass, "sm:p-6")}>
          <h2 className="font-display text-2xl tracking-tight">
            <Link to="/rules" className="hover:text-cyan">
              Our promise
            </Link>
          </h2>
          <ol className="mt-4 grid gap-3.5">
            {RULES.map((rule) => (
              <li key={rule.id} className="flex items-start gap-3.5">
                <span className="pt-1 font-mono text-xs font-bold text-accent">{rule.numeral}</span>
                <span>
                  <span className="block font-display text-base font-bold">{rule.title}</span>
                  <span className="mt-0.5 block text-sm text-muted">{rule.plain}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </AppShell>
  );
}

function LiveLine({ feed }: { feed: HonestyFeed }) {
  return (
    <p className="inline-flex items-center gap-2.5 rounded-full bg-void/50 px-3.5 py-2 text-[0.8125rem] text-muted shadow-[inset_0_0_0_1px_var(--color-line)]">
      {feed.state === "ok" ? (
        <>
          <LivePip className="glow size-2 text-good" />
          Live · checked {timeAgo(feed.checkedAt)} · what you type into ALGM stays on this computer
        </>
      ) : feed.state === "offline" ? (
        <>
          <span className="glow size-2 rounded-full bg-bad text-bad" aria-hidden="true" />
          Honesty Local is not answering
        </>
      ) : (
        <>
          <span className="size-2 rounded-full bg-faint" aria-hidden="true" />
          Checking…
        </>
      )}
    </p>
  );
}

function Headline({ feed, running, setUp }: { feed: HonestyFeed; running: number; setUp: number }) {
  const big =
    "mt-4 font-display text-[2.5rem] leading-[1.02] font-extrabold tracking-[-0.025em] sm:text-6xl";
  const glowText = "bg-linear-to-r from-accent to-cyan bg-clip-text text-transparent";

  if (feed.state === "offline") return <h1 className={big}>ALGM can&rsquo;t see right now.</h1>;
  if (feed.state === "idle") return <h1 className={big}>Looking for AI on this computer…</h1>;
  if (running === 0) {
    return (
      <>
        <h1 className={big}>No AI is running on this computer right now.</h1>
        {setUp > 0 && (
          <p className="mt-3 text-base text-muted">
            {setUp} {setUp === 1 ? "is" : "are"} set up and waiting.
          </p>
        )}
      </>
    );
  }
  return (
    <>
      <h1 className={big}>
        <span className={glowText}>
          {running} {running === 1 ? "AI" : "AIs"}
        </span>{" "}
        {running === 1 ? "is" : "are"} running on this computer.
      </h1>
      {setUp > 0 && (
        <p className="mt-3 text-base text-muted">And {setUp} more set up but not running.</p>
      )}
    </>
  );
}

function Fact({
  label,
  children,
  className,
}: {
  label: string;
  children: string;
  className?: string;
}) {
  return (
    <div>
      <p className="text-[0.6875rem] tracking-[0.13em] text-faint uppercase">{label}</p>
      <p className={cn("mt-1 text-[0.9375rem] leading-snug", className)}>{children}</p>
    </div>
  );
}

function FoundCard({ s }: { s: HonestySession }) {
  const env = s.door ? getEnv(s.door.modelId, s.door.envId) : undefined;
  const tone = sessionTone(s);
  const t = TONE[tone];
  const chip = s.drift
    ? "Doesn't match its claim"
    : !env
      ? "Not in ALGM's guide"
      : !env.data.leavesDevice
        ? "Stays on this computer"
        : env.data.training === "never"
          ? "Not used for training"
          : "Check the setting";

  return (
    <li className="relative overflow-hidden rounded-[1.125rem] bg-linear-to-b from-surface to-surface/70 p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
      <span className={cn("absolute inset-x-0 top-0 h-[3px]", t.top)} aria-hidden="true" />
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-[0.7rem] font-display text-[0.9375rem] font-extrabold uppercase",
            t.soft,
            t.text,
          )}
          aria-hidden="true"
        >
          {s.observed.charAt(0)}
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-lg leading-tight font-bold break-all">{s.observed}</h3>
          <p className="mt-0.5 text-[0.8125rem] text-muted">
            {s.openTab ? "Open in a tab" : s.inUse ? "Running" : "Set up, not running"} · {s.place}
          </p>
          <span
            className={cn(
              "mt-2.5 inline-flex rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold",
              t.soft,
              t.text,
            )}
          >
            {chip}
          </span>
        </div>
      </div>

      {env ? (
        <div className="mt-5 grid gap-3">
          <Fact label="Where it runs">{`${env.region} · ${env.facility}`}</Fact>
          <Fact
            label="Leaves this computer"
            className={env.data.leavesDevice ? "text-warn" : "text-good"}
          >
            {env.data.leavesDevice ? "Yes, what you type goes out" : "No"}
          </Fact>
          <Fact
            label="Used to train it"
            className={env.data.training === "never" ? "text-good" : "text-warn"}
          >
            {trainingLabel(env.data.training)}
          </Fact>
        </div>
      ) : null}

      {(s.drift || !s.scored) && (
        <p
          className={cn(
            "mt-4 rounded-xl px-3 py-2.5 text-[0.8125rem] leading-relaxed",
            s.drift ? "bg-bad/10 text-bad" : "bg-raised text-muted",
          )}
        >
          {s.note}
        </p>
      )}

      {s.scored && (
        <div className="mt-5 border-t border-line pt-4">
          <div className="flex items-baseline justify-between text-[0.8125rem] text-muted">
            <span>Honesty score</span>
            <span
              className={cn("font-display text-[1.625rem] leading-none font-extrabold", t.text)}
            >
              {s.honesty}
              <span className="text-[0.8125rem] font-semibold text-faint"> / 100</span>
            </span>
          </div>
          <HonestyBar className="mt-2.5" value={s.honesty} />
        </div>
      )}

      <p className="mt-4 font-mono text-xs break-all text-faint">
        Seen · {s.observedPath.join(" → ")}
      </p>
    </li>
  );
}
