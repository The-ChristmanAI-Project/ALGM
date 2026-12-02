import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "@/lib/navigation.ts";
import { heldCount, useAlgm } from "@/lib/store.ts";
import { cn } from "@/lib/utils.ts";
import {
  BookIcon,
  CompassIcon,
  GridIcon,
  LayersIcon,
  MoreIcon,
  RadarIcon,
  ScaleIcon,
  ShieldIcon,
  type Icon,
} from "./icons.tsx";
import { Link } from "./link.tsx";
import { AlgmMark } from "./marks.tsx";
import { RulesLine } from "./rules-grid.tsx";
import { Sheet } from "./ui/sheet.tsx";
import { buttonClass } from "./ui/variants.ts";

type NavItem = {
  to: "/" | "/advisor" | "/honesty" | "/learn" | "/rules" | "/stack" | "/watch";
  label: string;
  /** The name on the phone's bottom bar, where there is room for one short word. */
  short: string;
  icon: Icon;
};

/** Page names a person who has never heard of ALGM understands on sight. */
const PRIMARY: NavItem[] = [
  { to: "/", label: "Right now", short: "Right now", icon: RadarIcon },
  { to: "/advisor", label: "Ask ALGM", short: "Ask", icon: CompassIcon },
  { to: "/honesty", label: "Where it runs", short: "Where", icon: ShieldIcon },
  { to: "/stack", label: "AI guide", short: "Guide", icon: LayersIcon },
  { to: "/learn", label: "Learn", short: "Learn", icon: BookIcon },
];

const MORE: NavItem[] = [
  { to: "/watch", label: "Check a claim", short: "Check", icon: GridIcon },
  { to: "/rules", label: "Our promise", short: "Promise", icon: ScaleIcon },
];

/** The phone's bottom bar holds four pages and More; the rest live behind More. */
const PHONE_BAR = PRIMARY.filter((item) => item.to !== "/stack");
const PHONE_MORE = [...PRIMARY.filter((item) => item.to === "/stack"), ...MORE];

const REFRESH_MS = 15_000;

function isActive(path: string, to: string): boolean {
  return to === "/" ? path === "/" : path === to || path.startsWith(`${to}/`);
}

function NavLink({ item, rail }: { item: NavItem; rail?: boolean }) {
  const path = usePathname();
  const active = isActive(path, item.to);
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-[10px] font-medium transition-colors duration-150",
        rail
          ? "h-11 px-3 text-[0.9rem]"
          : "h-12 min-w-0 flex-1 flex-col justify-center gap-1 px-1 text-[0.6875rem]",
        rail &&
          active &&
          "bg-linear-to-r from-accent/25 to-accent/5 text-fg shadow-[inset_3px_0_0_var(--color-accent)]",
        rail && !active && "text-muted hover:bg-raised/70 hover:text-fg",
        !rail && (active ? "text-cyan" : "text-muted"),
      )}
    >
      <Icon
        className={cn(rail ? "size-[1.125rem]" : "size-5", rail && active && "text-cyan")}
        strokeWidth={1.9}
        aria-hidden="true"
      />
      <span className={cn(!rail && "truncate")}>{rail ? item.label : item.short}</span>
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
            "Clear ALGM's answers, checked claims and Learn progress from this browser?",
          )
        )
          clear();
      }}
    >
      Clear what ALGM stored here
    </button>
  );
}

/** Whether ALGM can hear Honesty Local right now. Shown only as what the last check found. */
function Eyes({ className }: { className?: string }) {
  const feed = useAlgm((s) => s.feed);
  const state =
    feed.state === "ok"
      ? { word: "On", dot: "bg-good text-good", text: "text-good" }
      : feed.state === "offline"
        ? { word: "Off", dot: "bg-bad text-bad", text: "text-bad" }
        : { word: "Checking", dot: "bg-faint text-faint", text: "text-faint" };
  // Tab Watch reports through Honesty Local, so it can only be seen while Honesty Local answers.
  const tabs =
    feed.state === "ok" && feed.tabWatchAt !== null
      ? { word: "On", dot: "bg-good text-good", text: "text-good" }
      : feed.state === "idle"
        ? { word: "Checking", dot: "bg-faint text-faint", text: "text-faint" }
        : { word: "Off", dot: "bg-bad text-bad", text: "text-bad" };
  return (
    <div
      className={cn(
        "rounded-2xl bg-surface/60 p-3.5 shadow-[inset_0_0_0_1px_var(--color-line)]",
        className,
      )}
    >
      <p className="text-[0.6875rem] tracking-[0.14em] text-faint uppercase">ALGM&rsquo;s eyes</p>
      <Link to="/honesty" className="mt-2.5 flex items-center gap-2.5 text-[0.8125rem]">
        <span className={cn("glow size-2 shrink-0 rounded-full", state.dot)} aria-hidden="true" />
        Honesty Local
        <span className={cn("ml-auto text-xs", state.text)}>{state.word}</span>
      </Link>
      <Link to="/honesty" className="mt-2 flex items-center gap-2.5 text-[0.8125rem]">
        <span className={cn("glow size-2 shrink-0 rounded-full", tabs.dot)} aria-hidden="true" />
        Tab Watch
        <span className={cn("ml-auto text-xs", tabs.text)}>{tabs.word}</span>
      </Link>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const held = useAlgm((s) => heldCount(s.watch));
  const refresh = useAlgm((s) => s.refreshSessions);
  const [menu, setMenu] = useState(false);
  const path = usePathname();

  useEffect(() => {
    setMenu(false);
  }, [path]);

  // ALGM asks Honesty Local what it sees every 15 seconds, on every page.
  useEffect(() => {
    void refresh();
    const t = setInterval(() => void refresh(), REFRESH_MS);
    return () => clearInterval(t);
  }, [refresh]);

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-62 flex-col border-r border-line bg-void px-3.5 py-5 md:flex">
        <Link to="/" className="mb-7 flex items-center gap-3 px-2">
          <AlgmMark className="size-9 drop-shadow-[0_0_10px_rgb(0_132_255/0.45)]" />
          <div>
            <p className="font-display text-[1.375rem] leading-none font-extrabold tracking-wide">
              ALGM
            </p>
            <p className="mt-1.5 text-[0.6875rem] text-muted">See the AI on your computer</p>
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
              {held} waiting to be checked
            </Link>
          )}
        </nav>
        <Eyes className="mb-3" />
        <ClearDevice className="mb-4 h-9 px-3 text-xs" />
        <RulesLine className="px-2" />
      </aside>

      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-void/90 px-4 py-3 backdrop-blur-sm md:hidden">
        <Link to="/" className="flex items-center gap-2">
          <AlgmMark className="size-7" />
          <span className="font-display text-lg leading-none font-extrabold tracking-wide">
            ALGM
          </span>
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
            {held} waiting
          </Link>
        )}
      </header>

      <div className="md:pl-62">
        <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-10 md:pt-9 md:pb-14">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-void/95 px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] md:hidden"
        aria-label="Pages"
      >
        {PHONE_BAR.map((item) => (
          <NavLink key={item.to} item={item} />
        ))}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
          className="flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium text-muted"
        >
          <MoreIcon className="size-5" aria-hidden="true" />
          More
        </button>
        <Sheet open={menu} onOpenChange={setMenu} title="More">
          <div className="mt-4 grid gap-2">
            {PHONE_MORE.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex h-12 items-center gap-3 rounded-xl bg-raised px-4 text-sm"
                >
                  <Icon className="size-4 text-cyan" aria-hidden="true" />
                  {item.label}
                  {item.to === "/watch" && held > 0 && (
                    <span className="ml-auto text-warn tabular-nums">{held} waiting</span>
                  )}
                </Link>
              );
            })}
            <Eyes className="mt-2" />
            <ClearDevice className="mt-2" />
          </div>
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
        <p className="text-xs font-semibold tracking-[0.2em] text-cyan uppercase">{kicker}</p>
        <h1 className="mt-3 font-display text-[2.125rem] leading-[1.05] font-extrabold tracking-[-0.02em] text-fg sm:text-5xl">
          {title}
        </h1>
        {lede && (
          <p className="mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-muted">{lede}</p>
        )}
      </div>
      {action}
    </header>
  );
}
