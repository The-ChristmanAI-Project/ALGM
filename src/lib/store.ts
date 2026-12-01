import { makeShelf, useShelf } from "./shelf.ts";
import { advise } from "./advisor.ts";
import { fetchHonestySessions } from "./honesty-local.ts";
import type { HonestyFeed, HonestySession, Verdict, WatchItem } from "./types.ts";
import { holdPaste, openWatchItem, resolveWatchItem } from "./watch.ts";

/**
 * Everything ALGM keeps lives in this browser's local storage on this computer.
 * Sessions from Honesty Local are never stored: they are read fresh each time.
 */

type LessonMark = "started" | "done";

type AlgmState = {
  verdicts: Verdict[];
  lastVerdictId: string | undefined;
  watch: WatchItem[];
  progress: Record<string, LessonMark>;
  sessions: HonestySession[];
  feed: HonestyFeed;

  ask: (query: string) => Verdict;
  remember: (v: Verdict) => void;
  holdPaste: (text: string) => Promise<WatchItem | undefined>;
  openPaste: (id: string) => void;
  resolvePaste: (id: string, status: "cleared" | "quarantined") => void;
  refreshSessions: () => Promise<void>;
  markLesson: (slug: string, mark: LessonMark) => void;
  clearDevice: () => void;
};

const KEEP = 24;

function fresh() {
  return {
    verdicts: [] as Verdict[],
    lastVerdictId: undefined as string | undefined,
    watch: [] as WatchItem[],
    progress: {} as Record<string, LessonMark>,
    sessions: [] as HonestySession[],
    feed: { state: "idle" } as HonestyFeed,
  };
}

const algm = makeShelf<AlgmState>(
  (set) => ({
    ...fresh(),

    ask: (query) => {
      const v = advise(query);
      set((s) => ({ verdicts: [v, ...s.verdicts].slice(0, KEEP), lastVerdictId: v.id }));
      return v;
    },

    remember: (v) =>
      set((s) => ({
        verdicts: [v, ...s.verdicts.filter((x) => x.id !== v.id)].slice(0, KEEP),
        lastVerdictId: v.id,
      })),

    holdPaste: async (text) => {
      const item = await holdPaste(text);
      if (item) set((s) => ({ watch: [item, ...s.watch] }));
      return item;
    },

    openPaste: (id) => set((s) => ({ watch: openWatchItem(s.watch, id) })),

    resolvePaste: (id, status) => set((s) => ({ watch: resolveWatchItem(s.watch, id, status) })),

    refreshSessions: async () => {
      const { feed, sessions } = await fetchHonestySessions();
      set({ feed, sessions });
    },

    markLesson: (slug, mark) =>
      set((s) =>
        s.progress[slug] === "done" ? {} : { progress: { ...s.progress, [slug]: mark } },
      ),

    clearDevice: () => set((s) => ({ ...fresh(), feed: s.feed, sessions: s.sessions })),
  }),
  {
    // The same name and version as before, so what a browser already saved carries over.
    name: "algm-v4",
    version: 0,
    keep: (s) => ({
      verdicts: s.verdicts,
      lastVerdictId: s.lastVerdictId,
      watch: s.watch,
      progress: s.progress,
    }),
  },
);

/** Reads one thing from ALGM's state, and redraws the component when it changes. */
export function useAlgm<U>(pick: (state: AlgmState) => U): U {
  return useShelf(algm, pick);
}

/** Pastes still waiting to be opened. */
export function heldCount(watch: WatchItem[]): number {
  return watch.filter((w) => w.status === "held").length;
}
