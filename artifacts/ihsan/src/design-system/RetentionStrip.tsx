import { STATUS_ORDER, statusMeta, type ParaStatus } from "./tokens";
import { StatusGlyph } from "./StatusBadge";

/** 30 segments in Para order — a distribution, never a score. */
export function RetentionStrip({ statuses, label }: { statuses: ParaStatus[]; label: string }) {
  const counts = STATUS_ORDER.map((s) => ({ s, n: statuses.filter((x) => x === s).length }));
  return (
    <div>
      <div className="flex gap-[3px]" role="img" aria-label={`${label}: ${counts.map((c) => `${c.n} ${statusMeta[c.s].label}`).join(", ")}`}>
        {statuses.map((s, i) => (
          <span
            key={i}
            className="h-5 flex-1 rounded-[3px]"
            style={{
              background: s === "unassessed" ? "transparent" : statusMeta[s].ink,
              opacity: s === "unassessed" ? 1 : s === "strong" ? 0.9 : 0.75,
              border: s === "unassessed" ? `1px dashed ${statusMeta.unassessed.line}` : undefined,
            }}
          />
        ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-muted-foreground">
        {counts.map(({ s, n }) => (
          <li key={s} className="inline-flex items-center gap-1.5">
            <StatusGlyph status={s} size={10} />
            <span className="font-semibold text-ink tabular-nums">{n}</span> {statusMeta[s].label}
          </li>
        ))}
      </ul>
    </div>
  );
}
