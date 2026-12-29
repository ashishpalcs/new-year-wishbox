import { spread } from "../lights";
import { blend, clamp, dice, fade, foil, glow, mix, place, settle, softly, stamps, type Ctx, type Dice } from "../paint";
import { touches, type MoodSet, type Part, type Stage } from "../stage";

const TAU = Math.PI * 2;
const SHADE = "#7a3414";

/** Paper lies above paper: what is painted throws a soft shadow, down and to the right. */
function raised(g: Ctx, high: number, paint: () => void) {
  const { a, b } = g.getTransform();
  const scale = Math.hypot(a, b);
  g.save();
  g.shadowColor = fade(SHADE, 0.42);
  g.shadowBlur = high * 2.2 * scale;
  g.shadowOffsetX = high * 0.45 * scale;
  g.shadowOffsetY = high * 0.8 * scale;
  paint();
  g.restore();
}

type Arch = { half: number; top: number; spring: number };
/** The outline of a palace arch with round lobes and a pointed tip, open to the foot of the page. */
function arch(g: Ctx, x: number, foot: number, { half, top, spring }: Arch) {
  const lobes = 5;
  const on = (i: number) => [half * Math.cos((i / lobes) * (Math.PI / 2)), spring - (spring - top) * Math.sin((i / lobes) * (Math.PI / 2))];
  const side: [number, number][] = [[half, foot]];
  for (let i = 0; i < lobes; i++) {
    const [a, b] = [on(i), on(i + 1)];
    const last = i === lobes - 1;
    if (last) b[1] -= (spring - top) * 0.09;
    const out = Math.atan2((a[1] + b[1]) / 2 - spring, (a[0] + b[0]) / 2);
    const bulge = Math.hypot(b[0] - a[0], b[1] - a[1]) * (last ? 0.24 : 0.5);
    const [cx, cy] = [(a[0] + b[0]) / 2 + Math.cos(out) * bulge, (a[1] + b[1]) / 2 + Math.sin(out) * bulge + (last ? bulge * 0.7 : 0)];
    for (let t = 0; t <= 1; t += 1 / 16) side.push([(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * cx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * cy + t * t * b[1]]);
  }
  side.forEach(([dx, y], i) => (i ? g.lineTo(x - dx, y) : g.moveTo(x - dx, y)));
  for (const [dx, y] of side.reverse()) g.lineTo(x + dx, y);
  g.closePath();
}

const FLOWERS = {
  ivory: ["#d9a874", "#f6dfbd", "#fffaf0"],
  blush: ["#b9553c", "#f0a88a", "#ffe0cc"],
  gold: ["#9a5c10", "#eab248", "#fff0be"],
  clay: ["#7a1f1a", "#cf5a3c", "#f8b08e"],
};
type Flower = keyof typeof FLOWERS;
/** A flower of folded paper from the front, about 100 wide. */
function flower(g: Ctx, kind: Flower) {
  const [deep, body, tip] = FLOWERS[kind];
  for (const [r, count, wide, half] of [[49, 8, 21, 0], [39, 8, 17, 0.5], [27, 6, 13, 0.2]])
    for (let i = 0; i < count; i++) {
      const a = ((i + half) / count) * TAU;
      const light = 0.5 + 0.5 * Math.cos(a + 0.7);
      raised(g, 2.4, () =>
        place(g, 0, 0, a, 1, () => {
          g.fillStyle = blend(g, 0, -4, 0, -r, [[0, deep], [0.5, body], [1, tip]]);
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(-wide * 1.05, -r * 0.42, -wide * 0.95, -r * 0.96, 0, -r);
          g.bezierCurveTo(wide * 0.95, -r * 0.96, wide * 1.05, -r * 0.42, 0, 0);
          g.fill();
        }),
      );
      // The fold along the middle, and the half that turns away from the light
      place(g, 0, 0, a, 1, () => {
        g.fillStyle = fade(deep, 0.1 + 0.2 * (1 - light));
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(wide * 1.05, -r * 0.42, wide * 0.95, -r * 0.96, 0, -r);
        g.fill();
      });
    }
  g.fillStyle = kind === "gold" ? "#a03a22" : "#c98622";
  g.beginPath();
  g.arc(0, 0, 9, 0, TAU);
  g.fill();
  g.fillStyle = "#ffe9a6";
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.arc(Math.cos(i * 2.4) * 2.3 * Math.sqrt(i), Math.sin(i * 2.4) * 2.3 * Math.sqrt(i), 1.7, 0, TAU);
    g.fill();
  }
}

const GREEN = { sage: ["#6f7a3a", "#a9ae68", "#d3d29a"], gilt: ["#a8690f", "#e2ab44", "#ffe9ae"], cream: ["#cf9f6c", "#f1d6ae", "#fff6e4"] };
type Leafy = keyof typeof GREEN;
/** A twig of folded paper leaves, 200 long, growing upwards from 0,100. */
function twig(g: Ctx, kind: Leafy) {
  const [deep, body, bright] = GREEN[kind];
  const leaf = (x: number, y: number, turn: number, size: number) =>
    raised(g, 2, () =>
      place(g, x, y, turn, size, () => {
        for (const [side, a, b] of [[-1, body, bright], [1, deep, body]] as const) {
          g.fillStyle = blend(g, 0, 0, side * 4, -56, [[0, a], [1, b]]);
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(side * 19, -14, side * 14, -42, 0, -58);
          g.fill();
          g.shadowColor = "transparent";
        }
      }),
    );
  g.strokeStyle = deep;
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(0, 98);
  g.quadraticCurveTo(6, 0, 0, -50);
  g.stroke();
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) leaf(3, 74 - i * 34 - (side > 0 ? 14 : 0), side * (1.06 - i * 0.12), 0.95 - i * 0.1);
  leaf(0, -44, 0, 0.9);
}

const PLEATS = { cream: ["#e6bd86", "#fff3da", "#fffdf6"], peach: ["#d1743f", "#f9bd8d", "#ffe9d2"], gilt: ["#b3700f", "#f2c45e", "#fff2c2"], clay: ["#8f2a1c", "#dd6a48", "#fcc0a0"] };
type Pleat = keyof typeof PLEATS;
/** A lantern of pleated paper, 100 wide, hanging from 0,-66. */
function lampion(g: Ctx, kind: Pleat) {
  const [deep, body, bright] = PLEATS[kind];
  raised(g, 5, () => {
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(0, 0, 48, 50, 0, 0, TAU);
    g.fill();
  });
  const folds = 12;
  for (let i = 0; i < folds; i++) {
    const [a, b] = [Math.cos((i / folds) * Math.PI) * 48, Math.cos(((i + 1) / folds) * Math.PI) * 48];
    g.fillStyle = blend(g, a, 0, b, 0, [[0, i > folds * 0.62 ? body : deep], [0.5, i > folds * 0.3 ? bright : body], [1, body]]);
    g.beginPath();
    g.moveTo(0, -50);
    g.bezierCurveTo(a * 1.33, -44, a * 1.33, 44, 0, 50);
    g.bezierCurveTo(b * 1.33, 44, b * 1.33, -44, 0, -50);
    g.fill();
  }
  glow(g, -12, -8, 34, "#fffbe6", 0.5);
  g.fillStyle = blend(g, -15, 0, 15, 0, [[0, "#a8690f"], [0.4, "#fff0be"], [1, "#b3700f"]]);
  for (const y of [-51, 45]) g.fillRect(-14, y, 28, 6);
  g.strokeStyle = "#c98622";
  g.lineWidth = 1.8;
  for (let i = -2; i <= 2; i++) {
    g.beginPath();
    g.moveTo(i * 2, 51);
    g.lineTo(i * 3.4, 76);
    g.stroke();
  }
}

/** Towers and domes, cut out of one sheet, the same on both sides. */
function palace(g: Ctx, x: number, base: number, k: number, towers: [out: number, half: number, tall: number][]) {
  g.beginPath();
  const dome = (cx: number, y: number, r: number) => {
    g.moveTo(cx - r, y + 1);
    g.bezierCurveTo(cx - r * 1.35, y - r * 0.8, cx - r * 0.4, y - r * 1.2, cx, y - r * 1.85);
    g.bezierCurveTo(cx + r * 0.4, y - r * 1.2, cx + r * 1.35, y - r * 0.8, cx + r, y + 1);
    g.rect(cx - r * 0.05, y - r * 2.3, r * 0.1, r * 0.7);
  };
  for (const [out, half, tall] of towers)
    for (const side of [-1, 1]) {
      const cx = x + side * out * k;
      const top = base - tall * k;
      g.rect(cx - half * k, top, half * 2 * k, tall * k + 40);
      g.rect(cx - half * 1.22 * k, top, half * 2.44 * k, 8 * k);
      dome(cx, top, half * 0.86 * k);
    }
  g.fill();
}

type Set = { u: number; arches: Arch[]; front: number };
/** Sizes for a page: three arches, one behind the other, and the edge of the sheet with the words. */
function plan({ w, shape, floor, calm }: Pick<Stage, "w" | "shape" | "floor" | "calm">): Set {
  const [top, spring, step] = shape === "status" ? [52, 440, 46] : shape === "chat" ? [16, 330, 36] : [6, 250, 34];
  return {
    u: shape === "link" ? 0.62 : 1,
    arches: [0, 1, 2].map((i) => ({ half: w / 2 - step * (i + 0.95), top: top + i * step, spring: spring + i * step * 0.4 })),
    front: floor === null ? Infinity : Math.max(floor + 14, calm[1].y - (shape === "link" ? 10 : 26)),
  };
}

function view(g: Ctx, stage: Stage, { u }: Set) {
  const { w, h, hero, floor } = stage;
  const x = w / 2;
  const card = floor === null;
  const y = hero.y + hero.h * (card ? 0.4 : 0.46);
  softly(g, 0, 0, w, h, (s) => {
    s.fillStyle = card ? blend(s, 0, 0, 0, h, [[0, "#fbdcb0"], [0.45, "#f5bb8a"], [1, "#e8a075"]]) : blend(s, 0, 0, 0, floor!, [[0, "#fff4de"], [0.4, "#fde3bd"], [0.8, "#f8c594"], [1, "#efa878"]]);
    s.fillRect(0, 0, w, h);
    glow(s, x, y, hero.h * 1.05, "#fff3cc", 0.85);
  });
  // The sun: discs of paper, each on top of a larger one
  const r = card ? Math.min(w * 0.5, hero.h * 0.48) : hero.w * 0.62;
  for (const [k, color] of [[1, "#fde6b4"], [0.84, "#fbd98f"], [0.68, "#f8cb70"]] as const)
    raised(g, 7 * u, () => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r * k, 0, TAU);
      g.fill();
    });
  g.strokeStyle = foil(g, x - r, y - r, r * 2, r * 2);
  g.lineWidth = 3 * u;
  g.beginPath();
  g.arc(x, y, r * 0.94, 0, TAU);
  g.stroke();
  const base = card ? h - 130 * u : floor! - 118 * u;
  const k = u * (stage.shape === "status" || card ? 1 : 0.86);
  raised(g, 6 * u, () => {
    g.fillStyle = card ? "#efab7c" : "#eda06c";
    palace(g, x, base, k, [[215, 58, 300], [318, 22, 214], [385, 46, 250], [455, 30, 330]]);
  });
  raised(g, 8 * u, () => {
    g.fillStyle = card ? "#e69467" : "#d9794e";
    palace(g, x, base, k, [[268, 40, 150], [345, 26, 208], [420, 54, 128], [500, 24, 190], [560, 40, 150]]);
    g.fillRect(-60, base - 58 * k, w + 120, h);
  });
  // Lit windows
  g.fillStyle = "#ffe3a6";
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const wx = x + side * (232 + i * 38) * k;
      g.beginPath();
      g.arc(wx, base - 30 * k, 6.5 * k, Math.PI, 0);
      g.rect(wx - 6.5 * k, base - 30.5 * k, 13 * k, 20 * k);
      g.fill();
    }
}

/** The floor, and a stand of round sheets under the box. */
function stand(g: Ctx, { w, h, hero, floor }: Stage, u: number) {
  const k = hero.w / 401;
  raised(g, 9 * u, () => {
    g.fillStyle = blend(g, 0, floor! - 130 * u, 0, floor! + 60, [[0, "#fbd9ae"], [1, "#f6c08c"]]);
    g.fillRect(-60, floor! - 122 * u, w + 120, h);
  });
  for (const [r, lift, a, b] of [[262, 0, "#fff3dc", "#f3cf9e"], [232, 9, "#ffe2b2", "#f2b978"], [204, 18, "#fffaf0", "#f8dfb8"]] as const) {
    const y = floor! - (52 + lift) * k;
    raised(g, 9 * k, () => {
      g.fillStyle = blend(g, w / 2 - r * k, y - 60 * k, w / 2 + r * k, y + 60 * k, [[0, a], [1, b]]);
      g.beginPath();
      g.ellipse(w / 2, y, r * k, r * 0.31 * k, 0, 0, TAU);
      g.fill();
    });
    g.strokeStyle = foil(g, w / 2 - r * k, y - 60 * k, r * 2 * k, 120 * k);
    g.lineWidth = 2 * k;
    g.beginPath();
    g.ellipse(w / 2, y, (r - 7) * k, (r * 0.31 - 3) * k, 0, 0, TAU);
    g.stroke();
  }
}

/** The arches, from the far one to the near one. */
function gates(g: Ctx, { w, h }: Stage, { arches, u }: Set) {
  const colors = [["#fffaf0", "#f7ead4"], ["#fdeed6", "#f3d9b4"], ["#fbdfbd", "#efc397"]];
  for (let i = 2; i >= 0; i--) {
    raised(g, 15 * u, () => {
      g.fillStyle = blend(g, 0, 0, w, h, [[0, colors[i][0]], [1, colors[i][1]]]);
      g.beginPath();
      g.rect(-80, -80, w + 160, h + 240);
      arch(g, w / 2, h + 120, arches[i]);
      g.fill("evenodd");
    });
    // The cut edge catches the light. A line of gold runs beside it.
    g.lineJoin = "round";
    for (const [grow, line, ink] of [[0, 2, "#fffdf6"], [i === 1 ? 14 : 12, i === 1 ? 1.6 : 3.4, foil(g, 0, 0, w, h * 0.8)]] as const) {
      g.strokeStyle = ink;
      g.lineWidth = line * u;
      g.beginPath();
      arch(g, w / 2, h + 120, { half: arches[i].half + grow * u, top: arches[i].top - grow * u, spring: arches[i].spring });
      g.stroke();
    }
  }
}

/** The near sheet, with a lace edge. The words stand on it. */
function lace(g: Ctx, w: number, h: number, front: number, u: number) {
  const step = w / Math.round(w / (54 * u));
  const edge = (x: number, lower: number) => front - 58 * u * ((x - w / 2) / (w / 2)) ** 2 + lower * u;
  raised(g, 15 * u, () => {
    g.fillStyle = blend(g, 0, front, 0, h, [[0, "#fffaf0"], [0.7, "#fcefdb"], [1, "#f6dcb8"]]);
    g.beginPath();
    g.moveTo(-80, h + 80);
    g.lineTo(-80, edge(0, 0));
    for (let x = 0; x < w - 1; x += step) g.quadraticCurveTo(x + step / 2, edge(x + step / 2, -26), x + step, edge(x + step, 0));
    g.lineTo(w + 80, h + 80);
    g.fill();
  });
  g.fillStyle = "#e79a66";
  for (let x = step / 2; x < w; x += step) {
    g.beginPath();
    g.arc(x, edge(x, 4), 6 * u, 0, TAU);
    for (const side of [-1, 1]) {
      g.moveTo(x + side * 14 * u + 2.6 * u, edge(x, 9));
      g.arc(x + side * 14 * u, edge(x, 9), 2.6 * u, 0, TAU);
    }
    g.fill();
  }
  g.strokeStyle = foil(g, 0, front, w, 60);
  g.lineWidth = 3 * u;
  g.beginPath();
  for (let i = 0; i <= 40; i++) g.lineTo((i / 40) * w, edge((i / 40) * w, 22));
  g.stroke();
}

/** Thin threads in cotton paper. */
function fibres(g: Ctx, w: number, h: number, roll: Dice) {
  g.lineWidth = 1;
  for (let i = 0; i < 240; i++) {
    const [x, y, a, long] = [roll(0, w), roll(0, h), roll(0, TAU), roll(8, 34)];
    g.strokeStyle = i % 2 ? "#ffffff66" : "#a8683a1f";
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * long, y + Math.sin(a) * long, x + Math.cos(a + 0.7) * long * 1.7, y + Math.sin(a + 0.7) * long * 1.7);
    g.stroke();
  }
}

type Bunch = [out: number, up: number, size: number, kind: Flower][];
const BUNCH: Record<Stage["shape"], Bunch> = {
  status: [[0, 6, 1.9, "blush"], [168, 14, 1.7, "ivory"], [96, 96, 1.05, "gold"], [306, 40, 2.1, "clay"], [232, 122, 1.2, "blush"], [446, 96, 2.5, "ivory"], [350, 178, 1.25, "gold"], [520, 262, 1.7, "blush"], [432, 262, 0.95, "clay"], [530, 384, 0.95, "ivory"]],
  chat: [[508, 34, 1.7, "blush"], [398, 6, 1.15, "ivory"], [440, 92, 0.8, "gold"], [534, 150, 1.05, "ivory"], [322, -6, 0.7, "clay"]],
  link: [[572, 16, 1.1, "blush"], [494, 0, 0.8, "ivory"], [588, 98, 0.7, "gold"], [440, -6, 0.5, "clay"]],
};
function flowers(g: Ctx, { w, h, shape }: Stage) {
  const bloom = stamps<Flower>(112, 112, flower);
  const branch = stamps<Leafy>(140, 230, twig);
  const both = (out: number, paint: (x: number, side: number) => void) => (out ? [-1, 1] : [1]).forEach((side) => paint(w / 2 + side * out, side));
  const list = BUNCH[shape];
  const kinds: Leafy[] = ["sage", "gilt", "sage", "cream"];
  list.forEach(([out, up, size], i) =>
    both(out, (x, side) => {
      const y = h - up;
      // Twigs lean outwards from the middle of the bunch.
      const lean = side * (0.2 - (i % 3) * 0.42);
      branch(g, kinds[i % 4], x + Math.sin(lean) * size * 74, y - Math.cos(lean) * size * 74, size * 0.72, lean);
    }),
  );
  [...list].sort((a, b) => b[1] - a[1]).forEach(([out, up, size, kind], i) => both(out, (x) => bloom(g, kind, x, h - up, size, i)));
  // A small bunch in both upper corners
  const u = shape === "link" ? 0.62 : 1;
  both(w / 2 - 34 * u, (x, side) => {
    for (const [turn, kind, long] of [[Math.PI - side * 0.12, "sage", 0.72], [-side * 1.75, "gilt", 0.72], [-side * 2.5, "sage", 0.62]] as const) branch(g, kind, x + Math.sin(turn) * 82 * u, 34 * u - Math.cos(turn) * 82 * u, long * u, turn);
    bloom(g, "clay", x - side * 58 * u, 22 * u, 0.72 * u, 1);
    bloom(g, "gold", x + side * 4 * u, 96 * u, 0.6 * u, 2);
    bloom(g, "ivory", x, 32 * u, 1.15 * u, side);
  });
}

export const pearl: MoodSet = {
  stand: 44,
  shadow: "#7a3a1ab0",
  wide: 740,
  safe: { chat: { top: 118, bottom: 1306 }, link: { top: 56, bottom: 600 } },
  lettering: ({ kind }) => ({
    face: "classic",
    title: (g, a) => blend(g, 0, a.y, 0, a.y + a.h, [[0, "#8a1f2a"], [1, "#4f0f18"]]),
    call: kind === "card" ? "#6a121c" : "#8a1f2a",
    text: "#5a1a1a",
    soft: kind === "card" ? "#54160f" : "#7a3a22",
    shadow: null,
  }),
  behind(stage) {
    const { w, h, hero, floor, calm, keep, lanterns, shape } = stage;
    const set = plan(stage);
    const { u } = set;
    const faint = lanterns === 0;
    const roll = dice(37);
    const count = faint ? 3 : Math.min(40, lanterns);
    const air = { x: 44, y: 70 * u, w: w - 88, h: (floor ?? h * 0.55) - 250 * u };
    const corners = [0, w - 190 * u].map((x) => ({ x, y: 0, w: 190 * u, h: 210 * u })); // The bunches of flowers
    const lights = spread(count, air, [hero, ...corners, ...calm], roll, shape === "link" ? [16, 58] : [24, 104]);
    const lamp = stamps<Pleat>(112, 170, lampion);
    const kinds: Pleat[] = ["cream", "clay", "gilt", "peach"];
    return [
      { draw: keep((g) => view(g, stage, set)) },
      {
        draw: keep((g) => {
          if (floor !== null) stand(g, stage, u);
          gates(g, stage, set);
          if (floor !== null) lace(g, w, h, set.front, u);
          fibres(g, w, h, dice(8));
        }),
      },
      ...lights.map((l, i): Part => ({
        at: [0.4 + (i / lights.length) * 2.4, 2.4 + (i / lights.length) * 3],
        draw(g, p, rest) {
          if (p <= 0) return;
          const drop = mix(-l.size, l.y, settle(p));
          place(g, l.x, 0, (Math.sin(rest * 1.1 + l.phase) - Math.sin(l.phase)) * 0.022, 1, () => {
            g.globalAlpha = faint ? 0.7 : clamp(0.82 + l.depth * 0.4);
            g.strokeStyle = "#a8690fb3";
            g.lineWidth = 1.3;
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(0, drop - l.size * 0.5);
            g.stroke();
            lamp(g, kinds[(i * 3 + 1) % 4], 0, drop, l.size / 100);
          });
        },
      })),
      { draw: keep((g) => flowers(g, stage)) },
    ];
  },
  before(stage) {
    const { w, h, hero, calm } = stage;
    const roll = dice(44);
    const quiet = [...calm, hero];
    const scraps = Array.from({ length: stage.shape === "link" ? 24 : 50 }, () => ({ x: roll(0, w), y: roll(0, h * 0.86), size: roll(4, 10), turn: roll(0, TAU), phase: roll(0, TAU) })).filter((s) => !quiet.some((a) => touches({ x: s.x - 12, y: s.y - 12, w: 24, h: 24 }, a)));
    return [
      {
        // Scraps of gold paper in the air
        draw(g, _, rest) {
          for (const s of scraps)
            place(g, s.x + (Math.sin(rest * 0.8 + s.phase) - Math.sin(s.phase)) * 14, s.y + rest * 18, s.turn + rest * 0.6, s.size, () => {
              g.fillStyle = blend(g, -1, -1, 1, 1, [[0, "#fff0be"], [0.5, "#e2ab44"], [1, "#a8690f"]]);
              g.beginPath();
              g.moveTo(-1, 0);
              g.quadraticCurveTo(0, -0.7, 1, 0);
              g.quadraticCurveTo(0, 0.7, -1, 0);
              g.fill();
            });
        },
      },
    ];
  },
};
