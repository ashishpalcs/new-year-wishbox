import { memo } from "react";
import { CARDS, PAINTS, type Card, type Stroke } from "@/lib/options";
import { COVER } from "./covers";
import { STICKER_ART } from "./stickers";

export type Cover = Pick<Card, "design" | "sticker" | "font" | "title"> & { custom?: Card["custom"] };

/** The paper fades from `from` in the top left corner to `to` in the bottom right. */
export function coverColors({ design, custom }: Pick<Cover, "design" | "custom">): { from: string; to: string; ink: string } {
  if (!custom) return CARDS[design];
  const ink = PAINTS[custom.ink].color;
  if (custom.base) return { from: CARDS[custom.base].from, to: CARDS[custom.base].to, ink };
  const from = PAINTS[custom.bg].color;
  return { from, to: custom.blend ? PAINTS[custom.blend].color : from, ink };
}

/** Hindi letters carry signs above and below, so their lines need more room. */
export const isHindi = (text: string) => /[\u0900-\u097f]/.test(text);
/** Roughly how wide a word is, in letter heights. All five fonts are close to this. */
const wide = (word: string) => [...word].reduce((sum, letter) => sum + (/[A-Z@&%]/.test(letter) ? 0.72 : 0.53), 0);
/** Letter height of the title in hundredths of the cover's width. Short titles are larger, and long words stay in one piece. */
export function titleSize(title: string) {
  const length = [...title].length;
  const size = length <= 10 ? 16.5 : length <= 16 ? 14.5 : length <= 24 ? 12.8 : length <= 32 ? 11.2 : 10;
  return Math.max(6.5, Math.min(size, 72 / Math.max(...title.split(/\s+/).map(wide))));
}

// Only plain sums and square roots, so that a server and a phone always write the same path.
const short = (n: number) => Math.round(n * 10) / 10;
const reach = (p: number[], i: number) => Math.sqrt((p[i + 2] - p[i]) ** 2 + (p[i + 3] - p[i + 1]) ** 2);

/**
 * A soft line through x,y,x,y… It bends from the middle of one piece to the middle of the
 * next. A sharp corner is only rounded a little, so that written letters stay readable.
 */
export function softLine(p: number[]) {
  let line = `M${short(p[0])} ${short(p[1])}`;
  if (p.every((n, i) => n === p[i % 2])) return `${line}h.1`; // a dot
  let end = [p[0], p[1]];
  for (let i = 0; i + 5 < p.length; i += 2) {
    const [ax, ay, x, y, bx, by] = p.slice(i, i + 6);
    const before = reach(p, i) || 1;
    const after = reach(p, i + 2) || 1;
    const sharp = (x - ax) * (bx - x) + (y - ay) * (by - y) < before * after * 0.3;
    const a = sharp ? Math.min(0.5, 3 / before) : 0.5;
    const b = sharp ? Math.min(0.5, 3 / after) : 0.5;
    const start = [x + (ax - x) * a, y + (ay - y) * a];
    if (Math.abs(start[0] - end[0]) + Math.abs(start[1] - end[1]) > 0.1) line += `L${start.map(short).join(" ")}`;
    end = [x + (bx - x) * b, y + (by - y) * b];
    line += `Q${short(x)} ${short(y)} ${end.map(short).join(" ")}`;
  }
  return `${line}L${p.slice(-2).map(short).join(" ")}`;
}

/** Gold dust scattered along a line: dark, golden and bright grains, and now and then a sparkle. */
function dust(p: number[]) {
  // The same throw of the dice every time, so the dust lies still while the line grows.
  let seed = 7;
  const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grains = ["", "", ""];
  let sparks = "";
  let next = 0;
  let count = 0;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const long = reach(p, i);
    const dx = (p[i + 2] - p[i]) / (long || 1);
    const dy = (p[i + 3] - p[i + 1]) / (long || 1);
    for (; next <= long && count < 600; next += 1 + any() * 1.2, count++) {
      const side = (any() + any() - 1) * 5;
      const x = p[i] + dx * next - dy * side;
      const y = p[i + 1] + dy * next + dx * side;
      if (count % 21 === 10) {
        const r = 2 + any() * 1.8;
        sparks += `M${short(x)} ${short(y - r)}Q${[x, y, x + r, y].map(short).join(" ")}Q${[x, y, x, y + r].map(short).join(" ")}Q${[x, y, x - r, y].map(short).join(" ")}Q${[x, y, x, y - r].map(short).join(" ")}Z`;
      } else grains[count % 3] += `M${short(x)} ${short(y)}h.1`;
    }
    next -= long;
  }
  return { grains, sparks };
}
const GRAINS = [["#a35f0c", 1.7], ["#ffd66b", 1.6], ["#fffbe8", 1.1]] as const;

const WIDTH = { fine: 2.5, thick: 9, glitter: 5 };
/** One line of a drawing. Lines from before there were pens stay exactly as they were. */
export const PenLine = memo(function PenLine({ stroke }: { stroke: Stroke }) {
  const color = PAINTS[stroke.color].color;
  const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (!stroke.pen) return <polyline {...line} points={stroke.points.join(" ")} stroke={color} strokeWidth="4" />;
  const { grains, sparks } = stroke.pen === "glitter" ? dust(stroke.points) : { grains: [], sparks: "" };
  return (
    <>
      <path {...line} d={softLine(stroke.points)} stroke={color} strokeWidth={WIDTH[stroke.pen]} />
      {grains.map((d, i) => d && <path key={i} {...line} d={d} stroke={GRAINS[i][0]} strokeWidth={GRAINS[i][1]} />)}
      {sparks && <path d={sparks} fill="#fffbe8" />}
    </>
  );
});

/** Everything on a cover except its paper and words, on a 200 by 250 grid. Plain svg, so pictures can use it too. */
export function CoverArt({ card: { design, custom } }: { card: Cover }) {
  if (!custom) return COVER[design];
  return (
    <>
      {custom.pattern !== "none" && COVER[custom.pattern]}
      {custom.strokes.map((s, i) => (
        <PenLine key={i} stroke={s} />
      ))}
      {custom.stickers.map((s, i) => (
        <g key={`s${i}`} transform={`translate(${s.x} ${s.y}) rotate(${s.turn}) scale(${s.size / 48}) translate(-24 -24)`}>
          {STICKER_ART[s.type]}
        </g>
      ))}
    </>
  );
}
