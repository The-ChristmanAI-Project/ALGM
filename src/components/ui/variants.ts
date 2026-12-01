import { cn } from "@/lib/utils.ts";

export type Tone = "mute" | "good" | "warn" | "bad" | "accent";

const TONES: Record<Tone, string> = {
  mute: "bg-raised text-muted",
  good: "bg-good/15 text-good",
  warn: "bg-warn/15 text-warn",
  bad: "bg-bad/15 text-bad",
  accent: "bg-accent/15 text-accent",
};

export function badgeClass(tone: Tone = "mute", className?: string): string {
  return cn(
    "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium tracking-wide",
    TONES[tone],
    className,
  );
}

export type ButtonVariant = "primary" | "secondary" | "outline" | "danger";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-fg hover:opacity-90",
  secondary:
    "bg-raised text-fg shadow-[0_0_0_1px_var(--color-line)] hover:shadow-[0_0_0_1px_var(--color-line-strong)]",
  outline: "bg-transparent text-fg shadow-[0_0_0_1px_var(--color-line)] hover:bg-raised",
  danger: "bg-bad/15 text-bad hover:bg-bad/25",
};

/** Button look, shared by real buttons and by links that read as buttons. */
export function buttonClass(variant: ButtonVariant = "primary", className?: string): string {
  return cn(
    "inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap",
    "transition-[opacity,transform,background-color,color,box-shadow] duration-150 ease-out active:not-disabled:scale-[0.97]",
    "disabled:pointer-events-none disabled:opacity-40",
    "focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none",
    "[&_svg]:size-4 [&_svg]:shrink-0",
    VARIANTS[variant],
    className,
  );
}

export const panelClass = "rounded-2xl bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)] sm:p-5";
