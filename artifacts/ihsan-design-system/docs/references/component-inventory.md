# Project Ihsan Component Inventory

Source: existing workspace app `artifacts/ihsan` (`src/design-system/` and consumed `src/components/ui/` primitives).
Ranked by unique consumer-file count across `artifacts/ihsan/src/App.tsx`, `src/components/AppShell.tsx`, and `src/pages/` (excluding self-imports and the design-system showcase page).

| Family | Reference | Dependencies / Blockers | Importance Evidence | Chunk | Status |
| --- | --- | --- | --- | --- | --- |
| SectionHeader (`SectionHeader`, `Ornament`) | `docs/references/components/section-header.md` | `cn` | 6 consumer files (`welcome`, `hafiz`, `roadmap`, `qari`, `assess`, `AppShell`) | Chunk 1 (Pilot) | implemented |
| StatusBadge (`StatusBadge`, `StatusGlyph`) | `docs/references/components/status-badge.md` | `cn`, `para-status` tokens | 4 consumer files (`welcome`, `hafiz`, `roadmap`, `assess`) + used by `ParaTile`, `RetentionStrip` | Chunk 1 (Pilot) | implemented |
| EmptyState (`EmptyState`) | `docs/references/components/empty-state.md` | `cn`, `Ornament` (Chunk 1) | 4 consumer files (`hafiz`, `roadmap`, `qari`, `assess`) | Chunk 1 (Pilot) | implemented |
| RetentionStrip (`RetentionStrip`) | `docs/references/components/retention-strip.md` | `StatusGlyph` (Chunk 1), `para-status` tokens | 3 consumer files (`hafiz`, `qari`, `assess`) | Chunk 1 (Pilot) | implemented |
| SessionItem (`SessionItem`) | `docs/references/components/session-item.md` | `date-fns`, `lucide-react` | 3 consumer files (`hafiz`, `roadmap`, `qari`) | Chunk 1 (Pilot) | implemented |
| ParaTile (`ParaTile`) | `docs/references/components/para-tile.md` | `framer-motion`, `cn`, `StatusGlyph` (Chunk 1), `para-status` tokens | 2 consumer files (`hafiz`, `assess`) | Chunk 2 | implemented |
| PrivateNote (`PrivateNote`) | `docs/references/components/private-note.md` | `lucide-react`, `cn` | 2 consumer files (`hafiz`, `roadmap`) | Chunk 2 | implemented |
| DemoBanner (`DemoBanner`) | `docs/references/components/demo-banner.md` | `lucide-react` | 1 consumer file (`AppShell`) | Chunk 2 | implemented |
| Sheet (`Sheet`, `SheetContent`, `SheetHeader`, `SheetTitle`, `SheetDescription`, etc.) | `docs/references/components/sheet.md` | `@radix-ui/react-dialog`, `class-variance-authority`, `lucide-react`, `cn` | 1 consumer file (`hafiz`) | Chunk 2 | implemented |
| AlertDialog (`AlertDialog`, `AlertDialogContent`, `AlertDialogAction`, etc.) | `docs/references/components/alert-dialog.md` | `@radix-ui/react-alert-dialog`, `cn` | 1 consumer file (`AppShell`) | Chunk 2 | implemented |
| Toast (`Toast`, `Toaster`, `useToast`) | `docs/references/components/toast.md` | `@radix-ui/react-toast`, `class-variance-authority`, `lucide-react`, `cn` | 1 mount (`App`) + 2 hook consumers (`AppShell`, `assess`) | Chunk 3 | implemented |
| Tooltip (`TooltipProvider`, `Tooltip`, `TooltipTrigger`, `TooltipContent`) | `docs/references/components/tooltip.md` | `@radix-ui/react-tooltip`, `cn` | 1 consumer file (`App`) | Chunk 3 | implemented |
| Skeleton (`Skeleton`) | `docs/references/components/skeleton.md` | `cn` | 1 consumer file (`design-system`) | Chunk 3 | implemented |
