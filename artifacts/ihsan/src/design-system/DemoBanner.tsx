import { FlaskConical } from "lucide-react";

export function DemoBanner() {
  return (
    <div
      role="note"
      data-testid="banner-demo"
      className="flex items-center justify-center gap-2 bg-forest px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-[#E9E1CC]"
    >
      <FlaskConical className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
      Demo Prototype — Fictional Sample Data
    </div>
  );
}
