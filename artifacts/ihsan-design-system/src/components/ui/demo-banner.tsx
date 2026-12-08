import { FlaskConical } from "lucide-react";
import { cn } from "../../lib/utils";

export function DemoBanner({
  label = "Demo Prototype — Fictional Sample Data",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="note"
      data-testid="banner-demo"
      className={cn(
        "flex flex-wrap items-center justify-center gap-2 bg-primary px-4 py-1.5 text-center text-xs font-medium tracking-wide text-primary-foreground",
        className,
      )}
    >
      <FlaskConical className="h-3.5 w-3.5 shrink-0 text-chart-2" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
