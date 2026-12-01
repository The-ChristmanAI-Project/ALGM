import type { ComponentProps } from "react";
import { cn } from "@/lib/utils.ts";

const FIELD =
  "w-full rounded-md bg-raised px-3 text-sm text-fg shadow-[0_0_0_1px_var(--color-line)] placeholder:text-faint focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(FIELD, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(FIELD, "min-h-28 py-2.5", className)} {...props} />;
}
