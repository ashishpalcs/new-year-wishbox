/** Box colours. No blue, here or anywhere else. */
export const THEMES = {
  coral: { label: "Red", box: "#d8402f", dark: "#8f2018", ribbon: "#ffd27a" },
  gold: { label: "Gold", box: "#e2a336", dark: "#ae7517", ribbon: "#fff1cf" },
  emerald: { label: "Emerald", box: "#2f7d46", dark: "#17502a", ribbon: "#ffd27a" },
  rose: { label: "Rose", box: "#d4577a", dark: "#97304f", ribbon: "#ffe9d6" },
  marigold: { label: "Marigold", box: "#ee7d1f", dark: "#a5470c", ribbon: "#fff1cf" },
  ivory: { label: "Ivory", box: "#f3e3c3", dark: "#c4a576", ribbon: "#d43326" },
  night: { label: "Midnight", box: "#5e1c29", dark: "#2c0d13", ribbon: "#f6c453" },
  cocoa: { label: "Cocoa", box: "#8a5230", dark: "#4d2a14", ribbon: "#ffe1a8" },
} as const;
export type Theme = keyof typeof THEMES;
export const THEME_KEYS = Object.keys(THEMES) as [Theme, ...Theme[]];

export const WRAPS = { plain: "Plain", stars: "Stars", hearts: "Hearts", flowers: "Flowers", stripes: "Stripes", dots: "Dots" } as const;
export type Wrap = keyof typeof WRAPS;
export const WRAP_KEYS = Object.keys(WRAPS) as [Wrap, ...Wrap[]];

export const TOPPERS = { bow: "Bow", diya: "Diya", flower: "Flower", star: "Star" } as const;
export type Topper = keyof typeof TOPPERS;
export const TOPPER_KEYS = Object.keys(TOPPERS) as [Topper, ...Topper[]];

/** How a wish box is dressed. */
export type Look = { theme: Theme; wrap: Wrap; topper: Topper };
export const PLAIN_LOOK: Look = { theme: "coral", wrap: "plain", topper: "bow" };

/** Stored choices that this version does not know fall back to a plain one, so no page can break on them. */
const known = <K extends string>(list: Record<K, unknown>, key: string | null | undefined, otherwise: K): K => (key && Object.hasOwn(list, key) ? (key as K) : otherwise);
export const readLook = (look: Partial<Look> | null, theme?: string): Look => ({
  theme: known(THEMES, look?.theme, known(THEMES, theme, "coral")),
  wrap: known(WRAPS, look?.wrap, "plain"),
  topper: known(TOPPERS, look?.topper, "bow"),
});

export const GIFTS = {
  present: "Present",
  lantern: "Lantern",
  sparkler: "Sparkler",
  star: "Lucky star",
  sweets: "Sweets",
  clock: "Clock",
  bouquet: "Bouquet",
  envelope: "Letter",
  chai: "Chai",
  cake: "Cake",
  teddy: "Teddy",
  kite: "Kite",
} as const;
export type GiftType = keyof typeof GIFTS;
export const GIFT_KEYS = Object.keys(GIFTS) as [GiftType, ...GiftType[]];

/** Card covers: a blend of two colours, the title colour, and the paper and ink inside. */
export const CARDS = {
  gold: { label: "Midnight gold", pattern: "Fireworks", from: "#4a1019", to: "#1d0609", ink: "#ffd98a", paper: "#fff6e3", text: "#4a1019" },
  marigold: { label: "Marigold", pattern: "Marigold strings", from: "#ffb52e", to: "#e8681a", ink: "#5a1606", paper: "#fff3d6", text: "#5a1606" },
  garden: { label: "Garden", pattern: "Flowers", from: "#fffaf0", to: "#f1e4c6", ink: "#2c5a2e", paper: "#fbf8ec", text: "#2b4a2a" },
  rose: { label: "Rose", pattern: "Hearts", from: "#ffd9d6", to: "#ef8f98", ink: "#7c1530", paper: "#fff1ee", text: "#6b1a2e" },
  emerald: { label: "Emerald", pattern: "Golden waves", from: "#2b6b3a", to: "#0f3a1c", ink: "#ffe1a0", paper: "#f7f5e2", text: "#17431f" },
  champagne: { label: "Champagne", pattern: "Bubbles", from: "#fff0cd", to: "#dcb469", ink: "#5d3a0c", paper: "#fffaf0", text: "#4e330f" },
  lanterns: { label: "Sky lanterns", pattern: "Lanterns", from: "#7a2412", to: "#24080b", ink: "#ffe3ad", paper: "#fff4e0", text: "#5a1d0c" },
  rangoli: { label: "Rangoli", pattern: "Rangoli", from: "#b3245c", to: "#5d0f2c", ink: "#ffe6b8", paper: "#fff3ea", text: "#6a1233" },
  kites: { label: "Kites", pattern: "Kites", from: "#fff3d2", to: "#ffc56e", ink: "#8f2a10", paper: "#fffaf0", text: "#6b2a10" },
  palace: { label: "Palace", pattern: "Palace", from: "#f08a35", to: "#7c1d16", ink: "#fff2d0", paper: "#fff5e4", text: "#5c190f" },
  party: { label: "Confetti", pattern: "Confetti", from: "#fff6e6", to: "#ffd9cf", ink: "#a12a2a", paper: "#fffaf3", text: "#6d2323" },
  lights: { label: "Fairy lights", pattern: "Fairy lights", from: "#4a2a18", to: "#1c0f08", ink: "#ffdf9c", paper: "#fff6e6", text: "#4a2a18" },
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
  moon: "Moon",
  rocket: "Firecracker",
  lantern: "Lantern",
  kite: "Kite",
  chai: "Chai",
  laddoo: "Laddoo",
  balloon: "Balloons",
  hat: "Party hat",
  smile: "Smile",
} as const;
export type Sticker = keyof typeof STICKERS;
export const STICKER_KEYS = Object.keys(STICKERS) as [Sticker, ...Sticker[]];

export const FONTS = { hand: "Handwritten", fancy: "Fancy", classic: "Classic", round: "Playful", sign: "Signboard" } as const;
export type CardFont = keyof typeof FONTS;
export const FONT_KEYS = Object.keys(FONTS) as [CardFont, ...CardFont[]];

/** Colours for cards made from scratch. */
export const PAINTS = {
  wine: { label: "Wine", color: "#5a1420" },
  red: { label: "Red", color: "#d43326" },
  orange: { label: "Orange", color: "#ee8424" },
  gold: { label: "Gold", color: "#f6c453" },
  cream: { label: "Cream", color: "#fff4e0" },
  peach: { label: "Peach", color: "#ffc9a3" },
  pink: { label: "Pink", color: "#f2a0a8" },
  rani: { label: "Rani pink", color: "#c2275f" },
  leaf: { label: "Leaf", color: "#a9bf62" },
  green: { label: "Green", color: "#2f7d46" },
  brown: { label: "Brown", color: "#6b3a1c" },
  black: { label: "Black", color: "#1c1210" },
} as const;
export type Paint = keyof typeof PAINTS;
export const PAINT_KEYS = Object.keys(PAINTS) as [Paint, ...Paint[]];

export const PENS = { fine: "Fine", thick: "Thick", glitter: "Glitter" } as const;
export type Pen = keyof typeof PENS;
export const PEN_KEYS = Object.keys(PENS) as [Pen, ...Pen[]];

/**
 * A cover made from scratch, on a 200 by 250 grid. `points` is x,y,x,y…
 * `base` keeps the colours of the ready-made card it began as; `blend` fades the
 * card colour into a second one. Older cards have no base, blend or pen.
 */
export type Stroke = { color: Paint; pen?: Pen; points: number[] };
export type Custom = {
  base?: CardDesign | null;
  bg: Paint;
  blend?: Paint | null;
  ink: Paint;
  pattern: CardDesign | "none";
  place: "top" | "middle" | "bottom";
  stickers: { type: Sticker; x: number; y: number; size: number; turn: number }[];
  strokes: Stroke[];
};
export const BLANK: Custom = { bg: "cream", blend: null, ink: "red", pattern: "none", place: "middle", stickers: [], strokes: [] };

/** `custom` is null for a ready-made card. `song` is a key from songs.ts, a tune of your own, or "none". */
export type Card = { design: CardDesign; sticker: Sticker; font: CardFont; title: string; song: string; custom: Custom | null };
export const DEFAULT_TITLE = "Happy New Year";
export function readCard(card: Card): Card {
  const c = card.custom;
  return {
    ...card,
    design: known(CARDS, card.design, "gold"),
    sticker: known(STICKERS, card.sticker, "sparkle"),
    font: known(FONTS, card.font, "hand"),
    custom: c && {
      ...c,
      base: c.base && known(CARDS, c.base, "gold"),
      bg: known(PAINTS, c.bg, "cream"),
      blend: c.blend && known(PAINTS, c.blend, "cream"),
      ink: known(PAINTS, c.ink, "red"),
      pattern: known({ ...CARDS, none: 0 }, c.pattern, "none"),
      stickers: c.stickers.filter((s) => Object.hasOwn(STICKERS, s.type)),
      strokes: c.strokes.map((s) => ({ ...s, color: known(PAINTS, s.color, "red") })),
    },
  };
}

/** A thank-you from the owner to the sender of a gift. */
export const REACTIONS = {
  love: "Love it",
  laugh: "You made me laugh",
  tears: "Happy tears",
  thanks: "Thank you",
  hug: "Big hug",
  party: "Let's celebrate",
} as const;
export type Reaction = keyof typeof REACTIONS;
export const REACTION_KEYS = Object.keys(REACTIONS) as [Reaction, ...Reaction[]];

export const LIMITS = {
  stickers: 20,
  strokes: 60,
  points: 3000,
  title: 40,
  name: 40,
  greeting: 160,
  message: 500,
  promise: 60,
  previewBytes: 100_000,
  photoBytes: 150_000,
  voiceBytes: 150_000,
  voiceSeconds: 15,
  giftsPerBox: 500,
  mediaPerBox: 150, // photos and voice wishes together
};
