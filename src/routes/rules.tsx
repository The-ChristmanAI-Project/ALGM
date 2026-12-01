import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/app-shell.tsx";
import { RulesGrid } from "@/components/rules-grid.tsx";
import { buttonClass, panelClass } from "@/components/ui/variants.ts";
import { RULES_LINE } from "@/lib/rules.ts";

export const Route = createFileRoute("/rules")({ component: RulesPage });

function RulesPage() {
  return (
    <AppShell>
      <PageHeader
        kicker="Rules"
        title={RULES_LINE}
        lede="These are not settings. They are not a plan. They are written into ALGM itself, so nothing in the app can switch them off."
      />

      <RulesGrid />

      <blockquote className={`${panelClass} mt-8 max-w-2xl`}>
        <p className="text-xs tracking-[0.14em] text-muted uppercase">The contract</p>
        <p className="mt-2 font-display text-xl leading-snug text-fg">
          Guidance without a gate. Honesty without an off switch. No theater.
        </p>
      </blockquote>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/advisor" className={buttonClass("primary")}>
          Ask the advisor
        </Link>
        <Link to="/learn/$slug" params={{ slug: "the-rules" }} className={buttonClass("secondary")}>
          Read the briefing
        </Link>
      </div>
    </AppShell>
  );
}
