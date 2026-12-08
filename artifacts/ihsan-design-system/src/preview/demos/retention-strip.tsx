import { RetentionStrip } from "../../components/ui/retention-strip";
import type { ParaStatus } from "../../lib/para-status";
import { Guidelines, Stack } from "../parts";

const BILAL_SAMPLE: ParaStatus[] = [
  "strong", "strong", "strong", "revise", "strong",
  "strong", "revise", "weak", "strong", "revise",
  "revise", "strong", "strong", "weak", "revise",
  "strong", "strong", "revise", "revise", "weak",
  "unassessed", "unassessed", "strong", "strong", "revise",
  "strong", "strong", "strong", "strong", "strong",
];

const NEW_STUDENT_SAMPLE: ParaStatus[] = Array.from({ length: 30 }, (_, i) =>
  i < 4 ? "strong" : i < 7 ? "revise" : "unassessed",
);

export function RetentionStripDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Stack label="Active revision map (30 Paras)">
        <div className="rounded-2xl border bg-background p-4">
          <RetentionStrip statuses={BILAL_SAMPLE} label="Bilal Ahmad retention" />
        </div>
      </Stack>

      <Stack label="Early-stage map (mostly unassessed)">
        <div className="rounded-2xl border bg-background p-4">
          <RetentionStrip statuses={NEW_STUDENT_SAMPLE} label="New Hafiz retention" />
        </div>
      </Stack>

      <div className="border-t pt-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Guidelines</p>
        <Guidelines
          items={[
            { kind: "do", text: "Present the thirty Paras as a calm distribution strip with shape-coded legend counts." },
            { kind: "dont", text: "Aggregate Para classifications into a percentage score, grade, or leaderboard rank." },
          ]}
        />
      </div>
    </div>
  );
}
