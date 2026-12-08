import { SectionHeader } from "../components/ui/section-header";
import { StatusBadge } from "../components/ui/status-badge";
import { RetentionStrip } from "../components/ui/retention-strip";
import { SessionItem } from "../components/ui/session-item";
import { EmptyState } from "../components/ui/empty-state";
import { ParaTile } from "../components/ui/para-tile";
import { PrivateNote } from "../components/ui/private-note";
import { STATUS_ORDER, type ParaStatus } from "../lib/para-status";
import { Guidelines } from "./parts";

const CORE_SWATCHES = [
  { name: "Primary (Forest)", role: "Actions, headings, focus ring", className: "bg-primary" },
  { name: "Secondary (Sage)", role: "Quiet surfaces, selected states", className: "bg-secondary border border-border" },
  { name: "Accent (Gold Wash)", role: "Revise tint, Qari notes", className: "bg-accent border border-border" },
] as const;

const SUPPORTING_SWATCHES = [
  { name: "Background", className: "border border-border bg-background" },
  { name: "Foreground", className: "bg-foreground" },
  { name: "Muted", className: "bg-muted border border-border" },
  { name: "Destructive (Clay)", className: "bg-destructive" },
  { name: "Decorative Gold", className: "bg-chart-2" },
] as const;

const TYPE_SCALE = [
  { label: "Display", spec: "36 / 48px · 600", sample: "A quiet circle", className: "text-3xl sm:text-4xl font-semibold tracking-tight text-primary" },
  { label: "Title", spec: "24px · 600", sample: "Your strength map", className: "text-2xl font-semibold tracking-tight text-primary" },
  { label: "Heading", spec: "18px · 600", sample: "Upcoming sessions", className: "text-lg font-semibold text-primary" },
  { label: "Body", spec: "16px · 400 · 1.6", sample: "Recite slowly. Your Qari is listening with care.", className: "text-base leading-relaxed text-foreground" },
  { label: "Caption", spec: "12px · 600 · 0.14em", sample: "LAST HEARD · 12 MARCH", className: "text-xs font-semibold uppercase tracking-[0.14em] text-accent-foreground" },
] as const;

const ARABIC_SCALE = [
  { label: "Arabic Display", spec: "60px · Noto Naskh Arabic", sample: "إحسان", className: "font-serif text-5xl text-primary leading-[1.6]" },
  { label: "Para Name", spec: "24px · Noto Naskh Arabic", sample: "تبارك الذي", className: "font-serif text-2xl text-foreground leading-[1.8]" },
  { label: "Quranic Inline", spec: "20px · Noto Naskh Arabic", sample: "وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا", className: "font-serif text-xl text-primary leading-[1.9]" },
] as const;

const SPACING_SCALE = [
  { label: "4px", className: "w-1" },
  { label: "8px", className: "w-2" },
  { label: "16px", className: "w-4" },
  { label: "24px", className: "w-6" },
  { label: "32px", className: "w-8" },
  { label: "48px", className: "w-12" },
  { label: "64px", className: "w-16" },
] as const;

const PILOT_SAMPLE_STATUSES: ParaStatus[] = [
  "strong", "strong", "strong", "revise", "strong",
  "strong", "revise", "weak", "strong", "revise",
  "revise", "strong", "strong", "weak", "revise",
  "strong", "strong", "revise", "revise", "weak",
  "unassessed", "unassessed", "strong", "strong", "revise",
  "strong", "strong", "strong", "strong", "strong",
];

function Swatch({
  name,
  role,
  className,
}: {
  name: string;
  role?: string;
  className: string;
}) {
  return (
    <div className="space-y-2">
      <div className={`h-16 rounded-lg ${className}`} />
      <div>
        <p className="text-sm font-medium text-foreground">{name}</p>
        {role ? <p className="text-xs text-muted-foreground">{role}</p> : null}
      </div>
    </div>
  );
}

export function OverviewPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 text-card-foreground">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
          Core palette
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {CORE_SWATCHES.map((swatch) => (
            <Swatch key={swatch.name} {...swatch} />
          ))}
        </div>
      </section>

      <section className="space-y-6 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
            Component library (13 of 13 families)
          </h2>
          <span className="text-xs text-muted-foreground">
            Browse every interactive story in the left navigation
          </span>
        </div>

        <div className="space-y-2 border-t border-border pt-5">
          <p className="text-xs font-medium text-muted-foreground">SectionHeader &amp; Ornament</p>
          <SectionHeader
            eyebrow="Strength map"
            title="Your thirty Paras"
            arabic="أجزاء القرآن"
            description="Classifications change only after your Qari listens."
          />
        </div>

        <div className="space-y-2 border-t border-border pt-5">
          <p className="text-xs font-medium text-muted-foreground">StatusBadge &amp; StatusGlyph</p>
          <div className="flex flex-wrap gap-2">
            {STATUS_ORDER.map((status) => (
              <StatusBadge key={status} status={status} showArabic />
            ))}
          </div>
        </div>

        <div className="space-y-2 border-t border-border pt-5">
          <p className="text-xs font-medium text-muted-foreground">ParaTile</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ParaTile number={1} arabic="الم" transliteration="Alif Lam Mim" status="strong" />
            <ParaTile number={4} arabic="لن تنالوا" transliteration="Lan Tanaloo" status="revise" />
            <ParaTile number={8} arabic="ولو أننا" transliteration="Wa Lau Annana" status="weak" selected />
            <ParaTile number={21} arabic="اتل ما أوحي" transliteration="Utlu Ma Oohi" status="unassessed" />
          </div>
        </div>

        <div className="space-y-2 border-t border-border pt-5">
          <p className="text-xs font-medium text-muted-foreground">RetentionStrip</p>
          <div className="rounded-2xl border border-border bg-background p-4">
            <RetentionStrip statuses={PILOT_SAMPLE_STATUSES} label="Thirty Paras retention" />
          </div>
        </div>

        <div className="space-y-2 border-t border-border pt-5">
          <p className="text-xs font-medium text-muted-foreground">PrivateNote</p>
          <PrivateNote label="Private note from your Qari" author="Qari Usman Tariq · 5 December 2026">
            Qalqalah was soft in places; let it settle before moving on.
          </PrivateNote>
        </div>

        <div className="space-y-2 border-t border-border pt-5">
          <p className="text-xs font-medium text-muted-foreground">SessionItem</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <SessionItem
              date="2026-12-10"
              time="6:15"
              title="Para 8 · Wa Lau Annana"
              subtitle="Al-A'raf 1–58 · with Qari Usman Tariq"
              mode="Video call"
            />
            <SessionItem
              date="2026-12-13"
              time="18:30"
              title="Para 14 · Rubama"
              subtitle="Al-Hijr · Masjid study circle"
              mode="In person"
            />
          </div>
        </div>

        <div className="space-y-2 border-t border-border pt-5">
          <p className="text-xs font-medium text-muted-foreground">EmptyState</p>
          <EmptyState
            title="No Paras match that filter"
            description="Try showing all thirty Paras to see your full strength map."
          />
        </div>
      </section>
    </div>
  );
}

export function ColorsPage() {
  return (
    <div className="space-y-8 rounded-xl border border-border bg-card p-6 text-card-foreground">
      <section className="space-y-4">
        <div>
          <h2 className="font-semibold text-primary">Core palette</h2>
          <p className="text-sm text-muted-foreground">
            Every surface in Project Ihsan derives from Deep Forest, Sage, Warm Ivory, Ink, and decorative Muted Gold.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {CORE_SWATCHES.map((swatch) => (
            <Swatch key={swatch.name} {...swatch} />
          ))}
        </div>
      </section>

      <section className="space-y-4 border-t border-border pt-6">
        <div>
          <h2 className="font-semibold text-primary">Semantic and surface colors</h2>
          <p className="text-sm text-muted-foreground">
            Warm Ivory ground (never pure white), Ink reading text, Clay for gentle care, and Muted Gold strictly for non-text ornament.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {SUPPORTING_SWATCHES.map((swatch) => (
            <Swatch key={swatch.name} {...swatch} />
          ))}
        </div>
      </section>

      <section className="space-y-3 border-t border-border pt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
          Color usage guidelines
        </h2>
        <Guidelines
          items={[
            { kind: "do", text: "Use Warm Ivory (#F7F5EF) as the page ground and Parchment (#FBFAF6) for cards — never harsh pure white." },
            { kind: "do", text: "Reserve Muted Gold (#B69A60) for decorative ornaments, subtle borders, and vertical note stripes; use accessible Gold Ink (#6B5426) for text on light surfaces." },
            { kind: "do", text: "Use high-contrast Deep Forest (#183E35) for keyboard focus indicators on light surfaces and Warm Ivory (#F7F5EF) on dark surfaces." },
            { kind: "dont", text: "Use pure red for Weak classifications or rely on color alone without a shape-coded StatusGlyph and written label." },
          ]}
        />
      </section>
    </div>
  );
}

export function FontsPage() {
  return (
    <div className="space-y-8 rounded-xl border border-border bg-card p-6 text-card-foreground">
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
          English — Plus Jakarta Sans
        </h2>
        <div className="mt-4 space-y-4">
          {TYPE_SCALE.map((entry) => (
            <div key={entry.label} className="grid gap-2 border-b border-border/60 pb-4 last:border-b-0 sm:grid-cols-[140px_1fr]">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-foreground">
                  {entry.label}
                </span>
                <span className="text-xs text-muted-foreground">{entry.spec}</span>
              </div>
              <p className={entry.className}>{entry.sample}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border pt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
          Arabic — Noto Naskh Arabic
        </h2>
        <div className="mt-4 space-y-4">
          {ARABIC_SCALE.map((entry) => (
            <div key={entry.label} className="grid gap-2 border-b border-border/60 pb-4 last:border-b-0 sm:grid-cols-[140px_1fr]">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-foreground">
                  {entry.label}
                </span>
                <span className="text-xs text-muted-foreground">{entry.spec}</span>
              </div>
              <p lang="ar" dir="rtl" className={entry.className}>
                {entry.sample}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 border-t border-border pt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">
          Typography guidelines
        </h2>
        <Guidelines
          items={[
            { kind: "do", text: "Keep small UI captions, eyebrows, and metadata at 12px or larger with medium or semibold weight." },
            { kind: "do", text: "Always mark Arabic script with lang='ar' and generous line-height (1.9) in Noto Naskh Arabic." },
            { kind: "dont", text: "Use sub-12px micro-text for body metadata or drop letter contrast below WCAG AA." },
          ]}
        />
      </section>
    </div>
  );
}

export function LayoutPage() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
        <h2 className="font-semibold text-primary">Spacing</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Derived from the 4px (0.25rem) base spacing token for calm breathing room.
        </p>
        <div className="mt-6 space-y-4">
          {SPACING_SCALE.map((space) => (
            <div key={space.label} className="flex items-center gap-4">
              <span className="w-10 text-xs font-medium text-muted-foreground tabular-nums">
                {space.label}
              </span>
              <div className={`h-3 rounded-full bg-primary ${space.className}`} />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
        <h2 className="font-semibold text-primary">Radius</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Soft, tactile corners derived from the 14px (0.875rem) base radius token.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4">
          {[
            { label: "Small (10px)", className: "rounded-sm" },
            { label: "Medium (12px)", className: "rounded-md" },
            { label: "Large (14px)", className: "rounded-lg" },
            { label: "Extra large (18px)", className: "rounded-xl" },
          ].map((radius) => (
            <div
              key={radius.label}
              className={`flex h-24 items-end border border-border bg-secondary/50 p-3 ${radius.className}`}
            >
              <span className="text-xs font-medium text-foreground">{radius.label}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ContentPage() {
  return (
    <div className="space-y-6 rounded-xl border border-border bg-card p-6 text-card-foreground">
      <div>
        <h2 className="font-semibold text-primary">Voice and tone</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Project Ihsan is a quiet, private study circle between a Hafiz and their Qari — never a gamified classroom.
        </p>
      </div>
      <Guidelines
        items={[
          { kind: "do", text: "Frame revision as calm companionship and steady care ('Deserves patient, focused attention')." },
          { kind: "do", text: "State clearly when notes and classifications are private between teacher and student." },
          { kind: "dont", text: "Use spiritual scores, public leaderboards, streak counters, or guilt-inducing reminders." },
        ]}
      />
    </div>
  );
}
