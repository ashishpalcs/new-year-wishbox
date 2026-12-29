import { isHindi } from "@/components/art/CoverArt";
import type { CardFont } from "../options";
import type { Ctx } from "./paint";
import type { Ink, Lettering } from "./stage";

/** The site's lettering. The card fonts carry the same names as on a card; "body" is for plain lines. */
export type Face = CardFont | "body" | "strong";
const VARIABLE: Record<Face, string> = { hand: "--font-kalam", fancy: "--font-tillana", classic: "--font-rozha", round: "--font-baloo", sign: "--font-yatra", body: "--font-hind", strong: "--font-hind" };

export function font(face: Face, size: number) {
  const family = getComputedStyle(document.documentElement).getPropertyValue(VARIABLE[face]).trim();
  return `${face === "strong" ? 600 : 400} ${size}px ${family ? `${family}, ` : ""}${face === "body" || face === "strong" ? "sans-serif" : "serif"}`;
}
/** Waits for the letters that will be drawn. Hindi letters are only fetched when a text needs them. */
export async function loadWords(words: [Face, string][]) {
  const all = Promise.allSettled(words.filter(([, text]) => text).map(([face, text]) => document.fonts.load(font(face, 60), text)));
  await Promise.race([all, new Promise((done) => setTimeout(done, 5000))]);
}

const letters = (word: string): string[] =>
  typeof Intl !== "undefined" && "Segmenter" in Intl ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(word), (s) => s.segment) : Array.from(word);

/** Breaks a text into lines that fit. The font must be set. A word that is too long alone is split between letters. */
export function wrap(g: Ctx, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const longer = line ? `${line} ${word}` : word;
      if (g.measureText(longer).width <= width) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      if (g.measureText(word).width <= width) line = word;
      else
        for (const letter of letters(word)) {
          if (line && g.measureText(line + letter).width > width) {
            lines.push(line);
            line = "";
          }
          line += letter;
        }
    }
    lines.push(line);
  }
  while (lines.length > 1 && !lines[lines.length - 1]) lines.pop();
  return lines;
}
/** The same number of lines, but of similar length, so that no short word is left alone. */
export function balance(g: Ctx, text: string, width: number): string[] {
  const best = wrap(g, text, width);
  if (best.length < 2) return best;
  // Never narrower than the longest word, which would then be broken.
  const word = Math.max(...text.split(/\s+/).map((w) => g.measureText(w).width));
  let [low, high] = [Math.min(width, Math.max(width / best.length, word)), width];
  for (let i = 0; i < 9; i++) {
    const middle = (low + high) / 2;
    if (wrap(g, text, middle).length > best.length) low = middle;
    else high = middle;
  }
  return wrap(g, text, high);
}

export type Block = { lines: string[]; size: number; leading: number; height: number; width: number };
/** The largest size at which a text fits. If even the smallest is too large, the text is cut with "…". */
export function fit(g: Ctx, text: string, face: Face, box: { width: number; height: number; max: number; min: number; leading?: number; even?: boolean }): Block {
  const spread = (box.leading ?? 1.16) * (isHindi(text) ? 1.12 : 1);
  for (let size = box.max; ; size = Math.max(box.min, Math.floor(size * 0.955))) {
    g.font = font(face, size);
    if (size > box.min && text.split(/\s+/).some((word) => g.measureText(word).width > box.width)) continue; // Smaller letters are better than a broken word.
    let lines = (box.even ? balance : wrap)(g, text, box.width);
    const leading = size * spread;
    if (lines.length * leading > box.height && size > box.min) continue;
    const room = Math.max(1, Math.floor(box.height / leading));
    if (lines.length > room) lines = [...lines.slice(0, room - 1), `${lines[room - 1].replace(/.{1,2}$/, "")}…`];
    return { lines, size, leading, height: lines.length * leading, width: Math.max(...lines.map((l) => g.measureText(l).width)) };
  }
}

/** Writes a block of lines. `y` is its top. `exact` sets the lines as a web page would, for copies of the site's cards. */
export function write(g: Ctx, block: Block, face: Face, ink: Ink, x: number, y: number, shadow: string | null, align: "left" | "center" | "right" = "center", exact = false) {
  const left = { left: x, center: x - block.width / 2, right: x - block.width }[align];
  g.save();
  g.font = font(face, block.size);
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillStyle = typeof ink === "string" ? ink : ink(g, { x: left, y, w: block.width, h: block.height }, block.lines.length);
  if (shadow) {
    const { a, b } = g.getTransform();
    const scale = Math.hypot(a, b);
    g.shadowColor = shadow;
    g.shadowBlur = block.size * 0.22 * scale;
    g.shadowOffsetY = block.size * 0.035 * scale;
  }
  let drop = block.size * 0.34;
  if (exact) {
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = g.measureText("x");
    if (up) drop = (up - down) / 2;
  }
  block.lines.forEach((line, i) => g.fillText(line, x, y + block.leading * (i + 0.5) + drop));
  g.restore();
}

/** Writes a heading in the style of a mood: plain, or like a painted sign, with an outline and a raised edge. */
export function headline(g: Ctx, block: Block, style: Lettering, ink: Ink, x: number, y: number) {
  if (style.edge) {
    g.save();
    g.font = font(style.face, block.size);
    g.textAlign = "center";
    g.lineJoin = "round";
    g.strokeStyle = style.edge;
    g.lineWidth = block.size * 0.15;
    for (let depth = 4; depth >= 0; depth--) block.lines.forEach((line, i) => g.strokeText(line, x + depth * block.size * 0.004, y + block.leading * (i + 0.5) + block.size * (0.34 + depth * 0.015)));
    g.restore();
  }
  write(g, block, style.face, ink, x, y, style.shadow);
}
