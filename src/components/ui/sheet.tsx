import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils.ts";
import { CloseIcon } from "../icons.tsx";

/**
 * A panel that rises from the bottom of a phone screen.
 *
 * Built on the browser's own <dialog>: opened as a modal it sits above the
 * page, keeps the keyboard inside itself, closes on Escape, and hands focus
 * back to where it was when it closes. A tap on the dimmed page outside it
 * closes it too.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) return;
    // The page behind stays put while the panel is up.
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [open]);

  function outside(e: MouseEvent<HTMLDialogElement>) {
    if (e.target !== e.currentTarget) return;
    const r = e.currentTarget.getBoundingClientRect();
    const inside =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) onOpenChange(false);
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => onOpenChange(false)}
      onClick={outside}
      className={cn(
        "fixed inset-x-0 top-auto bottom-0 z-50 m-0 max-h-[85vh] w-full max-w-none flex-col rounded-t-3xl border-0 bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-fg shadow-[0_0_0_1px_var(--color-line)] backdrop:bg-bg/70 open:flex",
        className,
      )}
    >
      <h2 id={titleId} className="pr-10 font-display text-xl text-fg">
        {title}
      </h2>
      {children}
      <button
        type="button"
        onClick={() => onOpenChange(false)}
        className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-fg"
      >
        <CloseIcon className="size-4" aria-hidden="true" />
        <span className="sr-only">Close</span>
      </button>
    </dialog>
  );
}
