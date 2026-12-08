import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { differenceInCalendarWeeks, format, parseISO } from "date-fns";
import { Check, Moon, Send, Trash2 } from "lucide-react";
import { SectionHeader } from "@/design-system/SectionHeader";
import { SessionItem } from "@/design-system/SessionItem";
import { PrivateNote } from "@/design-system/PrivateNote";
import { EmptyState } from "@/design-system/EmptyState";
import { StatusBadge } from "@/design-system/StatusBadge";
import { paraInfo } from "@/data/paras";
import { HAFIZ_ID, QARI_NAME, useIhsan } from "@/state/ihsan-store";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const PHASES = [
  { title: "Settle", body: "Steady weekly cycle through every Para." },
  { title: "Strengthen", body: "Extra listening for Revise and Weak Paras." },
  { title: "Recite in full", body: "Two to three Paras a sitting, as in Taraweeh." },
  { title: "Taraweeh", body: "Arrive rested. Recite with presence." },
];

export default function Roadmap() {
  const { roadmap, togglePrepared, sessions, reflections, addReflection, deleteReflection, students, ramadanStart } = useIhsan();
  const me = students.find((s) => s.id === HAFIZ_ID)!;
  const { toast } = useToast();
  const [text, setText] = useState("");
  const weeks = differenceInCalendarWeeks(parseISO(ramadanStart), new Date());
  const phase = weeks > 8 ? 0 : weeks > 4 ? 1 : weeks > 0 ? 2 : 3;
  const mySessions = sessions.filter((s) => s.studentId === HAFIZ_ID).sort((a, b) => a.date.localeCompare(b.date));

  const submit = () => {
    const t = text.trim();
    if (!t) return;
    addReflection(t);
    setText("");
    toast({ title: "Reflection shared privately", description: `Only ${QARI_NAME} can read this note.` });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8 md:pt-12">
      <SectionHeader eyebrow="Revision roadmap" title="This season's path" arabic="الطريق" description="A gentle plan set with your Qari. Mark a portion when you feel prepared — there is no rush and nothing is overdue." />

      {me.assignment && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 rounded-3xl bg-forest p-5 text-ivory md:p-7" data-testid="card-assignment">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-on-dark">From your Qari · next portion</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="text-xl font-semibold text-ivory md:text-2xl">{me.assignment.portion}</p>
            <StatusBadge status={me.paras[me.assignment.para].status} />
          </div>
          {me.assignment.note && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ivory/90">"{me.assignment.note}"</p>}
          <p className="mt-3 text-xs font-medium text-ivory/85">Assigned {format(parseISO(me.assignment.assignedAt), "d MMMM")} by {QARI_NAME}</p>
        </motion.div>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-10">
          {([0, 1] as const).map((w) => {
            const items = roadmap.filter((r) => r.week === w);
            const done = items.filter((r) => r.prepared).length;
            return (
              <section key={w} aria-labelledby={`week-${w}`}>
                <div className="flex items-baseline justify-between">
                  <h3 id={`week-${w}`} className="text-lg font-semibold text-forest">
                    {w === 0 ? "This week" : "Next week"}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {done} of {items.length} prepared
                  </span>
                </div>
                <ol className="mt-3 space-y-2">
                  {items.map((r) => {
                    const p = paraInfo(r.para);
                    return (
                      <li key={r.id}>
                        <button
                          type="button"
                          aria-pressed={r.prepared}
                          aria-label={`${r.day}: Para ${r.para}, ${r.portion}. ${r.prepared ? "Prepared" : "Mark as prepared"}`}
                          data-testid={`button-prepare-${r.id}`}
                          onClick={() => {
                            togglePrepared(r.id);
                            toast({
                              title: r.prepared ? "Marked as still in progress" : "Portion prepared",
                              description: r.prepared ? "Return to it whenever you are ready." : `Para ${r.para} · ${r.portion}`,
                            });
                          }}
                          className={cn(
                            "flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors",
                            r.prepared ? "border-[#B9CDBF] bg-sage/60" : "bg-card hover:bg-sage/30",
                          )}
                        >
                          <span
                            className={cn(
                              "grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-colors",
                              r.prepared ? "border-forest bg-forest text-ivory" : "border-[#C9C3B2]",
                            )}
                          >
                            <AnimatePresence>
                              {r.prepared && (
                                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                                  <Check className="h-4 w-4" aria-hidden />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-gold-text">{r.day}</span>
                            <span className={cn("block font-semibold", r.prepared ? "text-forest" : "text-ink")}>
                              Para {r.para} · {r.portion}
                            </span>
                          </span>
                          <span lang="ar" className="font-arabic hidden text-lg text-forest/80 sm:block">
                            {p.arabic}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}

          <section aria-labelledby="ramadan" className="rounded-3xl border border-[#DCC9A0] bg-[#FAF5EA] p-5 md:p-7">
            <div className="flex items-center gap-3">
              <Moon className="h-5 w-5 text-gold" aria-hidden />
              <h3 id="ramadan" className="text-lg font-semibold text-forest">
                Toward Ramadan
              </h3>
              <span lang="ar" className="font-arabic text-lg font-medium text-gold-text">
                رمضان
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink">
              Roughly {weeks} weeks remain. The pace is set so Taraweeh arrives as a meeting, not a test.
            </p>
            <ol className="mt-6 grid gap-4 sm:grid-cols-4">
              {PHASES.map((ph, i) => (
                <li key={ph.title} className="relative">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "h-3 w-3 rounded-full border-2",
                        i < phase && "border-forest bg-forest",
                        i === phase && "border-gold bg-gold",
                        i > phase && "border-[#C9C3B2]",
                      )}
                      aria-hidden
                    />
                    <span className="h-px flex-1 bg-[#DCC9A0]" aria-hidden />
                  </div>
                  <p className={cn("mt-2 text-sm font-semibold", i === phase ? "text-forest" : "text-ink")}>
                    {ph.title}
                    {i === phase && <span className="ml-2 text-xs font-semibold uppercase tracking-wider text-gold-text">Now</span>}
                  </p>
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-muted-foreground">{ph.body}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-10">
          <section aria-labelledby="sessions">
            <h3 id="sessions" className="text-lg font-semibold text-forest">
              Listening sessions
            </h3>
            <div className="mt-3 space-y-2">
              {mySessions.length ? (
                mySessions.map((s) => <SessionItem key={s.id} date={s.date} time={s.time} title={`With ${QARI_NAME}`} subtitle={s.portion} mode={s.mode} />)
              ) : (
                <EmptyState title="No sittings arranged" description="Your Qari will propose the next time together." />
              )}
            </div>
          </section>

          <section aria-labelledby="reflect">
            <h3 id="reflect" className="text-lg font-semibold text-forest">
              A note for your Qari
            </h3>
            <p className="text-sm text-muted-foreground">Private. Share how revision felt — what settled, what still wanders.</p>
            <label htmlFor="reflection" className="sr-only">
              Private reflection for your Qari
            </label>
            <textarea
              id="reflection"
              data-testid="input-reflection"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="The end of An-Nahl felt steadier today..."
              className="mt-3 w-full resize-none rounded-2xl border border-[#D8D2C3] bg-card p-4 text-[15px] placeholder:text-muted-foreground focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-forest/25 focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={submit}
              disabled={!text.trim()}
              data-testid="button-send-reflection"
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-ivory transition-opacity disabled:opacity-40"
            >
              <Send className="h-4 w-4" aria-hidden /> Share privately
            </button>
            <div className="mt-5 space-y-3">
              <AnimatePresence initial={false}>
                {reflections.map((r) => (
                  <motion.div key={r.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
                    <PrivateNote label={`Your reflection · ${format(parseISO(r.createdAt), "d MMM")}`}>
                      <div className="flex items-start gap-3">
                        <p className="flex-1">{r.text}</p>
                        <button
                          type="button"
                          onClick={() => deleteReflection(r.id)}
                          aria-label="Remove this reflection"
                          data-testid={`button-delete-reflection-${r.id}`}
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-[#F3EBDA]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </PrivateNote>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
