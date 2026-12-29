import type { CardDesign } from "@/lib/options";
import { around, beads, circles, dots, line, petals, polar, round as n } from "./defs";

const HEART = "M0 9C-4 5-12 0-12-7C-12-14-3-15 0-8C3-15 12-14 12-7C12 0 4 5 0 9Z";
const LEAF = "M0 0C-7-9-6-20 0-28 6-20 7-9 0 0";
const put = (x: number, y: number, size = 1, turn = 0) => `translate(${x} ${y})${turn ? `rotate(${turn})` : ""}${size === 1 ? "" : `scale(${size})`}`;

/* ---------- gold ---------- */

/** A firework: needles that thicken outwards and sink a little, with a spark beyond each tip. `count` is 16, 24 or 32. */
function Burst({ x, y, r, count, fill = "url(#a-gold)" }: { x: number; y: number; r: number; count: number; fill?: string }) {
  const at = (turn: number, d: number) => polar(x, y + (d * d * 0.13) / r, d, turn);
  const sparks = (d: number, offset: number) => (
    <circle cx={x} cy={n(y + d * d * r * 0.13)} r={n(d * r)} strokeDasharray={beads(n(d * r), count / 2)} strokeDashoffset={offset || undefined} />
  );
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="url(#a-ember)" />
      <path
        d={around(count, (t, i) => {
          const out = r * (i % 2 ? 0.66 : 0.9), side = 0.13 / out + 0.0008, mid = at(t, out * 0.6);
          return line("q", [[x, y], mid, at(t - side, out), at(t, out * 1.05), at(t + side, out), mid, [x, y]]);
        })}
        fill={fill}
      />
      <g fill="none" stroke="#ffdc8c" strokeWidth={n(r * 0.045)} strokeLinecap="round">
        {sparks(1.02, 0)}
        {sparks(0.76, n((2 * Math.PI * 0.76 * r) / count))}
      </g>
    </>
  );
}
/** A firework far away. */
const Far = ({ x, y, r, color }: { x: number; y: number; r: number; color: string }) => (
  <>
    <circle cx={x} cy={y} r={r * 1.4} fill="url(#a-ember)" />
    <path d={around(12, (t, i) => line("l", [polar(x, y, r * 0.3, t), polar(x, y, r * (i % 2 ? 0.7 : 1), t)]))} stroke={color} strokeWidth="1" strokeLinecap="round" />
  </>
);
/** A firework made of rings of sparks. */
function Peony({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="url(#a-ember)" />
      <g fill="none" strokeLinecap="round">
        {([[0.24, 8, 1.6, "#fff3c4"], [0.44, 13, 1.9, "#ffd169"], [0.63, 18, 2.2, "#ffae42"], [0.82, 22, 2.6, "#f47a3a"], [1, 26, 2.9, "#e2492f"]] as const).map(([d, count, size, color]) => (
          <circle key={d} cx={x} cy={n(y + d * d * r * 0.08)} r={n(r * d)} stroke={color} strokeWidth={size} strokeDasharray={beads(n(r * d), count)} />
        ))}
      </g>
    </>
  );
}
/** An anar: a fountain of sparks from the foot of the card. */
function Fountain({ x, y, h, wide }: { x: number; y: number; h: number; wide: number }) {
  const arcs = Array.from({ length: 13 }, (_, i) => {
    const k = i / 6 - 1, tall = h * (1 + ((i * 5) % 7) * 0.035);
    return [[x + k * 2, y], [x + k * wide * 0.42, y - tall * (1.32 - 0.5 * k * k)], [x + k * wide, y - tall * (0.86 - 0.6 * k * k)]];
  });
  const sparks = (from: number, step: number, per: number) =>
    dots(arcs.flatMap(([p, q, e], i) =>
      Array.from({ length: per }, (_, j) => {
        const t = from + j * step + ((i * 7 + j * 3) % 5) * 0.04;
        return [0, 1].map((c) => (1 - t) ** 2 * p[c] + 2 * t * (1 - t) * q[c] + t * t * e[c]);
      }),
    ));
  return (
    <g fill="none" strokeLinecap="round">
      <ellipse cx={x} cy={n(y - h * 0.4)} rx={wide * 1.1} ry={n(h * 0.85)} fill="url(#a-ember)" />
      <path d={arcs.map((arc) => line("q", arc)).join("")} stroke="url(#a-gold)" strokeWidth=".6" />
      <path d={sparks(0.42, 0, 1)} stroke="#ffc85a" strokeWidth="1.3" />
      <path d={sparks(0.6, 0.22, 2)} stroke="#fff0c0" strokeWidth="1.9" />
    </g>
  );
}

/* ---------- marigold ---------- */

const POM = [["#f6a40f", "#ffcb35", "#fff0a6"], ["#c23a10", "#ec6519", "#ffae45"]];
/** Marigolds: x, y and a colour. A dotted line around a circle makes the ruffled edge. */
function Marigolds({ at }: { at: number[][] }) {
  const ruffle = (list: number[][], r: number, count: number, size: number, color: string) => <path d={circles(list, r)} fill={color} stroke={color} strokeWidth={size} strokeDasharray={beads(r, count)} />;
  return (
    <g strokeLinecap="round">
      <path d={dots(at.map(([x, y]) => [x, y + 1.8]))} stroke="#6b1c06" strokeWidth="18" opacity=".3" />
      {POM.map(([edge, middle, heart], kind) => {
        const list = at.filter((f) => f[2] === kind);
        return (
          <g key={kind}>
            {ruffle(list, 6.8, 12, 4.2, edge)}
            {ruffle(list, 4, 9, 2.9, middle)}
            <path d={dots(list)} stroke={edge} strokeWidth="5.4" />
            <path d={dots(list)} stroke={heart} strokeWidth="3.8" />
          </g>
        );
      })}
    </g>
  );
}
const STRINGS = [[9, 8], [39.5, 4], [70, 3], [100, 2], [130, 3], [160.5, 4], [191, 8]];
const HEAP = [[-2, 214, 1], [202, 216, 0], [12, 226, 0], [188, 227, 1], [30, 234, 1], [170, 235, 0], [49, 240, 0], [151, 241, 1], [68, 245, 1], [132, 246, 0], [87, 248, 0], [113, 248, 1], [0, 242, 1], [200, 243, 0], [18, 247, 0], [183, 248, 1]];

/* ---------- garden ---------- */

const PETAL = "M0 1C-12-4-11-19-3-20L0-18 3-20C11-19 12-4 0 1";
const five = (from: number) => [0, 1, 2, 3, 4].map((i) => <path key={i} d={PETAL} transform={`rotate(${from + i * 72})`} />);
/** A flower with one ring of petals, or two when it has a `back`. */
function Bloom({ x, y, size, turn = 0, back, front }: { x: number; y: number; size: number; turn?: number; back?: string; front: string }) {
  return (
    <g transform={put(x, y, size, turn)}>
      {back && <g fill={`url(#a-${back})`}>{five(36)}</g>}
      <g fill={`url(#a-${front})`} transform={back && "scale(.8)"}>{five(0)}</g>
      {back && <path d={around(10, (t) => line("l", [[0, 0], polar(0, 0, 7.5, t)]))} stroke="#8a3a10" strokeWidth=".6" opacity=".6" />}
      <circle r="7.5" fill="none" stroke="#ffd564" strokeWidth="2.2" strokeDasharray={beads(7.5, 10)} strokeLinecap="round" />
      <circle r="3.8" fill="url(#a-ball)" />
    </g>
  );
}
const leaves = (at: number[][]) => at.map(([x, y, turn, size]) => <path key={`${x} ${y} ${turn}`} d={LEAF} transform={put(x, y, size, turn)} />);

/* ---------- emerald ---------- */

/** Overlapping scales along the foot of the paper, or its top. Only what the row in front leaves free is drawn. */
function Scales({ top }: { top?: boolean }) {
  const R = 25, sign = top ? -1 : 1, near = Math.atan2(R, R / 2), away = Math.hypot(R, R / 2);
  const rows = [2, 1, 0].map((row) => ({ y: top ? row * 12.5 - 12.5 : 262.5 - row * 12.5, xs: row % 2 ? [0, 50, 100, 150, 200] : [25, 75, 125, 175] }));
  // The scales in front stand R across and R / 2 nearer the edge.
  const arc = (x: number, y: number, r: number) => {
    const a = Math.PI - near - Math.acos((r * r + away * away - R * R) / (2 * r * away)), dx = r * Math.sin(a);
    return { d: `M${n(x - dx)} ${n(y - sign * r * Math.cos(a))}a${r} ${r} 0 ${a > Math.PI / 2 ? 1 : 0} ${top ? 0 : 1} ${n(2 * dx)} 0`, dx, drop: sign * (R / 2 + r * Math.cos(a)) };
  };
  const cap = (x: number, y: number, r: number) => {
    const { d, dx, drop } = arc(x, y, r), edge = `a25 25 0 0 ${top ? 1 : 0} -${n(dx)} `;
    return `${d}${edge}${n(drop)}${edge}${n(-drop)}`;
  };
  return (
    <>
      <path d={dots(rows[0].xs.map((x) => [x, rows[0].y - sign * 29]))} stroke="#f0b942" strokeWidth="2.6" strokeLinecap="round" />
      {rows.map(({ y, xs }, i) => (
        <g key={y}>
          <path d={xs.map((x) => cap(x, y, 25)).join("")} fill={top ? "url(#a-shadeup)" : "url(#a-shade)"} stroke="url(#a-foil)" />
          {i < 2 && <path d={xs.map((x) => cap(x, y, 9)).join("")} fill="url(#a-foil)" />}
          <g fill="none">
            <path d={xs.map((x) => arc(x, y, 21.6).d).join("")} stroke="url(#a-foil)" strokeWidth=".7" />
            <path d={xs.map((x) => arc(x, y, 16.4).d).join("")} stroke="#f0b942" strokeWidth="1.8" strokeDasharray=".1 3.6" strokeLinecap="round" />
          </g>
        </g>
      ))}
    </>
  );
}

/* ---------- lanterns ---------- */

/** A paper lantern in the night sky. Small ones are far away and need no detail. */
const SkyLantern = ({ x, y, size, turn }: { x: number; y: number; size: number; turn: number }) => (
  <g transform={put(x, y, size, turn)}>
    <circle cy="2" r="34" fill="url(#a-glow)" opacity=".7" />
    <path d="M-8 15C-9 7-14 1-14-7-14-15-9-18 0-18S14-15 14-7C14 1 9 7 8 15Z" fill="url(#a-lamp)" />
    {size > 0.5 && <path d="M-5-17.5C-9-9-6 4-4 16M5-17.5C9-9 6 4 4 16" stroke="#b5361a" strokeWidth=".7" opacity=".5" fill="none" />}
    <ellipse cy="15" rx="8" ry="2.2" fill="#8f2413" />
    {size > 0.5 && <path d="M0 8Q3.5 13 0 16-3.5 13 0 8" fill="#fffbe0" />}
  </g>
);

/* ---------- rangoli ---------- */

/** A quarter of a rangoli whose middle is the corner of the paper. */
function Quarter({ transform }: { transform: string }) {
  const ring = (r0: number, r1: number, of: number, wide: number, soft = false, half = false) => {
    const step = 1 / of;
    return petals(0, 0, r0, r1, of / 4 + (half ? 0 : 1), wide, soft, 0.25 + (half ? step / 2 : 0), 0.25 + (half ? step / 2 : 0) + 0.25 + (half ? 0 : step));
  };
  const spots = (r: number, of: number, half = false) => around(of / 4 + (half ? 0 : 1), (t) => dots([polar(0, 0, r, t)]), 0.25 + (half ? 0.5 / of : 0), 0.5 + (half ? 0.5 / of : 1 / of));
  return (
    <g transform={transform} strokeLinecap="round" fill="none">
      <path d={ring(50, 73, 16, 0.034)} fill="#f7bd45" stroke="#fff1d6" />
      <path d={ring(53, 66, 16, 0.018)} fill="#e8641f" />
      <path d={spots(72, 16, true)} stroke="#fff1d6" strokeWidth="3.4" />
      <path d={spots(66, 16, true)} stroke="#f0812a" strokeWidth="2.4" />
      <circle r="50" stroke="#fff1d6" strokeWidth="1.6" />
      <circle r="46" stroke="#f7bd45" strokeWidth="2.6" strokeDasharray=".1 4.5" />
      <path d={ring(20, 43, 16, 0.036, true, true)} fill="#ee7424" stroke="#fff1d6" />
      <path d={ring(24, 37, 16, 0.02, true, true)} fill="#ffd061" />
      <circle r="20" fill="#b5202c" stroke="#fff1d6" strokeWidth="1.4" />
      <path d={ring(6, 18, 12, 0.036, true)} fill="#fff1d6" />
      <circle r="6.5" fill="#f7bd45" />
    </g>
  );
}

/* ---------- kites ---------- */

/** A patang: two papers, a round eye, two sticks and a small fin. */
const Kite = ({ x, y, size, turn, top, foot, eye }: { x: number; y: number; size: number; turn: number; top: string; foot: string; eye: string }) => (
  <g transform={put(x, y, size, turn)}>
    <path d="M0 22-7 32H7Z" fill={top} />
    <path d="M0-24 20 0 0 24-20 0Z" fill={top} />
    <path d="M0 24-20 0-13.5 0 0 16 13.5 0H20Z" fill={foot} />
    <path d="M0-24 8-14.5Q0-9-8-14.5Z" fill={foot} />
    <circle r="6.5" fill={eye} />
    <circle r="3.2" fill={top} />
    <path d="M0-24V24L-20 0Z" fill="#fff" opacity=".22" />
    <path d="M0-24V24M-20 0Q0-19 20 0" stroke="#5c2410" strokeWidth=".9" fill="none" />
  </g>
);
/** Small paper bows along a kite's tail. */
const bows = (at: number[][]) =>
  at.map(([x, y, turn]) => {
    const p = (dx: number, dy: number) => [x + dx * Math.cos(turn) - dy * Math.sin(turn), y + dx * Math.sin(turn) + dy * Math.cos(turn)];
    return line("l", [p(-4.5, -2.6), p(4.5, 2.6), p(4.5, -2.6), p(-4.5, 2.6)]) + "z";
  }).join("");
const Cloud = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <path d="M-26 9a7.5 7.5 0 0 1 1-15 11 11 0 0 1 19-7 13 13 0 0 1 22 5 8.5 8.5 0 0 1 9 17z" fill="url(#a-cloud)" transform={put(x, y, size)} />
);

/* ---------- party ---------- */

/** A curled paper ribbon along a curve: light turns in front, dark ones behind. */
function Curl({ along: [x0, y0, x1, y1, x2, y2], turns, wide, light, dark }: { along: number[]; turns: number; wide: number; light: string; dark: string }) {
  const half = (i: number) => {
    const at = (t: number, side: number, ahead: number) => {
      const dx = 2 * (1 - t) * (x1 - x0) + 2 * t * (x2 - x1), dy = 2 * (1 - t) * (y1 - y0) + 2 * t * (y2 - y1), d = Math.hypot(dx, dy);
      const x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2, y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2;
      return `${n(x + (dx * ahead - dy * side) / d)} ${n(y + (dy * ahead + dx * side) / d)}`;
    };
    const s = i % 2 ? wide : -wide, t0 = i / turns / 2, t1 = (i + 1) / turns / 2, w = wide * 0.85;
    return `M${at(t0, s, 0)}C${at(t0, s, w * 0.7)} ${at(t1, -s, -w * 0.7)} ${at(t1, -s, 0)}L${at(t1, -s, w)}C${at(t1, -s, w * 0.3)} ${at(t0, s, w * 1.7)} ${at(t0, s, w)}Z`;
  };
  const all = Array.from({ length: turns * 2 }, (_, i) => half(i));
  return (
    <>
      <path d={all.filter((_, i) => i % 2).join("")} fill={dark} />
      <path d={all.filter((_, i) => i % 2 === 0).join("")} fill={light} />
    </>
  );
}
function Balloon({ x, y, size, turn, fill }: { x: number; y: number; size: number; turn: number; fill: string }) {
  return (
    <g transform={put(x, y, size, turn)}>
      <path d="M-3 24.5 0 20 3 24.5Z" fill={fill} />
      <path d="M0-20C11-20 17-11 16-2C15 9 6 18 0 21C-6 18-15 9-16-2C-17-11-11-20 0-20Z" fill={fill} />
      <path d="M-11-4Q-11-13-4-15.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".7" />
      <path d="M12 2Q9 11 3 15" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity=".35" />
    </g>
  );
}
/** Paper pieces, each with its own size and tilt. */
const pieces = (at: number[][]) =>
  at.map(([x, y], i) => {
    const a = ((i * 67 + x * 3) % 180) * (Math.PI / 180), w = 4.2 + (i % 3), h = 2 + (i % 2) * 1.2, c = Math.cos(a), k = Math.sin(a);
    return line("l", [[x, y], [x + w * c, y + w * k], [x + w * c - h * k, y + w * k + h * c], [x - h * k, y + h * c]]) + "z";
  }).join("");
const CONFETTI: [string, number[][]][] = [
  ["#d8402f", [[84, 6], [34, 44], [98, 34], [6, 112], [188, 96], [52, 190], [28, 194], [112, 238], [178, 218], [142, 246], [196, 172], [72, 246]]],
  ["#f3b93f", [[72, 30], [104, 8], [40, 14], [196, 8], [16, 144], [188, 126], [66, 212], [126, 226], [160, 244], [190, 236], [38, 176], [92, 218]]],
  ["#c2275f", [[88, 48], [8, 60], [168, 8], [194, 112], [8, 166], [48, 206], [104, 224], [168, 230], [192, 190], [84, 240], [130, 244]]],
  ["#4c9a4c", [[78, 62], [30, 84], [104, 50], [188, 156], [20, 160], [58, 232], [116, 248], [152, 222], [184, 248], [12, 196], [78, 200]]],
];

/* ---------- lights ---------- */

const BULBS = ["#ffb430", "#f0502e", "#ffe2a0", "#ff8b2c", "#e54a76"];
/** Bulbs on wires. Each wire is a curve with a number of bulbs and their size. */
function Wires({ wires }: { wires: number[][] }) {
  const bulbs = wires.flatMap(([x0, y0, x1, y1, x2, y2, count, size], w) =>
    Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5) / count;
      return { x: (1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2, y: (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2, size, tilt: Math.sin(i * 2.4 + w) * 0.22, kind: (i * 2 + w) % 5 };
    }),
  );
  type Bulb = (typeof bulbs)[number];
  // Turns points of a hanging bulb into points on the paper.
  const p = (b: Bulb, list: number[]) => {
    const c = Math.cos(b.tilt) * b.size, k = Math.sin(b.tilt) * b.size, out: string[] = [];
    for (let i = 0; i < list.length; i += 2) out.push(`${n(b.x + list[i] * c - list[i + 1] * k)} ${n(b.y + list[i] * k + list[i + 1] * c)}`);
    return out;
  };
  const drop = (b: Bulb, wide: number, top: number, foot: number) => {
    const [q0, q1, q2, q3, q4, q5] = p(b, [0, top, -wide * 1.3, top + (foot - top) * 0.15, -wide, top + (foot - top) * 0.7, 0, foot, wide, top + (foot - top) * 0.7, wide * 1.3, top + (foot - top) * 0.15]);
    return `M${q0}C${q1} ${q2} ${q3}C${q4} ${q5} ${q0}Z`;
  };
  return (
    <>
      <path d={wires.map(([x0, y0, x1, y1, x2, y2]) => `M${x0} ${y0}Q${x1} ${y1} ${x2} ${y2}`).join("")} stroke="#7a4a22" strokeWidth="1.1" fill="none" />
      <g fill="url(#a-ember)" opacity=".8">
        {bulbs.map((b, i) => <circle key={i} cx={n(b.x)} cy={n(b.y + 10 * b.size)} r={n(18 * b.size)} />)}
      </g>
      {BULBS.map((color, k) => <path key={k} d={bulbs.filter((b) => b.kind === k).map((b) => drop(b, 5.4, 2.4, 17)).join("")} fill={color} />)}
      <path d={bulbs.map((b) => drop(b, 2.7, 5, 14)).join("")} fill="#fff6d2" opacity=".85" />
      <path d={bulbs.map((b) => { const [m, l] = p(b, [0, -0.6, 0, 3]); return `M${m}L${l}`; }).join("")} stroke="#8a5a1e" strokeWidth="3.4" />
    </>
  );
}

/* ---------- palace ---------- */

const ARCH = "V106A12 12 0 0 1 34 88A12 12 0 0 1 46 74A12 12 0 0 1 64 64.5A12.5 12.5 0 0 1 84 58Q95 57 100 49Q105 57 116 58A12.5 12.5 0 0 1 136 64.5A12 12 0 0 1 154 74A12 12 0 0 1 166 88A12 12 0 0 1 172 106V211";
const NICHES = Array.from({ length: 10 }, (_, i) => 10 + i * 20);

export const COVER: Record<CardDesign, React.ReactNode> = {
  gold: (
    <>
      <Burst x={84} y={8} r={26} count={16} fill="#d9502c" />
      <Burst x={150} y={35} r={41} count={24} />
      <Peony x={40} y={42} r={32} />
      <Far x={189} y={114} r={7} color="#f0b942" />
      <Far x={11} y={126} r={6} color="#e8713a" />
      <Fountain x={32} y={252} h={54} wide={36} />
      <Fountain x={172} y={252} h={42} wide={30} />
      <path d={dots([[14, 92], [92, 52], [104, 66], [190, 146], [88, 236], [124, 224], [12, 172], [80, 72], [8, 8]])} stroke="#ffc766" strokeWidth="1.3" strokeLinecap="round" />
      <path d={dots([[186, 88], [110, 44], [10, 152], [104, 242], [190, 176], [76, 222], [134, 240]])} stroke="#ffe9b4" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  marigold: (
    <>
      <g fill="url(#a-green)">
        {[-5, 24, 55, 85, 115, 145, 176, 205].map((x, i) => (
          <path key={x} d={LEAF} transform={`translate(${x} -4) rotate(${i % 2 ? 176 : 184}) scale(1.1 ${i % 2 ? 1.3 : 1.45})`} />
        ))}
        {leaves([[44, 236, -18, 0.8], [156, 236, 20, 0.8], [8, 214, 8, 0.9], [192, 216, -10, 0.9], [78, 246, 12, 0.7], [122, 247, -14, 0.7]])}
      </g>
      <path d={STRINGS.map(([x, count]) => `M${x} 0V${count * 15 + 4}`).join("")} stroke="#8a4a12" strokeWidth=".8" />
      <Marigolds at={[...STRINGS.flatMap(([x, count], s) => Array.from({ length: count }, (_, i) => [x, 5 + i * 15, (i + s) % 2])), ...HEAP]} />
      <path d={STRINGS.map(([x, count]) => `M${x} ${count * 15 + 1}q4.5 4 5 9h-10q.5-5 5-9m-2 10h4a2 2 0 0 1-4 0`).join("")} fill="#ffd76a" />
      <path d={STRINGS.map(([x, count]) => `M${x - 5.6} ${count * 15 + 10}h11.2`).join("")} stroke="#a8570c" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  garden: (
    <>
      <path d="M40 30Q80 2 130 11M30 40Q4 76 11 124M160 220Q118 248 70 239M170 210Q198 176 190 126M76 14Q92 24 108 24M16 70Q26 84 25 98M124 236Q108 226 92 226M184 180Q174 166 175 152" stroke="#4a7f38" strokeWidth="1.1" fill="none" strokeLinecap="round" />
      <g fill="url(#a-green)">
        {leaves([[88, 14, 100, 0.7], [106, 10, 45, 0.6], [13, 86, 158, 0.7], [11, 104, 215, 0.6], [46, 46, 140, 1.1], [26, 12, 322, 0.9], [112, 240, 280, 0.7], [94, 241, 225, 0.6], [188, 164, -22, 0.7], [190, 146, 35, 0.6], [154, 204, -40, 1.1], [174, 238, 142, 0.9]])}
      </g>
      <path d={dots([[108, 24], [130, 11], [25, 98], [11, 124], [92, 226], [70, 239], [175, 152], [190, 126]])} stroke="#f0865a" strokeWidth="4.4" strokeLinecap="round" />
      <Bloom x={69} y={16} size={0.66} turn={14} front="blush" />
      <Bloom x={17} y={70} size={0.6} turn={30} front="bloom" />
      <Bloom x={34} y={32} size={1.28} back="red" front="petal" />
      <Bloom x={131} y={234} size={0.66} turn={10} front="petal" />
      <Bloom x={183} y={180} size={0.6} turn={24} front="blush" />
      <Bloom x={166} y={218} size={1.28} turn={20} back="ball" front="bloom" />
    </>
  ),
  rose: (
    <>
      <path d="M22 0V30M52 0V13M80 0V36M112 0V12M146 0V42M178 0V22" stroke="#b9782a" strokeWidth=".7" />
      <path d={dots([[22, 14], [22, 18], [80, 16], [80, 20], [80, 24], [146, 18], [146, 22], [146, 26], [178, 8], [178, 12], [52, 4], [112, 3]])} stroke="#e2a231" strokeWidth="2.6" strokeLinecap="round" />
      <g fill="url(#a-foil)">
        {[[64, 50, 0.32, 10], [100, 34, 0.26, -14], [128, 30, 0.34, 12], [8, 66, 0.3, -10], [192, 62, 0.34, 10], [36, 204, 0.4, 16], [164, 198, 0.4, -14], [100, 226, 0.36, 0], [10, 178, 0.3, -12], [190, 172, 0.28, 14], [66, 218, 0.26, -10], [132, 216, 0.28, 12]].map(([x, y, s, r]) => <path key={`${x} ${y}`} d={HEART} transform={put(x, y, s, r)} />)}
      </g>
      {(
        [[22, 40, 1.05, -6, "red"], [52, 20, 0.7, 6, "rani"], [80, 43, 0.75, 5, "petal"], [112, 19, 0.65, -8, "red"], [146, 50, 0.9, -4, "rani"], [178, 33, 1.1, 8, "petal"], [56, 240, 1.35, 12, "rani"], [148, 240, 1.4, -10, "red"], [102, 247, 1.25, -4, "petal"], [80, 252, 1, 8, "red"], [126, 253, 1, -6, "rani"], [16, 232, 1.8, -14, "red"], [186, 230, 1.85, 14, "rani"], [34, 252, 1.2, 8, "petal"], [168, 254, 1.2, -8, "petal"]] as const
      ).map(([x, y, s, r, fill]) => (
        <g key={`${x} ${y}`} transform={put(x, y, s, r)}>
          <path d={HEART} fill={`url(#a-${fill})`} />
          <path d="M-9-6.5Q-9-11-5-11.3" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" fill="none" opacity=".75" />
        </g>
      ))}
    </>
  ),
  emerald: (
    <>
      <Scales top />
      <Scales />
    </>
  ),
  champagne: (
    <>
      <g fill="none" stroke="url(#a-foil)">
        <path d="M22 9H178Q178 22 191 22V228Q178 228 178 241H22Q22 228 9 228V22Q22 22 22 9Z" strokeWidth="1.6" />
        <path d="M27 13H173Q174 25 187 27V223Q174 225 173 237H27Q26 225 13 223V27Q26 25 27 13Z" strokeWidth=".6" />
      </g>
      <path d={dots([[21, 236], [178, 238], [58, 236], [101, 240], [141, 237]])} stroke="#fff4d8" strokeWidth="1.5" strokeLinecap="round" />
      <path d={dots([[23, 229], [176, 231], [60, 229], [99, 234], [139, 230], [58, 221]])} stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" />
      <g fill="url(#a-bubble)">
        {[[20, 221, 1.6], [24, 212, 1.9], [19, 201, 2.3], [23, 189, 2.6], [20, 175, 3], [24, 160, 3.3], [19, 143, 3.7], [22, 124, 4.2], [18, 103, 4.8], [179, 223, 1.7], [175, 213, 2], [180, 201, 2.4], [177, 187, 2.8], [181, 172, 3.1], [177, 155, 3.5], [181, 136, 4], [178, 115, 4.5], [182, 92, 5], [61, 212, 2], [58, 202, 2.4], [102, 226, 1.8], [100, 216, 2.2], [142, 221, 1.8], [140, 211, 2.2], [142, 200, 2.6]].map(([x, y, r]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} />)}
      </g>
      {[[26, 30, 17], [56, 18, 11], [44, 47, 7], [82, 13, 8], [66, 38, 5], [174, 30, 19], [142, 20, 12], [156, 53, 8], [118, 14, 7], [186, 63, 7], [100, 25, 5], [15, 60, 6]].map(([x, y, r]) => (
        <g key={x} transform={put(x, y, r / 10)}>
          <circle r="10" fill="url(#a-bubble)" />
          <path d="M-7-2C-6-6-3-8 0-7.6-3-6-5-4-5.4-1.4ZM4 5.5A1 1 0 1 0 5.5 4" fill="#fff" />
        </g>
      ))}
    </>
  ),
  lanterns: (
    <>
      <path d={dots([[20, 10], [58, 6], [92, 18], [128, 8], [150, 20], [188, 10], [80, 52], [112, 58], [8, 78], [192, 76], [8, 116], [190, 134], [62, 70], [140, 62], [30, 80]])} stroke="#ffe7b0" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M0 222Q30 198 64 214T122 207Q150 192 178 206 190 211 200 207V250H0Z" fill="#7d2a18" opacity=".45" />
      <path d={dots([[14, 222], [24, 218], [92, 221], [100, 217], [108, 222], [134, 214], [142, 218], [152, 212], [162, 217], [186, 214]])} stroke="#ffbe5c" strokeWidth="1.2" strokeLinecap="round" />
      {[[97, 36, 0.42, 4], [70, 21, 0.3, -6], [128, 42, 0.34, 5], [186, 100, 0.42, 5], [14, 146, 0.48, -6], [118, 20, 0.24, 6], [184, 60, 0.26, -4], [66, 198, 0.42, 3], [40, 40, 1.15, -8], [160, 34, 0.86, 7], [181, 164, 0.78, 6]].map(([x, y, s, r]) => (
        <SkyLantern key={x} x={x} y={y} size={s} turn={r} />
      ))}
      <path d="M0 250V230H10V224H14V221H22V224H26V230H38V238H48V230H46V227H90V230H88V236H98V228H103C102 222 107 219 110 213 113 219 118 222 117 228H122V236H138V241H152V230H149L166 220 183 230H180V235H200V250Z" fill="#26060b" />
      <path d="M57.5 227.5 56.7 222.5 55 228H64L62.3 218.5Q59.5 214.5 56.7 218.5ZM69 228 70 221Q72 218 74 221L75 228ZM59.5 211a2.2 2.2 0 1 0 .1 0M72 214.8a1.8 1.8 0 1 0 .1 0" fill="#26060b" />
      <path d="M57.2 218.5 62.5 207M61.8 218.5 65.5 207.5M70.6 221 67.2 208.5M73.4 221 70 208.5" stroke="#26060b" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M143 241Q145 228 142 217M191 236Q190 226 193 217" stroke="#26060b" strokeWidth="1.6" fill="none" />
      <path d={[[142, 217], [193, 217]].map(([x, y]) => `M${x} ${y}q-6-6-12 0 7-3 12 0-5-1-9 6 4-5 9-6 1-7 8-6-6 1-8 6 6-4 11 2-5-4-11-2 5 1 6 8-2-6-6-8`).join("")} fill="#26060b" />
      <path d={[[4, 235], [16, 229], [16, 238], [31, 236], [42, 243], [53, 235], [78, 235], [82, 242], [92, 241], [108, 230], [108, 240], [127, 241], [144, 245], [160, 233], [168, 240], [186, 239], [193, 244]].map(([x, y]) => `M${x} ${y}h3.5v4h-3.5z`).join("")} fill="#ffc45c" />
    </>
  ),
  rangoli: (
    <>
      <Quarter transform="" />
      <Quarter transform="translate(200 250) rotate(180)" />
      <Quarter transform="translate(200 0) rotate(90) scale(.72)" />
      <Quarter transform="translate(0 250) rotate(270) scale(.72)" />
    </>
  ),
  kites: (
    <>
      <Cloud x={92} y={56} size={0.7} />
      <Cloud x={8} y={104} size={0.8} />
      <Cloud x={196} y={150} size={0.9} />
      <path d="M46 38C24 84 4 104 12 152S6 214 34 252M156 32C180 72 194 92 187 140S198 214 172 252M107 22C120 50 176 64 193 110" stroke="#a5541f" strokeWidth=".7" fill="none" />
      <path d="M58 72Q64 80 57 87T60 101M143 61Q136 67 142 74T137 87M103 41Q98 46 102 51T98 60" stroke="#c2275f" strokeWidth=".8" fill="none" />
      <path d={bows([[61, 79, 1.7], [57, 90, 1.3], [139, 67, 1.9], [141, 79, 1.5]])} fill="#ee8424" />
      <Kite x={46} y={38} size={1.4} turn={-19} top="url(#a-red)" foot="#ffc93f" eye="#fff4e0" />
      <Kite x={156} y={32} size={1.15} turn={21} top="url(#a-rani)" foot="#ffe2ad" eye="#ffb52e" />
      <Kite x={107} y={22} size={0.62} turn={10} top="url(#a-green)" foot="#ffc93f" eye="#fff4e0" />
      <Kite x={187} y={112} size={0.56} turn={24} top="#ee7a1f" foot="#c23a20" eye="#fff4e0" />
      <Kite x={13} y={150} size={0.5} turn={-24} top="url(#a-rani)" foot="#ffc93f" eye="#fff4e0" />
      <Cloud x={30} y={234} size={1.5} />
      <Cloud x={100} y={246} size={1.4} />
      <Cloud x={172} y={236} size={1.6} />
    </>
  ),
  palace: (
    <>
      <circle cx="100" cy="24" r="62" fill="url(#a-ember)" />
      <circle cx="100" cy="22" r="33" fill="url(#a-moon)" />
      <g fill="url(#a-wine)">
        <path d="M83 33C73 29 73 19 84 13C91 9 97 8 100 2C103 8 109 9 116 13C127 19 127 29 117 33Z" />
        <path d="M18 33V22H42V33H39V24H31.5V33H28.5V24H21V33ZM158 33V22H182V33H179V24H171.5V33H168.5V24H161V33Z" />
        <path d="M20 21C13 18 15 11 22 8.5C26 7 29 6 30 2C31 6 34 7 38 8.5C45 11 47 18 40 21ZM160 21C153 18 155 11 162 8.5C166 7 169 6 170 2C171 6 174 7 178 8.5C185 11 187 18 180 21Z" />
        <path d={[48, 56, 64, 72, 120, 128, 136, 144].map((x) => `M${x} 34V29Q${x} 26 ${x + 4} 24Q${x + 8} 26 ${x + 8} 29V34Z`).join("")} />
        <path d={`M0 33H200V250H0ZM28 211${ARCH}Z`} fillRule="evenodd" />
      </g>
      <path d="M100 32V3M92 32C86 25 90 15 100 5M108 32C114 25 110 15 100 5M30 21V4M170 21V4" stroke="#f0b942" strokeWidth=".7" opacity=".8" fill="none" />
      <path d={dots([[100, 1], [30, 2], [170, 2]])} stroke="#ffe08a" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 40H200" stroke="#ffd98a" strokeWidth="3" strokeDasharray=".1 5" strokeLinecap="round" />
      <path d="M0 34.5H200M0 45.5H200" stroke="#e9ad3c" strokeWidth="1.2" />
      <path d={`M28 211${ARCH}`} stroke="url(#a-foil)" strokeWidth="2.6" fill="none" />
      <path d={petals(38, 59, 2, 8, 8, 0.05) + petals(162, 59, 2, 8, 8, 0.05)} fill="#f0b942" />
      <path d={[13, 187].map((x) => `M${x - 8} 203V142Q${x - 8} 134 ${x} 130 ${x + 8} 134 ${x + 8} 142V203Z`).join("")} fill="#2f080e" opacity=".55" stroke="#f0b942" />
      <path d={[13, 187].map((x) => [0, 1, 2, 3, 4].map((i) => `M${x - 8} ${143 + i * 12}l8-6 8 6-8 6ZM${x} ${143 + i * 12 - 6}v12`).join("")).join("")} stroke="#f0b942" strokeWidth=".6" fill="none" opacity=".7" />
      <path d="M0 211H200V217H0Z" fill="url(#a-foil)" />
      <path d={NICHES.map((x) => `M${x - 7} 250V233Q${x - 7} 226 ${x} 222Q${x + 7} 226 ${x + 7} 233V250Z`).join("")} fill="#1f0508" />
      {NICHES.map((x) => <circle key={x} cx={x} cy="238" r="9" fill="url(#a-glow)" />)}
      <path d={NICHES.map((x) => `M${x} 233Q${x + 3} 239 ${x} 241 ${x - 3} 239 ${x} 233Z`).join("")} fill="#fff1b0" />
      {[13, 187].map((x) => (
        <g key={x} transform={put(x, 92)}>
          <circle cy="4" r="26" fill="url(#a-glow)" opacity=".8" />
          <path d="M0-46V-10" stroke="#f0b942" strokeWidth=".8" />
          <path d="M-7-4H7L5 12H-5Z" fill="url(#a-lamp)" />
          <path d="M-8-4Q0-14 8-4ZM-6 12H6L0 19Z" fill="url(#a-foil)" />
          <path d="M-2.5-4V12M2.5-4V12" stroke="#a5650f" strokeWidth=".8" />
        </g>
      ))}
    </>
  ),
  party: (
    <>
      <Curl along={[22, -6, 2, 36, 20, 96]} turns={7} wide={5} light="#f6c453" dark="#a8671a" />
      <Curl along={[54, -8, 70, 22, 50, 56]} turns={4} wide={4.2} light="#e2497a" dark="#8c1d45" />
      <path d="M150 60Q160 78 183 92M177 78Q176 88 184 100M126 46Q146 78 186 108" stroke="#a8671a" strokeWidth=".7" fill="none" />
      <Balloon x={124} y={24} size={0.84} turn={-8} fill="url(#a-gold)" />
      <Balloon x={151} y={36} size={1.18} turn={-4} fill="url(#a-red)" />
      <Balloon x={180} y={58} size={0.96} turn={8} fill="url(#a-rani)" />
      <Curl along={[30, 218, 30, 196, 14, 176]} turns={3} wide={3.6} light="#ee5a38" dark="#9c2417" />
      <Curl along={[36, 224, 72, 204, 92, 232]} turns={5} wide={3.8} light="#f6c453" dark="#a8671a" />
      <g transform="translate(9 247) rotate(36)">
        <path d="M0 4-10-28H10Z" fill="url(#a-red)" />
        <path d="M-5.3-13-7.5-20 9-24 6.9-17ZM-2.5-4-4-9 5-12 3.4-6.5Z" fill="url(#a-gold)" />
        <ellipse cy="-28" rx="10" ry="3.4" fill="#7c120f" stroke="#ffd76a" strokeWidth="1.5" />
      </g>
      {CONFETTI.map(([color, at]) => <path key={color} d={pieces(at)} fill={color} />)}
      <path d={dots([[84, 20], [96, 58], [36, 66], [190, 26], [10, 128], [192, 140], [64, 196], [120, 212], [186, 200], [146, 232], [100, 244], [44, 184]])} stroke="#ee8424" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  lights: (
    <>
      <path d={circles([[34, 20], [118, 14], [180, 44], [16, 206], [158, 236]], 13)} fill="#ff9326" stroke="#ffc46a" strokeWidth=".8" opacity=".18" />
      <path d={circles([[70, 44], [144, 40], [6, 64], [194, 198], [60, 240], [106, 232]], 8)} fill="#ffab3d" stroke="#ffd98a" strokeWidth=".8" opacity=".2" />
      <Wires wires={[[-8, 8, 28, 74, 67, 3, 4, 1], [67, 3, 100, 62, 133, 3, 4, 0.94], [133, 3, 172, 74, 208, 8, 4, 1], [-8, 190, 100, 274, 208, 186, 9, 0.96]]} />
    </>
  ),
};
