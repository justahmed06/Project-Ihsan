import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, useLocation, useParams } from "wouter";
import { format, parseISO } from "date-fns";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import { ParaTile } from "@/design-system/ParaTile";
import { SectionHeader } from "@/design-system/SectionHeader";
import { StatusGlyph } from "@/design-system/StatusBadge";
import { EmptyState } from "@/design-system/EmptyState";
import { RetentionStrip } from "@/design-system/RetentionStrip";
import { STATUS_ORDER, statusMeta, type ParaStatus } from "@/design-system/tokens";
import { PARAS, paraInfo } from "@/data/paras";
import { statusesOf, useIhsan, type Student } from "@/state/ihsan-store";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const field = "w-full rounded-2xl border border-[#E3DFD3] bg-card p-3.5 text-[15px] placeholder:text-muted-foreground/70 focus:border-gold focus:outline-none";
const lbl = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A7445]";

function Editor({ student, para }: { student: Student; para: number }) {
  const { updatePara, assign, sessions } = useIhsan();
  const { toast } = useToast();
  const rec = student.paras[para];
  const info = paraInfo(para);
  const mySessions = sessions.filter((s) => s.studentId === student.id);
  const [status, setStatus] = useState<ParaStatus>(rec.status);
  const [tajwid, setTajwid] = useState(rec.feedback.tajwid);
  const [fluency, setFluency] = useState(rec.feedback.fluency);
  const [mut, setMut] = useState(rec.feedback.mutashabihat);
  const [focus, setFocus] = useState(rec.focus);
  const [portion, setPortion] = useState(student.assignment?.para === para ? student.assignment.portion : "");
  const [sessionId, setSessionId] = useState(student.assignment?.sessionId ?? mySessions[0]?.id ?? "");
  const [note, setNote] = useState(student.assignment?.para === para ? student.assignment.note : "");
  const [saved, setSaved] = useState(false);

  const save = () => {
    const today = format(new Date(), "yyyy-MM-dd");
    updatePara(student.id, para, {
      status,
      lastHeard: status === "unassessed" ? null : today,
      feedback: { tajwid: tajwid.trim(), fluency: fluency.trim(), mutashabihat: mut.trim() },
      focus: focus.trim(),
    });
    if (portion.trim()) assign(student.id, { para, portion: portion.trim(), sessionId: sessionId || null, note: note.trim(), assignedAt: today });
    setSaved(true);
    setTimeout(() => setSaved(false), 2600);
    toast({
      title: `Para ${para} saved for ${student.name.split(" ")[0]}`,
      description: `Classified ${statusMeta[status].label}${portion.trim() ? " · next portion assigned" : ""}. Shared privately.`,
    });
  };

  return (
    <motion.div key={`${student.id}-${para}`} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }} className="rounded-3xl border bg-card p-5 md:p-7" data-testid="panel-editor">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={lbl}>Para {para}</p>
          <h3 className="text-2xl font-semibold text-forest">{info.name}</h3>
          <p className="text-sm text-muted-foreground">{info.range}</p>
        </div>
        <span lang="ar" className="font-arabic text-3xl text-forest">
          {info.arabic}
        </span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {rec.lastHeard ? `Last heard ${format(parseISO(rec.lastHeard), "d MMMM yyyy")}` : "Not yet heard"}
      </p>

      <fieldset className="mt-6">
        <legend className={lbl}>Classification</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STATUS_ORDER.map((s) => {
            const m = statusMeta[s];
            const on = status === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setStatus(s)}
                data-testid={`radio-status-${s}`}
                className={cn("flex min-h-12 items-center gap-2 rounded-2xl border-2 px-3 text-sm font-semibold transition-colors", s === "unassessed" && "border-dashed")}
                style={{ borderColor: on ? m.ink : m.line, background: on ? m.tint === "transparent" ? "#EFEDE5" : m.tint : "transparent", color: m.ink }}
              >
                <StatusGlyph status={s} />
                {m.label}
                {on && <CheckCircle2 className="ml-auto h-4 w-4" aria-hidden />}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-4">
        <div>
          <label htmlFor="f-tajwid" className={lbl}>Tajwid</label>
          <textarea id="f-tajwid" rows={2} value={tajwid} onChange={(e) => setTajwid(e.target.value)} className={field} placeholder="Makharij, ghunnah, madd..." data-testid="input-tajwid" />
        </div>
        <div>
          <label htmlFor="f-fluency" className={lbl}>Fluency</label>
          <textarea id="f-fluency" rows={2} value={fluency} onChange={(e) => setFluency(e.target.value)} className={field} placeholder="Pauses, flow between ruku..." data-testid="input-fluency" />
        </div>
        <div>
          <label htmlFor="f-mut" className={lbl}>Mutashabihat</label>
          <textarea id="f-mut" rows={2} value={mut} onChange={(e) => setMut(e.target.value)} className={field} placeholder="Similar passages to distinguish..." data-testid="input-mutashabihat" />
        </div>
        <div>
          <label htmlFor="f-focus" className={lbl}>Revision focus</label>
          <input id="f-focus" value={focus} onChange={(e) => setFocus(e.target.value)} className={cn(field, "h-12")} placeholder="One clear, kind instruction" data-testid="input-focus" />
        </div>
      </div>

      <div className="mt-8 rounded-2xl bg-sage/60 p-4 md:p-5">
        <p className="text-sm font-semibold text-forest">Assign next revision portion</p>
        <p className="text-xs text-muted-foreground">Appears on the Hafiz's roadmap immediately. Leave blank to keep the current assignment.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="f-portion" className={lbl}>Portion</label>
            <input id="f-portion" value={portion} onChange={(e) => setPortion(e.target.value)} className={cn(field, "h-12")} placeholder={`Para ${para} — ${info.range.split(" – ")[0]}, two readings aloud`} data-testid="input-portion" />
          </div>
          <div>
            <label htmlFor="f-session" className={lbl}>Target session</label>
            <select id="f-session" value={sessionId} onChange={(e) => setSessionId(e.target.value)} className={cn(field, "h-12 py-0")} data-testid="select-session">
              <option value="">No session yet</option>
              {mySessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {format(parseISO(s.date), "EEE d MMM")} · {s.time}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-note" className={lbl}>Note to student</label>
            <input id="f-note" value={note} onChange={(e) => setNote(e.target.value)} className={cn(field, "h-12")} placeholder="A word of encouragement" data-testid="input-note" />
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="button" onClick={save} data-testid="button-save-assessment" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-ivory transition-transform active:scale-[0.98]">
          <Lock className="h-4 w-4 text-gold" aria-hidden /> Save privately
        </button>
        <AnimatePresence>
          {saved && (
            <motion.p role="status" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1.5 text-sm font-medium text-forest" data-testid="status-saved">
              <CheckCircle2 className="h-4 w-4" aria-hidden /> Saved · now on {student.name.split(" ")[0]}'s map
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

export default function Assess() {
  const params = useParams<{ studentId?: string }>();
  const [, setLocation] = useLocation();
  const { students } = useIhsan();
  const student = params.studentId
    ? students.find((s) => s.id === params.studentId)
    : students[0];
  const [para, setPara] = useState(() => student?.assignment?.para ?? 1);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8 md:pt-12">
      <Link href="/qari" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-forest" data-testid="link-back-circle">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Circle
      </Link>
      <SectionHeader eyebrow="Assessment workspace" title="Listen, then guide" arabic="الاستماع" description="Classifications and notes are private between you and the Hafiz. Saving updates their strength map and roadmap live." />

      <div role="radiogroup" aria-label="Choose a student" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1">
        {students.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={student?.id === s.id}
            onClick={() => setLocation(`/qari/assess/${s.id}`)}
            data-testid={`button-student-${s.id}`}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-4 text-sm font-medium transition-colors",
              student?.id === s.id ? "border-forest bg-forest text-ivory" : "border-[#E3DFD3] bg-card hover:bg-sage",
            )}
          >
            <span className={cn("grid h-8 w-8 place-items-center rounded-full text-xs font-semibold", student?.id === s.id ? "bg-ivory/15" : "bg-sage text-forest")}>{s.initials}</span>
            {s.name}
          </button>
        ))}
      </div>

      {!student ? (
        <EmptyState className="mt-8" title="Choose a Hafiz to begin" description="Select a student above to open their thirty Paras and record what you heard." />
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <div className="rounded-3xl border bg-card p-4">
              <RetentionStrip statuses={statusesOf(student)} label={`${student.name} retention`} />
            </div>
            <p className={cn(lbl, "mt-5")}>Select a Para</p>
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6 lg:grid-cols-5">
              {PARAS.map((p) => (
                <ParaTile key={p.number} compact number={p.number} arabic={p.arabic} transliteration={p.name} status={student.paras[p.number].status} selected={para === p.number} onClick={() => setPara(p.number)} />
              ))}
            </div>
          </div>
          <Editor key={`${student.id}-${para}`} student={student} para={para} />
        </div>
      )}
    </div>
  );
}
