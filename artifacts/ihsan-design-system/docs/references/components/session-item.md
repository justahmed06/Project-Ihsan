# SessionItem

- **Provenance:** Workspace app `artifacts/ihsan`
- **Source:** `artifacts/ihsan/src/design-system/SessionItem.tsx` (lines 1–38)
- **Public Exports:** `SessionItem`, `SessionItemProps`
- **Dependencies:** `date-fns` (`format`, `parseISO`), `lucide-react` (`Lock`, `Video`, `MapPin`)
- **Usage Evidence (3 consumer files):** `hafiz.tsx`, `roadmap.tsx`, `qari.tsx`
- **Chunk:** Chunk 1 (Pilot)

## API & Behavior
- `SessionItem({ date, time, title, subtitle, mode })`: One-to-one sitting card (`rounded-2xl border bg-card p-3.5 pr-4`) with a Sage (`bg-secondary text-secondary-foreground`) calendar date tile, truncated title/subtitle, weekday + time + mode (`"Video call" | "In person"`) metadata row, and decorative Muted Gold `Lock` icon (`aria-label="Private one-to-one session"`).
