import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { cn } from "../../lib/utils";

export function PrivateNote({
  label,
  author,
  children,
  className,
}: {
  label: string;
  author?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "relative rounded-2xl border border-chart-2/40 bg-accent/65 p-4 pl-5",
        className,
      )}
      data-testid="note-private"
    >
      <span className="absolute inset-y-4 left-0 w-[3px] rounded-r bg-chart-2" aria-hidden />
      <figcaption className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-accent-foreground">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden /> {label}
      </figcaption>
      <div className="text-[15px] leading-relaxed text-foreground">{children}</div>
      {author && <p className="mt-2 text-xs font-medium text-muted-foreground">— {author}</p>}
    </figure>
  );
}
