import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  Compass,
  Layers,
  LayoutGrid,
  MoreHorizontal,
  Radar,
  Scale,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { heldCount, useAlgm } from "@/lib/store.ts";
import { cn } from "@/lib/utils.ts";
import { AlgmMark } from "./marks.tsx";
import { RulesLine } from "./rules-grid.tsx";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet.tsx";
import { buttonClass } from "./ui/variants.ts";

type NavItem = {
  to: "/" | "/advisor" | "/honesty" | "/learn" | "/rules" | "/stack" | "/watch";
  label: string;
  icon: LucideIcon;
};

const PRIMARY: NavItem[] = [
  { to: "/", label: "Command", icon: LayoutGrid },
  { to: "/advisor", label: "Advisor", icon: Compass },
  { to: "/honesty", label: "Honesty", icon: Shield },
  { to: "/learn", label: "Learn", icon: BookOpen },
];

const MORE: NavItem[] = [
  { to: "/rules", label: "Rules", icon: Scale },
  { to: "/stack", label: "Stack", icon: Layers },
  { to: "/watch", label: "Watch", icon: Radar },
];

function usePath(): string {
  return useRouterState({ select: (s) => s.location.pathname });
}

function isActive(path: string, to: string): boolean {
  return to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`);
}

function NavLink({ item, rail }: { item: NavItem; rail?: boolean }) {
  const path = usePath();
  const active = isActive(path, item.to);
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg transition-colors duration-150",
        rail
          ? "h-11 px-3 text-sm"
          : "h-12 min-w-0 flex-1 flex-col justify-center gap-0.5 px-1 text-xs tracking-wide",
        active ? "bg-raised text-fg" : "text-muted hover:bg-raised/70 hover:text-fg",
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
      <span className={cn(!rail && "truncate")}>{item.label}</span>
    </Link>
  );
}

function ClearDevice({ className }: { className?: string }) {
  const clear = useAlgm((s) => s.clearDevice);
  return (
    <button
      type="button"
      className={buttonClass("outline", className)}
      onClick={() => {
        if (
          window.confirm(
            "Clear ALGM's verdicts, Watch pastes and Learn progress from this browser?",
          )
        )
          clear();
      }}
    >
      Clear what ALGM stored here
    </button>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const held = useAlgm((s) => heldCount(s.watch));
  const [menu, setMenu] = useState(false);
  const path = usePath();

  useEffect(() => {
    setMenu(false);
  }, [path]);

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-56 flex-col border-r border-line bg-bg/80 px-3 py-5 md:flex">
        <Link to="/" className="mb-8 flex items-center gap-2.5 px-2">
          <AlgmMark className="size-8" />
          <div>
            <p className="font-display text-lg leading-none tracking-tight">ALGM</p>
            <p className="mt-1 text-[0.625rem] tracking-[0.14em] text-muted uppercase">
              On this computer
            </p>
          </div>
        </Link>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Pages">
          {PRIMARY.map((item) => (
            <NavLink key={item.to} item={item} rail />
          ))}
          <div className="my-3 h-px bg-line" />
          {MORE.map((item) => (
            <NavLink key={item.to} item={item} rail />
          ))}
          {held > 0 && (
            <Link to="/watch" className="mt-2 px-3 text-xs text-warn tabular-nums">
              {held} held on Watch
            </Link>
          )}
        </nav>
        <ClearDevice className="mb-4 h-9 px-3 text-xs" />
        <RulesLine className="px-2" />
      </aside>

      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur-sm md:hidden">
        <Link to="/" className="flex items-center gap-2">
          <AlgmMark className="size-7" />
          <span className="font-display text-lg leading-none">ALGM</span>
        </Link>
        <Link
          to="/rules"
          className="ml-auto text-[0.625rem] tracking-[0.08em] text-muted uppercase"
        >
          No gates
        </Link>
        {held > 0 && (
          <Link
            to="/watch"
            className="rounded-full bg-warn/15 px-2 py-1 text-xs text-warn tabular-nums"
          >
            {held} held
          </Link>
        )}
      </header>

      <div className="md:pl-56">
        <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-bg/95 px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] md:hidden"
        aria-label="Pages"
      >
        {PRIMARY.map((item) => (
          <NavLink key={item.to} item={item} />
        ))}
        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetTrigger asChild>
            <button
              type="button"
              className="flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs tracking-wide text-muted"
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
              More
            </button>
          </SheetTrigger>
          <SheetContent>
            <SheetTitle className="pr-10">More</SheetTitle>
            <div className="mt-4 grid gap-2">
              {MORE.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex h-12 items-center gap-3 rounded-xl bg-raised px-4 text-sm"
                  >
                    <Icon className="size-4 text-accent" aria-hidden="true" />
                    {item.label}
                    {item.to === "/watch" && held > 0 && (
                      <span className="ml-auto text-warn tabular-nums">{held} held</span>
                    )}
                  </Link>
                );
              })}
              <ClearDevice className="mt-2" />
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  );
}

export function PageHeader({
  kicker,
  title,
  lede,
  action,
}: {
  kicker: string;
  title: string;
  lede?: string;
  action?: ReactNode;
}) {
  return (
    <header className="rise mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.16em] text-muted uppercase">{kicker}</p>
        <h1 className="mt-2 font-display text-3xl leading-tight tracking-tight text-fg sm:text-4xl">
          {title}
        </h1>
        {lede && <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">{lede}</p>}
      </div>
      {action}
    </header>
  );
}
