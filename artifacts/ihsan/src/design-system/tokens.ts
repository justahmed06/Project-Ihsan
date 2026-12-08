export type ParaStatus = "strong" | "revise" | "weak" | "unassessed";

export const STATUS_ORDER: ParaStatus[] = ["strong", "revise", "weak", "unassessed"];

export const palette = [
  { name: "Forest", hex: "#183E35", token: "--primary / --ring", role: "Primary actions, headings, keyboard focus rings, Strong classification" },
  { name: "Muted Gold", hex: "#B69A60", token: "--color-gold", role: "Decorative accent, ornament, and subtle borders (non-text)" },
  { name: "Warm Ivory", hex: "#F7F5EF", token: "--background", role: "Page ground and dark-surface focus ring — never pure white" },
  { name: "Sage", hex: "#DDE7DF", token: "--secondary", role: "Quiet surfaces, selected states" },
  { name: "Ink", hex: "#242B28", token: "--foreground", role: "Body text and long-form reading" },
] as const;

export const derived = [
  { name: "Parchment", hex: "#FBFAF6", role: "Cards & drawers" },
  { name: "Hairline", hex: "#E3DFD3", role: "Borders & dividers" },
  { name: "Gold Ink", hex: "#6B5426", role: "Accessible eyebrow & Revise text (AA 6.5:1)" },
  { name: "Gold on Forest", hex: "#E4CE9B", role: "Accessible gold text on dark forest (AAA 7.4:1)" },
  { name: "Gold Wash", hex: "#F3EBDA", role: "Revise tint, Qari notes" },
  { name: "Clay", hex: "#7C4330", role: "Weak text — gentle care, AA 5.8:1" },
  { name: "Clay Wash", hex: "#F4E6DE", role: "Weak tint" },
  { name: "Stone", hex: "#4B5751", role: "Accessible muted text (AA 6.7:1)" },
] as const;

export const statusMeta: Record<
  ParaStatus,
  { label: string; arabic: string; hint: string; ink: string; tint: string; line: string }
> = {
  strong: { label: "Strong", arabic: "راسخ", hint: "Settled and fluent when last heard", ink: "#183E35", tint: "#E4ECE5", line: "#B9CDBF" },
  revise: { label: "Revise", arabic: "مراجعة", hint: "Sound, with places to polish", ink: "#6B5426", tint: "#F3EBDA", line: "#DCC9A0" },
  weak: { label: "Weak", arabic: "عناية", hint: "Deserves patient, focused attention", ink: "#7C4330", tint: "#F4E6DE", line: "#DDB9A8" },
  unassessed: { label: "Unassessed", arabic: "لم يُسمع", hint: "Not yet heard by your Qari", ink: "#4B5751", tint: "transparent", line: "#A8AFA6" },
};

export const typeScale = [
  { name: "Display", sample: "A quiet circle", cls: "text-4xl md:text-5xl font-semibold tracking-tight", spec: "36 / 48px · 600 · -0.02em" },
  { name: "Title", sample: "Your strength map", cls: "text-2xl font-semibold tracking-tight", spec: "24px · 600" },
  { name: "Heading", sample: "Upcoming sessions", cls: "text-lg font-semibold", spec: "18px · 600" },
  { name: "Body", sample: "Recite slowly. Your Qari is listening with care.", cls: "text-base font-normal", spec: "16px · 400 · 1.6" },
  { name: "Caption", sample: "LAST HEARD · 12 MARCH", cls: "text-xs uppercase tracking-[0.14em] font-semibold", spec: "12px · 600 · 0.14em" },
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
