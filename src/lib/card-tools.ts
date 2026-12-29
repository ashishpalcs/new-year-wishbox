import { coverColors, isHindi, titleSize } from "@/components/art/CoverArt";
import { CARDS, LIMITS, PAINT_KEYS, PAINTS, type Card, type CardDesign, type CardFont, type Custom, type Paint, type Sticker } from "./options";
import { READY } from "./ready-cards";

export const firstCard = (): Card => {
  const { design, sticker, font, title, song } = READY[0];
  return { design, sticker, font, title, song, custom: null };
};

/* ---------- Colours ---------- */

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function mix(a: string, b: string, share: number) {
  const other = channels(b);
  return `#${channels(a).map((c, i) => Math.round(c + (other[i] - c) * share).toString(16).padStart(2, "0")).join("")}`;
}
/** Red, green and blue as amounts of light. */
const lights = (hex: string) => channels(hex).map((c) => (c <= 10 ? c / 3294.6 : ((c / 255 + 0.055) / 1.055) ** 2.4));
function brightness(hex: string) {
  const [r, g, b] = lights(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** How clearly one colour shows on another: 1 is not at all, 21 is black on white. */
export function contrast(a: string, b: string) {
  const [dark, bright] = [brightness(a), brightness(b)].sort((x, y) => x - y);
  return (bright + 0.05) / (dark + 0.05);
}

/** Lightness, redness and yellowness, spaced the way the eye sees them (OKLab). */
function seen(hex: string) {
  const [r, g, b] = lights(hex);
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b);
  const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
  const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}
/** The paint closest to a colour. The hue counts double: pale gold is gold before it is peach. */
function nearest(hex: string): Paint {
  const [l, a, b] = seen(hex);
  const far = (p: Paint) => {
    const [pl, pa, pb] = seen(PAINTS[p].color);
    return (pl - l) ** 2 + 4 * ((pa - a) ** 2 + (pb - b) ** 2);
  };
  return PAINT_KEYS.reduce((best, p) => (far(p) < far(best) ? p : best));
}

// The paper fades from corner to corner. These are the parts of the fade behind the words.
const BEHIND = { top: [0.13, 0.27, 0.41], middle: [0.34, 0.5, 0.66], bottom: [0.59, 0.73, 0.87] };
const weakest = (paint: Paint, custom: Custom, parts: number[]) => {
  const { from, to } = coverColors({ design: "gold", custom });
  return Math.min(...parts.map((t) => contrast(PAINTS[paint].color, mix(from, to, t))));
};
const EASY = 3; // enough for letters as large as these
const pickFrom = (list: Paint[], enough: number, clear: (p: Paint) => number) => list.find((p) => clear(p) >= enough) ?? list.reduce((best, p) => (clear(p) > clear(best) ? p : best));

export const isReadable = (custom: Custom) => weakest(custom.ink, custom, BEHIND[custom.place]) >= EASY;
/** The lettering colour, or a clearer one when it would be hard to read on this paper. `sure` means the person was warned and wants it anyway. */
export function readableInk(custom: Custom, sure = false): Paint {
  if (sure || isReadable(custom)) return custom.ink;
  return pickFrom(["gold", "cream", "wine", "black"], 4.5, (p) => weakest(p, custom, BEHIND[custom.place]));
}
/** A colour to start drawing with that can be seen on this paper. */
export const readablePen = (custom: Custom) => pickFrom(["gold", "red", "cream", "wine"], 2.6, (p) => weakest(p, custom, [0, 0.5, 1]));

/* ---------- A card of your own ---------- */

export type Placed = Custom["stickers"][number];
const within = (n: number, low: number, high: number) => Math.round(Math.min(high, Math.max(low, n)));
/** Keeps a sticker inside the limits that the server checks. */
export const settle = (s: Placed): Placed => ({ type: s.type, x: within(s.x, 0, 200), y: within(s.y, 0, 250), size: within(s.size, 20, 120), turn: ((Math.round(s.turn) % 360) + 540) % 360 - 180 });

/** Turns a ready-made card into one that can be changed and still looks almost the same. */
export function toCustom(card: Card): Custom {
  if (card.custom) return card.custom;
  const { from, ink } = CARDS[card.design];
  // The sticker stands right above the words, so it needs to know how tall they are.
  const size = titleSize(card.title);
  const lines = Math.ceil(([...card.title].length * size * 0.5) / 68);
  const y = 125 - lines * size * (isHindi(card.title) ? 1.35 : 1.15) - 32;
  const custom: Custom = {
    base: card.design,
    bg: nearest(from),
    blend: null,
    ink: nearest(ink),
    pattern: card.design,
    place: "middle",
    stickers: [settle({ type: card.sticker, x: 100, y, size: 48, turn: 0 })],
    strokes: [],
  };
  return { ...custom, ink: readableInk(custom) };
}

// Places for a new sticker, around the words. The free-est one is used.
const SPOTS = [[100, 58], [44, 70], [156, 70], [44, 188], [156, 188], [100, 200], [30, 128], [170, 128], [72, 32], [128, 222], [128, 32], [72, 222]];
export function addSticker(stickers: Placed[], type: Sticker): Placed[] {
  const room = ([x, y]: number[]) => Math.min(...stickers.map((s) => Math.hypot(s.x - x, s.y - y)), 60);
  const [x, y] = SPOTS.reduce((best, spot) => (room(spot) > room(best) ? spot : best));
  return [...stickers, { type, x, y, size: 48, turn: 0 }];
}

/** A card being made, and the steps that led to it. */
export type Work = { card: Card; start: Card; past: Card[]; tag: string };
export const begin = (card: Card): Work => ({ card, start: card, past: [], tag: "" });
/** Changes that follow each other with the same `tag`, such as typing a title, are undone together. */
export const change = (w: Work, to: Partial<Card>, tag = ""): Work => ({
  ...w,
  card: { ...w.card, ...to },
  past: tag && tag === w.tag ? w.past : [...w.past, w.card].slice(-100),
  tag,
});
// The song is chosen outside the editor, so going back leaves it alone.
export const undo = (w: Work): Work => (w.past.length ? { ...w, card: { ...w.past.at(-1)!, song: w.card.song }, past: w.past.slice(0, -1), tag: "" } : w);
const same = (a: Card, b: Card) => a.custom === b.custom && a.title === b.title && a.font === b.font;
/** True once something differs from the card it began as. */
export const touched = (w: Work) => !same(w.card, w.start);
export const restart = (w: Work): Work => change(w, { ...w.start, song: w.card.song });

/* ---------- Drawing ---------- */

/** Keeps only the points that a line needs (Douglas and Peucker). `slack` is how far the line may move. */
export function thin(p: number[], slack: number): number[] {
  const last = p.length - 2;
  const keep = new Set([0, last]);
  const parts = [[0, last]];
  while (parts.length) {
    const [a, b] = parts.pop()!;
    const dx = p[b] - p[a];
    const dy = p[b + 1] - p[a + 1];
    let far = slack;
    let at = -1;
    for (let i = a + 2; i < b; i += 2) {
      const x = p[i] - p[a];
      const y = p[i + 1] - p[a + 1];
      const t = Math.min(1, Math.max(0, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
      const off = Math.hypot(x - dx * t, y - dy * t);
      if (off > far) [far, at] = [off, i];
    }
    if (at < 0) continue;
    keep.add(at);
    parts.push([a, at], [at, b]);
  }
  return [...keep].sort((a, b) => a - b).flatMap((i) => [p[i], p[i + 1]]);
}

/** Numbers still free for lines, or 0 when the ink is used up. */
export function inkLeft({ strokes }: Custom) {
  if (strokes.length >= LIMITS.strokes) return 0;
  const left = LIMITS.points - strokes.reduce((sum, s) => sum + s.points.length, 0);
  return left < 4 ? 0 : left;
}
/** From 1, a full pot, to 0. */
export const inkLevel = (custom: Custom) => Math.min(1 - custom.strokes.length / LIMITS.strokes, inkLeft(custom) / LIMITS.points);

/** A finished line in whole numbers, made lighter until it fits into the ink that is left. */
export function finishLine(p: number[], room: number): number[] {
  const whole = (slack: number) => {
    const line: number[] = [];
    const q = thin(p, slack);
    for (let i = 0; i < q.length; i += 2) {
      const [x, y] = [within(q[i], 0, 200), within(q[i + 1], 0, 250)];
      if (x !== line.at(-2) || y !== line.at(-1)) line.push(x, y);
    }
    return line.length < 4 ? [...line, ...line] : line;
  };
  for (const slack of [0.5, 1, 2]) {
    const line = whole(slack);
    if (line.length <= room) return line;
  }
  return whole(4).slice(0, room - (room % 2));
}

/* ---------- Surprise me ---------- */

type Mood = { paper: [Paint, Paint | null, Paint]; patterns: CardDesign[]; stickers: [Sticker, Sticker, Sticker]; titles: [string, CardFont][]; songs: string[] };
/** Colours, patterns, stickers and words that suit each other. No title needs more than two lines. */
export const MOODS: Mood[] = [
  { paper: ["wine", "black", "gold"], patterns: ["gold", "lights"], stickers: ["cheers", "sparkle", "moon"], titles: [["Midnight magic", "fancy"], ["Cheers to us", "hand"], ["Happy New Year", "classic"]], songs: ["bells", "auld"] },
  { paper: ["wine", "red", "cream"], patterns: ["lanterns", "gold"], stickers: ["lantern", "sparkle", "heart"], titles: [["Make a wish", "fancy"], ["Let it glow", "hand"], ["नई रोशनी, नया साल", "sign"]], songs: ["sky", "chandni"] },
  { paper: ["gold", "orange", "wine"], patterns: ["marigold", "rangoli"], stickers: ["diya", "flower", "laddoo"], titles: [["नया साल मुबारक", "classic"], ["Golden days ahead", "fancy"], ["मीठा सा साल", "hand"]], songs: ["diya", "mela"] },
  { paper: ["cream", "peach", "green"], patterns: ["garden"], stickers: ["heart", "sparkle", "sun"], titles: [["Fresh starts", "fancy"], ["Bloom again", "hand"], ["Grow and glow", "round"]], songs: ["sunrise", "joy"] },
  { paper: ["pink", "peach", "wine"], patterns: ["rose"], stickers: ["heart", "flower", "sparkle"], titles: [["With all my love", "fancy"], ["You and me", "hand"], ["सिर्फ़ तुम्हारे लिए", "fancy"]], songs: ["auld", "chandni"] },
  { paper: ["rani", "wine", "cream"], patterns: ["rangoli", "gold"], stickers: ["flower", "diya", "sparkle"], titles: [["शुभ नववर्ष", "sign"], ["Colours of joy", "round"], ["Happy New Year", "sign"]], songs: ["mela", "diya"] },
  { paper: ["green", "black", "gold"], patterns: ["emerald", "lights"], stickers: ["sun", "sparkle", "cheers"], titles: [["A brighter year", "classic"], ["Good news only", "round"], ["Onward, upward", "classic"]], songs: ["sunrise", "joy"] },
  { paper: ["orange", "red", "wine"], patterns: ["palace", "rangoli"], stickers: ["sun", "diya", "flower"], titles: [["A royal new year", "classic"], ["रंगों भरा साल", "sign"], ["Rise and shine", "round"]], songs: ["chandni", "mela"] },
  { paper: ["cream", "pink", "red"], patterns: ["party"], stickers: ["hat", "smile", "rocket"], titles: [["Let's celebrate", "round"], ["Best year yet", "round"], ["Party of the year", "hand"]], songs: ["parade", "sky"] },
  { paper: ["cream", "gold", "wine"], patterns: ["kites"], stickers: ["sun", "kite", "smile"], titles: [["Fly high", "round"], ["Up we go", "hand"], ["नई उड़ान", "round"]], songs: ["mela", "parade"] },
  { paper: ["brown", "wine", "cream"], patterns: ["lights"], stickers: ["chai", "laddoo", "heart"], titles: [["Chai on me", "hand"], ["चाय पे मिलते हैं", "hand"], ["Warm wishes", "fancy"]], songs: ["diya", "chandni"] },
  { paper: ["cream", "gold", "brown"], patterns: ["champagne"], stickers: ["cheers", "sparkle", "balloon"], titles: [["Here's to you", "fancy"], ["To new stories", "hand"], ["Happy New Year", "classic"]], songs: ["auld", "bells"] },
];
/** Three to five places above and below the words: x, y, size, turn, and which of the three stickers goes there. */
const AROUND = [
  [[100, 60, 52, 0, 0], [60, 186, 30, -14, 1], [140, 186, 30, 14, 1]],
  [[100, 58, 46, 0, 0], [58, 72, 30, -14, 1], [142, 72, 30, 14, 1], [100, 192, 38, 0, 2]],
  [[100, 60, 48, 0, 0], [54, 184, 28, -16, 1], [100, 192, 36, 0, 2], [146, 184, 28, 16, 1]],
];
/** Some patterns fill the top or the corners, so their stickers stand elsewhere. */
export const PLACES: Partial<Record<CardDesign, number[][][]>> = {
  garden: [
    [[138, 62, 50, 8, 0], [104, 48, 26, 0, 1], [62, 190, 44, -8, 2]],
    [[132, 60, 46, 6, 2], [60, 184, 42, -10, 0], [98, 200, 26, 0, 1]],
  ],
  kites: [
    [[100, 188, 46, 0, 0], [54, 182, 32, -12, 1], [146, 182, 32, 12, 2]],
    [[62, 184, 38, -8, 0], [138, 184, 36, 8, 2], [100, 192, 32, 0, 1]],
  ],
  palace: [
    [[100, 184, 42, 0, 0], [62, 186, 28, -8, 1], [138, 186, 28, 8, 1]],
    [[100, 184, 34, 0, 1], [64, 184, 30, -8, 2], [136, 184, 30, 8, 2]],
  ],
  lights: [
    [[100, 65, 37, 0, 0], [60, 180, 30, -14, 1], [140, 180, 30, 14, 1]],
    [[100, 65, 37, 0, 0], [58, 178, 26, -14, 1], [100, 186, 36, 0, 2], [142, 178, 26, 14, 1]],
  ],
  party: [
    [[88, 62, 46, -10, 0], [100, 188, 42, 0, 1], [146, 182, 32, 10, 2]],
    [[88, 62, 42, -8, 1], [82, 186, 36, -12, 0], [128, 186, 38, 8, 2]],
  ],
};
/** A new card that always looks designed. */
export function surprise(random = Math.random): Card {
  const any = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const { paper: [bg, blend, ink], patterns, stickers, titles, songs } = any(MOODS);
  const pattern = any(patterns);
  const [title, font] = any(titles);
  return {
    design: pattern,
    sticker: stickers[0],
    font,
    title,
    song: any(songs),
    custom: { base: null, bg, blend, ink, pattern, place: "middle", stickers: any(PLACES[pattern] ?? AROUND).map(([x, y, size, turn, which]) => ({ type: stickers[which], x, y, size, turn })), strokes: [] },
  };
}
