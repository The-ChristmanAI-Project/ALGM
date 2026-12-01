import { Link } from "@tanstack/react-router";
import { CAPABILITIES, getEnv, getModel } from "@/lib/catalog.ts";
import type { Verdict, VerdictKind } from "@/lib/types.ts";
import { HonestyBar } from "./marks.tsx";
import { Badge } from "./ui/badge.tsx";
import { panelClass, type Tone } from "./ui/variants.ts";

const KIND: Record<VerdictKind, { label: string; tone: Tone }> = {
  allowed: { label: "Allowed", tone: "good" },
  limited: { label: "Partial", tone: "warn" },
  blocked: { label: "Not this door", tone: "bad" },
  doors: { label: "Doors", tone: "accent" },
  privacy: { label: "Path", tone: "accent" },
  unknown: { label: "Not placed", tone: "mute" },
};

/** A verdict, worked out on this computer from the atlas. Nothing on this card was sent anywhere. */
export function VerdictCard({ verdict }: { verdict: Verdict }) {
  const meta = KIND[verdict.kind];
  const model = verdict.modelId ? getModel(verdict.modelId) : undefined;
  const env = verdict.modelId && verdict.envId ? getEnv(verdict.modelId, verdict.envId) : undefined;

  return (
    <article className={panelClass} aria-live="polite">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={meta.tone}>{meta.label}</Badge>
        {verdict.capability && <Badge>{CAPABILITIES[verdict.capability].label}</Badge>}
        {model && (
          <span className="text-xs text-muted">
            {model.short}
            {env ? ` · ${env.label}` : ""}
          </span>
        )}
      </div>
      <h2 className="mt-3 font-display text-2xl leading-tight tracking-tight">
        {verdict.headline}
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">{verdict.body}</p>
      <p className="mt-4 border-l-2 border-accent/40 pl-3 text-sm leading-relaxed text-fg">
        {verdict.teach}
      </p>

      {verdict.alternatives.length > 0 && (
        <div className="mt-5">
          <p className="text-xs tracking-[0.14em] text-muted uppercase">Other doors</p>
          <ul className="mt-2 grid gap-2">
            {verdict.alternatives.map((a) => {
              const m = getModel(a.modelId);
              const e = getEnv(a.modelId, a.envId);
              return (
                <li key={`${a.modelId}-${a.envId}`} className="rounded-xl bg-raised px-3 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium">
                      {m?.short} · {e?.label}
                    </p>
                    <Badge tone={a.level === "yes" ? "good" : "warn"}>
                      {a.level === "yes" ? "Full" : "Partial"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{a.why}</p>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {verdict.steps.length > 0 && (
        <ol className="mt-5 list-decimal space-y-2 pl-4 text-sm leading-relaxed text-muted">
          {verdict.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}

      {env && (
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span>
              Honesty {env.data.honesty}
              <span className="text-faint"> · written in the atlas</span>
            </span>
            <Link to="/stack" className="text-accent hover:underline">
              See the door
            </Link>
          </div>
          <HonestyBar value={env.data.honesty} />
          <p className="mt-2 text-xs leading-relaxed text-faint">{verdict.honestyNote}</p>
        </div>
      )}

      <p className="mt-5 border-t border-line pt-4 text-xs text-faint">
        Worked out on this computer from the atlas. Nothing was sent anywhere.
      </p>
    </article>
  );
}
