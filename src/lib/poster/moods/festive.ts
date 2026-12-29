import { diya, spread } from "../lights";
import { blend, clamp, dice, fade, glow, lit, mix, place, settle, softly, stamps, type Ctx, type Dice } from "../paint";
import { touches, type Area, type MoodSet, type Part, type Stage } from "../stage";

const TAU = Math.PI * 2;
const BLOOM = {
  orange: ["#8f2c05", "#cf540b", "#f07d14", "#ff9f2c", "#ffc866"],
  yellow: ["#a85c06", "#e09410", "#fbb81c", "#ffd23f", "#ffec9c"],
  rust: ["#6d1207", "#ad2a0e", "#db4a18", "#f3702b", "#ffa35c"],
};
type Bloom = keyof typeof BLOOM;

/** A marigold seen from the front, about 100 wide: ruffled petals in rings, lit from the top left. */
function marigold(g: Ctx, kind: Bloom) {
  const [deep, shade, body, light, tip] = BLOOM[kind];
  const roll = dice(7);
  g.fillStyle = deep;
  g.beginPath();
  g.arc(0, 0, 41, 0, TAU);
  g.fill();
  for (const [r, count] of [[43, 17], [35, 15], [27, 12], [19, 9], [11, 6], [3, 3]]) {
    const turn = roll(0, 1);
    for (let i = 0; i < count; i++) {
      const a = ((i + turn) / count) * TAU + roll(-0.08, 0.08);
      const wide = Math.max(7, ((TAU * r) / count) * 0.68);
      const facing = 0.5 + 0.5 * Math.cos(a - 0.75 * Math.PI - Math.PI / 2);
      place(g, Math.sin(a) * (r - 5), -Math.cos(a) * (r - 5), a + roll(-0.16, 0.16), roll(0.92, 1.1), () => {
        g.fillStyle = blend(g, 0, 11, 0, -10, [[0, deep], [0.36, shade], [0.7, body], [1, facing > 0.55 ? tip : light]]);
        g.beginPath();
        // A petal with a small notch in its edge
        g.moveTo(0, 11);
        g.bezierCurveTo(-wide * 0.7, 8, -wide, -6, -wide * 0.45, -9);
        g.quadraticCurveTo(-wide * 0.2, -10.5, 0, -7.6);
        g.quadraticCurveTo(wide * 0.2, -10.5, wide * 0.45, -9);
        g.bezierCurveTo(wide, -6, wide * 0.7, 8, 0, 11);
        g.fill();
      });
    }
  }
  g.fillStyle = blend(g, -34, -34, 40, 40, [[0, "#fff6d63d"], [0.45, "#fff6d600"], [0.6, "#5a120000"], [1, "#5a12004d"]]);
  g.beginPath();
  g.arc(0, 0, 50, 0, TAU);
  g.fill();
}
/** A mango leaf hanging from 0,0, about 100 long. */
function leaf(g: Ctx) {
  for (const [side, dark, bright] of [[-1, "#1f5a26", "#5fa044"], [1, "#14401c", "#3b7d34"]] as const) {
    g.fillStyle = blend(g, 0, 0, side * 6, 100, [[0, dark], [0.45, bright], [1, dark]]);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(side * 19, 20, side * 18, 62, 0, 100);
    g.fill();
  }
  g.strokeStyle = "#b9cf7a";
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(0, 2);
  g.lineTo(0, 92);
  g.stroke();
}

type Bouquet = { flower: (g: Ctx, kind: Bloom, x: number, y: number, size: number, turn?: number) => void; leaf: (g: Ctx, kind: "leaf", x: number, y: number, size: number, turn?: number) => void };
const bouquet = (): Bouquet => ({ flower: stamps<Bloom>(104, 104, marigold), leaf: stamps<"leaf">(44, 204, leaf) });
const COLORS: Bloom[] = ["orange", "orange", "yellow", "orange", "rust", "orange", "yellow", "yellow"];

/** Flowers threaded along a curve. */
function garland(g: Ctx, { flower }: Bouquet, along: (t: number) => [x: number, y: number], size: number, roll: Dice, shade = true) {
  const points: [number, number][] = [];
  let last = along(0);
  for (let t = 0; t <= 1; t += 0.002) {
    const p = along(t);
    if (points.length && Math.hypot(p[0] - last[0], p[1] - last[1]) < size * 0.6) continue;
    points.push((last = p));
  }
  if (shade) {
    g.save();
    g.strokeStyle = "#7a240638";
    g.lineWidth = size * 0.8;
    g.lineCap = g.lineJoin = "round";
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x + size * 0.12, y + size * 0.24);
    g.stroke();
    g.restore();
  }
  points.forEach(([x, y], i) => flower(g, COLORS[i % COLORS.length], x + roll(-1.5, 1.5), y, (size / 100) * roll(0.94, 1.1), roll(0, TAU)));
}

/** The door garland: mango leaves on a cord, flowers in swags, and long strands at both sides. */
function toran(g: Ctx, w: number, size: number, sides: number, roll: Dice) {
  const all = bouquet();
  const swags = Math.round(w / (size * 5.4)) | 1;
  const step = w / swags;
  for (let i = 0; i * size * 0.74 < w + size; i++) all.leaf(g, "leaf", i * size * 0.74, 8, (size / 100) * (i % 2 ? 2.05 : 1.7), roll(-0.08, 0.08));
  for (let i = 0; i <= swags; i++) {
    // Strands at the joints, longer towards the sides
    const x = i * step;
    const out = Math.abs(x - w / 2) / (w / 2);
    const long = i === 0 || i === swags ? sides : size * (1.6 + out * 1.5);
    const at = i === 0 ? size * 0.3 : i === swags ? w - size * 0.3 : x;
    garland(g, all, (t) => [at, 12 + t * long], size * 0.74, roll);
    g.fillStyle = "#c98622";
    all.leaf(g, "leaf", at, 12 + long + size * 0.2, (size / 100) * 0.6, -0.5);
    all.leaf(g, "leaf", at, 12 + long + size * 0.2, (size / 100) * 0.6, 0.5);
    all.leaf(g, "leaf", at, 12 + long + size * 0.2, (size / 100) * 0.7);
    all.flower(g, "rust", at, 12 + long + size * 0.12, (size / 100) * 0.95);
  }
  for (let i = 0; i < swags; i++) garland(g, all, (t) => [(i + t) * step, 6 + size * 1.5 * 4 * t * (1 - t)], size, roll);
  for (let i = 0; i <= swags; i++) all.flower(g, "yellow", clamp(i * step, size * 0.3, w - size * 0.3), 8, (size / 100) * 1.25, i);
}
/** A bank of flowers at the foot of the page. */
function bank(g: Ctx, w: number, top: number, h: number, roll: Dice) {
  const all = bouquet();
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    const near = r / (rows - 1);
    const size = mix(54, 104, near);
    const y = mix(top, h + 6, near ** 1.15);
    for (let x = -size * 0.5 + (r % 2) * size * 0.4; x < w + size; x += size * 0.8) {
      const rise = ((x - w / 2) / (w / 2)) ** 2 * 74 * (1 - near);
      if (r < 3 && roll() < 0.34) all.leaf(g, "leaf", x, y - rise, (size / 100) * 0.9, roll(2.2, 4.1));
      all.flower(g, COLORS[Math.floor(roll(0, 8))], x + roll(-6, 6), y - rise + roll(-7, 7), (size / 100) * roll(0.95, 1.14), roll(0, TAU));
    }
  }
}

const POWDER = { pink: "#d3245f", orange: "#f4811c", yellow: "#ffcb35", green: "#2f8a43", red: "#d2301f", cream: "#fff6dc", wine: "#7a1232" };
/** A rangoli of coloured powder with a radius of 1. */
function rangoli(g: Ctx) {
  const disc = (r: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
  };
  const dots = (r: number, count: number, size: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < count; i++) {
      const [x, y] = [Math.cos((i / count) * TAU) * r, Math.sin((i / count) * TAU) * r];
      g.moveTo(x + size, y);
      g.arc(x, y, size, 0, TAU);
    }
    g.fill();
  };
  const ring = (count: number, r0: number, r1: number, wide: number, colors: string[], half = 0) => {
    for (let i = 0; i < count; i++)
      place(g, 0, 0, ((i + half) / count) * TAU, 1, () => {
        const shape = (k: number) => {
          const [a, b] = [mix(r0, r1, (1 - k) * 0.32), mix(r1, r0, (1 - k) * 0.42)];
          g.beginPath();
          g.moveTo(0, -a);
          g.bezierCurveTo(-wide * k * 1.5, -mix(a, b, 0.3), -wide * k, -mix(a, b, 0.72), 0, -b);
          g.bezierCurveTo(wide * k, -mix(a, b, 0.72), wide * k * 1.5, -mix(a, b, 0.3), 0, -a);
        };
        shape(1);
        g.fillStyle = colors[i % 2 && colors.length > 2 ? 2 : 0];
        g.fill();
        g.strokeStyle = POWDER.cream;
        g.lineWidth = 0.009;
        g.stroke();
        shape(0.56);
        g.fillStyle = colors[1];
        g.fill();
      });
  };
  ring(24, 0.74, 0.99, 0.085, [POWDER.pink, POWDER.yellow]);
  dots(0.965, 24 * 2, 0.0085, POWDER.cream);
  disc(0.79, POWDER.cream);
  disc(0.775, POWDER.orange);
  dots(0.735, 60, 0.0125, POWDER.cream);
  disc(0.695, POWDER.cream);
  disc(0.682, POWDER.wine);
  ring(16, 0.4, 0.675, 0.088, [POWDER.yellow, POWDER.red, POWDER.orange]);
  dots(0.63, 16, 0.013, POWDER.cream);
  disc(0.47, POWDER.cream);
  disc(0.457, POWDER.green);
  dots(0.425, 36, 0.0105, POWDER.yellow);
  disc(0.39, POWDER.cream);
  disc(0.378, POWDER.red);
  ring(12, 0.1, 0.36, 0.062, [POWDER.yellow, POWDER.pink]);
  disc(0.13, POWDER.cream);
  disc(0.115, POWDER.pink);
  // Loose powder along the lines
  const roll = dice(3);
  const loose = Object.values(POWDER);
  for (let i = 0; i < 900; i++) {
    const [a, r] = [roll(0, TAU), Math.sqrt(roll(0.02, 1.08))];
    g.fillStyle = fade(loose[i % 7], roll(0.3, 0.85));
    g.fillRect(Math.cos(a) * r, Math.sin(a) * r, roll(0.002, 0.007), roll(0.002, 0.007));
  }
}

const KITES = [["#d3245f", "#ffcb35", "#fff6dc"], ["#2f8a43", "#ffcb35", "#d2301f"], ["#f4811c", "#fff6dc", "#d3245f"], ["#d2301f", "#fff6dc", "#ffcb35"], ["#ffcb35", "#d3245f", "#2f8a43"]];
/** A paper kite around 0,0, about 100 high, with a string that runs off to one side. */
function kite(g: Ctx, [a, b, c]: string[]) {
  const half = (points: number[][], color: string | CanvasGradient) => {
    g.fillStyle = color;
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.closePath();
    g.fill();
  };
  half([[0, -50], [48, -2], [0, 50], [-48, -2]], a);
  half([[0, -50], [24, -26], [0, -2], [-24, -26]], b);
  half([[0, -2], [24, 24], [0, 50], [-24, 24]], b);
  half([[0, 50], [12, 70], [-12, 70]], c);
  g.fillStyle = c;
  g.beginPath();
  g.arc(0, -2, 11, 0, TAU);
  g.fill();
  half([[0, -50], [48, -2], [0, 50]], "#4a08101f");
  half([[0, -50], [48, -2], [0, 50], [-48, -2]], blend(g, -40, -40, 30, 40, [[0, "#ffffff66"], [0.5, "#ffffff00"], [1, "#4a081033"]]));
  // Its two bamboo sticks
  g.strokeStyle = "#6b2c10";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, -50);
  g.lineTo(0, 52);
  g.moveTo(-48, -2);
  g.quadraticCurveTo(0, -40, 48, -2);
  g.stroke();
}
type Kite = { x: number; y: number; size: number; turn: number; end: [x: number, y: number] };
function fly(g: Ctx, { x, y, size, turn, end }: Kite, colors: string[]) {
  g.strokeStyle = "#7a2a1099";
  g.lineWidth = Math.max(1.2, size / 70);
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(mix(x, end[0], 0.36), mix(y, end[1], 0.7), ...end);
  g.stroke();
  place(g, x, y, turn, size / 100, () => kite(g, colors));
}

const PAPER = { pink: ["#8f1240", "#e0326c", "#ff8fa6"], orange: ["#a83c06", "#f5821c", "#ffc46a"], yellow: ["#b87406", "#ffc62e", "#fff0a6"], green: ["#1b5526", "#3f9a48", "#b4d98a"], red: ["#7d1209", "#d8341f", "#ff9a7a"], cream: ["#c98f4a", "#fbe6bd", "#fffdf2"] };
type Paper = keyof typeof PAPER;
/** A round paper lantern with ribs and a tassel, 100 wide, hanging from 0,-62. */
function globe(g: Ctx, kind: Paper) {
  const [deep, body, bright] = PAPER[kind];
  const ball = g.createRadialGradient(-12, -14, 4, 0, 0, 52);
  for (const [at, c] of [[0, "#fffdf0"], [0.2, bright], [0.62, body], [1, deep]] as const) ball.addColorStop(at, c);
  g.fillStyle = ball;
  g.beginPath();
  g.ellipse(0, 0, 50, 46, 0, 0, TAU);
  g.fill();
  for (let i = -5; i <= 5; i++) {
    const y = i * 8;
    const half = 50 * Math.sqrt(1 - (y / 46) ** 2);
    g.strokeStyle = i % 2 ? fade(deep, 0.4) : fade("#fffdf0", 0.34);
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(-half, y);
    g.quadraticCurveTo(0, y + 7, half, y);
    g.stroke();
  }
  g.fillStyle = blend(g, -16, 0, 16, 0, [[0, "#8a5110"], [0.4, "#ffe59a"], [1, "#a8690f"]]);
  for (const y of [-49, 44]) {
    g.beginPath();
    g.ellipse(0, y + 2.5, 15, 5, 0, 0, TAU);
    g.fill();
  }
  g.strokeStyle = "#e0901a";
  g.lineWidth = 1.8;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(i * 1.4, 50);
    g.quadraticCurveTo(i * 3, 62, i * 3, 82);
    g.stroke();
  }
}

/** Painted sunbeams, as on an old matchbox. */
function beams(g: Ctx, { w, h }: Stage, x: number, y: number) {
  softly(g, 0, 0, w, h, (s) => {
    const sky = s.createRadialGradient(x, y, 0, x, y, Math.hypot(w, h) * 0.62);
    for (const [at, c] of [[0, "#fff3b8"], [0.26, "#ffdf73"], [0.55, "#ffc13a"], [0.82, "#fa9a26"], [1, "#ee7520"]] as const) sky.addColorStop(at, c);
    s.fillStyle = sky;
    s.fillRect(0, 0, w, h);
  });
  const reach = Math.hypot(w, h);
  const light = g.createRadialGradient(x, y, 60, x, y, reach * 0.7);
  for (const [at, a] of [[0, 0], [0.2, 0.5], [0.6, 0.3], [1, 0.16]]) light.addColorStop(at, fade("#fff6c8", a));
  g.fillStyle = light;
  const count = 28;
  g.beginPath();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + 0.05;
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach);
    g.lineTo(x + Math.cos(a + TAU / count / 2) * reach, y + Math.sin(a + TAU / count / 2) * reach);
    g.closePath();
  }
  g.fill();
}

/** Where the ground meets the sky, in a wide curve. */
const rim = (stage: Stage, x: number) => stage.floor! - stage.hero.w * 0.36 + ((x - stage.w / 2) / (stage.w / 2)) ** 2 * 26;
function ground(g: Ctx, stage: Stage, roll: Dice) {
  const { w, h, hero, floor } = stage;
  const x = w / 2;
  g.save();
  g.beginPath();
  g.moveTo(0, h);
  for (let i = 0; i <= 24; i++) g.lineTo((i / 24) * w, rim(stage, (i / 24) * w));
  g.lineTo(w, h);
  g.closePath();
  g.fillStyle = blend(g, 0, rim(stage, x), 0, h, [[0, "#c92a58"], [0.24, "#a81d48"], [0.6, "#7d1238"], [1, "#4f0a26"]]);
  g.fill();
  g.clip();
  lit(g, () => glow(g, x, floor! - 40, hero.w * 0.9, "#ff7a3a", 0.5, 0.42));
  g.restore();
  garland(g, bouquet(), (t) => [t * (w + 40) - 20, rim(stage, t * w)], stage.shape === "link" ? 30 : 46, roll, false);
}

/** Petals in the air. */
type Petal = { x: number; y: number; size: number; turn: number; color: string; phase: number };
function petal(g: Ctx, p: Petal) {
  place(g, p.x, p.y, p.turn, p.size, () => {
    g.fillStyle = blend(g, -1, 0, 1, 0, [[0, p.color], [1, "#ffe08a"]]);
    g.beginPath();
    g.moveTo(-1, 0);
    g.bezierCurveTo(-0.5, -0.7, 0.6, -0.6, 1, 0);
    g.bezierCurveTo(0.5, 0.42, -0.4, 0.5, -1, 0);
    g.fill();
  });
}

export const festive: MoodSet = {
  stand: 40,
  shadow: "#3a0614",
  safe: { chat: { top: 178, bottom: 1300 }, link: { top: 92, bottom: 606 } },
  lettering: ({ kind }) => ({
    face: "sign",
    title: "#fff7e2",
    edge: "#5a0f22",
    call: kind === "card" ? "#fff7e2" : "#ffdf6e",
    text: "#fff4e0",
    soft: kind === "card" ? "#fff7e2" : "#ffd9c4",
    shadow: null,
  }),
  behind(stage) {
    const { w, h, hero, floor, calm, keep, lanterns, shape } = stage;
    const x = w / 2;
    const y = hero.y + hero.h * 0.5;
    const roll = dice(19);
    const size = shape === "link" ? 40 : shape === "chat" ? 56 : 68;
    const hang = shape === "status" ? 128 : shape === "chat" ? 104 : 70;
    const faint = lanterns === 0;
    const air: Area = { x: 50, y: hang, w: w - 100, h: (floor === null ? h * 0.62 : rim(stage, 0)) - hang - 90 };
    const lights = spread(faint ? 2 : Math.min(40, lanterns), air, [hero, ...calm], roll, shape === "link" ? [20, 62] : [30, 124]);
    const lamp = stamps<Paper>(104, 170, globe);
    const papers: Paper[] = ["pink", "yellow", "green", "orange", "cream", "red"];

    const spots: [x: number, y: number, size: number, turn: number, far: number][] =
      shape === "link"
        ? [[130, 300, 120, 0.3, 0], [1075, 250, 130, -0.35, 1], [240, 180, 60, 0.1, 0], [980, 420, 64, 0.2, 1]]
        : floor === null
          ? [[96, hero.y + 60, 150, 0.32, 0], [w - 100, hero.y + 170, 170, -0.3, 1], [w - 190, hero.y - 30, 84, 0.24, 1], [70, hero.y + hero.h * 0.62, 100, -0.2, 0]]
          : [[118, hero.y + 60, 170, 0.34, 0], [w - 122, hero.y + 40, 190, -0.3, 1], [w - 78, hero.y + hero.h * 0.5, 100, 0.2, 1], [84, hero.y + hero.h * 0.52, 92, -0.24, 0]];
    const kites = spots.map(([kx, ky, s, turn, side]): Kite => ({ x: kx, y: ky, size: s, turn, end: [side ? w + 40 : -40, ky + 420] }));

    return [
      { draw: keep((g) => beams(g, stage, x, y)) },
      ...(floor === null
        ? [{ draw: keep((g: Ctx) => place(g, x, y, 0.13, shape === "link" ? 330 : Math.min(690, hero.h * 0.56), () => rangoli(g))) }]
        : [
            {
              draw: keep((g: Ctx) => {
                ground(g, stage, roll);
                g.save();
                g.translate(x, floor - 58 * (hero.w / 401));
                g.scale(hero.w * 0.66, hero.w * 0.66 * 0.36);
                rangoli(g);
                g.restore();
              }),
            },
          ]),
      ...kites.map((k, i): Part => ({
        draw(g, _, rest) {
          const sway = Math.sin(rest * 0.9 + i * 1.7) - Math.sin(i * 1.7);
          fly(g, { ...k, x: k.x + sway * 12, y: k.y + (Math.cos(rest * 0.7 + i) - Math.cos(i)) * 10, turn: k.turn + sway * 0.07 }, KITES[i % KITES.length]);
        },
      })),
      ...lights.map((l, i): Part => ({
        at: [0.4 + (i / lights.length) * 2.4, 2.4 + (i / lights.length) * 3],
        draw(g, p, rest) {
          if (p <= 0) return;
          const drop = mix(-l.size, l.y, settle(p));
          place(g, l.x, 0, (Math.sin(rest * 1.2 + l.phase) - Math.sin(l.phase)) * 0.025, 1, () => {
            g.globalAlpha = faint ? 0.6 : 1;
            g.strokeStyle = "#7a2a10a6";
            g.lineWidth = 1.4;
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(0, drop - l.size * 0.46);
            g.stroke();
            lamp(g, papers[(i * 5 + 1) % 6], 0, drop, l.size / 100);
          });
        },
      })),
      { draw: keep((g) => toran(g, w, size, shape === "link" ? 250 : floor === null ? h * 0.42 : hero.y + hero.h * 0.36, dice(4))) },
    ];
  },
  before(stage) {
    const { w, h, hero, floor, calm, keep, shape } = stage;
    const roll = dice(52);
    const quiet = [...calm, hero];
    const petals = Array.from({ length: shape === "link" ? 26 : 54 }, (): Petal => ({ x: roll(0, w), y: roll(0, h), size: roll(7, 17), turn: roll(0, TAU), color: ["#f07d14", "#d3245f", "#ff9f2c", "#db4a18"][Math.floor(roll(0, 4))], phase: roll(0, TAU) }))
      .filter((p) => !quiet.some((a) => touches({ x: p.x - 16, y: p.y - 16, w: 32, h: 32 }, a)));
    return [
      {
        draw: keep((g) => {
          if (shape === "status") bank(g, w, h - 220, h, dice(14));
          if (floor === null || shape === "link") return;
          const k = hero.w / 401;
          for (const [dx, dy, s] of [[-236, -26, 0.3], [236, -26, 0.3], [-206, 34, 0.4], [206, 34, 0.4]]) place(g, w / 2 + dx * k, floor + dy * k, 0, s * k, () => diya(g));
        }),
      },
      {
        draw(g, _, rest) {
          for (const p of petals) petal(g, { ...p, x: p.x + Math.sin(rest * 0.8 + p.phase) * 14 - Math.sin(p.phase) * 14, y: p.y + rest * 26, turn: p.turn + rest * 0.5 });
        },
      },
    ];
  },
};
