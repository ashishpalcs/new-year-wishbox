import { THEMES, type Look, type Topper, type Wrap } from "@/lib/options";

type Point = [number, number, number];
/** One side of the box. Takes a place on it, measured from its middle, and gives the point in space. */
type Side = (x: number, y: number) => Point;

const turn = (a: number, b: number, degrees: number) => {
  const r = (degrees * Math.PI) / 180;
  return [a * Math.cos(r) - b * Math.sin(r), a * Math.sin(r) + b * Math.cos(r)];
};
/** The camera of the 3D box on the pages (scene.css), so that both are the same box. Lengths are hundredths of its width. */
function see([x, y, z]: Point) {
  const [x1, z1] = turn(x, z, 32);
  const [y1, z2] = turn(y, z1, -21);
  const near = 330 / (330 - z2);
  return [204.7 + x1 * near * 3.6, 147 + (y1 + 33.6) * near * 3.6];
}
/** The lid floats up and tips over when the box opens. */
function lift([x, y, z]: Point): Point {
  const [x1, y1] = turn(x, y + 21, 11);
  const [y2, z1] = turn(y1, z, -8);
  return [x1, y2 - 40, z1];
}
const FRONT: Side = (x, y) => [x, y, 29];
const RIGHT: Side = (x, y) => [29, y, -x];
const BACK: Side = (x, y) => [x, y, -29];
const LEFT: Side = (x, y) => [-29, y, x];
const TOP: Side = (x, y) => [x, -30, y];
const LIP_FRONT: Side = (x, y) => [x, y - 24.5, 31];
const LIP_RIGHT: Side = (x, y) => [31, y - 24.5, -x];

const spot = (side: Side, x: number, y: number) => see(side(x, y)).map((n) => n.toFixed(1)).join(" ");
/** Lays a flat drawing onto a side: each "x y" pair in the path becomes a point in the picture. */
const onto = (side: Side, path: string, x = 0, y = 0, size = 1) => path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => spot(side, x + a * size, y + b * size));
const area = (side: Side, x0: number, y0: number, x1: number, y1: number) => onto(side, `M${x0} ${y0}L${x1} ${y0}L${x1} ${y1}L${x0} ${y1}Z`);

/** Mixes a colour with cream (above 0) or with something dark (below 0). */
function tone(hex: string, by: number, dark = [34, 6, 6]) {
  const to = by > 0 ? [255, 246, 224] : dark;
  return `#${[1, 3, 5].map((i, n) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - Math.abs(by)) + to[n] * Math.abs(by)).toString(16).padStart(2, "0")).join("")}`;
}

const ring = (n: number, make: (turn: number, i: number) => string) => Array.from({ length: n }, (_, i) => make((i * 360) / n, i)).join("");
const round = (n: number) => +n.toFixed(2);
const spin = (path: string, degrees: number) => path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => turn(+a, +b, degrees).map(round).join(" "));
const DOT = "M0 -1C.55 -1 1 -.55 1 0C1 .55 .55 1 0 1C-.55 1 -1 .55 -1 0C-1 -.55 -.55 -1 0 -1Z";
const STAR = `M${ring(10, (a, i) => `${i ? "L" : ""}${spin(`0 ${i % 2 ? -0.46 : -1.15}`, a)}`)}Z`;
const HEART = "M0 .95C-1.5 -.1 -1 -1 -.5 -.95C-.2 -.95 0 -.7 0 -.45C0 -.7 .2 -.95 .5 -.95C1 -1 1.5 -.1 0 .95Z";
const FLOWER = ring(5, (a) => spin("M0 -.18C-.75 -.6 -.5 -1.2 0 -1.15C.5 -1.2 .75 -.6 0 -.18Z", a));
const MOTIF: Record<Exclude<Wrap, "plain" | "stripes">, { path: string; size: number; gap: number }> = {
  stars: { path: STAR, size: 2.1, gap: 9 },
  hearts: { path: HEART, size: 2.2, gap: 9 },
  flowers: { path: FLOWER, size: 2.5, gap: 9.4 },
  dots: { path: DOT, size: 1.25, gap: 6.6 },
};
/** The paper's pattern on one side, w by h. It keeps clear of the ribbon in the middle. */
function pattern(wrap: Wrap, side: Side, w: number, h: number, crossed = false) {
  if (wrap === "plain") return "";
  if (wrap === "stripes") return [-25.6, -20.2, -14.8, 12.2, 17.6, 23].map((x) => area(side, x, -h / 2, x + 2.5, h / 2)).join("");
  const { path, size, gap } = MOTIF[wrap];
  let all = "";
  const rows = Math.max(1, Math.floor((h - size) / (gap * 0.86)));
  for (let r = 0; r < rows; r++) {
    const y = (r - (rows - 1) / 2) * gap * 0.86;
    if (crossed && Math.abs(y) < 5 + size) continue;
    for (let x = r % 2 ? 7.4 + size : 7.4 + size + gap / 2; x + size < w / 2; x += gap) all += onto(side, path, -x, y, size) + onto(side, path, x, y, size);
  }
  return all;
}

const BOW_LEFT = "M76 71C44 86 4 68 6 38C8 14 45 12 62 38C71 52 77 62 78 70Z";
const BOW_BACK = "M79 66C54 48 46 14 63 7C82 1 90 36 84 65Z";
/** The four toppers, standing on 80 86 of a 160 by 90 grid. */
function Crown({ topper, red }: { topper: Topper; red: boolean }) {
  const silk = red ? "url(#a-red)" : "url(#a-gold)";
  const deep = red ? "#5e0b0b" : "#7a430a";
  if (topper === "bow")
    return (
      <>
        <path d="M73 72C58 78 44 80 30 90L46 91L51 101C64 95 76 86 82 76ZM87 72C102 78 116 80 130 90L114 91L109 101C96 95 84 86 78 76Z" fill={silk} />
        <path d="M73 72C64 82 56 88 51 101C64 95 76 86 82 76ZM87 72C96 82 104 88 109 101C96 95 84 86 78 76Z" fill={deep} opacity=".28" />
        {[1, -1].map((s) => (
          <g key={s} transform={s < 0 ? "translate(160 0) scale(-1 1)" : undefined}>
            <path d={BOW_BACK} fill={silk} />
            <path d="M79 60C65 46 57 20 66 14C77 9 83 38 81 60Z" fill={deep} opacity=".62" />
            <path d="M60 18C62 10 72 8 77 18" fill="none" stroke="#fff8dc" strokeWidth="2.2" strokeLinecap="round" opacity=".75" />
          </g>
        ))}
        {[1, -1].map((s) => (
          <g key={s} transform={s < 0 ? "translate(160 0) scale(-1 1)" : undefined}>
            <path d={BOW_LEFT} fill={silk} />
            <path d="M71 66C48 71 17 58 20 40C22 27 43 27 55 42C63 52 69 60 71 66Z" fill={deep} opacity=".74" />
            <path d="M71 66C54 62 34 54 20 41C21 28 43 27 55 42C63 52 69 60 71 66Z" fill={deep} opacity=".45" />
            <path d="M11 34C15 20 34 17 48 28" fill="none" stroke="#fff8dc" strokeWidth="3" strokeLinecap="round" opacity=".85" />
            <path d="M12 52C20 66 40 74 60 73" fill="none" stroke="#fff8dc" strokeWidth="1.4" strokeLinecap="round" opacity=".45" />
            <path d="M70 52C64 43 58 36 50 31M73 73C62 77 50 78 40 76" fill="none" stroke={deep} strokeWidth="1.1" strokeLinecap="round" opacity=".5" />
          </g>
        ))}
        <path d="M68 56Q80 50 92 56Q96 68 92 80Q80 86 68 80Q64 68 68 56Z" fill={silk} />
        <path d="M74 55Q72 68 75 82M86 55Q89 68 85 82" stroke={deep} strokeWidth="1.4" fill="none" opacity=".5" />
        <path d="M71 58Q79 54 88 57" stroke="#fff8dc" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".85" />
      </>
    );
  if (topper === "diya")
    return (
      <>
        <circle cx="80" cy="36" r="52" fill="url(#a-glow)" />
        <path d="M80 2C98 26 96 50 80 54C64 50 62 26 80 2Z" fill="url(#a-ball)" />
        <path d="M80 24C88 36 87 48 80 50C73 48 72 36 80 24Z" fill="#fffbe2" />
        <path d="M32 54Q80 68 128 54Q124 92 80 92Q36 92 32 54Z" fill="url(#a-wood)" />
        <ellipse cx="80" cy="55" rx="47" ry="7.5" fill="#4a210c" />
        <ellipse cx="80" cy="56" rx="39" ry="5" fill="#e89a3a" />
        <path d="M38 69Q80 84 122 69" stroke="#f6c453" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 7.4" fill="none" />
        <path d="M44 78Q80 90 116 78" stroke="#f6c453" strokeWidth="1.6" fill="none" opacity=".8" />
        <path d="M38 62Q42 80 60 87" stroke="#ffd9a8" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".5" />
      </>
    );
  if (topper === "star")
    return (
      <>
        <circle cx="80" cy="46" r="56" fill="url(#a-glow)" opacity=".7" />
        <g transform="translate(80 47) scale(42)">
          <path d={STAR} fill="url(#a-gold)" stroke="#f6c453" strokeWidth=".07" strokeLinejoin="round" />
          {Array.from({ length: 5 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 72})`}>
              <path d="M0 0L0 -1.15L.27 -.37Z" fill="#7a430a" opacity={[0.34, 0.5, 0.56, 0.4, 0.2][i]} />
              <path d="M0 0L0 -1.15L-.27 -.37Z" fill="#fffbe6" opacity={[0.6, 0.3, 0.1, 0.24, 0.62][i]} />
            </g>
          ))}
        </g>
      </>
    );
  return (
    <>
      <path d="M36 74Q18 60 6 66Q14 88 44 84ZM124 74Q142 60 154 66Q146 88 116 84Z" fill="url(#a-green)" />
      {[[40, 17, 14, "#b8420c"], [33, 15, 13, "#dd6410"], [25, 13, 12, "#f08a1c"], [17, 11, 10, "#f9ad33"], [9, 8, 8, "#ffd163"]].map(([out, rx, n, fill], k) => (
        <g key={out}>
          {Array.from({ length: +n }, (_, i) => (
            <ellipse key={i} cx="80" cy={50 - +out * 0.86} rx={+rx * 0.62} ry={+rx * 0.6} fill={i % 2 ? String(fill) : tone(String(fill), 0.12)} transform={`rotate(${(i * 360) / +n + k * 13} 80 50)`} />
          ))}
        </g>
      ))}
      <circle cx="80" cy="50" r="5" fill="#ffe08a" />
      <path d="M50 30Q60 14 78 12" stroke="#fff3cf" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity=".45" />
    </>
  );
}

/** Light fanning out of the open box, and the sparks in it. */
const RAYS = Array.from({ length: 9 }, (_, i) => {
  const a = -160 + i * 17.5;
  const [[x1, y1], [x2, y2]] = [turn(236, 0, a - 3 - (i % 3)), turn(236, 0, a + 3 + (i % 2) * 2)];
  return `M202 232L${(202 + x1).toFixed()} ${(232 + y1).toFixed()}L${(202 + x2).toFixed()} ${(232 + y2).toFixed()}Z`;
}).join("");
const SPARKS = Array.from({ length: 26 }, (_, i) => {
  const [x, y] = turn(150 + ((i * 61) % 52), 0, i % 2 ? -182 + ((i * 17) % 78) : 2 - ((i * 19) % 78));
  return { x: round(202 + x), y: round(214 + y), r: 0.9 + ((i * 7) % 5) * 0.5 };
});

type Stops = [offset: number, color: string, opacity?: number][];
/** A gradient from one place on a side to another. Its bands run along the edges of that side, as the camera sees them. */
function Blend({ id, side, from, to, stops }: { id: string; side: Side; from: [number, number]; to: [number, number]; stops: Stops }) {
  const [[x1, y1], [x2, y2]] = [see(side(...from)), see(side(...to))];
  const [[a, b], [c, d]] = from[0] === to[0] ? [see(side(-9, from[1])), see(side(9, from[1]))] : [see(side(from[0], -9)), see(side(from[0], 9))];
  const slip = from[0] === to[0] || from[1] === to[1] ? ((x2 - x1) * (c - a) + (y2 - y1) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2) : 0;
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={round(x1)} y1={round(y1)} x2={round(x2 - slip * (c - a))} y2={round(y2 - slip * (d - b))}>
      {stops.map(([offset, color, opacity]) => (
        <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
      ))}
    </linearGradient>
  );
}

/** The two front sides of the box as a polished floor mirrors them, on a 400 by 560 grid under the same box. */
export function BoxMirror({ look }: { look: Look }) {
  const { box, dark, ribbon } = THEMES[look.theme];
  const id = `mirror-${look.theme}`;
  const [front, right]: Side[] = [(x, y) => FRONT(x, 42 - y), (x, y) => RIGHT(x, 42 - y)];
  const paint = (name: string, side: Side, color: string, alpha: number) => <Blend id={`${id}-${name}`} side={side} from={[0, 21]} to={[0, -14]} stops={[[0, color, alpha], [0.4, color, alpha * 0.4], [1, color, 0]]} />;
  return (
    <g>
      <defs>
        {paint("front", front, tone(box, -0.2), 0.62)}
        {paint("right", right, tone(dark, -0.2), 0.6)}
        {paint("ribbon", front, ribbon, 0.6)}
        {paint("shade", right, tone(ribbon, -0.4, [112, 48, 6]), 0.6)}
      </defs>
      <path d={area(front, -29, -14, 29, 21)} fill={`url(#${id}-front)`} />
      <path d={area(right, -29, -14, 29, 21)} fill={`url(#${id}-right)`} />
      <path d={area(front, -7, -14, 7, 21)} fill={`url(#${id}-ribbon)`} />
      <path d={area(right, -7, -14, 7, 21)} fill={`url(#${id}-shade)`} />
    </g>
  );
}

/**
 * The wish box as one plain svg group on a 400 by 420 grid. Closed, it fills
 * x 41 to 360 and y 75 to 414; the space above is where the opened lid floats.
 */
export function BoxArt({ look, open = false }: { look: Look; open?: boolean }) {
  const { box, dark, ribbon } = THEMES[look.theme];
  const id = `box-${look.theme}${open ? "-open" : ""}`;
  const red = look.theme === "ivory";
  const lid = (side: Side): Side => (open ? (x, y) => lift(side(x, y)) : side);
  const [top, lipFront, lipRight] = [lid(TOP), lid(LIP_FRONT), lid(LIP_RIGHT)];
  const paper = { fill: ribbon, opacity: red ? 0.62 : 0.72 };
  const [cx, cy] = see(lid(TOP)(0, 0));

  const blend = (name: string, side: Side, from: [number, number], to: [number, number], stops: Stops) => <Blend id={`${id}-${name}`} side={side} from={from} to={to} stops={stops} />;
  /** Satin across the ribbon's width. `by` darkens it for the side in shade. */
  const satin = (by: number): Stops =>
    ([[0, -0.5], [0.1, -0.12], [0.3, 0.12], [0.44, (red ? 0.5 : 0.85) * (1 - by * 1.3)], [0.58, 0.16], [0.86, -0.14], [1, -0.55]] as const).map(([at, n]) => [at, tone(tone(ribbon, n, [122, 62, 14]), -by, red ? [70, 6, 6] : [112, 48, 6])]);
  const fill = (name: string) => `url(#${id}-${name})`;

  return (
    <g>
      <defs>
        {blend("front", FRONT, [-8, -21], [8, 21], [[0, tone(box, 0.1)], [0.45, box], [1, dark]])}
        {blend("right", RIGHT, [-20, -21], [10, 21], [[0, tone(box, -0.28)], [0.5, tone(dark, -0.12)], [1, tone(dark, -0.42)]])}
        {blend("top", top, [-31, 20], [31, -20], [[0, tone(box, 0.3)], [0.42, tone(box, 0.06)], [1, tone(box, -0.12)]])}
        {blend("lipf", lipFront, [0, -5.5], [0, 5.5], [[0, tone(box, 0.26)], [0.16, box], [0.8, tone(box, -0.1)], [1, open ? "#ffc765" : tone(dark, -0.1)]])}
        {blend("lipr", lipRight, [0, -5.5], [0, 5.5], [[0, tone(box, -0.12)], [0.2, tone(box, -0.34)], [0.8, tone(dark, -0.32)], [1, open ? "#c9742a" : tone(dark, -0.4)]])}
        {blend("sheen", FRONT, [-29, -14], [10, 12], [[0, "#ffe0ac", 0.27], [0.34, "#ffe0ac", 0.04], [0.5, "#ffe0ac", 0.14], [0.66, "#ffe0ac", 0]])}
        {blend("shf", FRONT, [0, -19], [0, -10], [[0, "#2a0a04", 0.66], [1, "#2a0a04", 0]])}
        {blend("shr", RIGHT, [0, -19], [0, -8], [[0, "#2a0a04", 0.6], [1, "#2a0a04", 0]])}
        {blend("foot", FRONT, [0, 4], [0, 21], [[0, "#4a1404", 0], [1, "#4a1404", 0.34]])}
        {blend("rf", FRONT, [-7, 0], [7, 0], satin(0))}
        {blend("rr", RIGHT, [-7, 0], [7, 0], satin(0.52))}
        {blend("rt", top, [-7, 0], [7, 0], satin(0))}
        {blend("rc", top, [0, -7], [0, 7], satin(0.1))}
        {blend("rlf", lipFront, [-7, 0], [7, 0], satin(0))}
        {blend("rlr", lipRight, [-7, 0], [7, 0], satin(0.46))}
        <radialGradient id={`${id}-under`}>
          <stop offset="0" stopColor="#2a0804" stopOpacity=".7" />
          <stop offset=".55" stopColor="#2a0804" stopOpacity=".34" />
          <stop offset="1" stopColor="#2a0804" stopOpacity="0" />
        </radialGradient>
        {open && (
          <>
            {blend("wall", BACK, [0, -21], [0, 0], [[0, tone(box, 0.35)], [1, "#ffd884"]])}
            <radialGradient id={`${id}-light`} gradientUnits="userSpaceOnUse" cx="202" cy="224" r="126">
              <stop offset="0" stopColor="#fffdf0" />
              <stop offset=".34" stopColor="#ffe694" />
              <stop offset=".7" stopColor="#fbb040" />
              <stop offset="1" stopColor="#d4661a" />
            </radialGradient>
            <radialGradient id={`${id}-beam`} gradientUnits="userSpaceOnUse" cx="202" cy="232" r="1" gradientTransform="matrix(196 0 0 236 -39390 -54520)">
              <stop offset="0" stopColor="#fff4c4" stopOpacity=".95" />
              <stop offset=".4" stopColor="#ffcf66" stopOpacity=".5" />
              <stop offset=".72" stopColor="#ffa640" stopOpacity=".14" />
              <stop offset="1" stopColor="#ff8a2a" stopOpacity="0" />
            </radialGradient>
          </>
        )}
      </defs>

      {open && (
        <>
          <ellipse cx="202" cy="190" rx="196" ry="170" fill="url(#a-glow)" opacity=".8" />
          <path d={area(BACK, -29, -21, 29, 0)} fill={fill("wall")} />
          <path d={area(LEFT, -29, -21, 29, 0)} fill={fill("wall")} />
          <path d={onto((x, y) => [x, -16, y], "M-29 -29L29 -29L29 29L-29 29Z")} fill={fill("light")} />
        </>
      )}

      {/* The sides, with their pattern, ribbon and light */}
      <path d={area(FRONT, -29, -21, 29, 21)} fill={fill("front")} />
      <path d={area(RIGHT, -29, -21, 29, 21)} fill={fill("right")} />
      <path d={pattern(look.wrap, FRONT, 58, 42)} {...paper} />
      <path d={pattern(look.wrap, RIGHT, 58, 42)} {...paper} opacity={paper.opacity * 0.55} />
      <path d={area(FRONT, -8.4, -21, 8.4, 21)} fill="#220606" opacity=".2" />
      <path d={area(RIGHT, -8.4, -21, 8.4, 21)} fill="#220606" opacity=".26" />
      <path d={area(FRONT, -7, -21, 7, 21)} fill={fill("rf")} />
      <path d={area(RIGHT, -7, -21, 7, 21)} fill={fill("rr")} />
      <path d={area(FRONT, -5.6, -21, -5.1, 21) + area(FRONT, 5.1, -21, 5.6, 21)} fill={tone(ribbon, -0.35)} opacity=".55" />
      <path d={area(FRONT, -29, -21, 29, 21)} fill={fill("sheen")} />
      <path d={area(FRONT, -29, -21, 29, 21)} fill={fill("foot")} />
      {!open && <path d={area(FRONT, -29, -20, 29, -10)} fill={fill("shf")} />}
      {!open && <path d={area(RIGHT, -29, -20, 29, -8)} fill={fill("shr")} />}
      <path d={`M${spot(FRONT, 29, -21)}L${spot(FRONT, 29, 21)}`} stroke={tone(box, 0.5)} strokeWidth="1.6" opacity=".7" />
      <path d={`M${spot(FRONT, -29, 21)}L${spot(FRONT, 29, 21)}L${spot(RIGHT, 29, 21)}`} stroke="#1a0404" strokeWidth="1.4" fill="none" opacity=".45" strokeLinejoin="round" />

      {open && (
        <>
          <path d={`M${spot(FRONT, -29, -21)}L${spot(FRONT, 29, -21)}L${spot(RIGHT, 29, -21)}`} stroke="#fff3c4" strokeWidth="2.6" fill="none" strokeLinejoin="round" />
          <path d={RAYS} fill={fill("beam")} opacity=".5" />
          <ellipse cx="202" cy="150" rx="178" ry="104" fill="url(#a-glow)" opacity=".75" />
        </>
      )}

      {/* The lid */}
      <path d={area(lipFront, -31, -5.5, 31, 5.5)} fill={fill("lipf")} />
      <path d={area(lipRight, -31, -5.5, 31, 5.5)} fill={fill("lipr")} />
      <path d={area(top, -31, -31, 31, 31)} fill={fill("top")} />
      <path d={pattern(look.wrap, top, 62, 62, true)} {...paper} />
      <path d={area(top, -8.4, -31, 8.4, 31) + area(top, -31, -8.4, 31, 8.4)} fill="#220606" opacity=".14" />
      <path d={area(top, -31, -7, 31, 7)} fill={fill("rc")} />
      <path d={area(top, -7, -31, 7, 31)} fill={fill("rt")} />
      <path d={area(lipFront, -8.4, -5.5, 8.4, 5.5)} fill="#220606" opacity=".18" />
      <path d={area(lipFront, -7, -5.5, 7, 5.5)} fill={fill("rlf")} />
      <path d={area(lipRight, -7, -5.5, 7, 5.5)} fill={fill("rlr")} />
      <path d={`M${spot(top, -31, 31)}L${spot(top, 31, 31)}L${spot(top, 31, -31)}`} stroke={tone(box, 0.72)} strokeWidth="1.8" fill="none" strokeLinejoin="round" opacity=".85" />
      {open && <path d={`M${spot(lipFront, -31, 5.5)}L${spot(lipFront, 31, 5.5)}L${spot(lipRight, 31, 5.5)}`} stroke="#ffe7a0" strokeWidth="2.6" fill="none" strokeLinejoin="round" opacity=".9" />}

      <ellipse cx={round(cx)} cy={round(cy + 3)} rx="62" ry="21" fill={fill("under")} />
      <g transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${open ? 9 : 0}) translate(-80 -86)`}>
        <Crown topper={look.topper} red={red} />
      </g>

      {open &&
        SPARKS.map((s, i) => (
          <g key={i}>
            <circle cx={s.x} cy={s.y} r={s.r * 3.4} fill="url(#a-glow)" />
            <circle cx={s.x} cy={s.y} r={s.r} fill="#fffbe2" />
          </g>
        ))}
    </g>
  );
}
