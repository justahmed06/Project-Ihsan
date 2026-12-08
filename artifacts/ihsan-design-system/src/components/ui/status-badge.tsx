import { cn } from "../../lib/utils";
import { statusMeta, type ParaStatus } from "../../lib/para-status";

/** Shape-coded indicator so classification never relies on colour alone. */
export function StatusGlyph({ status, size = 12, className }: { status: ParaStatus; size?: number; className?: string }) {
  const m = statusMeta[status];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={cn("shrink-0", m.inkClass, className)}
    >
      {status === "strong" && <circle cx="6" cy="6" r="5" fill="currentColor" />}
      {status === "revise" && (
        <>
          <circle cx="6" cy="6" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M6 1.6 A4.4 4.4 0 0 1 6 10.4 Z" fill="currentColor" />
        </>
      )}
      {status === "weak" && (
        <>
          <circle cx="6" cy="6" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="6" cy="6" r="1.5" fill="currentColor" />
        </>
      )}
      {status === "unassessed" && (
        <circle cx="6" cy="6" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="2 1.6" />
      )}
    </svg>
  );
}

export function StatusBadge({
  status,
  showArabic = false,
  className,
}: {
  status: ParaStatus;
  showArabic?: boolean;
  className?: string;
}) {
  const m = statusMeta[status];
  return (
    <span
      data-testid={`badge-status-${status}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        m.inkClass,
        m.tintClass,
        m.lineClass,
        status === "unassessed" && "border-dashed",
        className,
      )}
    >
      <StatusGlyph status={status} size={10} />
      {m.label}
      {showArabic && (
        <span lang="ar" className="font-serif font-medium leading-[1.6]">
          · {m.arabic}
        </span>
      )}
    </span>
  );
}
