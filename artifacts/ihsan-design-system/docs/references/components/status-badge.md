# StatusBadge & StatusGlyph

- **Provenance:** Workspace app `artifacts/ihsan`
- **Source:** `artifacts/ihsan/src/design-system/StatusBadge.tsx` (lines 1–58), `artifacts/ihsan/src/design-system/tokens.ts` (lines 1–32)
- **Public Exports:** `StatusGlyph`, `StatusBadge`, `ParaStatus`, `STATUS_ORDER`, `statusMeta`
- **Dependencies:** `cn` (`src/lib/utils.tsx`), `para-status.tsx` (`src/lib/para-status.tsx`)
- **Usage Evidence (4 consumer files + 2 internal):** `welcome.tsx`, `hafiz.tsx`, `roadmap.tsx`, `assess.tsx`, plus `ParaTile` and `RetentionStrip`
- **Chunk:** Chunk 1 (Pilot)

## API & Behavior
- Four Para retention classifications: `strong` (Strong · راسخ), `revise` (Revise · مراجعة), `weak` (Weak · عناية), `unassessed` (Unassessed · لم يُسمع).
- `StatusGlyph({ status, size = 12 })`: Shape-coded 12×12 SVG indicator so classification never relies on color alone (filled circle for Strong, half-filled circle for Revise, ringed dot for Weak, dashed circle for Unassessed).
- `StatusBadge({ status, showArabic = false, className })`: Pill badge pairing `StatusGlyph`, written English label, optional Arabic label (`lang="ar"`), and semantic tint/border/ink tokens (dashed border for `unassessed`). Adapts cleanly to both light and dark modes via CSS token variables.
