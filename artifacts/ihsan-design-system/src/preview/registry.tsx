import { lazy, type ComponentType } from "react";
import {
  ColorsPage,
  ContentPage,
  FontsPage,
  LayoutPage,
  OverviewPage,
} from "./foundations";

function lazyPage(load: () => Promise<ComponentType>) {
  return lazy(async () => ({ default: await load() }));
}

const SectionHeaderDemo = lazyPage(() =>
  import("./demos/section-header").then(({ SectionHeaderDemo }) => SectionHeaderDemo),
);
const StatusBadgeDemo = lazyPage(() =>
  import("./demos/status-badge").then(({ StatusBadgeDemo }) => StatusBadgeDemo),
);
const RetentionStripDemo = lazyPage(() =>
  import("./demos/retention-strip").then(({ RetentionStripDemo }) => RetentionStripDemo),
);
const SessionItemDemo = lazyPage(() =>
  import("./demos/session-item").then(({ SessionItemDemo }) => SessionItemDemo),
);
const EmptyStateDemo = lazyPage(() =>
  import("./demos/empty-state").then(({ EmptyStateDemo }) => EmptyStateDemo),
);
const ParaTileDemo = lazyPage(() =>
  import("./demos/para-tile").then(({ ParaTileDemo }) => ParaTileDemo),
);
const PrivateNoteDemo = lazyPage(() =>
  import("./demos/private-note").then(({ PrivateNoteDemo }) => PrivateNoteDemo),
);
const DemoBannerDemo = lazyPage(() =>
  import("./demos/demo-banner").then(({ DemoBannerDemo }) => DemoBannerDemo),
);
const SheetDemo = lazyPage(() =>
  import("./demos/sheet").then(({ SheetDemo }) => SheetDemo),
);
const AlertDialogDemo = lazyPage(() =>
  import("./demos/alert-dialog").then(({ AlertDialogDemo }) => AlertDialogDemo),
);
const ToastDemo = lazyPage(() =>
  import("./demos/toast").then(({ ToastDemo }) => ToastDemo),
);
const TooltipDemo = lazyPage(() =>
  import("./demos/tooltip").then(({ TooltipDemo }) => TooltipDemo),
);
const SkeletonDemo = lazyPage(() =>
  import("./demos/skeleton").then(({ SkeletonDemo }) => SkeletonDemo),
);

export type PreviewEntry = {
  id: string;
  name: string;
  description: string;
  Page: ComponentType;
};

export type NavGroup = {
  name: string;
  entries: PreviewEntry[];
};

export const DESIGN_SYSTEM = {
  title: "Project Ihsan Design System",
  description:
    "Calm, human-led foundations and reusable components extracted from Project Ihsan (إحسان) for lifelong Hifz revision.",
} as const;

export const OVERVIEW_ENTRY: PreviewEntry = {
  id: "overview",
  name: "Overview",
  description: "Core palette and the 13-family component library extracted from Project Ihsan.",
  Page: OverviewPage,
};

export const NAV_GROUPS: NavGroup[] = [
  {
    name: "Colors",
    entries: [
      {
        id: "color-roles",
        name: "Color roles",
        description: "Core sanctuary palette, semantic surfaces, and accessible contrast rules.",
        Page: ColorsPage,
      },
    ],
  },
  {
    name: "Fonts",
    entries: [
      {
        id: "type-scale",
        name: "Type scale",
        description: "Plus Jakarta Sans for English UI and Noto Naskh Arabic for Quranic script.",
        Page: FontsPage,
      },
    ],
  },
  {
    name: "Layout",
    entries: [
      {
        id: "spacing-radius",
        name: "Spacing and radius",
        description: "4px spacing rhythm and soft 14px base corner treatments.",
        Page: LayoutPage,
      },
    ],
  },
  {
    name: "Overlays",
    entries: [
      {
        id: "sheet",
        name: "Sheet",
        description: "Edge-aligned drawer for Para details and private teacher notes.",
        Page: SheetDemo,
      },
      {
        id: "alert-dialog",
        name: "Alert dialog",
        description: "Calm confirmation modal for consequential actions.",
        Page: AlertDialogDemo,
      },
      {
        id: "tooltip",
        name: "Tooltip",
        description: "Brief contextual labels for focused or hovered controls.",
        Page: TooltipDemo,
      },
    ],
  },
  {
    name: "Data display",
    entries: [
      {
        id: "section-header",
        name: "Section header",
        description: "Eyebrow ornament, bilingual section heading, and optional action.",
        Page: SectionHeaderDemo,
      },
      {
        id: "status-badge",
        name: "Status badge",
        description: "Shape-coded Para retention classifications in English and Arabic.",
        Page: StatusBadgeDemo,
      },
      {
        id: "para-tile",
        name: "Para tile",
        description: "Interactive full and compact Para cards with Arabic script and status.",
        Page: ParaTileDemo,
      },
      {
        id: "retention-strip",
        name: "Retention strip",
        description: "30-segment Para distribution bar and legend — never a score.",
        Page: RetentionStripDemo,
      },
      {
        id: "session-item",
        name: "Session item",
        description: "Private one-to-one sitting card with calendar tile and session mode.",
        Page: SessionItemDemo,
      },
      {
        id: "private-note",
        name: "Private note",
        description: "Confidential Qari guidance block with Muted Gold accent stripe.",
        Page: PrivateNoteDemo,
      },
    ],
  },
  {
    name: "Feedback",
    entries: [
      {
        id: "demo-banner",
        name: "Demo banner",
        description: "Full-width prototype disclosure bar for fictional sample data.",
        Page: DemoBannerDemo,
      },
      {
        id: "empty-state",
        name: "Empty state",
        description: "Calm dashed container with Ornament medallion for empty views.",
        Page: EmptyStateDemo,
      },
      {
        id: "toast",
        name: "Toast",
        description: "Provider-backed transient confirmations and alerts.",
        Page: ToastDemo,
      },
      {
        id: "skeleton",
        name: "Skeleton",
        description: "Soft loading placeholders for cards and Para grids.",
        Page: SkeletonDemo,
      },
    ],
  },
  {
    name: "Content",
    entries: [
      {
        id: "voice-and-tone",
        name: "Voice and tone",
        description: "Human-led language principles for private Hifz companionship.",
        Page: ContentPage,
      },
    ],
  },
];

export const ALL_ENTRIES: PreviewEntry[] = [
  OVERVIEW_ENTRY,
  ...NAV_GROUPS.flatMap((group) => group.entries),
];

const duplicateIds = ALL_ENTRIES.map((entry) => entry.id).filter(
  (id, index, ids) => ids.indexOf(id) !== index,
);
if (duplicateIds.length > 0) {
  throw new Error(
    `Duplicate preview page id(s): ${[...new Set(duplicateIds)].join(
      ", ",
    )}. Every page id must be unique across all nav groups.`,
  );
}
