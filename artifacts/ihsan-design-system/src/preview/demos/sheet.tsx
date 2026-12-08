import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../components/ui/sheet";
import { StatusBadge } from "../../components/ui/status-badge";
import { PrivateNote } from "../../components/ui/private-note";
import { Row } from "../parts";

export function SheetDemo() {
  return (
    <div className="space-y-8 rounded-xl border bg-card p-6 text-card-foreground">
      <Row label="Right-aligned detail sheet (closed by default)">
        <Sheet>
          <SheetTrigger asChild>
            <button
              type="button"
              className="inline-flex min-h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Open Para 8 detail sheet
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="overflow-y-auto">
            <SheetHeader>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-foreground">Para 8</p>
              <SheetTitle className="flex items-baseline justify-between gap-2 pr-6">
                <span>Wa Lau Annana</span>
                <span lang="ar" className="font-serif text-2xl text-primary">
                  ولو أننا
                </span>
              </SheetTitle>
              <SheetDescription>Al-An&apos;am 111 – Al-A&apos;raf 87 · Last heard 5 December 2026</SheetDescription>
            </SheetHeader>
            <div className="mt-5 space-y-4">
              <StatusBadge status="weak" showArabic />
              <PrivateNote label="Private note from your Qari" author="Qari Usman Tariq">
                Several pauses to search for the opening of ayat. Very natural after a long gap — read aloud twice before
                Thursday&apos;s sitting.
              </PrivateNote>
            </div>
          </SheetContent>
        </Sheet>
      </Row>
    </div>
  );
}
