import { useSyncExternalStore } from "react";

/**
 * ALGM's page switcher: which page the address bar is on, and moving to another
 * without reloading the app.
 *
 * Moving to a page writes it into the browser's history, so the address bar,
 * the back and forward buttons and bookmarks all work. Every history entry
 * carries a key, and the scroll position is remembered per key: back and
 * forward return to where you were, and a new page starts at the top.
 */

/** Every page ALGM has. `$slug` is filled from `params`. */
export type To =
  "/" | "/advisor" | "/honesty" | "/learn" | "/learn/$slug" | "/rules" | "/stack" | "/watch";

export type Target = {
  to: To;
  params?: { slug: string };
  search?: Record<string, string>;
};

export type Place = {
  pathname: string;
  search: string;
  /** Names this history entry, for its scroll position. */
  key: string;
  /** True when the browser's back or forward button brought us here. */
  pop: boolean;
};

const listeners = new Set<() => void>();
let place: Place = { pathname: "/", search: "", key: "start", pop: false };
/** How far down each history entry was scrolled, by key. */
const scrolled = new Map<string, number>();

function newKey(): string {
  return Math.random().toString(36).slice(2, 10);
}

function read(pop: boolean): Place {
  const state = window.history.state as { key?: unknown } | null;
  return {
    pathname: window.location.pathname,
    search: window.location.search,
    key: typeof state?.key === "string" ? state.key : "start",
    pop,
  };
}

function tell(): void {
  for (const listener of listeners) listener();
}

if (typeof window !== "undefined") {
  if (typeof (window.history.state as { key?: unknown } | null)?.key !== "string") {
    window.history.replaceState({ key: newKey() }, "");
  }
  window.history.scrollRestoration = "manual";
  place = read(false);
  window.addEventListener("popstate", () => {
    place = read(true);
    tell();
  });
  window.addEventListener("scroll", () => scrolled.set(place.key, window.scrollY), {
    passive: true,
  });
}

/** Where a history entry was scrolled to when it was left, or the top. */
export function scrollFor(key: string): number {
  return scrolled.get(key) ?? 0;
}

/** The address for a page: `$slug` filled in, search written as ?name=value. */
export function hrefFor({ to, params, search }: Target): string {
  const path = params ? to.replace("$slug", encodeURIComponent(params.slug)) : to;
  const query = new URLSearchParams(search).toString();
  return query ? `${path}?${query}` : path;
}

/** Moves to an address inside ALGM. Moving to where we already are does nothing. */
export function navigate(href: string): void {
  if (href === `${place.pathname}${place.search}`) return;
  scrolled.set(place.key, window.scrollY);
  window.history.pushState({ key: newKey() }, "", href);
  place = read(false);
  tell();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Where the address bar is, redrawing the component when it moves. */
export function usePlace(): Place {
  return useSyncExternalStore(
    subscribe,
    () => place,
    () => place,
  );
}

export function usePathname(): string {
  return usePlace().pathname;
}

/** One value from the address bar's ?name=value part, or undefined. */
export function useSearchParam(name: string): string | undefined {
  const { search } = usePlace();
  return new URLSearchParams(search).get(name) ?? undefined;
}

/** A function that moves to a page, for use after a form is sent. */
export function useNavigate(): (target: Target) => void {
  return (target) => navigate(hrefFor(target));
}

/** A link to `href` counts as the current page here, or as a section the page sits under. */
export function isCurrent(pathname: string, href: string): boolean {
  const path = href.split("?")[0] ?? href;
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}

/**
 * Matches a page pattern like /learn/$slug against an address. Gives back the
 * filled-in parts ({} for a page with none), or null when it is not this page.
 * A trailing slash is ignored.
 */
export function match(pattern: To, pathname: string): Record<string, string> | null {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (!pattern.includes("$slug")) return trimmed === pattern ? {} : null;
  const prefix = pattern.replace("$slug", "");
  const rest = trimmed.startsWith(prefix) ? trimmed.slice(prefix.length) : "";
  if (!rest || rest.includes("/")) return null;
  try {
    return { slug: decodeURIComponent(rest) };
  } catch {
    return null;
  }
}
