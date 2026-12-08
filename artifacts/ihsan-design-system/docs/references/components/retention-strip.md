# RetentionStrip

- **Provenance:** Workspace app `artifacts/ihsan`
- **Source:** `artifacts/ihsan/src/design-system/RetentionStrip.tsx` (lines 1–32)
- **Public Exports:** `RetentionStrip`
- **Dependencies:** `StatusGlyph` (`src/components/ui/status-badge.tsx`), `para-status` (`src/lib/para-status.tsx`)
- **Usage Evidence (3 consumer files):** `hafiz.tsx`, `qari.tsx`, `assess.tsx`
- **Chunk:** Chunk 1 (Pilot)

## API & Behavior
- `RetentionStrip({ statuses, label })`: 30-segment horizontal distribution bar in Para order (never a percentage or spiritual score) with accessible `role="img"` summary `aria-label`, followed by a wrapping count legend pairing `StatusGlyph`, tabular count, and classification label.
