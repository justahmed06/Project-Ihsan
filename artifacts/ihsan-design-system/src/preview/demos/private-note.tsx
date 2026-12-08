import { PrivateNote } from "../../components/ui/private-note";
import { Guidelines, Stack } from "../parts";

export function PrivateNoteDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Stack label="Teacher note with attribution">
        <PrivateNote label="Private note from your Qari" author="Qari Usman Tariq · 5 December 2026">
          Qalqalah was soft in places; let it settle before moving on. Slow down at the opening of Al-A&apos;raf so the
          transitions stay calm.
        </PrivateNote>
      </Stack>

      <Stack label="Revision focus note (without author)">
        <PrivateNote label="Revision focus">
          Read Al-A&apos;raf 1–58 aloud twice after Fajr before Thursday&apos;s sitting.
        </PrivateNote>
      </Stack>

      <div className="border-t pt-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Guidelines</p>
        <Guidelines
          items={[
            { kind: "do", text: "Use the left Muted Gold accent stripe and Lock icon to signal one-to-one confidentiality." },
            { kind: "dont", text: "Expose private notes on public profiles or shared group feeds." },
          ]}
        />
      </div>
    </div>
  );
}
