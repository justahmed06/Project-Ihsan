import { SessionItem } from "../../components/ui/session-item";
import { Guidelines, Stack } from "../parts";

export function SessionItemDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Stack label="Video call sitting">
        <SessionItem
          date="2026-12-10"
          time="6:15"
          title="Para 8 · Wa Lau Annana"
          subtitle="Al-A'raf 1–58 · with Qari Usman Tariq"
          mode="Video call"
        />
      </Stack>

      <Stack label="In-person sitting">
        <SessionItem
          date="2026-12-13"
          time="18:30"
          title="Para 14 · Rubama"
          subtitle="Al-Hijr · Masjid study circle"
          mode="In person"
        />
      </Stack>

      <div className="border-t pt-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Guidelines</p>
        <Guidelines
          items={[
            { kind: "do", text: "Always indicate privacy with the subtle Lock icon on one-to-one sittings." },
            { kind: "do", text: "Pair the calendar tile with weekday, time, and session mode (Video call or In person)." },
          ]}
        />
      </div>
    </div>
  );
}
