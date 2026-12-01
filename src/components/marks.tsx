import { honestyTone } from "@/lib/catalog.ts";
import { cn } from "@/lib/utils.ts";

/**
 * The ALGM mark: two endpoints and the node between them. The node is a
 * cushion-cut stone in Tiffany blue.
 */
export function AlgmMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("shrink-0", className)} fill="none" aria-hidden="true">
      <path
        d="M7 19.5 16 16 25 12.5"
        className="stroke-accent"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <rect
        x="4"
        y="17.5"
        width="5"
        height="5"
        rx="0.6"
        className="stroke-accent"
        strokeWidth="1.2"
      />
      <rect
        x="23"
        y="9.5"
        width="5"
        height="5"
        rx="0.6"
        className="stroke-accent"
        strokeWidth="1.2"
      />
      <g transform="rotate(45 16 16)">
        <rect x="11.6" y="11.6" width="8.8" height="8.8" rx="2.4" className="fill-stone" />
        <rect
          x="13.9"
          y="13.9"
          width="4.2"
          height="4.2"
          rx="1"
          stroke="#0b0c0e"
          strokeOpacity="0.35"
          strokeWidth="0.6"
        />
        <path
          d="M11.6 11.6 13.9 13.9M20.4 11.6 18.1 13.9M11.6 20.4 13.9 18.1M20.4 20.4 18.1 18.1"
          stroke="#0b0c0e"
          strokeOpacity="0.35"
          strokeWidth="0.6"
        />
      </g>
    </svg>
  );
}

const BAR: Record<"good" | "warn" | "bad", string> = {
  good: "bg-good",
  warn: "bg-warn",
  bad: "bg-bad",
};

/** A written honesty score, drawn as a bar. */
export function HonestyBar({ value, className }: { value: number; className?: string }) {
  const width = Math.max(4, Math.min(100, value));
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-raised", className)}
      role="img"
      aria-label={`Honesty ${value} out of 100`}
    >
      <div
        className={cn("h-full rounded-full", BAR[honestyTone(value)])}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

/** Shown only beside something Honesty Local reported just now. */
export function LivePip({ className }: { className?: string }) {
  return (
    <span
      className={cn("live-pip inline-block size-1.5 rounded-full bg-good", className)}
      aria-hidden="true"
    />
  );
}
