import { Component, useLayoutEffect, type ReactNode } from "react";
import { AppError } from "./components/app-error.tsx";
import { match, scrollFor, usePlace, type To } from "./lib/navigation.ts";
import { NotFound } from "./routes/__root.tsx";
import { Advisor } from "./routes/advisor.tsx";
import { Honesty } from "./routes/honesty.tsx";
import { Command } from "./routes/index.tsx";
import { LessonPage } from "./routes/learn.$slug.tsx";
import { Learn } from "./routes/learn.index.tsx";
import { RulesPage } from "./routes/rules.tsx";
import { StackPage } from "./routes/stack.tsx";
import { Watch } from "./routes/watch.tsx";

/** Every page, and the address it answers to. */
const PAGES: { path: To; page: (parts: Record<string, string>) => ReactNode }[] = [
  { path: "/", page: () => <Command /> },
  { path: "/advisor", page: () => <Advisor /> },
  { path: "/honesty", page: () => <Honesty /> },
  { path: "/learn", page: () => <Learn /> },
  { path: "/learn/$slug", page: ({ slug = "" }) => <LessonPage slug={slug} /> },
  { path: "/rules", page: () => <RulesPage /> },
  { path: "/stack", page: () => <StackPage /> },
  { path: "/watch", page: () => <Watch /> },
];

/** Catches a page that fails while drawing, and shows what went wrong in its place. */
class PageError extends Component<{ children: ReactNode }, { error: unknown; failed: boolean }> {
  override state = { error: undefined as unknown, failed: false };

  static getDerivedStateFromError(error: unknown) {
    return { error, failed: true };
  }

  override render() {
    return this.state.failed ? <AppError error={this.state.error} /> : this.props.children;
  }
}

/** Shows the page for the address bar. */
export function App() {
  const place = usePlace();

  // Back and forward return to where that entry was left; a new page starts at the top.
  useLayoutEffect(() => {
    window.scrollTo(0, place.pop ? scrollFor(place.key) : 0);
  }, [place.key, place.pop]);

  let page: ReactNode = <NotFound />;
  for (const { path, page: draw } of PAGES) {
    const parts = match(path, place.pathname);
    if (parts) {
      page = draw(parts);
      break;
    }
  }

  // Keyed by address, so moving to another page clears an earlier failure.
  return <PageError key={place.pathname}>{page}</PageError>;
}
