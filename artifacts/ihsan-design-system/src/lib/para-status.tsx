export type ParaStatus = "strong" | "revise" | "weak" | "unassessed";

export const STATUS_ORDER: ParaStatus[] = ["strong", "revise", "weak", "unassessed"];

export interface StatusMetaItem {
  label: string;
  arabic: string;
  hint: string;
  /** Semantic text/glyph color token (resolves cleanly in both light and dark modes). */
  inkClass: string;
  /** Semantic surface tint class for badges and tiles. */
  tintClass: string;
  /** Semantic border color class. */
  lineClass: string;
  /** Segment fill class for RetentionStrip. */
  segmentClass: string;
}

export const statusMeta: Record<ParaStatus, StatusMetaItem> = {
  strong: {
    label: "Strong",
    arabic: "راسخ",
    hint: "Settled and fluent when last heard",
    inkClass: "text-primary",
    tintClass: "bg-secondary/75",
    lineClass: "border-primary/25",
    segmentClass: "bg-primary/90",
  },
  revise: {
    label: "Revise",
    arabic: "مراجعة",
    hint: "Sound, with places to polish",
    inkClass: "text-accent-foreground",
    tintClass: "bg-accent",
    lineClass: "border-chart-2/50",
    segmentClass: "bg-accent-foreground/80",
  },
  weak: {
    label: "Weak",
    arabic: "عناية",
    hint: "Deserves patient, focused attention",
    inkClass: "text-destructive",
    tintClass: "bg-destructive/12",
    lineClass: "border-destructive/35",
    segmentClass: "bg-destructive/80",
  },
  unassessed: {
    label: "Unassessed",
    arabic: "لم يُسمع",
    hint: "Not yet heard by your Qari",
    inkClass: "text-muted-foreground",
    tintClass: "bg-transparent",
    lineClass: "border-muted-foreground/45",
    segmentClass: "bg-transparent border border-dashed border-muted-foreground/50",
  },
};
