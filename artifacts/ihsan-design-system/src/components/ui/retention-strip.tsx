import { cn } from "../../lib/utils";
import { STATUS_ORDER, statusMeta, type ParaStatus } from "../../lib/para-status";
import { StatusGlyph } from "./status-badge";

/** 30 segments in Para order — a distribution, never a score. */
export function RetentionStrip({ statuses, label }: { statuses: ParaStatus[]; label: string }) {
  const counts = STATUS_ORDER.map((s) => ({ s, n: statuses.filter((x) => x === s).length }));
  return (
    <div>
      <div
        className="flex gap-[3px]"
        role="img"
        aria-label={`${label}: ${counts.map((c) => `${c.n} ${statusMeta[c.s].label}`).join(", ")}`}
      >
        {statuses.map((s, i) => (
          <span key={i} className={cn("h-5 flex-1 rounded-[3px]", statusMeta[s].segmentClass)} />
        ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-muted-foreground">
        {counts.map(({ s, n }) => (
          <li key={s} className="inline-flex items-center gap-1.5">
            <StatusGlyph status={s} size={10} />
            <span className="font-semibold text-foreground tabular-nums">{n}</span> {statusMeta[s].label}
          </li>
        ))}
      </ul>
    </div>
  );
}
