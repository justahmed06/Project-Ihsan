import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import { StatusGlyph } from "./status-badge";
import { statusMeta, type ParaStatus } from "../../lib/para-status";

export interface ParaTileProps {
  number: number;
  arabic: string;
  transliteration: string;
  status: ParaStatus;
  selected?: boolean;
  compact?: boolean;
  onClick?: () => void;
}

export function ParaTile({
  number,
  arabic,
  transliteration,
  status,
  selected,
  compact,
  onClick,
}: ParaTileProps) {
  const m = statusMeta[status];
  return (
    <motion.button
      type="button"
      layout
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      onClick={onClick}
      aria-pressed={selected}
      aria-label={`Para ${number}, ${transliteration}, classified ${m.label}`}
      data-testid={`tile-para-${number}`}
      className={cn(
        "group relative flex w-full flex-col items-stretch overflow-hidden rounded-2xl border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        compact ? "min-h-[68px] p-2.5" : "min-h-[116px] p-3",
        status === "unassessed" ? "border-dashed bg-card" : m.tintClass,
        selected ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background" : m.lineClass,
      )}
    >
      <div className="flex items-start justify-between">
        <span className={cn("font-semibold tabular-nums", compact ? "text-sm" : "text-lg", m.inkClass)}>
          {number}
        </span>
        <StatusGlyph status={status} size={compact ? 11 : 12} />
      </div>
      <span
        lang="ar"
        dir="rtl"
        className={cn(
          "mt-auto block truncate text-right font-serif font-medium leading-[1.8] text-foreground",
          compact ? "text-base" : "text-xl",
        )}
      >
        {arabic}
      </span>
      {!compact && (
        <span className="mt-1 flex items-center justify-between gap-1.5 text-xs">
          <span className="truncate font-medium text-muted-foreground">{transliteration}</span>
          <span className={cn("shrink-0 font-semibold", m.inkClass)}>{m.label}</span>
        </span>
      )}
    </motion.button>
  );
}
