import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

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
      className={cn("relative rounded-2xl border border-[#E6D9B9] bg-[#FAF5EA] p-4 pl-5", className)}
      data-testid="note-private"
    >
      <span className="absolute inset-y-4 left-0 w-[3px] rounded-r bg-gold" aria-hidden />
      <figcaption className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-gold-text">
        <Lock className="h-3.5 w-3.5" aria-hidden /> {label}
      </figcaption>
      <div className="text-[15px] leading-relaxed text-ink">{children}</div>
      {author && <p className="mt-2 text-xs font-medium text-muted-foreground">— {author}</p>}
    </figure>
  );
}
