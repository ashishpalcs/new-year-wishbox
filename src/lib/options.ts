export const THEMES = {
  coral: { label: "Coral", box: "#e8604c", dark: "#b8402f", ribbon: "#ffd27a" },
  gold: { label: "Gold", box: "#e2a336", dark: "#ae7517", ribbon: "#fff1cf" },
  teal: { label: "Teal", box: "#1f9c93", dark: "#12706a", ribbon: "#ffd27a" },
  violet: { label: "Violet", box: "#8a5fd0", dark: "#623da3", ribbon: "#ffc2b0" },
} as const;
export type Theme = keyof typeof THEMES;
export const THEME_KEYS = Object.keys(THEMES) as [Theme, ...Theme[]];

export const GIFTS = {
  present: "Present",
  lantern: "Lantern",
  sparkler: "Sparkler",
  star: "Lucky star",
  sweets: "Sweets",
  clock: "Clock",
  bouquet: "Bouquet",
  envelope: "Letter",
} as const;
export type GiftType = keyof typeof GIFTS;
export const GIFT_KEYS = Object.keys(GIFTS) as [GiftType, ...GiftType[]];

export const LIMITS = { name: 40, greeting: 160, message: 500, giftsPerBox: 500 };
