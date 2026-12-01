import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell.tsx";
import { buttonClass } from "@/components/ui/variants.ts";

export const Route = createRootRoute({
  component: Outlet,
  notFoundComponent: NotFound,
});

function NotFound() {
  return (
    <AppShell>
      <PageHeader kicker="Not found" title="There is no page at that address." />
      <Link to="/" className={buttonClass("secondary")}>
        Back to Command
      </Link>
    </AppShell>
  );
}
