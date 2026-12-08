import { format, parseISO } from "date-fns";
import { Lock, Video, MapPin } from "lucide-react";

export interface SessionItemProps {
  date: string;
  time: string;
  title: string;
  subtitle: string;
  mode: "Video call" | "In person";
}

export function SessionItem({ date, time, title, subtitle, mode }: SessionItemProps) {
  const d = parseISO(date);
  return (
    <div className="flex w-full min-w-0 items-center gap-3.5 overflow-hidden rounded-2xl border border-border bg-card p-3.5 pr-4" data-testid="item-session">
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
        <div className="text-center leading-tight">
          <div className="text-xs font-semibold uppercase tracking-wider">{format(d, "MMM")}</div>
          <div className="text-xl font-semibold tabular-nums">{format(d, "d")}</div>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-foreground">{title}</p>
        <p className="truncate text-sm font-medium text-muted-foreground">{subtitle}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted-foreground">
          <span>
            {format(d, "EEEE")} · {time}
          </span>
          <span className="inline-flex items-center gap-1">
            {mode === "Video call" ? (
              <Video className="h-3.5 w-3.5 shrink-0" aria-hidden />
            ) : (
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            )}
            {mode}
          </span>
        </p>
      </div>
      <Lock className="h-4 w-4 shrink-0 text-chart-2" aria-label="Private one-to-one session" />
    </div>
  );
}
