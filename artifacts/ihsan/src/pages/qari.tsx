import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";
import { ArrowRight, Lock, Search } from "lucide-react";
import { SectionHeader } from "@/design-system/SectionHeader";
import { RetentionStrip } from "@/design-system/RetentionStrip";
import { SessionItem } from "@/design-system/SessionItem";
import { EmptyState } from "@/design-system/EmptyState";
import { FOCUS_TAGS, QARI_NAME, statusesOf, useIhsan, type FocusTag } from "@/state/ihsan-store";
import { cn } from "@/lib/utils";

export default function QariDashboard() {
  const { students, sessions } = useIhsan();
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState<FocusTag | "all">("all");

  const list = useMemo(
    () =>
      students.filter(
        (s) => (focus === "all" || s.focusTag === focus) && s.name.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [students, q, focus],
  );
  const upcoming = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  const nameOf = (id: string) => students.find((s) => s.id === id)?.name ?? "";

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8 md:pt-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-sm font-medium text-muted-foreground">Your private circle</p>
        <h1 className="text-3xl font-semibold tracking-tight text-forest md:text-4xl">{QARI_NAME}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <Lock className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden /> {students.length} Huffaz · {sessions.length} sittings arranged · visible only to you
        </p>
      </motion.div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.7fr_1fr]">
        <section aria-labelledby="students">
          <SectionHeader eyebrow="Huffaz" title="Students" arabic="الحفّاظ" />
          <div className="mt-5 flex flex-col gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name"
                aria-label="Search students by name"
                data-testid="input-search-students"
                className="h-12 w-full rounded-full border border-[#D8D2C3] bg-card pl-11 pr-4 text-sm text-ink placeholder:text-muted-foreground focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-forest/25 focus-visible:outline-none"
              />
            </div>
            <div role="group" aria-label="Filter by revision focus" className="flex flex-wrap gap-2">
              {(["all", ...FOCUS_TAGS] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={focus === f}
                  onClick={() => setFocus(f)}
                  data-testid={`filter-focus-${f.split(" ")[0].toLowerCase()}`}
                  className={cn(
                    "min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors",
                    focus === f ? "border-forest bg-forest text-ivory" : "border-[#E3DFD3] bg-card text-ink hover:bg-sage",
                  )}
                >
                  {f === "all" ? "All focuses" : f}
                </button>
              ))}
            </div>
          </div>

          <ul className="mt-5 space-y-3">
            <AnimatePresence mode="popLayout">
              {list.map((s, i) => {
                const next = upcoming.find((x) => x.studentId === s.id);
                return (
                  <motion.li key={s.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.05 }}>
                    <article className="rounded-3xl border bg-card p-5" data-testid={`card-student-${s.id}`}>
                      <div className="flex items-start gap-4">
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sage font-semibold text-forest" aria-hidden>
                          {s.initials}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-ink">{s.name}</h3>
                          <p className="text-xs font-medium text-muted-foreground">
                            {s.city} · with you since {s.since}
                          </p>
                          <span className="mt-2 inline-block rounded-full bg-[#F3EBDA] px-2.5 py-0.5 text-xs font-semibold text-gold-text">
                            Focus · {s.focusTag}
                          </span>
                        </div>
                      </div>
                      <div className="mt-4">
                        <RetentionStrip statuses={statusesOf(s)} label={`${s.name} retention`} />
                      </div>
                      <div className="mt-4 flex flex-col gap-3 border-t border-[#EDE9DE] pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-muted-foreground">
                          {next ? `Next: ${format(parseISO(next.date), "EEE d MMM")} · ${next.portion}` : "No sitting arranged"}
                        </p>
                        <Link
                          href={`/qari/assess/${s.id}`}
                          data-testid={`link-assess-${s.id}`}
                          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-forest px-4 text-sm font-semibold text-ivory"
                        >
                          Open workspace <ArrowRight className="h-4 w-4" aria-hidden />
                        </Link>
                      </div>
                    </article>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          {list.length === 0 && (
            <EmptyState
              title="No students match"
              description="Try another name or revision focus. Your circle is unchanged."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setFocus("all");
                  }}
                  data-testid="button-clear-student-filters"
                  className="min-h-10 rounded-full bg-forest px-4 text-sm font-semibold text-ivory"
                >
                  Clear filters
                </button>
              }
            />
          )}
        </section>

        <aside aria-labelledby="upcoming">
          <SectionHeader eyebrow="Upcoming" title="Listening sessions" />
          <div className="mt-5 space-y-2">
            {upcoming.map((s) => (
              <SessionItem key={s.id} date={s.date} time={s.time} title={nameOf(s.studentId)} subtitle={s.portion} mode={s.mode} />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
