export type ParaStatus = "strong" | "revise" | "weak" | "unassessed";

export const STATUS_ORDER: ParaStatus[] = ["strong", "revise", "weak", "unassessed"];

export const palette = [
  { name: "Forest", hex: "#183E35", token: "--primary", role: "Primary actions, headings, Strong classification" },
  { name: "Muted Gold", hex: "#B69A60", token: "--ring", role: "Focus rings, ornament, Revise classification" },
  { name: "Warm Ivory", hex: "#F7F5EF", token: "--background", role: "Page ground — never pure white" },
  { name: "Sage", hex: "#DDE7DF", token: "--secondary", role: "Quiet surfaces, selected states" },
  { name: "Ink", hex: "#242B28", token: "--foreground", role: "Body text and long-form reading" },
] as const;

export const derived = [
  { name: "Parchment", hex: "#FBFAF6", role: "Cards & drawers" },
  { name: "Hairline", hex: "#E3DFD3", role: "Borders & dividers" },
  { name: "Gold Wash", hex: "#F3EBDA", role: "Revise tint, Qari notes" },
  { name: "Clay", hex: "#9A5B45", role: "Weak — gentle care, never alarm" },
  { name: "Clay Wash", hex: "#F4E6DE", role: "Weak tint" },
  { name: "Stone", hex: "#5F6B65", role: "Muted text" },
] as const;

export const statusMeta: Record<
  ParaStatus,
  { label: string; arabic: string; hint: string; ink: string; tint: string; line: string }
> = {
  strong: { label: "Strong", arabic: "راسخ", hint: "Settled and fluent when last heard", ink: "#183E35", tint: "#E4ECE5", line: "#B9CDBF" },
  revise: { label: "Revise", arabic: "مراجعة", hint: "Sound, with places to polish", ink: "#7A6334", tint: "#F3EBDA", line: "#DCC9A0" },
  weak: { label: "Weak", arabic: "عناية", hint: "Deserves patient, focused attention", ink: "#8A4F3A", tint: "#F4E6DE", line: "#DDB9A8" },
  unassessed: { label: "Unassessed", arabic: "لم يُسمع", hint: "Not yet heard by your Qari", ink: "#5F6B65", tint: "transparent", line: "#BFC4BC" },
};

export const typeScale = [
  { name: "Display", sample: "A quiet circle", cls: "text-4xl md:text-5xl font-semibold tracking-tight", spec: "36 / 48px · 600 · -0.02em" },
  { name: "Title", sample: "Your strength map", cls: "text-2xl font-semibold tracking-tight", spec: "24px · 600" },
  { name: "Heading", sample: "Upcoming sessions", cls: "text-lg font-semibold", spec: "18px · 600" },
  { name: "Body", sample: "Recite slowly. Your Qari is listening with care.", cls: "text-base", spec: "16px · 400 · 1.6" },
  { name: "Caption", sample: "LAST HEARD · 12 MARCH", cls: "text-xs uppercase tracking-[0.16em] font-medium", spec: "12px · 500 · 0.16em" },
];

export const arabicScale = [
  { name: "Arabic Display", sample: "إحسان", cls: "text-6xl", spec: "60px · Naskh 500" },
  { name: "Para Name", sample: "تبارك الذي", cls: "text-2xl", spec: "24px · Naskh 500" },
  { name: "Inline", sample: "وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا", cls: "text-xl", spec: "20px · Naskh 400 · 1.9" },
];

export const spacing = [4, 8, 12, 16, 24, 32, 48, 64];
export const radii = [
  { name: "sm", px: 10 },
  { name: "md", px: 12 },
  { name: "lg", px: 14 },
  { name: "xl", px: 18 },
  { name: "2xl", px: 24 },
];
