import { motion } from "framer-motion";
import { Link } from "wouter";
import { ArrowRight, Ear, Lock, Palette, UserRound, Users } from "lucide-react";
import { Ornament } from "@/design-system/SectionHeader";
import { StatusBadge } from "@/design-system/StatusBadge";
import { STATUS_ORDER } from "@/design-system/tokens";

const rise = (i: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] as const },
});

const PRINCIPLES = [
  { icon: Lock, title: "Private by nature", body: "What your Qari hears stays between the two of you. No public profiles, no comparisons." },
  { icon: Ear, title: "Human-led listening", body: "Every classification is given by a teacher who heard you recite — never by an algorithm." },
  { icon: Users, title: "Companionship, not competition", body: "No scores, rankings, streaks or reminders that shame. Only steady, dignified revision." },
];

export default function Welcome() {
  return (
    <div className="mx-auto max-w-6xl px-4 md:px-8">
      <section className="relative grid gap-10 pt-12 md:pt-20 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div>
          <motion.p {...rise(0)} className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A7445]">
            <Ornament size={12} /> A study circle for lifelong Hifz
          </motion.p>
          <motion.h1 {...rise(1)} className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight text-forest md:text-6xl">
            Keep the Quran close,
            <br />
            <span className="text-ink/70">with someone listening.</span>
          </motion.h1>
          <motion.p {...rise(2)} className="mt-6 max-w-lg text-base leading-relaxed text-ink/80 md:text-lg">
            Project Ihsan pairs each Hafiz with a Qari for quiet, one-to-one revision — a map of the thirty Paras, a
            gentle weekly plan, and an unhurried path toward Taraweeh.
          </motion.p>
          <motion.div {...rise(3)} className="mt-6 flex flex-wrap gap-2" aria-label="Retention classifications">
            {STATUS_ORDER.map((s) => (
              <StatusBadge key={s} status={s} showArabic />
            ))}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto aspect-square w-full max-w-[420px]"
          aria-hidden
        >
          <div className="absolute inset-0 rounded-[40%] bg-sage/70" />
          <motion.svg
            viewBox="0 0 200 200"
            className="absolute inset-0 h-full w-full text-gold"
            animate={{ rotate: 360 }}
            transition={{ duration: 240, repeat: Infinity, ease: "linear" }}
          >
            {[0, 1, 2, 3].map((k) => (
              <rect key={k} x="40" y="40" width="120" height="120" fill="none" stroke="currentColor" strokeWidth="0.6" opacity={0.55} transform={`rotate(${k * 22.5} 100 100)`} />
            ))}
            <circle cx="100" cy="100" r="86" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1 4" />
          </motion.svg>
          <div className="absolute inset-0 grid place-items-center">
            <div className="text-center">
              <p lang="ar" className="font-arabic text-7xl text-forest md:text-8xl">
                إحسان
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-[0.24em] text-[#8A7445]">Ihsan · excellence</p>
            </div>
          </div>
        </motion.div>
      </section>

      <motion.blockquote {...rise(4)} className="mx-auto mt-14 max-w-2xl border-y border-[#E3DFD3] py-8 text-center">
        <p lang="ar" dir="rtl" className="font-arabic text-2xl text-forest md:text-3xl">
          وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا
        </p>
        <p className="mt-2 text-sm text-muted-foreground">"And recite the Quran with measured recitation." — Al-Muzzammil 73:4</p>
      </motion.blockquote>

      <section aria-labelledby="enter" className="mt-14">
        <h2 id="enter" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8A7445]">
          Enter the prototype
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <motion.div {...rise(5)}>
            <Link
              href="/hafiz"
              data-testid="link-enter-hafiz"
              className="group flex h-full flex-col rounded-3xl bg-forest p-6 text-ivory transition-transform hover:-translate-y-0.5 md:p-8"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-ivory/10">
                <UserRound className="h-5 w-5 text-gold" aria-hidden />
              </span>
              <span className="mt-6 text-sm text-ivory/70">Enter as a Hafiz</span>
              <span className="mt-1 text-2xl font-semibold">Bilal Ahmad</span>
              <span className="mt-2 max-w-sm text-sm text-ivory/75">
                Your private strength map, your Qari's notes, and this week's revision.
              </span>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-gold">
                Open sanctuary <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          </motion.div>
          <motion.div {...rise(6)}>
            <Link
              href="/qari"
              data-testid="link-enter-qari"
              className="group flex h-full flex-col rounded-3xl border border-[#DCC9A0] bg-[#F3EBDA] p-6 text-ink transition-transform hover:-translate-y-0.5 md:p-8"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-ivory">
                <Ear className="h-5 w-5 text-forest" aria-hidden />
              </span>
              <span className="mt-6 text-sm text-ink/60">Enter as a Qari</span>
              <span className="mt-1 text-2xl font-semibold text-forest">Qari Usman Tariq</span>
              <span className="mt-2 max-w-sm text-sm text-ink/75">
                A circle of six Huffaz. Listen, classify each Para, and set the next portion.
              </span>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-forest">
                Open circle <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          </motion.div>
        </div>
        <Link
          href="/design-system"
          data-testid="link-enter-design-system"
          className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-[#E3DFD3] bg-card px-5 py-4 transition-colors hover:bg-sage/50"
        >
          <span className="flex items-center gap-3">
            <Palette className="h-5 w-5 text-gold" aria-hidden />
            <span>
              <span className="block font-semibold text-forest">Inspect the design system</span>
              <span className="block text-sm text-muted-foreground">Tokens, type, and reusable Ihsan components</span>
            </span>
          </span>
          <ArrowRight className="h-4 w-4 text-forest" aria-hidden />
        </Link>
      </section>

      <section className="mt-16 grid gap-8 md:grid-cols-3" aria-label="Principles">
        {PRINCIPLES.map((p, i) => (
          <motion.div
            key={p.title}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: i * 0.1 }}
            className="border-t border-gold/50 pt-5"
          >
            <p.icon className="h-5 w-5 text-forest" aria-hidden />
            <h3 className="mt-3 font-semibold text-forest">{p.title}</h3>
            <p className="mt-1 text-sm text-ink/75">{p.body}</p>
          </motion.div>
        ))}
      </section>
    </div>
  );
}
