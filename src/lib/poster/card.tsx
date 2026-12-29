import { CoverArt, coverColors, isHindi, titleSize, type Cover } from "@/components/art/CoverArt";
import { STICKER_ART } from "@/components/art/stickers";
import { contrast, mix } from "../card-tools";
import { CARDS, DEFAULT_TITLE, type Card, type CardFont } from "../options";
import { drawing, loadImage } from "./art";
import { blend, fade, foil, glow, place, round, sheet, type Ctx, type Stops } from "./paint";
import { balance, fit, font, wrap, write, type Block } from "./words";

/** Something that can lie on the page: a bitmap with its size in page units. */
export type Piece = { canvas: HTMLCanvasElement; w: number; h: number };

/** Lays a piece down with its middle at x, y. A shadow lifts it off the page. */
export function lay(g: Ctx, piece: Piece, x: number, y: number, turn = 0, size = 1, shadow = 0.6) {
  place(g, x, y, turn, size, () => {
    if (shadow) {
      const { a, b } = g.getTransform();
      const scale = Math.hypot(a, b);
      g.shadowColor = fade("#120203", shadow);
      g.shadowBlur = 46 * scale;
      g.shadowOffsetY = 24 * scale;
    }
    g.drawImage(piece.canvas, -piece.w / 2, -piece.h / 2, piece.w, piece.h);
  });
}

/** Where the sticker and the title stand on a cover that is w wide, set as in CardCover. */
export function planCover(g: Ctx, card: Cover, w: number) {
  const h = w * 1.25;
  const title = card.title.trim() || DEFAULT_TITLE;
  const size = (titleSize(title) / 100) * w;
  g.font = font(card.font, size);
  const lines = balance(g, title, w * 0.78);
  const leading = size * (isHindi(title) ? 1.4 : 1.15);
  const above = card.custom ? 0 : w * 0.28;
  const height = lines.length * leading;
  const top = { top: w * 0.14, middle: (h - above - height) / 2, bottom: h - w * 0.14 - height }[card.custom?.place ?? "middle"];
  return { top, bottom: top + above + height, title: { lines, size, leading, height, width: 0 } satisfies Block, above };
}

/** The front of a card, w wide, as CardCover shows it. */
export async function coverPiece(card: Cover, w: number, scale: number): Promise<Piece> {
  const h = w * 1.25;
  const { from, to, ink } = coverColors(card);
  const custom = card.custom ? JSON.stringify(card.custom) : "";
  const [art, sticker] = await Promise.all([
    drawing(`cover ${card.design} ${custom}`, <CoverArt card={card} />, [200, 250], w * scale, h * scale),
    card.custom ? null : drawing(`sticker ${card.sticker}`, STICKER_ART[card.sticker], [48, 48], w * 0.24 * scale, w * 0.24 * scale),
  ]);
  const g = sheet(w, h, scale);
  round(g, 0, 0, w, h, [w * 0.012, w * 0.032, w * 0.032, w * 0.012]);
  g.clip();
  const reach = (0.342 * w + 0.94 * h) / 2;
  g.fillStyle = blend(g, w / 2 - 0.342 * reach, h / 2 - 0.94 * reach, w / 2 + 0.342 * reach, h / 2 + 0.94 * reach, [[0, from], [1, to]]);
  g.fillRect(0, 0, w, h);
  g.drawImage(art, 0, 0, w, h);

  const plan = planCover(g, card, w);
  if (sticker) g.drawImage(sticker, w * 0.38, plan.top, w * 0.24, w * 0.24);
  write(g, plan.title, card.font, ink, w / 2, plan.top + plan.above, null, "center", true);

  // Printed paper: a fold on the left and light from above, as in card.css.
  g.fillStyle = blend(g, 0, 0, w * 0.08, 0, [[0, "#3c140857"], [0.28, "#fff6e433"], [0.58, "#3c140829"], [1, "#3c140800"]]);
  g.fillRect(0, 0, w * 0.08, h);
  glow(g, w * 0.22, -h * 0.08, w * 0.95, "#fff6e4", 0.26);
  g.fillStyle = blend(g, w * 0.3, h * 0.6, w, h, [[0, "#320c0600"], [1, "#320c0629"]]);
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#fff6e440";
  g.lineWidth = w * 0.007;
  round(g, 0, 0, w, h, [w * 0.012, w * 0.032, w * 0.032, w * 0.012]);
  g.stroke();
  return { canvas: g.canvas, w, h };
}

/** Paper, ink and ornament of the inside, the same as in WishCard. */
export function insideColors(card: Cover) {
  const { from, to, ink } = coverColors(card);
  const ready = card.custom ? card.custom.base && CARDS[card.custom.base] : CARDS[card.design];
  const paper = ready ? ready.paper : mix("#fffaf0", from, contrast(from, "#fffaf0") < 2.6 ? 0.16 : 0.04);
  const text = ready ? ready.text : ([ink, from, to].find((c) => contrast(c, paper) >= 7) ?? "#4a1a10");
  return { paper, text, trim: [from, to, ink].find((c) => contrast(c, paper) >= 2) ?? "#b9801f" };
}

/** The little ornament over a wish, 120 by 22, with its middle at x, y. */
function flourish(g: Ctx, x: number, y: number, size: number, color: string) {
  const line = new Path2D("M14 1C22-7 33-7 39-1c4 4 10 3 10-1.5 0-3.2-4.6-3.6-5.2-.5M17 4.5c7 3.5 14 3.5 20 .8");
  const leaf = new Path2D("M1 7C8 6 13 1 13.5-6 7-5.5 2 0 1 7Z");
  place(g, x, y, 0, size, () => {
    g.strokeStyle = g.fillStyle = color;
    g.lineWidth = 1.3;
    g.lineCap = "round";
    for (const side of [1, -1])
      place(g, 0, 1, 0, 1, () => {
        g.scale(side, 1);
        g.stroke(line);
        g.fill(leaf);
        g.beginPath();
        g.arc(54, -1, 1.3, 0, 7);
        g.fill();
      });
    g.fill(new Path2D("M0-10c4 5 4 12 0 17-4-5-4-12 0-17Z"));
  });
}

export type Letter = { w: number; h: number; dear: Block | null; body: Block; sign: Block | null; middle: boolean; notch: { w: number; h: number } | null; tops: { dear: number; body: number; sign: number } };
const PAD = 80;
/**
 * Fits the words of a card on its inside page. The letters are as large as the
 * page allows. `notch` keeps a corner at the top right free for a photo.
 */
export function planLetter(g: Ctx, text: { dear: string; body: string; sign: string }, face: CardFont, page: { w: number; h: number; max: number; min: number; full?: boolean; notch?: { w: number; h: number } }): Letter | null {
  const width = page.w - PAD * 2;
  const notch = page.notch ?? null;
  for (let size = page.max; size >= page.min; size -= size > 60 ? 4 : 2) {
    const small = Math.min(54, Math.max(40, size * 0.92));
    const dear = text.dear ? fit(g, text.dear, face, { width: width - (notch?.w ?? 0), height: small * 3.4, max: small, min: 28, leading: 1.18 }) : null;
    const sign = text.sign ? fit(g, text.sign, face, { width: width - 130, height: small * 2.6, max: small, min: 28, leading: 1.18, even: true }) : null;
    g.font = font(face, size);
    const leading = size * (isHindi(text.body) ? 1.52 : size < 40 ? 1.28 : 1.34);
    const long = wrap(g, text.body, width);
    const middle = long.length <= 6 && size >= 50;
    const lines = middle ? balance(g, text.body, width) : long;
    const body: Block = { lines, size, leading, height: lines.length * leading, width };
    const head = Math.max(118 + (dear ? dear.height + 14 : 0), notch ? notch.h : 0);
    const foot = 60 + (sign ? Math.max(sign.height, 92) + 22 : 18);
    const need = head + body.height + foot;
    if (need > page.h) continue;
    // Short wishes breathe: the page is never a mere strip.
    const h = page.full ? page.h : Math.min(page.h, Math.max(need + 44, page.w * 0.6));
    const slack = h - need;
    return { w: page.w, h, dear, body, sign, middle, notch, tops: { dear: notch && dear ? Math.max(112, head - dear.height - 26) : 112, body: head + slack / 2, sign: h - 60 - (sign?.height ?? 0) - Math.max(0, (92 - (sign?.height ?? 0)) / 2) } };
  }
  return null;
}

/** The empty page, with its ornaments. The words are written over it, so that a video can bring them in one by one. */
export async function letterPiece(card: Card, plan: Letter, scale: number): Promise<Piece> {
  const { w, h } = plan;
  const { paper, trim } = insideColors(card);
  const type = card.custom ? card.custom.stickers[0]?.type : card.sticker;
  const sticker = type && plan.sign ? await drawing(`sticker ${type}`, STICKER_ART[type], [48, 48], 96 * scale, 96 * scale) : null;
  const g = sheet(w, h, scale);
  round(g, 0, 0, w, h, [10, 26, 26, 10]);
  g.fillStyle = paper;
  g.fill();
  g.clip();
  glow(g, w * 0.7, 0, w * 0.9, "#ffffff", 0.7, 0.6);
  g.fillStyle = blend(g, 0, 0, w * 0.11, 0, [[0, "#5a280c4d"], [0.32, "#5a280c14"], [1, "#5a280c00"]]);
  g.fillRect(0, 0, w * 0.11, h);
  g.fillStyle = blend(g, 0, h * 0.7, 0, h, [[0, "#5a280c00"], [1, "#5a280c1c"]]);
  g.fillRect(0, h * 0.7, w, h * 0.3);
  g.strokeStyle = trim;
  g.globalAlpha = 0.45;
  for (const [inset, line] of [[32, 3.2], [43, 1.5]]) {
    g.lineWidth = line;
    round(g, inset + 6, inset, w - inset * 2 - 6, h - inset * 2, 15);
    g.stroke();
  }
  g.globalAlpha = 1;
  flourish(g, plan.notch ? PAD + 150 : w / 2, 78, 2.5, trim);
  if (sticker) g.drawImage(sticker, PAD - 14, h - 60 - 88, 96, 96);
  return { canvas: g.canvas, w, h };
}
/** Writes the words of a letter, line by line. `seen` says how far each line has come, from 0 to 1. */
export function writeLetter(g: Ctx, card: Card, plan: Letter, seen: (line: number, of: number) => number) {
  const { text } = insideColors(card);
  const { dear, body, sign, tops, w } = plan;
  const all = (dear ? 1 : 0) + body.lines.length + (sign ? 1 : 0);
  let at = 0;
  const step = (paint: () => void) => {
    const p = seen(at++, all);
    if (p <= 0) return;
    g.save();
    g.globalAlpha *= p;
    g.translate(0, (1 - p) * 16);
    paint();
    g.restore();
  };
  if (dear) step(() => write(g, dear, card.font, text, PAD, tops.dear, null, "left"));
  body.lines.forEach((line, i) => step(() => write(g, { ...body, lines: [line] }, card.font, text, plan.middle ? w / 2 : PAD, tops.body + i * body.leading, null, plan.middle ? "center" : "left")));
  if (sign) step(() => write(g, sign, card.font, text, w - PAD, tops.sign, null, "right"));
}

const TICKET: Stops = [[0, "#ffe9a6"], [0.22, "#f6c453"], [0.45, "#ffedb4"], [0.62, "#eeb545"], [0.82, "#d9962a"], [1, "#fbdc8a"]];
/** A promise, printed on a golden ticket. */
export function ticketPiece(promise: string, from: string, scale: number): Piece {
  const m = sheet(1, 1, 1);
  const head = fit(m, from ? `${from} promises you` : "I promise you", "strong", { width: 560, height: 40, max: 31, min: 20, leading: 1.2 });
  const body = fit(m, promise, "hand", { width: 560, height: 132, max: 58, min: 32, leading: 1.14, even: true });
  const w = Math.max(430, Math.max(head.width, body.width) + 190);
  const h = head.height + body.height + 62;
  const g = sheet(w, h, scale);
  g.beginPath();
  // Bites along both short sides, as if torn from a roll.
  const bite = h / 9;
  g.moveTo(0, 0);
  g.lineTo(w, 0);
  for (let i = 0; i < 4; i++) g.arc(w, bite * (1.5 + i * 2), bite * 0.52, -Math.PI / 2, Math.PI / 2, true);
  g.lineTo(w, h);
  g.lineTo(0, h);
  for (let i = 3; i >= 0; i--) g.arc(0, bite * (1.5 + i * 2), bite * 0.52, Math.PI / 2, -Math.PI / 2, true);
  g.closePath();
  g.fillStyle = foil(g, 0, 0, w, h, TICKET);
  g.fill();
  g.strokeStyle = "#8a4d08";
  g.globalAlpha = 0.6;
  g.lineWidth = 2;
  round(g, 30, 12, w - 60, h - 24, 8);
  g.stroke();
  g.globalAlpha = 1;
  for (const x of [58, w - 58])
    place(g, x, h / 2, 0, 1, () => {
      g.fillStyle = "#8f2018";
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const [r, a] = [i % 2 ? 6 : 14, (i * Math.PI) / 5 - Math.PI / 2];
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.fill();
    });
  write(g, head, "strong", "#7a2414", w / 2, 24, null);
  write(g, body, "hand", "#4a1019", w / 2, 28 + head.height, null);
  return { canvas: g.canvas, w, h };
}

/** A photo as a print with a white edge, no larger than w by h. */
export async function printPiece(photo: string | Uint8Array<ArrayBuffer>, w: number, h: number, scale: number): Promise<Piece | null> {
  const url = typeof photo === "string" ? photo : URL.createObjectURL(new Blob([photo], { type: "image/jpeg" }));
  try {
    const image = await loadImage(url);
    const shape = Math.min(1.5, Math.max(0.72, image.naturalWidth / image.naturalHeight || 1));
    const edge = 20;
    const [iw, ih] = (w - edge * 2) / shape > h - edge * 3.2 ? [(h - edge * 3.2) * shape, h - edge * 3.2] : [w - edge * 2, (w - edge * 2) / shape];
    const [pw, ph] = [iw + edge * 2, ih + edge * 3.2];
    const g = sheet(pw, ph, scale);
    g.fillStyle = blend(g, 0, 0, pw, ph, [[0, "#fffdf8"], [1, "#f3e6d2"]]);
    round(g, 0, 0, pw, ph, 6);
    g.fill();
    // Fill the frame and cut off what does not fit.
    const zoom = Math.max(iw / image.naturalWidth, ih / image.naturalHeight);
    const [sw, sh] = [iw / zoom, ih / zoom];
    g.imageSmoothingQuality = "high";
    g.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, edge, edge, iw, ih);
    g.strokeStyle = "#4a10192e";
    g.lineWidth = 1.5;
    g.strokeRect(edge, edge, iw, ih);
    g.fillStyle = blend(g, 0, 0, pw, ph, [[0, "#ffffff2e"], [0.36, "#ffffff00"]]);
    g.fillRect(0, 0, pw, ph);
    return { canvas: g.canvas, w: pw, h: ph };
  } catch {
    return null; // A photo that does not load must not cost the whole picture.
  } finally {
    if (typeof photo !== "string") URL.revokeObjectURL(url);
  }
}
