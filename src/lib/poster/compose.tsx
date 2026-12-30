import { BoxArt, BoxMirror } from "@/components/BoxArt";
import { greets } from "@/components/WishCard";
import { drawing } from "./art";
import { coverPiece, insideColors, lay, letterPiece, planCover, planLetter, printPiece, ticketPiece, writeLetter, type Letter } from "./card";
import { festive } from "./moods/festive";
import { golden } from "./moods/golden";
import { midnight } from "./moods/midnight";
import { pearl } from "./moods/pearl";
import { free, glow, grain, settle, sheet, type Ctx } from "./paint";
import type { Area, Film, Laid, Lettering, MoodSet, Part, Stage } from "./stage";
import type { Mood, PosterOptions, PosterSource, Shape } from "./types";
import { fit, font, headline, loadWords, write, type Block } from "./words";

/** The pages, and the part of each where words and faces are safe. WhatsApp covers the top and the foot of a Status. */
export const PAGE = {
  status: { w: 1080, h: 1920, top: 262, bottom: 1556 },
  chat: { w: 1080, h: 1350, top: 44, bottom: 1312 },
  link: { w: 1200, h: 630, top: 26, bottom: 606 },
};
const MOOD: Record<Mood, MoodSet> = { midnight, golden, festive, pearl };

export type Picture = { w: number; h: number; parts: Part[]; free: () => void };
/** What the makers below share. */
type Page = (typeof PAGE)[Shape];
type Kit = { shape: Shape; page: Page; mood: MoodSet; film: Film | null; scale: number; keep: Stage["keep"]; measure: Ctx };
type CardSource = Extract<PosterSource, { kind: "card" }>;
type BoxSource = Exclude<PosterSource, CardSource>;

export async function compose(source: PosterSource, options: PosterOptions, scale: number, film: Film | null): Promise<Picture> {
  const mood = MOOD[options.mood];
  const page: Page = { ...PAGE[options.shape], ...mood.safe?.[options.shape] };
  const { w, h } = page;
  const kept: HTMLCanvasElement[] = [];
  const keep: Stage["keep"] = (paint, area = { x: 0, y: 0, w, h }) => {
    if (!film) return paint;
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
  const kit: Kit = { shape: options.shape, page, mood, film, scale, keep, measure: sheet(1, 1, 1) };
  const parts = source.kind === "card" ? await cardParts(source, options, kit) : await boxParts(source, options, kit);
  return { w, h, parts, free: () => kept.forEach(free) };
}

export function paintAll(g: Ctx, picture: Picture) {
  for (const part of picture.parts) part.draw(g, 1, 0);
  grain(g, picture.w, picture.h, 0.035);
}

/** The address of the site. A computer that only tries the site out has none worth printing. */
const address = () => (/^(localhost|[\d.]+|\[.*\])$|\.local$/.test(location.hostname) ? "" : location.host);
/** "Wish Box" and the address of the site, very small. */
const signature = ({ page, keep }: Kit, style: Lettering, y: number): Part => ({
  draw: keep(
    (g) => {
      const host = address();
      g.save();
      g.font = font("classic", 32);
      const name = g.measureText("Wish Box").width + (host ? 18 : 0);
      g.font = font("body", 28);
      const x = page.w / 2 - (name + g.measureText(host).width) / 2;
      const put = (text: string, at: number) => {
        if (style.edge) g.strokeText(text, at, y);
        g.fillText(text, at, y);
      };
      g.fillStyle = style.soft;
      g.strokeStyle = style.edge ?? "";
      g.lineWidth = 9;
      g.lineJoin = "round";
      put(host, x + name);
      g.font = font("classic", 32);
      put("Wish Box", x);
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
  const { shape, page, mood, film, scale, keep, measure } = kit;
  const { w, h } = page;
  const link = shape === "link";
  const words = wordsFor(source, options.showNames);
  // The preview of a link is small: a few large words, inside the middle square.
  if (link) Object.assign(words, { title: words.title.replace(/\n/g, " "), line: "", small: "" });
  if (shape === "chat") words.small = ""; // the link stands right below the picture
  const style = mood.lettering({ kind: source.kind, shape });
  await loadWords([[style.face, Object.values(words).join(" ")], ["body", `${words.line} ${words.small} ${address()}`], ["classic", "Wish Box"]]);
  const width = 960;
  const title = link
    ? fit(measure, words.title, style.face, { width: 610, height: 136, max: 100, min: 44, leading: 1, even: true })
    : fit(measure, words.title, style.face, { width: mood.wide ?? width, height: shape === "status" ? 400 : 330, max: shape === "status" ? 182 : 150, min: 60, leading: 0.98, even: true });
  const call = fit(measure, words.call, style.face, { width: link ? 610 : width, height: link ? 76 : 130, max: link ? 72 : 88, min: 40, leading: 1.1 });
  const line = fit(measure, words.line, "body", { width, height: 70, max: 45, min: 30, leading: 1.2 });
  const small = fit(measure, words.small, "body", { width, height: 60, max: 37, min: 26, leading: 1.2 });

  const site = page.bottom - 10;
  const smallY = site - 50 - small.height;
  const lineY = (words.small ? smallY - 34 : site - 64) - line.height;
  const callY = link ? page.bottom - call.height : lineY - 6 - call.height;
  const open = source.kind === "thanks" || source.open;
  const tall = open ? 414 : 339;
  const stand = mood.stand ?? 0;
  const titleY = mood.below ? callY - 14 - title.height : page.top;
  const [from, to] = mood.below ? [page.top, titleY - 22] : [page.top + title.height, callY - (link ? 8 : 34)];
  const art = Math.min(2.05, Math.max(80, to - from) / (tall + stand + 4));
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
  const standing = keep(
    (g) => {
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
    },
    { x: w / 2 - 220 * art, y: floor - 420 * art, w: 440 * art, h: 570 * art },
  );
  return [
    ...mood.behind(stage),
    ...(film?.finale(stage, options.mood) ?? []),
    film ? film.shake(standing, w / 2, floor, hero) : { draw: standing },
    ...mood.before(stage),
    ...hush(kit, style, titleArea),
    { draw: keep((g) => headline(g, title, style, style.title, w / 2, titleY), { x: 0, y: titleY - 30, w, h: title.height + 60 }) },
    appear({ x: 0, y: callY - 20, w, h: call.height + 40 }, 3.4, (g) => write(g, call, style.face, style.call, w / 2, callY, style.shadow)),
    appear({ x: 0, y: lineY - 10, w, h: line.height + 20 }, 4, (g) => write(g, line, "body", style.text, w / 2, lineY, style.shadow)),
    appear({ x: 0, y: smallY - 10, w, h: small.height + 20 }, 4.8, (g) => write(g, small, "body", style.soft, w / 2, smallY, style.shadow)),
    ...(link ? [] : [signature(kit, style, site)]),
    ...(film?.sparks(stage, options.mood) ?? []),
  ];
}

/* ---------- A card ---------- */

/** The preview of a link: the closed card in the middle, and a few words at both sides, outside the middle square. */
async function cardLink({ card, year }: CardSource, to: string, style: Lettering, kit: Kit): Promise<Part[]> {
  const { page, mood, scale, keep, measure } = kit;
  const { w, h } = page;
  const cover = await coverPiece(card, 440, scale);
  const side = (words: string, x: number) => {
    const set = (text: string) => fit(measure, text, style.face, { width: 256, height: 330, max: 92, min: 26, leading: 1.04, even: true });
    let block = set(words);
    // A very long name would be tiny: the first name is enough here.
    const first = words.split(/\s+/).slice(0, 2).join(" ");
    if (block.size < 40 && first.length > 7) block = set(first);
    const area: Area = { x: x - 128, y: (h - block.height) / 2, w: 256, h: block.height };
    return { area, parts: [...hush(kit, style, area), { draw: keep((g: Ctx) => headline(g, block, style, style.title, x, area.y)) }] };
  };
  const words = [side("A New Year card", 146), side(to ? `for ${to}` : "for you", w - 146)];
  const stage: Stage = { x: 0, y: 0, w, h, shape: "link", kind: "card", floor: null, hero: { x: w / 2 - 230, y: h / 2 - 284, w: 460, h: 568 }, open: false, year, keep, lanterns: 10, calm: words.map((s) => s.area) };
  return [...mood.behind(stage), ...mood.before(stage), ...words.flatMap((s) => s.parts), { draw: keep((g) => lay(g, cover, w / 2, h / 2, -0.03, 1, 0.72)) }];
}

async function cardParts(source: CardSource, options: PosterOptions, kit: Kit): Promise<Part[]> {
  const { shape, page, mood, film, scale, keep, measure } = kit;
  const { card } = source;
  const { w, h } = page;
  const style = mood.lettering({ kind: "card", shape });
  const to = options.showNames ? source.to.trim() : "";
  const from = options.showNames ? source.from.trim() : "";
  const body = options.showWish ? source.message.trim() : "";
  const promise = (body && source.promise?.trim()) || "";
  const text = { dear: to && !greets(body, to) ? `Dear ${to},` : "", body, sign: from && (from === "Anonymous" ? "Anonymous" : `From ${from}`) };
  await loadWords([[card.font, `${card.title} ${text.dear} ${body} ${text.sign}`], [style.face, `For for ${to} From ${from} A New Year card you`], ["hand", promise], ["strong", `${from} I promise you promises`], ["classic", "Wish Box"], ["body", address()]]);
  if (shape === "link") return cardLink(source, to, style, kit);

  const top = page.top;
  const site = page.bottom - 6;
  const foot = site - 46;
  const small = body.length > 240;
  const print = options.showPhoto && source.photo ? await printPiece(source.photo, small ? 370 : body ? 440 : 350, small ? 350 : body ? 420 : 340, scale) : null;
  const cover = planCover(measure, card, 100);
  const pieces: Laid[] = [];
  const parts: Part[] = [];
  const drop = film?.drop ?? ((piece, x, y, turn): Part => ({ draw: (g) => lay(g, piece, x, y, turn) }));

  if (body) {
    const ticket = promise ? ticketPiece(promise, from, scale) : null;
    const end = foot - (ticket ? ticket.h - 34 : 0);
    const width = 872;
    // A short wish leaves room for the cover above it, with its title in sight.
    // The wish gives up some of its size before the cover has to hide.
    let brief: Letter | null = null;
    let coverH = 0;
    for (let tall = 780; tall >= 540 && coverH < 540; tall -= 60) {
      const plan = planLetter(measure, text, card.font, { w: width, h: tall, max: 96, min: 50 });
      if (!plan) break;
      brief = plan;
      coverH = Math.min(940, (end - plan.h - top - 6) / (cover.bottom / 125 + 0.09));
    }
    let letterY: number;
    let letter = brief;
    if (brief && coverH > 440) {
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
    let opening: Part[] | undefined;
    if (film) {
      const tall = Math.min(1080, foot - top - 40);
      const blank = await letterPiece(card, { ...plan, w: tall * 0.8, h: tall, sign: null }, scale);
      opening = film.open({ closed: await coverPiece(card, tall * 0.8, scale), blank, paper: insideColors(card).paper, pieces, y: (top + foot) / 2 });
    }
    parts.push(
      ...(opening ?? pieces.map(({ piece, x, y, turn }): Part => ({ draw: (g) => lay(g, piece, x, y, turn) }))),
      {
        // The wish arrives line by line.
        at: [3.4, 3.4 + Math.min(4, 1.6 + plan.body.lines.length * 0.5)],
        draw(g, p) {
          g.save();
          g.translate(w / 2 + 6, letterY);
          g.rotate(0.016);
          g.translate(-plan.w / 2, -plan.h / 2);
          writeLetter(g, card, plan, (line, of) => settle((p * (of + 1.5) - line) / 2.5));
          g.restore();
        },
      },
    );
    if (print && pieces.length === 2) parts.push(drop(print, w - 44 - print.w / 2, top + print.h / 2 + 14, 0.07));
    if (ticket) parts.push(drop(ticket, w / 2 + 40, foot - ticket.h / 2 + 4, -0.035));
  } else {
    // The closed card, as large as the page allows, with the names above and below.
    const heading = (words: string): Block | null => (words ? fit(measure, words, style.face, { width: 920, height: 190, max: 92, min: 44, leading: 1.08, even: true }) : null);
    const [over, under] = [heading(to && `For ${to}`), heading(from && `From ${from}`)];
    const [a, b] = [top + (over ? over.height + 26 : 0), foot - (under ? under.height + 22 : 0)];
    const coverH = Math.min(1130, b - a - 74);
    const middle = (a + b) / 2;
    pieces.push({ piece: await coverPiece(card, coverH * 0.8, scale), x: w / 2 - (print ? 34 : 0), y: middle, turn: -0.035 });
    // The photo lies on the corner that is farther from the title.
    const high = cover.top + cover.above > 125 - cover.bottom;
    const photo: Laid[] = print ? [{ piece: print, x: w - print.w / 2 - 26, y: middle + (high ? -1 : 1) * (coverH / 2 - print.h * 0.46), turn: 0.08 }] : [];
    if (film) parts.push(...film.closed([...pieces, ...photo]));
    else parts.push(...pieces.map(({ piece, x, y, turn }): Part => ({ draw: (g) => lay(g, piece, x, y, turn, 1, 0.72) })), ...photo.map(({ piece, x, y, turn }): Part => ({ draw: (g) => lay(g, piece, x, y, turn) })));
    const mist = (block: Block | null, y: number) => (block ? hush(kit, style, { x: (w - block.width) / 2, y, w: block.width, h: block.height }) : []);
    parts.unshift(...mist(over, top), ...mist(under, foot - (under?.height ?? 0)));
    if (over) parts.push({ draw: (g) => headline(g, over, style, style.title, w / 2, top) });
    if (under) parts.push({ draw: (g) => headline(g, under, style, style.call, w / 2, foot - under.height) });
  }

  const [x0, y0] = [Math.min(...pieces.map((p) => p.x - p.piece.w / 2)), Math.min(...pieces.map((p) => p.y - p.piece.h / 2))];
  const [x1, y1] = [Math.max(...pieces.map((p) => p.x + p.piece.w / 2)), Math.max(...pieces.map((p) => p.y + p.piece.h / 2))];
  const stage: Stage = { x: 0, y: 0, w, h, shape, kind: "card", floor: null, hero: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, open: false, year: source.year, keep, lanterns: 16, calm: [{ x: 60, y: top, w: 960, h: page.bottom - top }] };
  return [...mood.behind(stage), ...(film?.finale(stage, options.mood) ?? []), ...mood.before(stage), ...(film?.sparks(stage, options.mood) ?? []), ...parts, signature(kit, style, site)];
}
