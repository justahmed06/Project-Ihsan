# SectionHeader & Ornament

- **Provenance:** Workspace app `artifacts/ihsan`
- **Source:** `artifacts/ihsan/src/design-system/SectionHeader.tsx` (lines 1–51)
- **Public Exports:** `Ornament`, `SectionHeader`
- **Dependencies:** `cn` (`src/lib/utils.tsx`)
- **Usage Evidence (6 consumer files):** `welcome.tsx`, `hafiz.tsx`, `roadmap.tsx`, `qari.tsx`, `assess.tsx`, `AppShell.tsx`
- **Chunk:** Chunk 1 (Pilot)

## API & Behavior
- `Ornament({ size = 18, className })`: 8-point geometric star SVG (two rotated 14×14 squares + 1.8px center dot). The single decorative ornament used across Project Ihsan; uses decorative Muted Gold (`--color-chart-2` / `text-chart-2`) and `aria-hidden="true"`.
- `SectionHeader({ eyebrow?, title, arabic?, description?, action?, className })`: Responsive flex header (`flex-col sm:flex-row sm:items-end sm:justify-between`). Eyebrow pairs `Ornament` (12px) with 12px uppercase semibold `accent-foreground` (Gold Ink light / Gold on Forest dark). Title renders `text-xl md:text-2xl font-semibold tracking-tight text-primary`, optional Arabic title in `font-serif` (Noto Naskh Arabic) `lang="ar"`, optional muted description, and optional right-aligned `action` slot.
