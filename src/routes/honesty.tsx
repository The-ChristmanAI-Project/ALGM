import { AppShell, PageHeader } from "@/components/app-shell.tsx";
import { HonestyBar, LivePip } from "@/components/marks.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { panelClass } from "@/components/ui/variants.ts";
import { getEnv, getModel, trainingLabel } from "@/lib/catalog.ts";
import { HONESTY_LOCAL_URL } from "@/lib/honesty-local.ts";
import { useAlgm } from "@/lib/store.ts";
import type { HonestySession } from "@/lib/types.ts";
import { timeAgo } from "@/lib/utils.ts";

export function Honesty() {
  const sessions = useAlgm((s) => s.sessions);
  const feed = useAlgm((s) => s.feed);
  const refresh = useAlgm((s) => s.refreshSessions);
  const drift = sessions.filter((s) => s.drift);

  return (
    <AppShell>
      <PageHeader
        kicker="Where it runs"
        title="Where the agent is, and where the words go."
        lede="Every session here was reported by Honesty Local, HONESTY's watcher on this computer. The path comes from what it saw; the claim comes from the atlas. Each model is shown by the name Honesty Local gave it. When the watcher is not running this page is empty and says so."
        action={
          <Button variant="secondary" onClick={() => void refresh()}>
            Refresh
          </Button>
        }
      />

      <section className={`${panelClass} mb-8`}>
        <p className="text-[0.6875rem] tracking-[0.14em] text-muted uppercase">Honesty Local</p>
        {feed.state === "ok" && (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <LivePip />
            Connected at {HONESTY_LOCAL_URL}
            {feed.machine ? ` · ${feed.machine}` : ""}
            {feed.lastScan ? ` · last scan ${timeAgo(Date.parse(feed.lastScan))}` : ""}
          </p>
        )}
        {feed.state === "offline" && (
          <p className="mt-2 text-sm text-warn">
            Not connected. Honesty Local is not answering at {HONESTY_LOCAL_URL} ({feed.error}). It
            ships inside ALGM: run <code>sh startup.sh</code> in the ALGM folder, which starts
            Honesty Local and ALGM together, then refresh. Nothing is shown until it answers.
          </p>
        )}
        {feed.state === "idle" && <p className="mt-2 text-sm text-muted">Asking Honesty Local…</p>}

        <p className="mt-5 text-[0.6875rem] tracking-[0.14em] text-muted uppercase">Tab Watch</p>
        {feed.state === "ok" && feed.tabWatchAt !== null ? (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <LivePip />
            Reporting the AI sites open in Chrome · last report {timeAgo(feed.tabWatchAt)}
          </p>
        ) : feed.state === "idle" ? (
          <p className="mt-2 text-sm text-muted">Asking Honesty Local…</p>
        ) : (
          <div className="mt-2 text-sm text-warn">
            <p>
              Not reporting
              {feed.state === "offline" ? ", because Honesty Local is not answering" : ""}. ALGM Tab
              Watch is the Chrome extension that tells Honesty Local which AI sites are open in
              tabs. It ships inside ALGM, in the folder honesty/honesty-local/honesty-extension.
              Chrome only lets you add it by hand, once:
            </p>
            <ol className="mt-2 list-decimal pl-5 text-muted">
              <li>Open chrome://extensions in Chrome.</li>
              <li>Turn on Developer mode, top right.</li>
              <li>Click Load unpacked and pick that folder.</li>
            </ol>
          </div>
        )}
      </section>

      {drift.length > 0 && (
        <section className={`${panelClass} mb-8`}>
          <h2 className="font-display text-xl">Drift</h2>
          <p className="mt-1 text-sm text-muted">
            The atlas claim and the observed path do not agree.
          </p>
          <ul className="mt-4 grid gap-3">
            {drift.map((s) => (
              <li key={s.id} className="rounded-xl bg-raised p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium break-all">{s.observed}</p>
                  <Badge tone="bad">Drift</Badge>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">{s.note}</p>
                <Path claimed={s.claimedOrigin} hops={s.observedPath} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-4">
        <h2 className="font-display text-xl">Sessions</h2>
        {feed.state === "ok" && sessions.length === 0 && (
          <p className="text-sm text-muted">
            Honesty Local is connected and reports no model in use or configured right now.
          </p>
        )}
        {sessions.map((s) => (
          <SessionCard key={s.id} s={s} />
        ))}
      </section>
    </AppShell>
  );
}

function SessionCard({ s }: { s: HonestySession }) {
  const env = s.door ? getEnv(s.door.modelId, s.door.envId) : undefined;
  const named = s.atlasModelId ? getModel(s.atlasModelId) : undefined;
  return (
    <article className={panelClass}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-medium break-all">{s.observed}</h3>
        <span className="text-xs text-muted">· {s.provider}</span>
        {s.drift ? (
          <Badge tone="bad">Drift</Badge>
        ) : s.scored ? (
          <Badge tone="good">Path matches</Badge>
        ) : (
          <Badge>Unscored</Badge>
        )}
        <span className="ml-auto text-[0.6875rem] text-faint tabular-nums">{timeAgo(s.at)}</span>
      </div>
      <p className="mt-1 text-xs text-faint">
        {named ? `In the atlas as ${named.name}` : "This model is not in the atlas"}
        {env ? ` · door: ${env.label}` : " · no door in the atlas"}
      </p>
      <Path claimed={s.claimedOrigin} hops={s.observedPath} />
      {s.scored && <HonestyBar className="mt-3" value={s.honesty} />}
      <p className="mt-2 text-xs leading-relaxed text-muted">{s.note}</p>
      {env && (
        <p className="mt-2 text-[0.6875rem] text-faint">
          {trainingLabel(env.data.training)}
          {env.data.subprocessors.length
            ? ` · ${env.data.subprocessors.join(" · ")}`
            : " · no subprocessors"}
        </p>
      )}
    </article>
  );
}

function Path({ claimed, hops }: { claimed: string; hops: string[] }) {
  return (
    <div className="mt-3">
      <p className="text-[0.625rem] tracking-[0.12em] text-faint uppercase">Claimed · {claimed}</p>
      <p className="mt-1 font-mono text-[0.6875rem] leading-relaxed text-muted">
        Observed · {hops.join(" → ")}
      </p>
    </div>
  );
}
