export const THEMES = {
  coral: { label: "Coral", box: "#d8402f", dark: "#8f2018", ribbon: "#ffd27a" },
  gold: { label: "Gold", box: "#e2a336", dark: "#ae7517", ribbon: "#fff1cf" },
  emerald: { label: "Emerald", box: "#2f7d46", dark: "#17502a", ribbon: "#ffd27a" },
  rose: { label: "Rose", box: "#d4577a", dark: "#97304f", ribbon: "#ffe9d6" },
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

/** Gift card covers. `ink` is the title colour; `paper` and `text` are the inside. */
export const CARDS = {
  gold: { label: "Midnight gold", bg: "linear-gradient(160deg,#4a1019,#1d0609)", ink: "#ffd98a", paper: "#fff6e3", text: "#4a1019" },
  marigold: { label: "Marigold", bg: "linear-gradient(160deg,#ffb52e,#e8681a)", ink: "#5a1606", paper: "#fff3d6", text: "#5a1606" },
  garden: { label: "Garden", bg: "linear-gradient(160deg,#fffaf0,#f1e4c6)", ink: "#2c5a2e", paper: "#fbf8ec", text: "#2b4a2a" },
  rose: { label: "Rose", bg: "linear-gradient(160deg,#ffd9d6,#ef8f98)", ink: "#7c1530", paper: "#fff1ee", text: "#6b1a2e" },
  emerald: { label: "Emerald", bg: "linear-gradient(160deg,#2b6b3a,#0f3a1c)", ink: "#ffe1a0", paper: "#f7f5e2", text: "#17431f" },
  champagne: { label: "Champagne", bg: "linear-gradient(160deg,#fff0cd,#dcb469)", ink: "#5d3a0c", paper: "#fffaf0", text: "#4e330f" },
} as const;
export type CardDesign = keyof typeof CARDS;
export const CARD_KEYS = Object.keys(CARDS) as [CardDesign, ...CardDesign[]];

export const STICKERS = {
  sparkle: "Sparkle",
  heart: "Heart",
  cheers: "Cheers",
  diya: "Diya",
  flower: "Flower",
  sun: "Sunrise",
} as const;
export type Sticker = keyof typeof STICKERS;
export const STICKER_KEYS = Object.keys(STICKERS) as [Sticker, ...Sticker[]];

export const FONTS = { hand: "Handwritten", fancy: "Fancy", classic: "Classic" } as const;
export type CardFont = keyof typeof FONTS;
export const FONT_KEYS = Object.keys(FONTS) as [CardFont, ...CardFont[]];

export type Card = { design: CardDesign; sticker: Sticker; font: CardFont; title: string };
export const DEFAULT_TITLE = "Happy New Year";

export const LIMITS = { title: 40, name: 40, greeting: 160, message: 500, giftsPerBox: 500 };
