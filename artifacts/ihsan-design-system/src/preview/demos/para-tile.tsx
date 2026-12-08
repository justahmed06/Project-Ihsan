import { useState } from "react";
import { ParaTile } from "../../components/ui/para-tile";
import { Guidelines, Stack } from "../parts";

const SAMPLES = [
  { number: 1, arabic: "الم", transliteration: "Alif Lam Mim", status: "strong" as const },
  { number: 4, arabic: "لن تنالوا", transliteration: "Lan Tanaloo", status: "revise" as const },
  { number: 8, arabic: "ولو أننا", transliteration: "Wa Lau Annana", status: "weak" as const },
  { number: 21, arabic: "اتل ما أوحي", transliteration: "Utlu Ma Oohi", status: "unassessed" as const },
];

export function ParaTileDemo() {
  const [selected, setSelected] = useState<number>(8);

  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Stack label="Full tiles (interactive selection)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLES.map((p) => (
            <ParaTile
              key={p.number}
              {...p}
              selected={selected === p.number}
              onClick={() => setSelected(p.number)}
            />
          ))}
        </div>
      </Stack>

      <Stack label="Compact tiles (assessment workspace selector)">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SAMPLES.map((p) => (
            <ParaTile
              key={`compact-${p.number}`}
              {...p}
              compact
              selected={selected === p.number}
              onClick={() => setSelected(p.number)}
            />
          ))}
        </div>
      </Stack>

      <div className="border-t pt-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Guidelines</p>
        <Guidelines
          items={[
            { kind: "do", text: "Use full tiles on the Hafiz Strength Map and compact tiles inside the Qari Assessment selector." },
            { kind: "do", text: "Keep Arabic Para names right-aligned with lang='ar' and dir='rtl'." },
            { kind: "dont", text: "Rely on tile background color alone — every tile pairs tint with StatusGlyph and written label." },
          ]}
        />
      </div>
    </div>
  );
}
