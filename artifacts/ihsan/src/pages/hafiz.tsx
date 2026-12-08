import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";
import { ArrowRight, CalendarDays, Target } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { ParaTile } from "@/design-system/ParaTile";
import { SectionHeader } from "@/design-system/SectionHeader";
import { StatusBadge, StatusGlyph } from "@/design-system/StatusBadge";
import { EmptyState } from "@/design-system/EmptyState";
import { PrivateNote } from "@/design-system/PrivateNote";
import { SessionItem } from "@/design-system/SessionItem";
import { RetentionStrip } from "@/design-system/RetentionStrip";
import { STATUS_ORDER, statusMeta, type ParaStatus } from "@/design-system/tokens";
import { PARAS, paraInfo } from "@/data/paras";
import { HAFIZ_ID, QARI_NAME, statusesOf, useIhsan } from "@/state/ihsan-store";
import { cn } from "@/lib/utils";

export default function HafizDashboard() {
  const { students, sessions } = useIhsan();
  const me = students.find((s) => s.id === HAFIZ_ID)!;
  const [filter, setFilter] = useState<ParaStatus | "all">("all");
  const [open, setOpen] = useState<number | null>(null);
  const isMobile = useIsMobile();

  const statuses = statusesOf(me);
  const visible = useMemo(
    () => PARAS.filter((p) => filter === "all" || me.paras[p.number].status === filter),
    [filter, me],
  );
  const next = sessions.filter((s) => s.studentId === HAFIZ_ID).sort((a, b) => a.date.localeCompare(b.date))[0];
  const rec = open ? me.paras[open] : null;
  const info = open ? paraInfo(open) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8 md:pt-12">
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <p className="text-sm font-medium text-muted-foreground">Assalamu alaikum,</p>
        <h1 className="text-3xl font-semibold tracking-tight text-forest md:text-4xl" data-testid="text-hafiz-name">
          {me.name}
        </h1>
        <p className="mt-1 text-sm font-medium text-muted-foreground">
          Mentored privately by <span className="font-semibold text-forest">{QARI_NAME}</span> since {me.since}
        </p>
      </motion.section>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-3xl border bg-card p-5 md:p-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">Your thirty Paras, as last heard</p>
          <RetentionStrip statuses={statuses} label="Para retention overview" />
          <p className="mt-4 text-xs font-medium leading-relaxed text-muted-foreground">
            A picture of where to give attention — not a grade. Classifications change only after your Qari listens.
          </p>
        </div>
        {next && (
          <div className="flex flex-col gap-3 rounded-3xl bg-forest p-5 text-ivory md:p-6">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-on-dark">
              <CalendarDays className="h-3.5 w-3.5 text-gold" aria-hidden /> Next sitting with your Qari
            </p>
            <p className="text-xl font-semibold text-ivory">{format(parseISO(next.date), "EEEE d MMMM")}</p>
            <p className="text-sm font-medium text-ivory/90">
              {next.time} · {next.portion}
            </p>
            <Link
              href="/hafiz/roadmap"
              data-testid="link-roadmap"
              className="mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-ivory px-4 text-sm font-semibold text-forest transition-colors hover:bg-sage"
            >
              This week's roadmap <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        )}
      </div>

      <section className="mt-12" aria-labelledby="map-title">
        <SectionHeader eyebrow="Strength map" title="Thirty Paras" arabic="ثلاثون جزءًا" description="Tap any Para to read your Qari's private notes and revision focus." />
        <div role="group" aria-label="Filter by classification" className="mt-5 flex flex-wrap gap-2">
          {(["all", ...STATUS_ORDER] as const).map((f) => {
            const n = f === "all" ? 30 : statuses.filter((s) => s === f).length;
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={active}
                data-testid={`filter-${f}`}
                className={cn(
                  "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors",
                  active ? "border-forest bg-forest text-ivory" : "border-[#E3DFD3] bg-card text-ink hover:bg-sage",
                )}
              >
                {f !== "all" && <StatusGlyph status={f} size={10} />}
                {f === "all" ? "All" : statusMeta[f].label}
                <span className={cn("tabular-nums text-xs font-semibold", active ? "text-ivory/85" : "text-muted-foreground")}>{n}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <AnimatePresence mode="popLayout">
            {visible.length === 0 ? (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <EmptyState
                  title={`No Paras marked ${filter !== "all" ? statusMeta[filter].label : ""} right now`}
                  description="Nothing waits here. When your Qari listens and updates a Para, it will appear in this view."
                  action={
                    <button type="button" onClick={() => setFilter("all")} className="min-h-10 rounded-full bg-forest px-4 text-sm font-semibold text-ivory" data-testid="button-clear-filter">
                      Show all Paras
                    </button>
                  }
                />
              </motion.div>
            ) : (
              <motion.ul key="grid" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
                {visible.map((p, i) => (
                  <motion.li
                    key={p.number}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.35, delay: Math.min(i * 0.015, 0.3) }}
                  >
                    <ParaTile number={p.number} arabic={p.arabic} transliteration={p.name} status={me.paras[p.number].status} onClick={() => setOpen(p.number)} />
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </section>

      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent
          side={isMobile ? "bottom" : "right"}
          className={cn("overflow-y-auto border-[#E3DFD3] bg-ivory", isMobile ? "max-h-[88dvh] rounded-t-3xl" : "w-full sm:max-w-md")}
          data-testid="drawer-para"
        >
          {rec && info && (
            <>
              <SheetHeader className="text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">Para {info.number}</p>
                <SheetTitle className="flex items-baseline justify-between gap-3 text-2xl text-forest">
                  {info.name}
                  <span lang="ar" className="font-arabic text-3xl font-normal">
                    {info.arabic}
                  </span>
                </SheetTitle>
                <SheetDescription className="font-medium text-muted-foreground">{info.range}</SheetDescription>
              </SheetHeader>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <StatusBadge status={rec.status} showArabic />
                <span className="text-xs font-medium text-muted-foreground">
                  {rec.lastHeard ? `Last heard ${format(parseISO(rec.lastHeard), "d MMMM yyyy")}` : "Not yet heard"}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-muted-foreground">{statusMeta[rec.status].hint}.</p>

              {rec.status === "unassessed" ? (
                <EmptyState className="mt-6 py-8" title="Awaiting a first listening" description="Your Qari will hear this Para in a coming session. There is nothing you need to do yet." />
              ) : (
                <div className="mt-6 space-y-3">
                  {rec.focus && (
                    <div className="flex gap-3 rounded-2xl bg-sage p-4">
                      <Target className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-forest">Revision focus</p>
                        <p className="mt-0.5 text-sm text-ink">{rec.focus}</p>
                      </div>
                    </div>
                  )}
                  {rec.feedback.tajwid && <PrivateNote label="Tajwid">{rec.feedback.tajwid}</PrivateNote>}
                  {rec.feedback.fluency && <PrivateNote label="Fluency">{rec.feedback.fluency}</PrivateNote>}
                  {rec.feedback.mutashabihat && (
                    <PrivateNote label="Mutashabihat" author={QARI_NAME}>
                      {rec.feedback.mutashabihat}
                    </PrivateNote>
                  )}
                </div>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      {next && (
        <section className="mt-12 lg:hidden">
          <SessionItem date={next.date} time={next.time} title={`With ${QARI_NAME}`} subtitle={next.portion} mode={next.mode} />
        </section>
      )}
    </div>
  );
}
