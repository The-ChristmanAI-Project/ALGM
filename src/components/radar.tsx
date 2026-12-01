import { sessionTone } from "@/lib/honesty-local.ts";
import type { HonestySession } from "@/lib/types.ts";
import { cn } from "@/lib/utils.ts";

const DOT: Record<ReturnType<typeof sessionTone>, string> = {
  good: "text-good",
  warn: "text-warn",
  bad: "text-bad",
  mute: "text-faint",
};

/** A steady number from an id, so a dot keeps its place on the radar between checks. */
function spin(id: string): number {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
}

function isLocal(s: HonestySession): boolean {
  return s.observedPath.at(-1)?.endsWith("on this computer") ?? false;
}

function shorten(name: string): string {
  return name.length > 20 ? `${name.slice(0, 19)}…` : name;
}

/**
 * Every AI Honesty Local reported, as a dot around "you". Dots near the middle run
 * on this computer; dots on the outer rings answer from a datacenter. A filled dot
 * is in use now; a ring is only set up.
 */
export function Radar({ sessions, className }: { sessions: HonestySession[]; className?: string }) {
  const shown = sessions.slice(0, 8);
  return (
    <svg
      viewBox="-200 -200 400 400"
      className={cn("overflow-visible", className)}
      role="img"
      aria-label={
        shown.length
          ? `Radar: ${shown.map((s) => s.observed).join(", ")}`
          : "Radar: no AI seen right now"
      }
    >
      <defs>
        <radialGradient id="radar-core" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#0084ff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#0084ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="radar-cone" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#00f5ff" stopOpacity="0" />
          <stop offset="1" stopColor="#00f5ff" stopOpacity="0.34" />
        </linearGradient>
      </defs>
      <circle r="190" fill="url(#radar-core)" />
      <g fill="none" stroke="rgb(120 190 255 / 0.16)">
        <circle r="190" />
        <circle r="140" />
        <circle r="90" />
        <circle r="40" />
        <path d="M-190 0H190M0-190V190" strokeDasharray="2 6" />
      </g>
      <g className="radar-sweep">
        <path d="M0 0 L190 0 A190 190 0 0 0 134.4 -134.4 Z" fill="url(#radar-cone)" />
        <line
          x1="0"
          y1="0"
          x2="190"
          y2="0"
          className="glow stroke-cyan text-cyan"
          strokeWidth="2"
        />
      </g>

      {shown.map((s, i) => {
        // Dots are spread evenly around the circle so no two names sit on each other.
        const angle = -Math.PI / 2 + 0.6 + (i / Math.max(shown.length, 1)) * Math.PI * 2;
        const r = isLocal(s) ? 66 + spin(`${s.id}r`) * 18 : 120 + spin(`${s.id}r`) * 26;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        const label = shorten(s.observed);
        // The name sits centred over or under its dot, pulled in so it never leaves the radar.
        const half = label.length * 3.7;
        const lx = Math.max(-196 + half, Math.min(196 - half, x)) - x;
        return (
          <g
            key={s.id}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            className={DOT[sessionTone(s)]}
          >
            <circle r="17" fill="currentColor" opacity="0.13" />
            {s.inUse ? (
              <circle r="6.5" fill="currentColor" className="glow" />
            ) : (
              <circle r="6" fill="none" stroke="currentColor" strokeWidth="2.2" />
            )}
            <text
              x={lx.toFixed(1)}
              y={y < 0 ? -16 : 27}
              textAnchor="middle"
              className="fill-fg font-sans"
              fontSize="13"
              fontWeight="700"
            >
              {label}
            </text>
          </g>
        );
      })}

      <circle r="5" className="fill-accent" />
      <text
        y="-13"
        textAnchor="middle"
        className="fill-muted font-sans"
        fontSize="10.5"
        letterSpacing="1.5"
      >
        YOU
      </text>
    </svg>
  );
}
