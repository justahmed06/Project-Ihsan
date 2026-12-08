# EmptyState

- **Provenance:** Workspace app `artifacts/ihsan`
- **Source:** `artifacts/ihsan/src/design-system/EmptyState.tsx` (lines 1–32)
- **Public Exports:** `EmptyState`
- **Dependencies:** `cn` (`src/lib/utils.tsx`), `Ornament` (`src/components/ui/section-header.tsx`)
- **Usage Evidence (4 consumer files):** `hafiz.tsx`, `roadmap.tsx`, `qari.tsx`, `assess.tsx`
- **Chunk:** Chunk 1 (Pilot)

## API & Behavior
- `EmptyState({ title, description, action?, className })`: Calm dashed-border container (`rounded-3xl border border-dashed bg-card/60 px-6 py-12 text-center`) with a circular `bg-secondary` medallion holding `Ornament` (24px), `text-primary` semibold title, `text-muted-foreground` description, and optional `action` slot.
