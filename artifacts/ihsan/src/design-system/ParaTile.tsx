import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { StatusGlyph } from "./StatusBadge";
import { statusMeta, type ParaStatus } from "./tokens";

interface ParaTileProps {
  number: number;
  arabic: string;
  transliteration: string;
  status: ParaStatus;
  selected?: boolean;
  compact?: boolean;
  onClick?: () => void;
}

export function ParaTile({ number, arabic, transliteration, status, selected, compact, onClick }: ParaTileProps) {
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
        "group relative flex w-full flex-col items-stretch overflow-hidden rounded-2xl border text-left transition-colors",
        compact ? "min-h-[64px] p-2" : "min-h-[112px] p-3",
        status === "unassessed" ? "border-dashed bg-card" : "",
        selected && "ring-2 ring-[#B69A60] ring-offset-2 ring-offset-background",
      )}
      style={{ background: status === "unassessed" ? undefined : m.tint, borderColor: m.line }}
    >
      <div className="flex items-start justify-between">
        <span className={cn("font-semibold tabular-nums", compact ? "text-sm" : "text-lg")} style={{ color: m.ink }}>
          {number}
        </span>
        <StatusGlyph status={status} size={compact ? 10 : 12} />
      </div>
      <span
        lang="ar"
        dir="rtl"
        className={cn("font-arabic mt-auto block truncate text-right text-ink", compact ? "text-sm" : "text-xl")}
      >
        {arabic}
      </span>
      {!compact && (
        <span className="mt-0.5 flex items-center justify-between gap-1 text-[11px]">
          <span className="truncate text-muted-foreground">{transliteration}</span>
          <span className="shrink-0 font-semibold" style={{ color: m.ink }}>
            {m.label}
          </span>
        </span>
      )}
    </motion.button>
  );
}
