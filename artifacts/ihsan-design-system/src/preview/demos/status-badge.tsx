import { StatusBadge, StatusGlyph } from "../../components/ui/status-badge";
import { STATUS_ORDER, statusMeta } from "../../lib/para-status";
import { Guidelines, Row, Stack } from "../parts";

export function StatusBadgeDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Row label="English labels">
        {STATUS_ORDER.map((status) => (
          <StatusBadge key={status} status={status} />
        ))}
      </Row>

      <Row label="Bilingual (English + Arabic)">
        {STATUS_ORDER.map((status) => (
          <StatusBadge key={status} status={status} showArabic />
        ))}
      </Row>

      <Stack label="Shape-coded glyphs & meanings">
        <div className="grid gap-3 sm:grid-cols-2">
          {STATUS_ORDER.map((status) => {
            const m = statusMeta[status];
            return (
              <div key={status} className="flex items-start gap-3 rounded-xl border bg-background p-3.5">
                <div className="mt-0.5">
                  <StatusGlyph status={status} size={14} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {m.label}{" "}
                    <span lang="ar" className="font-serif font-medium text-accent-foreground">
                      · {m.arabic}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{m.hint}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Stack>

      <div className="border-t pt-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Guidelines</p>
        <Guidelines
          items={[
            { kind: "do", text: "Always pair classification color with its distinct geometric StatusGlyph and a written label." },
            { kind: "do", text: "Use calm Clay for Weak — inviting patient care rather than alarm." },
            { kind: "dont", text: "Replace classifications with numeric scores, letter grades, or bright red error tones." },
          ]}
        />
      </div>
    </div>
  );
}
