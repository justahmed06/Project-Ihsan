import { DemoBanner } from "../../components/ui/demo-banner";
import { Guidelines, Stack } from "../parts";

export function DemoBannerDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Stack label="Default prototype disclosure banner">
        <div className="overflow-hidden rounded-xl border border-border">
          <DemoBanner />
        </div>
      </Stack>

      <Stack label="Custom label">
        <div className="overflow-hidden rounded-xl border border-border">
          <DemoBanner label="Preview Environment — Sample Study Circle" />
        </div>
      </Stack>

      <div className="border-t pt-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Guidelines</p>
        <Guidelines
          items={[
            { kind: "do", text: "Place the banner above the top navigation whenever fictional demonstration data is displayed." },
            { kind: "dont", text: "Use the demo banner for marketing announcements or urgent alerts." },
          ]}
        />
      </div>
    </div>
  );
}
