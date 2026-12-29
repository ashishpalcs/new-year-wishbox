import { BoxArt, BoxMirror } from "@/components/BoxArt";
import { greets } from "@/components/WishCard";
import { drawing } from "./art";
import { coverPiece, lay, letterPiece, planCover, planLetter, printPiece, ticketPiece, writeLetter, type Piece } from "./card";
import { festive } from "./moods/festive";
import { golden } from "./moods/golden";
import { midnight } from "./moods/midnight";
import { free, glow, grain, settle, sheet, type Ctx } from "./paint";
import type { Area, Lettering, MoodSet, Part, Stage } from "./stage";
import type { Mood, PosterOptions, PosterSource, Shape } from "./types";
import { fit, font, headline, loadWords, write, type Block } from "./words";

/** The pages, and the part of each where words and faces are safe. WhatsApp covers the top and the foot of a Status. */
export const PAGE = {
  status: { w: 1080, h: 1920, top: 262, bottom: 1556 },
  chat: { w: 1080, h: 1350, top: 44, bottom: 1312 },
  link: { w: 1200, h: 630, top: 26, bottom: 606 },
};
const MOOD: Record<Mood, MoodSet> = { midnight, golden, festive, pearl: midnight };

export type Picture = { w: number; h: number; parts: Part[]; free: () => void };
/** What the makers below share. */
type Page = (typeof PAGE)[Shape];
type Kit = { shape: Shape; page: Page; mood: MoodSet; scale: number; keep: Stage["keep"]; measure: Ctx };
type CardSource = Extract<PosterSource, { kind: "card" }>;
type BoxSource = Exclude<PosterSource, CardSource>;

export async function compose(source: PosterSource, options: PosterOptions, scale: number, moving: boolean): Promise<Picture> {
  const mood = MOOD[options.mood];
  const page: Page = { ...PAGE[options.shape], ...mood.safe?.[options.shape] };
  const { w, h } = page;
  const kept: HTMLCanvasElement[] = [];
  const keep: Stage["keep"] = (paint, area = { x: 0, y: 0, w, h }) => {
    if (!moving) return paint;
    let canvas: HTMLCanvasElement | null = null;
    return (g) => {
      if (!canvas) {
        const layer = sheet(area.w, area.h, scale);
        layer.translate(-area.x, -area.y);
        paint(layer);
        kept.push((canvas = layer.canvas));
      }
      g.drawImage(canvas, area.x, area.y, area.w, area.h);
    };
  };
  const kit: Kit = { shape: options.shape, page, mood, scale, keep, measure: sheet(1, 1, 1) };
  const parts = source.kind === "card" ? await cardParts(source, options, kit) : await boxParts(source, options, kit);
  return { w, h, parts, free: () => kept.forEach(free) };
}

export function paintAll(g: Ctx, picture: Picture) {
  for (const part of picture.parts) part.draw(g, 1, 0);
  grain(g, picture.w, picture.h, 0.035);
}

/** "Wish Box" and the address of the site, very small. */
const signature = ({ page, keep }: Kit, style: Lettering, y: number): Part => ({
  draw: keep(
    (g) => {
      const { host } = location;
      g.save();
      g.font = font("classic", 32);
      const name = g.measureText("Wish Box").width;
      g.font = font("body", 28);
      const x = page.w / 2 - (name + 18 + g.measureText(host).width) / 2;
      g.fillStyle = style.soft;
      g.fillText(host, x + name + 18, y);
      g.font = font("classic", 32);
      g.fillText("Wish Box", x, y);
      g.restore();
    },
    { x: 0, y: y - 40, w: page.w, h: 60 },
  ),
});
/** A dimmer patch of sky behind words, so that nothing bright runs through them. */
const hush = (kit: Kit, style: Lettering, area: Area): Part[] =>
  style.hush ? [{ draw: kit.keep((g) => glow(g, area.x + area.w / 2, area.y + area.h / 2, area.w * 0.72, style.hush!, 0.62, (area.h * 0.86) / (area.w * 0.72)), { x: 0, y: area.y - area.h, w: kit.page.w, h: area.h * 3 }) }] : [];

/* ---------- A wish box, and a thank-you ---------- */

type Words = { title: string; call: string; line: string; small: string };
function wordsFor(source: BoxSource, names: boolean): Words {
  const name = names ? source.name.trim() : "";
  if (source.kind === "thanks") return { title: `Thank you\nfor ${source.lights === 1 ? "your wish" : `${source.lights} wishes`}`, call: `Happy New Year ${source.year}`, line: name && `from ${name}`, small: "" };
  if (source.open) return { title: "Happy\nNew Year", call: "My wish box is open.", line: "Leave me a wish.", small: "Reply and I will send you the link" };
  return { title: name ? `${name}’s\nwish box` : "My\nwish box", call: "Leave me a wish.", line: `It stays sealed until ${source.year} begins.`, small: "Reply and I will send you the link" };
}

async function boxParts(source: BoxSource, options: PosterOptions, kit: Kit): Promise<Part[]> {
  const { shape, page, mood, scale, keep, measure } = kit;
  const { w, h } = page;
  const words = wordsFor(source, options.showNames);
  const style = mood.lettering({ kind: source.kind, shape });
  await loadWords([[style.face, Object.values(words).join(" ")], ["body", `${words.line} ${words.small} ${location.host}`], ["classic", "Wish Box"]]);
  const width = 960;
  const title = fit(measure, words.title, style.face, { width, height: shape === "status" ? 400 : 330, max: shape === "status" ? 182 : 150, min: 60, leading: 0.98, even: true });
  const call = fit(measure, words.call, style.face, { width, height: 130, max: 88, min: 40, leading: 1.1 });
  const line = fit(measure, words.line, "body", { width, height: 70, max: 45, min: 30, leading: 1.2 });
  const small = fit(measure, words.small, "body", { width, height: 60, max: 37, min: 26, leading: 1.2 });

  const site = page.bottom - 10;
  const smallY = site - 50 - small.height;
  const lineY = (words.small ? smallY - 34 : site - 64) - line.height;
  const callY = lineY - 6 - call.height;
  const open = source.kind === "thanks" || source.open;
  const tall = open ? 414 : 339;
  const stand = mood.stand ?? 0;
  const titleY = mood.below ? callY - 14 - title.height : page.top;
  const [from, to] = mood.below ? [page.top, titleY - 22] : [page.top + title.height, callY - 34];
  const art = Math.min(2.05, (to - from) / (tall + stand + 4));
  const floor = to - stand * art;
  const hero: Area = { x: w / 2 - 200.5 * art, y: floor - tall * art, w: 401 * art, h: tall * art };
  const titleArea: Area = { x: w / 2 - title.width / 2, y: titleY, w: title.width, h: title.height };
  const stage: Stage = {
    x: 0, y: 0, w, h, shape, kind: source.kind, floor, hero, open, year: source.year, keep, lanterns: source.lights,
    calm: [titleArea, { x: w / 2 - 480, y: callY, w: 960, h: page.bottom - callY }],
  };
  const { look } = source;
  const [box, mirror] = await Promise.all([
    drawing(`box ${look.theme} ${look.wrap} ${look.topper} ${open}`, <BoxArt look={look} open={open} />, [400, 420], 400 * art * scale, 420 * art * scale),
    mood.mirror ? drawing(`mirror ${look.theme}`, <BoxMirror look={look} />, [400, 560], 400 * art * scale, 560 * art * scale) : null,
  ]);
  const at = (x: number, y: number) => [w / 2 + (x - 200) * art, floor + (y - 414) * art] as const;
  const appear = (area: Area, from: number, paint: (g: Ctx) => void): Part => {
    const still = keep(paint, area);
    return {
      at: [from, from + 1],
      draw(g, p) {
        if (p <= 0) return;
        g.save();
        g.globalAlpha = settle(p);
        g.translate(0, (1 - settle(p)) * 30);
        still(g);
        g.restore();
      },
    };
  };
  return [
    ...mood.behind(stage),
    {
      draw: keep((g) => {
        // Everything stands on the ground: its mirror image, then the dark line where it touches.
        if (mirror) g.drawImage(mirror, ...at(0, 0), 400 * art, 560 * art);
        g.save();
        g.shadowColor = g.fillStyle = mood.shadow;
        g.shadowBlur = 16 * art * scale;
        g.shadowOffsetY = 3 * art * scale;
        g.beginPath();
        for (const [x, y] of [[62, 350], [241, 412], [340, 318], [200, 300]]) g.lineTo(...at(x, y));
        g.fill();
        g.restore();
        g.drawImage(box, ...at(0, 0), 400 * art, 420 * art);
      }, { x: w / 2 - 220 * art, y: floor - 420 * art, w: 440 * art, h: 570 * art }),
    },
    ...mood.before(stage),
    ...hush(kit, style, titleArea),
    { draw: keep((g) => headline(g, title, style, style.title, w / 2, titleY), { x: 0, y: titleY - 30, w, h: title.height + 60 }) },
    appear({ x: 0, y: callY - 20, w, h: call.height + 40 }, 3.4, (g) => write(g, call, style.face, style.call, w / 2, callY, style.shadow)),
    appear({ x: 0, y: lineY - 10, w, h: line.height + 20 }, 4, (g) => write(g, line, "body", style.text, w / 2, lineY, style.shadow)),
    appear({ x: 0, y: smallY - 10, w, h: small.height + 20 }, 4.8, (g) => write(g, small, "body", style.soft, w / 2, smallY, style.shadow)),
    signature(kit, style, site),
  ];
}

/* ---------- A card ---------- */

async function cardParts(source: CardSource, options: PosterOptions, kit: Kit): Promise<Part[]> {
  const { shape, page, mood, scale, keep, measure } = kit;
  const { card } = source;
  const { w, h } = page;
  const style = mood.lettering({ kind: "card", shape });
  const to = options.showNames ? source.to.trim() : "";
  const from = options.showNames ? source.from.trim() : "";
  const body = options.showWish ? source.message.trim() : "";
  const promise = (body && source.promise?.trim()) || "";
  const text = { dear: to && !greets(body, to) ? `Dear ${to},` : "", body, sign: from && `From ${from}` };
  await loadWords([[card.font, `${card.title} ${text.dear} ${body} ${text.sign}`], [style.face, `For ${to} From ${from}`], ["hand", promise], ["strong", `${from} I promise you promises`], ["classic", "Wish Box"], ["body", location.host]]);

  const top = page.top;
  const site = page.bottom - 6;
  const foot = site - 46;
  const small = body.length > 240;
  const print = options.showPhoto && source.photo ? await printPiece(source.photo, small ? 370 : body ? 440 : 400, small ? 350 : 420, scale) : null;
  const cover = planCover(measure, card, 100);
  const pieces: { piece: Piece; x: number; y: number; turn: number; at?: Part["at"] }[] = [];
  const parts: Part[] = [];

  if (body) {
    const ticket = promise ? ticketPiece(promise, from, scale) : null;
    const end = foot - (ticket ? ticket.h - 34 : 0);
    const width = 872;
    // A short wish leaves room for the cover above it, with its title in sight.
    const brief = planLetter(measure, text, card.font, { w: width, h: 780, max: 96, min: 50 });
    const seen = brief ? end - brief.h - top - 6 : 0;
    const coverH = Math.min(940, seen / (cover.bottom / 125 + 0.09));
    let letterY: number;
    let letter = brief;
    if (brief && coverH > 470) {
      const [cw, x] = [coverH * 0.8, print ? w / 2 - 190 : w / 2 - 10];
      pieces.push({ piece: await coverPiece(card, cw, scale), x, y: top + coverH / 2 + cw * 0.045, turn: -0.095 });
      if (print) pieces.push({ piece: print, x: w - 60 - print.w / 2, y: Math.min(end - brief.h - print.h * 0.36, top + print.h * 0.5 + 90), turn: 0.1 });
      letterY = end - brief.h / 2;
    } else {
      // A long wish is a letter that fills the page. The cover lies under it like a frame.
      const drop = print ? print.h * 0.42 : 22;
      const page = { w: width, h: end - top - drop - 20, max: 84, min: 20, full: true, notch: print ? { w: print.w - 40, h: print.h - drop + 50 } : undefined };
      // Even 500 lines of one letter must give a picture: then only the beginning is shown.
      letter = planLetter(measure, text, card.font, page) ?? planLetter(measure, { ...text, body: `${body.replace(/\s+/g, " ").slice(0, 480)}…` }, card.font, page);
      if (!letter) throw new Error("The wish does not fit on the picture.");
      letterY = top + drop + letter.h / 2;
      pieces.push({ piece: await coverPiece(card, Math.min(996, (letter.h + 70) * 0.8), scale), x: w / 2, y: letterY, turn: -0.05 });
    }
    const sheetPiece = await letterPiece(card, letter!, scale);
    pieces.push({ piece: sheetPiece, x: w / 2 + 6, y: letterY, turn: 0.016 });
    const plan = letter!;
    parts.push(
      ...pieces.map(({ piece, x, y, turn }): Part => ({ draw: keep((g) => lay(g, piece, x, y, turn)) })),
      {
        draw(g, p) {
          g.save();
          g.translate(w / 2 + 6, letterY);
          g.rotate(0.016);
          g.translate(-plan.w / 2, -plan.h / 2);
          writeLetter(g, card, plan, () => p);
          g.restore();
        },
      },
    );
    if (print && pieces.length === 2) parts.push({ draw: (g) => lay(g, print, w - 44 - print.w / 2, top + print.h / 2 + 14, 0.07) });
    if (ticket) parts.push({ draw: (g) => lay(g, ticket, w / 2 + 40, foot - ticket.h / 2 + 4, -0.035) });
  } else {
    // The closed card, as large as the page allows, with the names above and below.
    const heading = (words: string): Block | null => (words ? fit(measure, words, style.face, { width: 920, height: 190, max: 92, min: 44, leading: 1.08, even: true }) : null);
    const [over, under] = [heading(to && `For ${to}`), heading(from && `From ${from}`)];
    const [a, b] = [top + (over ? over.height + 26 : 0), foot - (under ? under.height + 22 : 0)];
    const coverH = Math.min(shape === "status" ? 1130 : 1150, b - a - 44);
    const middle = (a + b) / 2;
    pieces.push({ piece: await coverPiece(card, coverH * 0.8, scale), x: w / 2, y: middle, turn: -0.035 });
    parts.push(...pieces.map(({ piece, x, y, turn }): Part => ({ draw: keep((g) => lay(g, piece, x, y, turn, 1, 0.72)) })));
    if (print) parts.push({ draw: (g) => lay(g, print, w - print.w / 2 - 34, card.custom?.place === "bottom" ? middle - coverH / 2 + print.h * 0.36 : middle + coverH / 2 - print.h * 0.3, 0.1) });
    if (over) parts.push({ draw: (g) => headline(g, over, style, style.title, w / 2, top) });
    if (under) parts.push({ draw: (g) => headline(g, under, style, style.call, w / 2, foot - under.height) });
  }

  const [x0, y0] = [Math.min(...pieces.map((p) => p.x - p.piece.w / 2)), Math.min(...pieces.map((p) => p.y - p.piece.h / 2))];
  const [x1, y1] = [Math.max(...pieces.map((p) => p.x + p.piece.w / 2)), Math.max(...pieces.map((p) => p.y + p.piece.h / 2))];
  const stage: Stage = { x: 0, y: 0, w, h, shape, kind: "card", floor: null, hero: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, open: false, year: source.year, keep, lanterns: 16, calm: [{ x: 60, y: top, w: 960, h: page.bottom - top }] };
  return [...mood.behind(stage), ...mood.before(stage), ...parts, signature(kit, style, site)];
}
