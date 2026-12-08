import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

/** Eight-point star — the single decorative ornament used across Project Ihsan. */
export function Ornament({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("text-chart-2", className)}
    >
      <rect x="5" y="5" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        transform="rotate(45 12 12)"
      />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
    </svg>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  arabic,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  arabic?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent-foreground">
            <Ornament size={12} /> {eyebrow}
          </p>
        )}
        <h2 className="flex flex-wrap items-baseline gap-x-3 text-xl font-semibold tracking-tight text-primary md:text-2xl">
          {title}
          {arabic && (
            <span lang="ar" className="font-serif text-lg font-medium leading-[1.9] text-accent-foreground">
              {arabic}
            </span>
          )}
        </h2>
        {description && (
          <p className="mt-1.5 max-w-xl text-sm font-medium leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
