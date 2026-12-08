import { SectionHeader, Ornament } from "../../components/ui/section-header";
import { Guidelines, Row, Stack } from "../parts";

export function SectionHeaderDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Stack label="Full section header with Arabic & action">
        <SectionHeader
          eyebrow="Strength map"
          title="Your thirty Paras"
          arabic="أجزاء القرآن"
          description="Select any Para to read your Qari's private notes. Classifications change only after your teacher listens."
          action={
            <button
              type="button"
              className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              This week's roadmap
            </button>
          }
        />
      </Stack>

      <Stack label="Minimal header (title + eyebrow only)">
        <SectionHeader eyebrow="Private circle" title="Upcoming sittings" />
      </Stack>

      <Row label="Eight-point star ornament sizes">
        <span className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs text-muted-foreground">
          <Ornament size={12} /> 12px (eyebrow)
        </span>
        <span className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs text-muted-foreground">
          <Ornament size={18} /> 18px (default)
        </span>
        <span className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs text-muted-foreground">
          <Ornament size={24} /> 24px (medallion)
        </span>
      </Row>

      <div className="border-t pt-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Guidelines</p>
        <Guidelines
          items={[
            { kind: "do", text: "Use the eight-point star Ornament as the single decorative motif in eyebrows and quiet states." },
            { kind: "do", text: "Pair English titles with Arabic headings in Noto Naskh Arabic where it grounds the study circle." },
            { kind: "dont", text: "Stack multiple decorative ornaments or use Muted Gold (#B69A60) for eyebrow text on light surfaces." },
          ]}
        />
      </div>
    </div>
  );
}
