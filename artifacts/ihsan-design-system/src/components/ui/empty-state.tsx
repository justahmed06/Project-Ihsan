import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import { Ornament } from "./section-header";

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-testid="state-empty"
      className={cn(
        "flex flex-col items-center rounded-3xl border border-dashed border-border bg-card/60 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-secondary">
        <Ornament size={24} />
      </div>
      <p className="font-semibold text-primary">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
