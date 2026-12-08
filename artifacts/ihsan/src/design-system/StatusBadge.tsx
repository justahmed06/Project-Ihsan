import { cn } from "@/lib/utils";
import { statusMeta, type ParaStatus } from "./tokens";

/** Shape-coded indicator so classification never relies on colour alone. */
export function StatusGlyph({ status, size = 12 }: { status: ParaStatus; size?: number }) {
  const c = statusMeta[status].ink;
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
      {status === "strong" && <circle cx="6" cy="6" r="5" fill={c} />}
      {status === "revise" && (
        <>
          <circle cx="6" cy="6" r="4.4" fill="none" stroke={c} strokeWidth="1.3" />
          <path d="M6 1.6 A4.4 4.4 0 0 1 6 10.4 Z" fill={c} />
        </>
      )}
      {status === "weak" && (
        <>
          <circle cx="6" cy="6" r="4.4" fill="none" stroke={c} strokeWidth="1.3" />
          <circle cx="6" cy="6" r="1.5" fill={c} />
        </>
      )}
      {status === "unassessed" && (
        <circle cx="6" cy="6" r="4.4" fill="none" stroke={c} strokeWidth="1.3" strokeDasharray="2 1.6" />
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
        status === "unassessed" && "border-dashed",
        className,
      )}
      style={{ color: m.ink, background: m.tint, borderColor: m.line }}
    >
      <StatusGlyph status={status} size={10} />
      {m.label}
      {showArabic && (
        <span lang="ar" className="font-arabic font-normal opacity-80">
          · {m.arabic}
        </span>
      )}
    </span>
  );
}
