import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell.tsx";
import { VerdictCard } from "@/components/verdict-card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/field.tsx";
import { panelClass } from "@/components/ui/variants.ts";
import { adviseStructured } from "@/lib/advisor.ts";
import { CAPABILITIES, CAPABILITY_IDS, MODELS, getModel } from "@/lib/catalog.ts";
import { useAlgm } from "@/lib/store.ts";
import type { CapabilityId } from "@/lib/types.ts";
import { cn } from "@/lib/utils.ts";

type Search = { q?: string };

export const Route = createFileRoute("/advisor")({
  validateSearch: (s: Record<string, unknown>): Search =>
    typeof s.q === "string" && s.q.trim() ? { q: s.q } : {},
  component: Advisor,
});

const EXAMPLES = [
  "swarm with Claude",
  "computer use on ChatGPT",
  "keep this on-device",
  "where does DeepSeek send my data",
  "fine-tune GPT on the API",
];

const FIRST = MODELS[0];

function Advisor() {
  const { q: incoming } = Route.useSearch();
  const ask = useAlgm((s) => s.ask);
  const remember = useAlgm((s) => s.remember);
  const verdicts = useAlgm((s) => s.verdicts);
  const lastId = useAlgm((s) => s.lastVerdictId);
  const [text, setText] = useState(incoming ?? "");
  const [modelId, setModelId] = useState(FIRST?.id ?? "");
  const [envId, setEnvId] = useState(FIRST?.defaultEnv ?? "");
  const [cap, setCap] = useState<CapabilityId>("swarm");
  const asked = useRef<string | undefined>(undefined);

  // A question handed over from Command is answered once, when it arrives.
  useEffect(() => {
    if (incoming && asked.current !== incoming) {
      asked.current = incoming;
      setText(incoming);
      ask(incoming);
    }
  }, [incoming, ask]);

  const current = verdicts.find((v) => v.id === lastId) ?? verdicts[0];
  const envs = getModel(modelId)?.environments ?? [];

  return (
    <AppShell>
      <PageHeader
        kicker="Advisor"
        title="Ask before you burn a session."
        lede="Name the move and the model. If that model, at that door, cannot do it, ALGM says so and points at another door. It will not lock you out of the one that cannot. Answers come from the atlas on this computer; nothing you type leaves it."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={panelClass}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(text);
            }}
          >
            <label htmlFor="question" className="text-xs tracking-[0.14em] text-muted uppercase">
              Ask in your words
            </label>
            <Textarea
              id="question"
              className="mt-3"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="swarm with Claude"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setText(ex);
                    ask(ex);
                  }}
                  className="h-11 rounded-full bg-raised px-3 text-xs text-muted hover:text-fg"
                >
                  {ex}
                </button>
              ))}
            </div>
            <Button type="submit" className="mt-4 w-full sm:w-auto">
              Check this path
            </Button>
          </form>

          <div className="mt-8 border-t border-line pt-5">
            <p className="text-xs tracking-[0.14em] text-muted uppercase">Or pick the door</p>
            <ChipRow
              label="Model"
              items={MODELS.map((m) => ({ id: m.id, label: m.short }))}
              value={modelId}
              onChange={(id) => {
                setModelId(id);
                setEnvId(getModel(id)?.defaultEnv ?? "");
              }}
            />
            <ChipRow
              label="Door"
              items={envs.map((e) => ({ id: e.id, label: e.label }))}
              value={envId}
              onChange={setEnvId}
            />
            <ChipRow
              label="Capability"
              items={CAPABILITY_IDS.map((id) => ({ id, label: CAPABILITIES[id].label }))}
              value={cap}
              onChange={(id) => setCap(id as CapabilityId)}
            />
            <Button
              variant="secondary"
              className="mt-4"
              disabled={!modelId || !envId}
              onClick={() => remember(adviseStructured(modelId, envId, cap))}
            >
              Check this door
            </Button>
          </div>
        </section>

        <div>
          {current ? (
            <VerdictCard verdict={current} />
          ) : (
            <div className={`${panelClass} text-sm text-muted`}>
              No verdict yet. Try “swarm with Claude”.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function ChipRow({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-xs text-faint">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={value === item.id}
            onClick={() => onChange(item.id)}
            className={cn(
              "h-11 rounded-full px-3 text-xs transition-colors duration-150",
              value === item.id ? "bg-accent text-accent-fg" : "bg-raised text-muted hover:text-fg",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
