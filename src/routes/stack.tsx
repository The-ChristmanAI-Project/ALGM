import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell.tsx";
import { HonestyBar } from "@/components/marks.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { panelClass } from "@/components/ui/variants.ts";
import {
  ATLAS_NOTE,
  CAPABILITIES,
  CAPABILITY_IDS,
  MODELS,
  atlasDoors,
  honestyTone,
  trainingLabel,
} from "@/lib/catalog.ts";

export const Route = createFileRoute("/stack")({ component: StackPage });

function StackPage() {
  return (
    <AppShell>
      <PageHeader
        kicker="Stack"
        title="Every door ALGM knows."
        lede="Capabilities are per door: the website and the API are different doors. Each door carries a written honesty score and the reason for it. Nothing here can be switched off or hidden."
        action={
          <p className="text-xs text-muted tabular-nums">
            {MODELS.length} models · {atlasDoors().length} doors
          </p>
        }
      />

      <p className="mb-6 max-w-2xl rounded-xl bg-warn/10 px-4 py-3 text-sm text-warn">
        {ATLAS_NOTE}
      </p>

      <div className="grid gap-5">
        {MODELS.map((model) => (
          <article key={model.id} className={panelClass}>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl tracking-tight">{model.name}</h2>
              <Badge>{model.provider}</Badge>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{model.summary}</p>
            <p className="mt-2 font-mono text-[0.6875rem] text-faint">{model.origin}</p>

            <div className="mt-5 grid gap-3 lg:grid-cols-2">
              {model.environments.map((env) => (
                <div key={env.id} className="rounded-xl bg-raised p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{env.label}</p>
                    <Badge tone={honestyTone(env.data.honesty)}>Honesty {env.data.honesty}</Badge>
                  </div>
                  <p className="mt-1 font-mono text-[0.6875rem] text-faint">
                    {env.kind} · {env.facility}
                  </p>
                  <HonestyBar className="mt-3" value={env.data.honesty} />
                  <p className="mt-2 text-xs leading-relaxed text-muted">{env.notes}</p>
                  <p className="mt-2 text-xs text-faint">
                    {trainingLabel(env.data.training)} · {env.data.retention}
                  </p>
                  <p className="mt-1 text-xs text-faint">Why this score: {env.data.honestyWhy}</p>
                  <ul
                    className="mt-3 flex flex-wrap gap-1.5"
                    aria-label={`What ${env.label} can do`}
                  >
                    {CAPABILITY_IDS.map((cap) => {
                      const level = env.capabilities[cap] ?? "no";
                      if (level === "no") return null;
                      return (
                        <li key={cap}>
                          <Badge tone={level === "yes" ? "good" : "warn"}>
                            {CAPABILITIES[cap].label}
                            {level === "limited" ? " · partial" : ""}
                          </Badge>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted">
        Ready to test a path? Open the{" "}
        <Link to="/advisor" className="text-accent hover:underline">
          advisor
        </Link>
        .
      </p>
    </AppShell>
  );
}
