import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, Radar } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell, PageHeader } from "@/components/app-shell.tsx";
import { HonestyBar, LivePip } from "@/components/marks.tsx";
import { RulesGrid } from "@/components/rules-grid.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/field.tsx";
import { panelClass } from "@/components/ui/variants.ts";
import { atlasDoors, getEnv, honestyTone } from "@/lib/catalog.ts";
import { HONESTY_LOCAL_URL } from "@/lib/honesty-local.ts";
import { heldCount, useAlgm } from "@/lib/store.ts";
import { formatBytes, timeAgo } from "@/lib/utils.ts";

export const Route = createFileRoute("/")({ component: Command });

const REFRESH_MS = 15_000;

function Command() {
  const navigate = useNavigate();
  const watch = useAlgm((s) => s.watch);
  const sessions = useAlgm((s) => s.sessions);
  const feed = useAlgm((s) => s.feed);
  const refresh = useAlgm((s) => s.refreshSessions);
  const verdicts = useAlgm((s) => s.verdicts);
  const [q, setQ] = useState("");

  useEffect(() => {
    void refresh();
    const t = setInterval(() => void refresh(), REFRESH_MS);
    return () => clearInterval(t);
  }, [refresh]);

  const doors = atlasDoors().length;
  const drift = sessions.filter((s) => s.drift).length;
  const held = watch.filter((w) => w.status === "held");
  const last = verdicts[0];

  function submit(e: FormEvent) {
    e.preventDefault();
    const query = q.trim();
    void navigate({ to: "/advisor", search: query ? { q: query } : {} });
  }

  return (
    <AppShell>
      <PageHeader
        kicker="Command"
        title="Know the door before you walk through it."
        lede="ALGM runs on this computer. It reads what Honesty Local sees in use here, sets it beside a written atlas of doors, and tells you what each door can do and where the words go. It does not encrypt the path. It does not lock you out. It will not tell you a chat website can swarm."
      />

      <RulesGrid compact />

      <form onSubmit={submit} className="mt-8 mb-8 flex flex-col gap-3 sm:flex-row">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="I want to swarm with Claude"
          aria-label="What do you want to do"
          className="sm:flex-1"
        />
        <Button type="submit">Ask the advisor</Button>
      </form>

      <section className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat
          label="Doors in the atlas"
          value={doors}
          hint="Written into this release. Not live."
        />
        <Stat
          label="Honesty drift"
          value={drift}
          hint="Atlas claim and observed path disagree"
          warn={drift > 0}
        />
        <Stat
          label="Held on Watch"
          value={heldCount(watch)}
          hint="Pasted and not yet opened"
          warn={held.length > 0}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className={`${panelClass} lg:col-span-3`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl">Live origin</h2>
            <Link to="/honesty" className="text-xs text-accent hover:underline">
              Honesty
            </Link>
          </div>
          {feed.state === "idle" && <p className="text-sm text-muted">Asking Honesty Local…</p>}
          {feed.state === "offline" && (
            <p className="text-sm text-warn">
              Honesty Local is not answering at {HONESTY_LOCAL_URL}. Nothing is shown here until it
              does.
            </p>
          )}
          {feed.state === "ok" && sessions.length === 0 && (
            <p className="text-sm text-muted">
              Honesty Local is connected and reports no model in use.
            </p>
          )}
          {sessions.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {sessions.slice(0, 6).map((s) => {
                const env = s.door ? getEnv(s.door.modelId, s.door.envId) : undefined;
                return (
                  <li key={s.id} className="rounded-xl bg-raised p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-medium break-all">
                          <LivePip />
                          {s.observed}
                        </p>
                        <p className="mt-1 font-mono text-xs text-muted">{s.observedPath.at(-1)}</p>
                      </div>
                      {s.drift ? (
                        <Badge tone="bad">Drift</Badge>
                      ) : s.scored ? (
                        <Badge tone={honestyTone(s.honesty)}>{s.honesty}</Badge>
                      ) : (
                        <Badge>Unscored</Badge>
                      )}
                    </div>
                    <p className="mt-2 text-xs tracking-[0.12em] text-faint uppercase">
                      {env ? `${env.label} · ${env.region}` : "No door in the atlas"}
                    </p>
                    {s.scored && <HonestyBar className="mt-3" value={s.honesty} />}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="grid content-start gap-6 lg:col-span-2">
          <section className={panelClass}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl">Held on Watch</h2>
              <Link to="/watch" className="text-xs text-accent hover:underline">
                Watch
              </Link>
            </div>
            {held.length === 0 ? (
              <p className="text-sm text-muted">Nothing is waiting to be opened.</p>
            ) : (
              <ul className="grid gap-2">
                {held.slice(0, 3).map((w) => (
                  <li key={w.id}>
                    <Link
                      to="/watch"
                      className="flex items-start gap-3 rounded-xl bg-raised px-3 py-3 hover:bg-raised/80"
                    >
                      <Radar className="mt-0.5 size-4 text-warn" aria-hidden="true" />
                      <span>
                        <span className="block text-sm">Pasted text, unread</span>
                        <span className="mt-1 block text-xs text-faint">
                          {formatBytes(w.bytes)} · {timeAgo(w.pastedAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={panelClass}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl">Last guidance</h2>
              <Link to="/advisor" className="text-xs text-accent hover:underline">
                Advisor
              </Link>
            </div>
            {last ? (
              <Link to="/advisor" className="block rounded-xl bg-raised p-3 hover:bg-raised/80">
                <p className="text-sm font-medium">{last.headline}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{last.body}</p>
              </Link>
            ) : (
              <p className="text-sm text-muted">
                Try “swarm with Claude”. ALGM will tell you the website cannot, then point at a door
                that can. It will not lock you out.
              </p>
            )}
            <Link
              to="/learn"
              className="mt-3 inline-flex items-center gap-1 text-xs text-accent hover:underline"
            >
              Learn the craft <ArrowUpRight className="size-3" aria-hidden="true" />
            </Link>
          </section>
        </div>
      </div>
    </AppShell>
  );
}

function Stat({
  label,
  value,
  hint,
  warn,
}: {
  label: string;
  value: number;
  hint: string;
  warn?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)]">
      <p className="text-xs tracking-[0.14em] text-muted uppercase">{label}</p>
      <p className={`mt-2 font-display text-3xl tabular-nums ${warn ? "text-warn" : "text-fg"}`}>
        {value}
      </p>
      <p className="mt-1 text-xs text-faint">{hint}</p>
    </div>
  );
}
