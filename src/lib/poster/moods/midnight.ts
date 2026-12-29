import { bokeh, diya, firework, lamps, sparkle, spread, type Burst } from "../lights";
import { blend, blurred, clamp, dice, fade, free, glow, lit, mix, place, settle, sheet, smooth, softly, type Ctx, type Dice, type Stops } from "../paint";
import type { Area, MoodSet, Part, Stage } from "../stage";

const GOLDEN: Burst["colors"] = ["#ff9a3a", "#ffc861", "#fff6d6"];
const EMBER: Burst["colors"] = ["#c22d20", "#ff7a4a", "#ffe2b0"];
const PINK: Burst["colors"] = ["#b03246", "#f58a86", "#ffe9d8"];

function dome(g: Ctx, x: number, y: number, r: number) {
  g.moveTo(x - r, y);
  g.bezierCurveTo(x - r * 1.3, y - r * 0.75, x - r * 0.42, y - r * 1.15, x, y - r * 1.72);
  g.bezierCurveTo(x + r * 0.42, y - r * 1.15, x + r * 1.3, y - r * 0.75, x + r, y);
  g.rect(x - r * 0.05, y - r * 2.15, r * 0.1, r * 0.5);
  g.moveTo(x + r * 0.12, y - r * 2.2);
  g.arc(x, y - r * 2.2, r * 0.12, 0, 7);
}
/** Roofs, domes and pavilions against the sky, higher towards the sides. */
function town(g: Ctx, w: number, base: number, tall: number, color: string, roll: Dice, lamplight: number) {
  const roofs: [number, number][] = [];
  const windows: [number, number, number][] = [];
  g.fillStyle = color;
  g.beginPath();
  for (let x = -40; x < w + 40; ) {
    const bw = roll(0.5, 1.1) * tall * 0.72;
    const side = clamp(Math.abs(x + bw / 2 - w / 2) / (w / 2));
    const bh = tall * roll(0.45, 0.8) * (0.5 + side * 0.75);
    const [top, middle] = [base - bh, x + bw / 2];
    g.rect(x, top, bw + 1, bh + 60);
    g.rect(x - 4, top, bw + 8, tall * 0.035);
    const kind = Math.floor(roll(0, 4));
    if (kind === 0) dome(g, middle, top + 1, bw * 0.3);
    if (kind === 1) {
      // A small pavilion: a dome on pillars
      const [pw, ph] = [bw * 0.26, tall * 0.13];
      for (const k of [-1, -0.33, 0.33, 1]) g.rect(middle + k * pw - 2.5, top - ph, 5, ph + 2);
      g.rect(middle - pw * 1.25, top - ph - 4, pw * 2.5, 7);
      dome(g, middle, top - ph - 3, pw * 0.92);
    }
    if (kind === 2) {
      g.rect(middle - bw * 0.12, top - tall * 0.3, bw * 0.24, tall * 0.32);
      g.rect(middle - bw * 0.17, top - tall * 0.2, bw * 0.34, tall * 0.025);
      dome(g, middle, top - tall * 0.3 + 1, bw * 0.12);
    }
    if (kind === 3) for (let k = 0; k < 5; k++) g.rect(x + (bw * k) / 5 + 2, top - 7, bw / 9, 9);
    roofs.push([middle, top]);
    for (let wy = top + tall * 0.1; wy < base - 12; wy += tall * 0.115) for (let wx = x + 12; wx < x + bw - 12; wx += tall * 0.1) if (roll() < lamplight) windows.push([wx, wy, roll(0.35, 0.95)]);
    x += bw * roll(0.86, 1.02);
  }
  g.fill();
  const s = tall * 0.028;
  for (const [x, y, a] of windows) {
    g.fillStyle = fade("#ffc255", a);
    g.beginPath();
    g.arc(x + s / 2, y, s / 2, Math.PI, 0);
    g.rect(x, y, s, s * 1.3);
    g.fill();
  }
  return roofs;
}
/** Little lamps on a slack line between two roofs. */
function string(g: Ctx, [x0, y0]: [number, number], [x1, y1]: [number, number], slack: number) {
  const n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) / 22));
  lit(g, () => {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const [x, y] = [mix(x0, x1, t), mix(y0, y1, t) + slack * 4 * t * (1 - t)];
      glow(g, x, y, 9, "#ffb648", 0.7);
      g.fillStyle = "#fff0c0";
      g.fillRect(x - 1.4, y - 1.4, 2.8, 2.8);
    }
  });
}

function sky(g: Ctx, { w, h, hero, floor }: Stage, horizon: number) {
  const x = hero.x + hero.w / 2;
  softly(g, 0, 0, w, h, (s) => {
    const deep: Stops = [[0, "#0f0304"], [0.3, "#250609"], [0.55, "#4a0f14"], [0.76, "#7e2117"], [0.92, "#b8481d"], [1, "#d9702a"]];
    // Behind a card it stays night: only the edge of the sky still glows.
    s.fillStyle = blend(s, 0, 0, 0, horizon, floor === null ? deep.map(([at, c]) => [at === 1 ? 1 : 0.3 + at * 0.68, c]) : deep);
    s.fillRect(0, 0, w, h);
    lit(s, () => {
      if (floor === null) {
        glow(s, x, hero.y + hero.h * 0.5, hero.h * 0.86, "#a8301a", 0.55, 0.9);
        glow(s, x, horizon - 40, w * 0.8, "#e8641f", 0.4, 0.4);
      } else {
        glow(s, x, floor - 60, w * 0.86, "#c23a16", 0.45, 0.8);
        glow(s, x, floor - hero.h * 0.52, hero.h * 0.98, "#ff8a2c", 0.5);
        glow(s, x, floor - hero.h * 0.5, hero.h * 0.66, "#ffd070", 0.55);
      }
    });
  });
  const roll = dice(31);
  for (let i = 0; i < 190; i++) {
    const [sx, sy] = [roll(0, w), roll(0, 1) ** 1.5 * horizon * 0.8];
    g.fillStyle = fade("#ffeccb", roll(0.15, 0.85) * (1 - sy / horizon));
    g.beginPath();
    g.arc(sx, sy, roll(0.6, 1.9), 0, 7);
    g.fill();
  }
  for (let i = 0; i < 7; i++) sparkle(g, roll(20, w - 20), roll(20, horizon * 0.5), roll(7, 15), "#ffeccb", roll(0.4, 0.8));
}

function ground(g: Ctx, { w, h, hero }: Stage, horizon: number, floor: number) {
  const x = hero.x + hero.w / 2;
  softly(g, 0, horizon, w, h - horizon, (s) => {
    s.fillStyle = blend(s, 0, horizon, 0, h, [[0, "#5a1a10"], [0.12, "#3a0d0c"], [0.45, "#210608"], [1, "#0f0304"]]);
    s.fillRect(0, horizon, w, h - horizon);
    lit(s, () => {
      glow(s, x, floor - 60, w * 0.66, "#ff7a26", 0.5, 0.24);
      glow(s, x, floor - 70, w * 0.44, "#ffb84e", 0.5, 0.2);
    });
  });
  lit(g, () => {
    g.fillStyle = blend(g, 0, 0, w, 0, [[0, "#ffb04a00"], [0.5, "#ffcf7a99"], [1, "#ffb04a00"]]);
    g.fillRect(0, horizon - 1, w, 2);
  });
}

function bursts({ w, shape, kind, hero }: Stage): (Burst & { at: number })[] {
  if (shape === "link")
    return [
      { x: 150, y: 170, r: 190, seed: 3, kind: "crown", colors: GOLDEN, at: 5.2 },
      { x: 1050, y: 150, r: 170, seed: 8, kind: "crown", colors: EMBER, at: 6 },
      { x: 930, y: 330, r: 90, seed: 5, kind: "peony", colors: PINK, at: 6.8, alpha: 0.7 },
      { x: 300, y: 350, r: 80, seed: 6, kind: "peony", colors: GOLDEN, at: 7, alpha: 0.6 },
    ];
  const top = shape === "status" ? 0 : -150;
  const list: (Burst & { at: number })[] = [
    { x: 190, y: 140 + top, r: 292, seed: 3, kind: "crown", colors: GOLDEN, at: 5.4 },
    { x: 915, y: 175 + top, r: 246, seed: 8, kind: "crown", colors: EMBER, at: 6.3 },
    { x: 1000, y: 640 + top, r: 150, seed: 5, kind: "peony", colors: PINK, at: 7, alpha: 0.75 },
    { x: 70, y: 730 + top, r: 170, seed: 6, kind: "palm", colors: GOLDEN, at: 6.8, alpha: 0.7 },
  ];
  return kind === "card" ? list.map((b) => ({ ...b, y: Math.min(b.y, hero.y + hero.h * 0.6) })) : list.map((b) => ({ ...b, x: Math.min(b.x, w) }));
}

export const midnight: MoodSet = {
  mirror: true,
  shadow: "#0d0202",
  lettering: () => ({
    face: "classic",
    title: (g, a) => blend(g, 0, a.y, 0, a.y + a.h, [[0, "#fffaf0"], [0.5, "#ffedc4"], [1, "#fbc968"]]),
    call: (g, a) => blend(g, a.x, a.y, a.x + a.w, a.y + a.h, [[0, "#ffd97a"], [0.5, "#fff0c0"], [1, "#f9c350"]]),
    text: "#fff4e0",
    soft: "#f0d2b8",
    shadow: "#1a0305",
    hush: "#1a0406",
  }),
  behind(stage) {
    const { w, h, floor, hero, calm, keep } = stage;
    const horizon = floor === null ? h + 20 : floor - 128;
    const tall = stage.shape === "link" ? 120 : 210;
    const base: Area = { x: 0, y: horizon - tall * 2, w, h: h - horizon + tall * 2 };
    const city = keep((g) => {
      const roll = dice(12);
      town(g, w, horizon + 4, tall * 0.95, "#5f1a14", roll, 0.1);
      g.fillStyle = blend(g, 0, horizon - tall, 0, horizon, [[0, "#d9602400"], [1, "#e8743155"]]);
      g.fillRect(0, horizon - tall, w, tall);
      const roofs = town(g, w, horizon + 6, tall * 0.78, "#2a090b", dice(40), 0.3);
      for (let i = 0; i + 2 < roofs.length; i += 3) string(g, roofs[i], roofs[i + 2], 26);
      if (floor !== null) ground(g, stage, horizon, floor);
    }, base);
    const roll = dice(77);
    const lamp = lamps();
    const air: Area = { x: 20, y: stage.shape === "link" ? 20 : 40, w: w - 40, h: horizon - 120 };
    const faint = stage.lanterns === 0;
    const lights = spread(faint ? 3 : Math.min(40, stage.lanterns), air, [hero, ...calm], roll, stage.shape === "link" ? [18, 92] : [26, 150]);
    const from = { x: hero.x + hero.w / 2, y: hero.y + hero.h * 0.4 };
    return [
      { draw: keep((g) => sky(g, stage, horizon)) },
      ...bursts(stage).map((b): Part => ({ at: [b.at, b.at + 2.6], draw: (g, p) => firework(g, b, p) })),
      { draw: city },
      ...lights.map((l, i): Part => ({
        at: [0.5 + (i / lights.length) * 2.6, 3.4 + (i / lights.length) * 3],
        draw(g, p, rest) {
          const t = settle(p);
          if (p <= 0) return;
          const sway = Math.sin(rest * 0.8 + l.phase) - Math.sin(l.phase);
          lamp(g, { ...l, x: mix(from.x, l.x, smooth(t)) + sway * 7 * (0.4 + l.depth), y: mix(from.y, l.y, t) + (Math.cos(rest * 0.6 + l.phase) - Math.cos(l.phase)) * 8, size: l.size * (0.35 + 0.65 * t), turn: l.turn + sway * 0.03 }, clamp(p * 5) * (faint ? 0.42 : 1));
        },
      })),
    ];
  },
  before(stage) {
    const { w, h, floor, shape, keep } = stage;
    if (shape === "link") return [];
    const top = floor === null ? h - 300 : floor - 110;
    // Lamps on the terrace: small ones beside the box, large and out of focus at our feet.
    const lampsAt: [x: number, y: number, size: number, soft?: boolean][] =
      floor === null
        ? []
        : [[178, floor - 62, 0.44], [908, floor - 66, 0.44], [62, floor - 8, 0.6], [1022, floor + 2, 0.62], ...(shape === "status" ? ([[86, floor + 190, 0.92], [1000, floor + 214, 0.96], [178, floor + 462, 1.5, true], [884, floor + 486, 1.6, true], [530, floor + 640, 2.1, true]] as [number, number, number, boolean?][]) : [])];
    return [
      {
        draw: keep((g) => {
          const roll = dice(9);
          for (const [x, y, size, soft] of lampsAt) {
            if (!soft) {
              place(g, x, y, 0, size, () => diya(g));
              continue;
            }
            const own = sheet(320 * size, 340 * size, 0.5);
            place(own, 160 * size, 230 * size, 0, size, () => diya(own));
            const hazy = blurred(own.canvas, 2);
            g.drawImage(hazy, x - 160 * size, y - 230 * size, 320 * size, 340 * size);
            free(own.canvas);
            free(hazy);
          }
          if (shape === "status") for (let i = 0; i < 16; i++) bokeh(g, roll(-20, w + 20), h - roll(0, 1) ** 1.6 * 280, roll(12, 44), ["#ff9a3a", "#ffc861", "#e8571f"][i % 3], roll(0.05, 0.16));
        }, { x: 0, y: top, w, h: h - top }),
      },
    ];
  },
};
