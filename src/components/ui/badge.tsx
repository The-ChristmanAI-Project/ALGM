import type { ComponentProps } from "react";
import { badgeClass, type Tone } from "./variants.ts";

export function Badge({ tone, className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return <span className={badgeClass(tone, className)} {...props} />;
}
