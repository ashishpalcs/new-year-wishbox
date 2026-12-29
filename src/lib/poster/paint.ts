/** Small tools for painting on a canvas. All lengths are in page units; the canvas may have more or fewer pixels. */
export type Ctx = CanvasRenderingContext2D;

export function sheet(w: number, h: number, scale: number): Ctx {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w * scale));
  canvas.height = Math.max(1, Math.ceil(h * scale));
  const g = canvas.getContext("2d");
  if (!g) throw new Error("This phone could not make the picture.");
  g.scale(scale, scale);
  return g;
}
/** Gives the memory back at once. Phones have little of it, and wait long before they tidy up. */
export const free = (canvas: HTMLCanvasElement) => {
  canvas.width = canvas.height = 0;
};

export type Dice = (from?: number, to?: number) => number;
/** Random numbers that are the same every time, so a picture never changes. */
export function dice(seed: number): Dice {
  let a = seed * 7919;
  return (from = 0, to = 1) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return from + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (to - from);
  };
}
export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Starts fast and settles softly. */
export const settle = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

/** A colour with some transparency. */
export const fade = (hex: string, alpha: number) => hex + Math.round(clamp(alpha) * 255).toString(16).padStart(2, "0");

export type Stops = [at: number, color: string][];
export function blend(g: Ctx, x0: number, y0: number, x1: number, y1: number, stops: Stops) {
  const fill = g.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) fill.addColorStop(at, color);
  return fill;
}
/** Soft light with no visible edge. */
export function glow(g: Ctx, x: number, y: number, r: number, color: string, alpha = 1, flat = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, flat);
  const light = g.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [at, a] of [[0, 1], [0.14, 0.82], [0.3, 0.5], [0.5, 0.22], [0.72, 0.06], [1, 0]]) light.addColorStop(at, fade(color, a * alpha));
  g.fillStyle = light;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
}
/** Paints with light instead of ink: overlapping colours get brighter. */
export function lit(g: Ctx, paint: () => void) {
  g.save();
  g.globalCompositeOperation = "lighter";
  paint();
  g.restore();
}
export function round(g: Ctx, x: number, y: number, w: number, h: number, radius: number | [number, number, number, number]) {
  const [a, b, c, d] = typeof radius === "number" ? [radius, radius, radius, radius] : radius;
  g.beginPath();
  g.moveTo(x + a, y);
  g.arcTo(x + w, y, x + w, y + h, b);
  g.arcTo(x + w, y + h, x, y + h, c);
  g.arcTo(x, y + h, x, y, d);
  g.arcTo(x, y, x + w, y, a);
  g.closePath();
}
/** Paints something turned and moved, and puts everything back. */
export function place(g: Ctx, x: number, y: number, turn: number, size: number, paint: () => void) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(size, size);
  paint();
  g.restore();
}
/** A soft copy of a drawing: halved and doubled again a few times, because canvas blur is missing on iPhones. */
export function blurred(from: HTMLCanvasElement, steps: number): HTMLCanvasElement {
  let now = from;
  for (let i = 0; i < steps * 2; i++) {
    const by = 2 ** (i < steps ? i + 1 : steps * 2 - i - 1);
    const next = sheet(from.width / by, from.height / by, 1);
    next.imageSmoothingQuality = "high";
    next.drawImage(now, 0, 0, next.canvas.width, next.canvas.height);
    if (now !== from) free(now);
    now = next.canvas;
  }
  return now;
}

/** Paints an area at a quarter of its size and stretches it. Soft light looks the same that way, and is done in no time. */
export function softly(g: Ctx, x: number, y: number, w: number, h: number, paint: (g: Ctx) => void) {
  const small = sheet(w, h, 0.25);
  small.translate(-x, -y);
  paint(small);
  g.save();
  g.imageSmoothingQuality = "high";
  // A little larger than the area, so that its soft edges fall outside.
  g.drawImage(small.canvas, x - 4, y - 4, small.canvas.width * 4 + 8, small.canvas.height * 4 + 8);
  g.restore();
  free(small.canvas);
}

/**
 * Keeps a bitmap of a small drawing for every kind and size, so that a hundred
 * copies cost no more than a few. The drawing sits around 0,0 and is w by h at size 1.
 */
export function stamps<Kind extends string>(w: number, h: number, paint: (g: Ctx, kind: Kind) => void) {
  const made = new Map<string, HTMLCanvasElement>();
  return (g: Ctx, kind: Kind, x: number, y: number, size: number, turn = 0) => {
    const step = Math.ceil((size * w) / 24) * 24;
    const key = `${kind} ${step}`;
    let art = made.get(key);
    if (!art) {
      const s = sheet(step, (step * h) / w, 1);
      place(s, step / 2, (step * h) / w / 2, 0, step / w, () => paint(s, kind));
      made.set(key, (art = s.canvas));
    }
    place(g, x, y, turn, size, () => g.drawImage(art, -w / 2, -h / 2, w, h));
  };
}

/** Fine grain over the whole page. It hides the bands that screens and WhatsApp make out of soft colours. */
export function grain(g: Ctx, w: number, h: number, alpha: number) {
  const tile = sheet(192, 192, 1);
  const noise = tile.createImageData(192, 192);
  const roll = dice(5);
  for (let i = 0; i < noise.data.length; i += 4) {
    const light = roll() > 0.5;
    noise.data.set(light ? [255, 240, 210] : [30, 6, 4], i);
    noise.data[i + 3] = roll() * 255 * alpha;
  }
  tile.putImageData(noise, 0, 0);
  const fill = g.createPattern(tile.canvas, "repeat");
  if (!fill) return;
  g.save();
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);
  g.restore();
}

export const GOLD: Stops = [[0, "#fff3c6"], [0.18, "#f8cf6c"], [0.38, "#c98622"], [0.52, "#ffe9a8"], [0.66, "#eeb84a"], [0.84, "#a8690f"], [1, "#f9dc8c"]];
/** Gold foil that catches the light in slanting bands across an area. */
export const foil = (g: Ctx, x: number, y: number, w: number, h: number, stops = GOLD) => blend(g, x + w * 0.1, y - h * 0.1, x + w * 0.9, y + h * 1.1, stops);
