import { EmptyState } from "../../components/ui/empty-state";
import { Guidelines, Stack } from "../parts";

export function EmptyStateDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Stack label="Default empty state">
        <EmptyState
          title="No Paras match that filter"
          description="Try showing all thirty Paras to see your full strength map."
        />
      </Stack>

      <Stack label="Empty state with action">
        <EmptyState
          title="Choose a Hafiz to begin"
          description="Select a student above to open their thirty Paras and record what you heard."
          action={
            <button
              type="button"
              className="inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Show all Paras
            </button>
          }
        />
      </Stack>

      <div className="border-t pt-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Guidelines</p>
        <Guidelines
          items={[
            { kind: "do", text: "Keep empty-state language calm, literal, and encouraging — never scolding or urgent." },
            { kind: "dont", text: "Use empty states to shame missed sittings or display broken streak warnings." },
          ]}
        />
      </div>
    </div>
  );
}
