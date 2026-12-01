import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/app-shell.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { buttonClass, panelClass } from "@/components/ui/variants.ts";
import { getLesson, LESSONS } from "@/lib/lessons.ts";
import { useAlgm } from "@/lib/store.ts";

export const Route = createFileRoute("/learn/$slug")({ component: LessonPage });

function LessonPage() {
  const { slug } = Route.useParams();
  const lesson = getLesson(slug);
  const mark = useAlgm((s) => s.markLesson);
  const status = useAlgm((s) => s.progress[slug]);

  useEffect(() => {
    if (lesson) mark(lesson.slug, "started");
  }, [lesson, mark]);

  if (!lesson) {
    return (
      <AppShell>
        <h1 className="font-display text-3xl">No briefing with that name.</h1>
        <Link to="/learn" className={buttonClass("secondary", "mt-6")}>
          All briefings
        </Link>
      </AppShell>
    );
  }

  const next = LESSONS[LESSONS.findIndex((l) => l.slug === lesson.slug) + 1];

  return (
    <AppShell>
      <p className="text-xs font-medium tracking-[0.16em] text-muted uppercase">
        Learn · {lesson.kicker}
      </p>
      <h1 className="mt-2 max-w-3xl font-display text-3xl leading-tight tracking-tight sm:text-4xl">
        {lesson.title}
      </h1>
      <div className="mt-3 flex items-center gap-2">
        <Badge>{lesson.minutes} min</Badge>
        {status === "done" && <Badge tone="good">Read</Badge>}
      </div>

      <div className="mt-8 max-w-2xl space-y-5">
        {lesson.body.map((p) => (
          <p key={p} className="text-base leading-relaxed text-muted">
            {p}
          </p>
        ))}
        <blockquote className={panelClass}>
          <p className="text-xs tracking-[0.14em] text-muted uppercase">Takeaway</p>
          <p className="mt-2 font-display text-xl leading-snug text-fg">{lesson.takeaway}</p>
        </blockquote>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => mark(lesson.slug, "done")} disabled={status === "done"}>
          {status === "done" ? "Marked as read" : "Mark as read"}
        </Button>
        <Link to="/learn" className={buttonClass("secondary")}>
          All briefings
        </Link>
        {next && (
          <Link to="/learn/$slug" params={{ slug: next.slug }} className={buttonClass("outline")}>
            Next: {next.title}
          </Link>
        )}
      </div>
    </AppShell>
  );
}
