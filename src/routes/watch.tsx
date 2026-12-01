import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/field.tsx";
import { panelClass, type Tone } from "@/components/ui/variants.ts";
import { heldCount, useAlgm } from "@/lib/store.ts";
import type { WatchFinding, WatchItem, WatchStatus } from "@/lib/types.ts";
import { formatBytes, timeAgo } from "@/lib/utils.ts";

export const Route = createFileRoute("/watch")({ component: Watch });

const STATUS: Record<WatchStatus, { label: string; tone: Tone }> = {
  held: { label: "Held, unread", tone: "warn" },
  opened: { label: "Opened", tone: "accent" },
  cleared: { label: "Cleared", tone: "good" },
  quarantined: { label: "Quarantined", tone: "bad" },
};

const FINDING: Record<WatchFinding, Tone> = {
  contradiction: "bad",
  "cut-off": "warn",
  "no-contradiction": "good",
};

function Watch() {
  const items = useAlgm((s) => s.watch);
  const hold = useAlgm((s) => s.holdPaste);
  const [paste, setPaste] = useState("");
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!paste.trim() || busy) return;
    setBusy(true);
    const item = await hold(paste);
    setBusy(false);
    if (item) {
      setPaste("");
      setNotice(`Held unread: ${formatBytes(item.bytes)}, SHA-256 ${item.sha256.slice(0, 12)}…`);
    }
  }

  return (
    <AppShell>
      <PageHeader
        kicker="Watch"
        title="Pasted claims stay unread until you open them."
        lede="Paste a model card, changelog or policy excerpt. ALGM keeps it on this computer, unread, with its size and SHA-256 fingerprint. When you open it, ALGM checks it for a claim that contradicts the atlas and for signs it is cut off. A paste never changes the atlas."
        action={<p className="text-xs text-muted tabular-nums">{heldCount(items)} held</p>}
      />

      <section className={`${panelClass} mb-8`}>
        <label htmlFor="paste" className="font-display text-xl">
          Paste
        </label>
        <Textarea
          id="paste"
          className="mt-3"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder="Paste the text here"
        />
        <Button
          className="mt-3"
          variant="secondary"
          disabled={!paste.trim() || busy}
          onClick={() => void submit()}
        >
          {busy ? "Fingerprinting…" : "Hold it unread"}
        </Button>
        {notice && (
          <p className="mt-2 text-sm text-accent" role="status">
            {notice}
          </p>
        )}
      </section>

      {items.length === 0 ? (
        <p className="text-sm text-muted">
          Nothing on Watch. Items appear here only when you paste them.
        </p>
      ) : (
        <ul className="grid gap-4">
          {items.map((item) => (
            <WatchCard key={item.id} item={item} />
          ))}
        </ul>
      )}
    </AppShell>
  );
}

function WatchCard({ item }: { item: WatchItem }) {
  const open = useAlgm((s) => s.openPaste);
  const resolve = useAlgm((s) => s.resolvePaste);
  const status = STATUS[item.status];
  const check = item.check;

  return (
    <li className={panelClass}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={status.tone}>{status.label}</Badge>
        <span className="text-[0.6875rem] text-faint tabular-nums">
          {formatBytes(item.bytes)} · pasted {timeAgo(item.pastedAt)}
        </span>
      </div>
      <p className="mt-3 font-mono text-[0.6875rem] break-all text-faint">SHA-256 {item.sha256}</p>

      {check ? (
        <div className="mt-4 rounded-xl bg-raised p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={FINDING[check.finding]}>{check.title}</Badge>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-fg">{check.detail}</p>
          <pre className="mt-3 max-h-48 overflow-auto text-[0.6875rem] leading-relaxed whitespace-pre-wrap text-muted">
            {item.text.slice(0, 600)}
            {item.text.length > 600 ? "\n…" : ""}
          </pre>
          <p className="mt-3 text-sm text-muted">{check.recommendation}</p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">Not read yet. Open it to see what it claims.</p>
      )}

      {(item.status === "held" || item.status === "opened") && (
        <div className="mt-4 flex flex-wrap gap-2">
          {item.status === "held" && <Button onClick={() => open(item.id)}>Open it</Button>}
          <Button variant="secondary" onClick={() => resolve(item.id, "cleared")}>
            Clear
          </Button>
          <Button variant="danger" onClick={() => resolve(item.id, "quarantined")}>
            Quarantine
          </Button>
        </div>
      )}
    </li>
  );
}
