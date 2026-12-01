import { AppShell, PageHeader } from "@/components/app-shell.tsx";
import { Link } from "@/components/link.tsx";
import { buttonClass } from "@/components/ui/variants.ts";

/** Shown for any address that is not one of ALGM's pages. */
export function NotFound() {
  return (
    <AppShell>
      <PageHeader kicker="Not found" title="There is no page at that address." />
      <Link to="/" className={buttonClass("secondary")}>
        Back to Command
      </Link>
    </AppShell>
  );
}
