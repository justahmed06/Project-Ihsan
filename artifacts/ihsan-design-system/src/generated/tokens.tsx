/* GENERATED FROM tokens.json -- DO NOT EDIT. Run scripts/build-tokens.mjs. */
// Portable design tokens (colors as hex). Web consumes the theme via
// src/index.css; mobile (Expo) and any other platform import this object so the
// whole product shares one source of truth.
export const tokens = {
  "color": {
    "light": {
      "background": "#F7F5EF",
      "foreground": "#242B28",
      "border": "#E3DFD3",
      "card": "#FBFAF6",
      "cardForeground": "#242B28",
      "popover": "#FBFAF6",
      "popoverForeground": "#242B28",
      "primary": "#183E35",
      "primaryForeground": "#F7F5EF",
      "secondary": "#DDE7DF",
      "secondaryForeground": "#183E35",
      "muted": "#EEEAE0",
      "mutedForeground": "#4B5751",
      "accent": "#F3EBDA",
      "accentForeground": "#6B5426",
      "destructive": "#7C4330",
      "destructiveForeground": "#F7F5EF",
      "input": "#D8D2C3",
      "ring": "#183E35",
      "chart1": "#183E35",
      "chart2": "#B69A60",
      "chart3": "#7C4330",
      "chart4": "#8FA897",
      "chart5": "#4B5751",
      "sidebar": "#F2EFE6",
      "sidebarForeground": "#242B28",
      "sidebarBorder": "#E3DFD3",
      "sidebarPrimary": "#183E35",
      "sidebarPrimaryForeground": "#F7F5EF",
      "sidebarAccent": "#DDE7DF",
      "sidebarAccentForeground": "#183E35",
      "sidebarRing": "#183E35"
    },
    "dark": {
      "background": "#101D1A",
      "foreground": "#F2EFE6",
      "border": "#2B403A",
      "card": "#162723",
      "cardForeground": "#F2EFE6",
      "popover": "#162723",
      "popoverForeground": "#F2EFE6",
      "primary": "#E4CE9B",
      "primaryForeground": "#101D1A",
      "secondary": "#213832",
      "secondaryForeground": "#F2EFE6",
      "muted": "#1D2F2A",
      "mutedForeground": "#B8B4A7",
      "accent": "#2A3B34",
      "accentForeground": "#E4CE9B",
      "destructive": "#C47B63",
      "destructiveForeground": "#101D1A",
      "input": "#365048",
      "ring": "#F7F5EF",
      "chart1": "#5E9E8B",
      "chart2": "#E4CE9B",
      "chart3": "#C47B63",
      "chart4": "#8FA897",
      "chart5": "#A8AFA6",
      "sidebar": "#13231F",
      "sidebarForeground": "#F2EFE6",
      "sidebarBorder": "#2B403A",
      "sidebarPrimary": "#E4CE9B",
      "sidebarPrimaryForeground": "#101D1A",
      "sidebarAccent": "#213832",
      "sidebarAccentForeground": "#F2EFE6",
      "sidebarRing": "#F7F5EF"
    }
  },
  "fontFamily": {
    "sans": [
      "Plus Jakarta Sans",
      "ui-sans-serif",
      "sans-serif"
    ],
    "serif": [
      "Noto Naskh Arabic",
      "Georgia",
      "serif"
    ],
    "mono": [
      "Menlo",
      "monospace"
    ]
  },
  "radius": "0.875rem",
  "spacing": "0.25rem"
} as const;

export type Tokens = typeof tokens;
export default tokens;
