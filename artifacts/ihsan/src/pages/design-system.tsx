import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader, Ornament } from "@/design-system/SectionHeader";
import { StatusBadge } from "@/design-system/StatusBadge";
import { ParaTile } from "@/design-system/ParaTile";
import { SessionItem } from "@/design-system/SessionItem";
import { PrivateNote } from "@/design-system/PrivateNote";
import { EmptyState } from "@/design-system/EmptyState";
import { DemoBanner } from "@/design-system/DemoBanner";
import { RetentionStrip } from "@/design-system/RetentionStrip";
import { STATUS_ORDER, arabicScale, derived, palette, radii, spacing, statusMeta, typeScale, type ParaStatus } from "@/design-system/tokens";
import { PARAS } from "@/data/paras";

const SAMPLE: ParaStatus[] = "SSSRSSRWSRRSSWRSSRRWUUSSRSSSSS".split("").map((c) => ({ S: "strong", R: "revise", W: "weak", U: "unassessed" })[c] as ParaStatus);

function Block({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-[#E3DFD3] py-10">
      {children}
    </section>
  );
}

export default function DesignSystem() {
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(t);
  }, [loading]);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 md:px-8 md:pt-12">
      <SectionHeader eyebrow="Living guide · v0.1" title="Ihsan Design System" arabic="نظام التصميم" description="Tokens and components live in src/design-system/. Every surface derives from five colours; every classification pairs colour with shape and a written label." />

      <Block id="colour">
        <h3 className="text-lg font-semibold text-forest">Core palette</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-5">
          {palette.map((c) => (
            <div key={c.hex} className="overflow-hidden rounded-2xl border bg-card" data-testid={`swatch-${c.name.toLowerCase().replace(" ", "-")}`}>
              <div className="h-24 border-b" style={{ background: c.hex }} />
              <div className="p-3">
                <p className="font-semibold text-ink">{c.name}</p>
                <p className="font-mono text-xs font-medium text-muted-foreground">{c.hex} · {c.token}</p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-ink">{c.role}</p>
              </div>
            </div>
          ))}
        </div>
        <h4 className="mt-8 text-sm font-semibold text-forest">Derived surfaces & accessible text tokens</h4>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {derived.map((c) => (
            <div key={c.hex} className="flex items-center gap-3 rounded-xl border bg-card p-3">
              <span className="h-10 w-10 shrink-0 rounded-lg border" style={{ background: c.hex }} />
              <span className="min-w-0 text-xs">
                <span className="block font-semibold text-ink">{c.name}</span>
                <span className="block font-mono font-medium text-muted-foreground">{c.hex}</span>
                <span className="block font-medium text-muted-foreground">{c.role}</span>
              </span>
            </div>
          ))}
        </div>
      </Block>

      <Block id="type">
        <h3 className="text-lg font-semibold text-forest">Typography</h3>
        <p className="text-sm text-muted-foreground">Plus Jakarta Sans for English · Noto Naskh Arabic for Arabic</p>
        <div className="mt-5 grid gap-8 lg:grid-cols-2">
          <div className="space-y-4">
            {typeScale.map((t) => (
              <div key={t.name} className="border-b border-dashed border-[#E3DFD3] pb-3">
                <p className="text-xs font-medium text-muted-foreground">{t.name} · {t.spec}</p>
                <p className={`${t.cls} text-forest`}>{t.sample}</p>
              </div>
            ))}
          </div>
          <div className="space-y-4">
            {arabicScale.map((t) => (
              <div key={t.name} className="border-b border-dashed border-[#E3DFD3] pb-3 text-right">
                <p className="text-left text-xs font-medium text-muted-foreground">{t.name} · {t.spec}</p>
                <p lang="ar" dir="rtl" className={`font-arabic ${t.cls} text-forest`}>{t.sample}</p>
              </div>
            ))}
          </div>
        </div>
      </Block>

      <Block id="space">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold text-forest">Spacing · 4px base</h3>
            <div className="mt-4 space-y-2">
              {spacing.map((s) => (
                <div key={s} className="flex items-center gap-3 text-xs">
                  <span className="w-10 shrink-0 font-mono font-medium text-muted-foreground">{s}</span>
                  <span className="h-3 max-w-full rounded-sm bg-gold/70" style={{ width: s * 3 }} />
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-forest">Radii</h3>
            <div className="mt-4 flex flex-wrap gap-3">
              {radii.map((r) => (
                <div key={r.name} className="grid h-20 w-20 place-items-center border-2 border-forest/60 bg-sage text-xs" style={{ borderRadius: r.px }}>
                  <span className="text-center"><b>{r.name}</b><br />{r.px}px</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Block>

      <Block id="classification">
        <h3 className="text-lg font-semibold text-forest">Retention classifications</h3>
        <p className="text-sm text-muted-foreground">Colour, glyph and label together — legible in greyscale and to screen readers.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STATUS_ORDER.map((s) => (
            <div key={s} className="rounded-2xl border bg-card p-4">
              <StatusBadge status={s} showArabic />
              <p className="mt-3 text-sm text-ink">{statusMeta[s].hint}.</p>
              <p className="mt-2 font-mono text-xs font-medium text-muted-foreground">ink {statusMeta[s].ink} · tint {statusMeta[s].tint}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-2xl border bg-card p-4">
          <p className="mb-3 text-xs font-semibold text-forest">RetentionStrip — distribution, not a score</p>
          <RetentionStrip statuses={SAMPLE} label="Sample retention" />
        </div>
      </Block>

      <Block id="components">
        <h3 className="text-lg font-semibold text-forest">Components</h3>
        <div className="mt-5 grid gap-8 lg:grid-cols-2">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">ParaTile · default & compact</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[29, 8, 20, 22].map((n, i) => (
                <ParaTile key={n} number={n} arabic={PARAS[n - 1].arabic} transliteration={PARAS[n - 1].name} status={STATUS_ORDER[i]} />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {[1, 2, 3, 4, 5].map((n, i) => (
                <ParaTile key={n} compact number={n} arabic={PARAS[n - 1].arabic} transliteration={PARAS[n - 1].name} status={STATUS_ORDER[i % 4]} selected={i === 1} />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">SessionItem · PrivateNote · Ornament</p>
            <SessionItem date={new Date().toISOString().slice(0, 10)} time="After Fajr · 6:15" title="With Qari Usman Tariq" subtitle="Para 8 · Al-A'raf 1–58" mode="Video call" />
            <PrivateNote label="Tajwid" author="Qari Usman Tariq">Let the ghunnah breathe a little longer on noon mushaddad.</PrivateNote>
            <div className="flex items-center gap-3 text-forest"><Ornament size={28} /><span className="text-sm">Single ornament — eight-point star</span></div>
          </div>
        </div>
        <div className="mt-8 overflow-hidden rounded-2xl border"><DemoBanner /></div>
      </Block>

      <Block id="states">
        <h3 className="text-lg font-semibold text-forest">States</h3>
        <div className="mt-5 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-forest">Loading</p>
              <button type="button" onClick={() => setLoading(true)} aria-label="Replay loading state" data-testid="button-replay-loading" className="grid h-10 w-10 place-items-center rounded-full hover:bg-sage">
                <RefreshCw className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <div className="mt-4 min-h-[148px]" aria-busy={loading}>
              {loading ? (
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl bg-sage" />)}
                </div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((n, i) => (
                    <ParaTile key={n} compact number={n} arabic={PARAS[n - 1].arabic} transliteration={PARAS[n - 1].name} status={SAMPLE[i]} />
                  ))}
                </motion.div>
              )}
            </div>
          </div>
          <EmptyState title="No Paras in this view" description="When your Qari updates a Para it will appear here." />
          <div className="rounded-3xl border bg-card p-5">
            <p className="text-sm font-semibold text-forest">Success</p>
            <button type="button" onClick={() => { setSuccess(true); setTimeout(() => setSuccess(false), 2400); }} data-testid="button-demo-success" className="mt-4 min-h-11 rounded-full bg-forest px-5 text-sm font-semibold text-ivory">
              Save privately
            </button>
            <AnimatePresence>
              {success && (
                <motion.p role="status" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 flex items-center gap-1.5 text-sm text-forest">
                  <CheckCircle2 className="h-4 w-4" aria-hidden /> Saved · shared only with your student
                </motion.p>
              )}
            </AnimatePresence>
            <p className="mt-4 text-xs text-muted-foreground">Confirmations are calm and specific. No red alarms, no "overdue".</p>
          </div>
        </div>
      </Block>
    </div>
  );
}
