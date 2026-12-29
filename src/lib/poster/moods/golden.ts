import { mix as tint } from "../../card-tools";
import { bokeh, sparkle, spread } from "../lights";
import { blend, clamp, dice, fade, foil, glow, GOLD, lit, mix, place, settle, softly, stamps, type Ctx, type Stops } from "../paint";
import type { MoodSet, Part, Stage } from "../stage";

const TAU = Math.PI * 2;
const LETTERS: Stops = [[0.12, "#fff8dc"], [0.36, "#ffdc82"], [0.56, "#e9ab3c"], [0.6, "#fff0bd"], [0.78, "#f3bf52"], [0.98, "#c9862a"]];
const METAL = ["#3d1a05", "#8a5110", "#d3932c", "#f8d074", "#fff4c9"];
/** Gold in shade (0) or in full light (1). */
const gold = (light: number) => {
  const at = clamp(light) * 4;
  const i = Math.min(3, Math.floor(at));
  return tint(METAL[i], METAL[i + 1], at - i);
};
/** How much light beaten gold catches in each direction. */
const sheen = (a: number) => 0.5 + 0.26 * Math.cos(2 * (a + 2.2)) + 0.14 * Math.cos(5 * a + 1) + 0.08 * Math.cos(9 * a);

/** Leaves of metal around a circle, each folded along its middle: one half in the light, the other in shade. */
function petals(g: Ctx, count: number, r0: number, r1: number, wide: number, light: number, half = 0) {
  for (let i = 0; i < count; i++) {
    const a = ((i + half) / count) * TAU;
    place(g, 0, 0, a, 1, () => {
      for (const side of [-1, 1]) {
        // The light comes from the top left.
        const facing = 0.5 + 0.5 * Math.cos(a + side * 1.1 + 0.75);
        g.fillStyle = blend(g, 0, -r0, 0, -r1, [[0, gold(light - 0.42 + facing * 0.3)], [0.55, gold(light - 0.2 + facing * 0.5)], [1, gold(light + facing * 0.5)]]);
        g.beginPath();
        g.moveTo(0, -r0);
        g.bezierCurveTo(side * wide * 1.2, -mix(r0, r1, 0.2), side * wide, -mix(r0, r1, 0.62), 0, -r1);
        g.fill();
      }
    });
  }
}

/** A sun of beaten gold: folded rays, two rows of petals, a ring of beads and a burnished disc. */
function sun(g: Ctx, x: number, y: number, r: number, reach: number) {
  g.save();
  g.translate(x, y);
  const rays = 72;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * TAU;
    const end = mix(r, reach, i % 6 === 0 ? 1 : i % 2 ? 0.46 : 0.72);
    const wide = r * (i % 6 === 0 ? 0.036 : 0.02);
    place(g, 0, 0, a, 1, () => {
      for (const side of [-1, 1]) {
        const c = gold(0.5 + sheen(a) * 0.3 + side * 0.2 * Math.cos(a - 0.8));
        g.fillStyle = blend(g, 0, -r, 0, -end, [[0, fade(c, 0.95)], [0.5, fade(c, 0.5)], [1, fade(c, 0)]]);
        g.beginPath();
        g.moveTo(0, -r);
        g.lineTo(side * wide, -r);
        g.lineTo(0, -end);
        g.fill();
      }
    });
  }
  glow(g, 0, 0, r * 1.5, "#1a0503", 0.75);
  petals(g, 36, r * 0.98, r * 1.25, r * 0.075, 0.36);
  petals(g, 36, r * 0.94, r * 1.15, r * 0.082, 0.58, 0.5);

  // The disc: thin wedges give the turning light of polished metal.
  const wedges = 180;
  for (let i = 0; i < wedges; i++) {
    const a = (i / wedges) * TAU;
    g.fillStyle = gold(0.12 + sheen(a) * 0.62);
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, r, a - 0.022, a + 0.022);
    g.fill();
  }
  const ring = (at: number, line: number, color: string | CanvasGradient) => {
    g.strokeStyle = color;
    g.lineWidth = line;
    g.beginPath();
    g.arc(0, 0, at * r, 0, TAU);
    g.stroke();
  };
  for (let k = 0.3; k < 0.8; k += 0.024) ring(k, 1.1, "#4a1f0626");
  for (let k = 0.312; k < 0.8; k += 0.024) ring(k, 1, "#fff3c41c");
  const shade = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  for (const [at, a] of [[0, 0], [0.55, 0.08], [0.82, 0.34], [0.86, 0.6], [0.861, 0.1], [1, 0.5]]) shade.addColorStop(at, fade("#3a0f04", a));
  g.fillStyle = shade;
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fill();
  // A raised rim with beads
  const rim = foil(g, -r, -r, r * 2, r * 2);
  ring(0.995, r * 0.022, rim);
  ring(0.885, r * 0.012, rim);
  const beads = 96;
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * TAU;
    const [bx, by, b] = [Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94, r * 0.021];
    const ball = g.createRadialGradient(bx - b * 0.35, by - b * 0.4, 0, bx, by, b);
    for (const [at, c] of [[0, "#fffbe0"], [0.4, "#f3bf52"], [1, "#6d360a"]] as const) ball.addColorStop(at, c);
    g.fillStyle = ball;
    g.beginPath();
    g.arc(bx, by, b, 0, TAU);
    g.fill();
  }
  lit(g, () => {
    glow(g, 0, 0, r * 0.95, "#ffb23e", 0.34);
    glow(g, -r * 0.62, -r * 0.66, r * 0.5, "#fff0b8", 0.5);
  });
  g.restore();
}

/** The upper half of a second, smaller flower of gold, at the foot of the page. */
function lotus(g: Ctx, x: number, y: number, r: number) {
  g.save();
  g.translate(x, y);
  glow(g, 0, 0, r * 2.1, "#120403", 0.9);
  petals(g, 28, r * 0.9, r * 1.34, r * 0.1, 0.12);
  petals(g, 28, r * 0.86, r * 1.16, r * 0.1, 0.34, 0.5);
  petals(g, 28, r * 0.7, r * 0.97, r * 0.088, 0.5);
  g.fillStyle = blend(g, 0, -r, 0, 0, [[0, "#6d2c10"], [0.6, "#2a0b07"]]);
  g.strokeStyle = foil(g, -r, -r, r * 2, r);
  g.lineWidth = 6;
  g.beginPath();
  g.arc(0, 0, r * 0.74, 0, TAU);
  g.fill();
  g.stroke();
  g.restore();
}

/** Scallops, engraved in the wall. */
function engrave(g: Ctx, w: number, h: number) {
  g.save();
  g.strokeStyle = "#f3b64a";
  g.lineWidth = 1.4;
  const [tw, th] = [108, 54];
  for (let row = 0; row * th < h + th * 2; row++)
    for (let x = row % 2 ? 0 : -tw / 2; x < w + tw; x += tw)
      for (const [k, a] of [[1, 0.2], [0.76, 0.12], [0.52, 0.1], [0.28, 0.08]]) {
        g.globalAlpha = a * 0.62;
        g.beginPath();
        // Only the part that the next row leaves in sight
        const cut = k > 0.6 ? 0.52 : 0;
        g.arc(x, row * th, (tw / 2) * k, Math.PI + cut * k * 0.6, TAU - cut * k * 0.6);
        g.stroke();
      }
  g.restore();
}

/** A round stand in three steps, lacquered dark and edged with gold. k is the scale of the box. */
function podium(g: Ctx, x: number, floor: number, k: number) {
  const top = floor - 58 * k;
  for (let i = 2; i >= 0; i--) {
    const rx = (230 + i * 44) * k;
    const ry = rx * 0.3;
    const y = top + i * 25 * k;
    const deep = 25 * k;
    const side = (from: number, to: number) => {
      g.beginPath();
      g.ellipse(x, y + to, rx, ry, 0, 0, Math.PI);
      g.ellipse(x, y + from, rx, ry, 0, Math.PI, 0, true);
      g.closePath();
    };
    side(0, deep);
    const band: Stops = i === 1 ? GOLD.map(([at, c]) => [at, tint(c, "#5a2606", 0.22)]) : [[0, "#1a0504"], [0.16, "#5a1c12"], [0.27, "#a24a22"], [0.36, "#4a130d"], [0.6, "#2a0907"], [0.78, "#6d2716"], [0.86, "#3a0f0a"], [1, "#140403"]];
    g.fillStyle = blend(g, x - rx, 0, x + rx, 0, band);
    g.fill();
    if (i === 1)
      // Flutes run around the middle step.
      for (let n = 0; n <= 76; n++) {
        const a = (n / 76) * Math.PI;
        const [fx, fy] = [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
        g.strokeStyle = n % 2 ? "#5a2606" : "#ffe9ae";
        g.globalAlpha = n % 2 ? 0.55 : 0.4;
        g.lineWidth = Math.max(0.8, Math.sin(a) * 2.6);
        g.beginPath();
        g.moveTo(fx, fy);
        g.lineTo(fx, fy + deep);
        g.stroke();
      }
    g.globalAlpha = 1;
    const edge = foil(g, x - rx, y - ry, rx * 2, ry * 2);
    g.strokeStyle = edge;
    for (const [at, line] of [[0, 4.4], [deep, 2.6]]) {
      g.lineWidth = line;
      g.beginPath();
      g.ellipse(x, y + at, rx, ry, 0, 0, Math.PI);
      g.stroke();
    }
    const face = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, c] of [[0, "#c9772c"], [0.4, "#7a3013"], [0.8, "#3d0f0a"], [1, "#2a0807"]] as const) face.addColorStop(at, c);
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    g.beginPath();
    g.arc(0, 0, 1, 0, TAU);
    g.fillStyle = face;
    g.fill();
    g.restore();
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.stroke();
  }
}

/** Two fine lines around the page, with stepped corners. */
function frame(g: Ctx, w: number, h: number, inset: number) {
  g.strokeStyle = foil(g, 0, 0, w, h);
  for (const [d, line] of [[inset, 4], [inset + 14, 1.6]]) {
    const s = 34;
    g.lineWidth = line;
    g.beginPath();
    for (const [ox, oy, sx, sy, flip] of [[d, d, 1, 1, false], [w - d, d, -1, 1, true], [w - d, h - d, -1, -1, false], [d, h - d, 1, -1, true]] as const) {
      const steps = [[0, 2], [1, 2], [1, 1], [2, 1], [2, 0]];
      for (const [a, b] of flip ? steps.reverse() : steps) g.lineTo(ox + a * s * sx, oy + b * s * sy);
    }
    g.closePath();
    g.stroke();
  }
}

/** A brass lantern with glowing panes, about 100 wide, hanging from a ring at 0,-100. */
function brass(g: Ctx) {
  const shine = (x0: number, x1: number) => blend(g, x0, 0, x1, 0, [[0, "#6d360a"], [0.22, "#f3bf52"], [0.38, "#fff3c4"], [0.6, "#c98622"], [1, "#4a1f06"]]);
  const shape = (points: number[][]) => {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.closePath();
    g.fill();
  };
  // Panes
  const [up, middle, low] = [[-31, -11, 11, 31], [-47, -17, 17, 47], [-27, -10, 10, 27]];
  for (let i = 0; i < 3; i++) {
    const mid = (middle[i] + middle[i + 1]) / 2;
    const pane = g.createRadialGradient(mid * 0.5, 6, 0, mid * 0.5, 0, 62);
    for (const [at, c] of [[0, "#fffbe0"], [0.3, "#ffd97a"], [0.68, "#f08a26"], [1, "#8f2f0c"]] as const) pane.addColorStop(at, c);
    g.fillStyle = pane;
    shape([[up[i], -52], [up[i + 1], -52], [middle[i + 1], -8], [low[i + 1], 46], [low[i], 46], [middle[i], -8]]);
    // Fretwork: a pointed window in each pane
    g.fillStyle = "#6d2408b8";
    for (const side of [-1, 1]) {
      const [edge, foot] = [side < 0 ? middle[i] : middle[i + 1], side < 0 ? low[i] : low[i + 1]];
      const head = side < 0 ? up[i] : up[i + 1];
      g.beginPath();
      g.moveTo(mid * 0.82, -50);
      g.quadraticCurveTo(mix(mid, edge, 0.75), -36, mix(mid, edge, 0.72), -8);
      g.lineTo(mix(mid * 0.7, foot, 0.7), 42);
      g.lineTo(foot, 46);
      g.lineTo(edge, -8);
      g.lineTo(head, -52);
      g.fill();
    }
  }
  g.lineJoin = "round";
  g.strokeStyle = shine(-47, 47);
  for (let i = 0; i < 4; i++) {
    g.lineWidth = i % 3 ? 3 : 3.6;
    g.beginPath();
    g.moveTo(up[i], -52);
    g.lineTo(middle[i], -8);
    g.lineTo(low[i], 46);
    g.stroke();
  }
  // Cap, foot and tassel
  g.fillStyle = shine(-36, 36);
  shape([[-35, -51], [-35, -57], [35, -57], [35, -51]]);
  g.beginPath();
  g.moveTo(-31, -57);
  g.bezierCurveTo(-30, -76, -10, -76, -5, -90);
  g.lineTo(5, -90);
  g.bezierCurveTo(10, -76, 30, -76, 31, -57);
  g.fill();
  shape([[-31, 45], [31, 45], [31, 51], [-31, 51]]);
  shape([[-25, 51], [25, 51], [7, 64], [-7, 64]]);
  g.lineWidth = 3.4;
  g.beginPath();
  g.arc(0, -95, 5.4, 0, TAU);
  g.stroke();
  g.beginPath();
  g.arc(0, 68, 6, 0, TAU);
  g.fill();
  g.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    g.beginPath();
    g.moveTo(0, 72);
    g.quadraticCurveTo(i * 3, 84, i * 3.4, 98);
    g.stroke();
  }
}

/** A scrap of gold leaf. */
function flake(g: Ctx, x: number, y: number, size: number, turn: number, seed: number) {
  const roll = dice(seed);
  place(g, x, y, turn, size, () => {
    g.fillStyle = blend(g, -1, -1, 1, 1, [[0, "#fff3c4"], [0.45, "#e8ad3e"], [1, "#8a5110"]]);
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + roll(-0.3, 0.3);
      const r = roll(0.45, 1);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.62);
    }
    g.fill();
  });
}

function sunOf({ hero, floor, shape, w }: Stage) {
  const x = w / 2;
  if (floor !== null) return { x, y: hero.y + hero.h * 0.5, r: hero.w * (shape === "link" ? 0.6 : 0.69) };
  return shape === "link" ? { x, y: hero.y + hero.h / 2, r: hero.h * 0.5 } : { x, y: hero.y + hero.h * (hero.w > hero.h * 0.78 ? 0.52 : 0.42), r: hero.h * 0.45 }; // A closed card has a name above it, clear of the petals.
}

export const golden: MoodSet = {
  below: true,
  stand: 118,
  shadow: "#0d0202",
  lettering: () => ({
    face: "classic",
    // Every line of the heading shines from its own top to its own foot.
    title: (g, a, lines) => blend(g, 0, a.y, 0, a.y + a.h, Array.from({ length: lines }, (_, i) => LETTERS.map(([at, c]): Stops[number] => [(i + at) / lines, c])).flat()),
    call: (g, a) => blend(g, a.x, 0, a.x + a.w, 0, [[0, "#f3bf52"], [0.3, "#fff0bd"], [0.55, "#f0b949"], [0.8, "#ffe9a8"], [1, "#eeb545"]]),
    text: "#fff0d6",
    soft: "#e6c79c",
    shadow: "#140302",
    hush: "#1c0705",
  }),
  behind(stage) {
    const { w, h, hero, floor, calm, keep, lanterns, shape } = stage;
    const { x, y, r } = sunOf(stage);
    const roll = dice(23);
    const faint = lanterns === 0;
    // Lanterns hang in pairs, the same on both sides, and leave the middle of the sun free.
    const half = { x: 74, y: shape === "status" ? 118 : 96, w: w / 2 - 134, h: (floor ?? h * 0.6) - 180 };
    const middle = { x: x - r * 0.66, y: y - r * 1.02, w: r * 1.32, h: r * 2 };
    const count = faint ? 3 : Math.min(40, lanterns);
    const pairs = spread(Math.ceil(count / 2), half, [hero, middle, ...calm], roll, shape === "link" ? [18, 66] : [24, 118]);
    const lights = pairs.flatMap((l) => [l, { ...l, x: w - l.x, turn: -l.turn }]).slice(0, count);
    const lamp = stamps<"brass">(110, 210, brass);
    return [
      {
        draw: keep((g) => {
          softly(g, 0, 0, w, h, (s) => {
            s.fillStyle = blend(s, 0, 0, 0, h, [[0, "#1e0805"], [0.45, "#3d130b"], [0.72, "#270a07"], [1, "#120403"]]);
            s.fillRect(0, 0, w, h);
            lit(s, () => {
              glow(s, x, y, r * 2.7, "#b8561a", 0.5);
              glow(s, x, y, r * 1.8, "#ff9c2e", 0.34);
            });
          });
          engrave(g, w, h);
          sun(g, x, y, r, Math.hypot(w, h) * 0.56);
          if (shape === "status") lotus(g, w / 2, h + 96, 290);
        }),
      },
      { draw: keep((g) => frame(g, w, h, shape === "link" ? 16 : 28)) },
      ...lights.map((l, i): Part => ({
        at: [0.4 + (i / lights.length) * 2.4, 2.6 + (i / lights.length) * 3.2],
        draw(g, p, rest) {
          if (p <= 0) return;
          // Let down from above on a thin chain, and still swinging a little.
          const size = l.size / 100;
          const drop = mix(-l.size * 1.4, l.y, settle(p));
          const swing = (Math.sin(rest * 1.1 + l.phase) - Math.sin(l.phase)) * 0.02;
          place(g, l.x, 0, swing, 1, () => {
            g.strokeStyle = fade("#e8ad3e", 0.35 + l.depth * 0.4);
            g.lineWidth = 0.9 + l.depth * 1.1;
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(0, drop - 100 * size);
            g.stroke();
            lit(g, () => glow(g, 0, drop, l.size * 1.7, "#ff9f35", (faint ? 0.16 : 0.34) + l.depth * 0.14));
            g.globalAlpha = faint ? 0.5 : clamp(0.7 + l.depth * 0.5);
            lamp(g, "brass", 0, drop, size);
          });
        },
      })),
      ...(floor === null ? [] : [{ draw: keep((g: Ctx) => podium(g, x, floor, hero.w / 401)) }]),
    ];
  },
  before(stage) {
    const { w, h, keep, calm, hero, shape } = stage;
    const { x, y, r } = sunOf(stage);
    return [
      {
        draw: keep((g) => {
          const roll = dice(61);
          const quiet = [...calm, hero];
          for (let i = 0; i < 90; i++) {
            const [fx, fy, size] = [roll(0, w), roll(0, h), roll(2, 9)];
            const turn = roll(0, 3);
            if (quiet.some((a) => fx > a.x - 14 && fx < a.x + a.w + 14 && fy > a.y - 14 && fy < a.y + a.h + 14)) continue;
            flake(g, fx, fy, size, turn, i + 1);
          }
          // Glints where the light meets the rim
          for (const [a, far, size] of [[-2.42, 1, 0.13], [-0.66, 1.02, 0.09], [-1.9, 1.13, 0.05], [-1.1, 1.1, 0.06]]) sparkle(g, x + Math.cos(a) * r * far, y + Math.sin(a) * r * far, r * size, "#fff3cf");
          if (shape === "status") for (let i = 0; i < 18; i++) bokeh(g, roll(-20, w + 20), h - roll(0, 1) ** 1.5 * 330, roll(14, 52), ["#ffb648", "#ffd98a", "#e8821f"][i % 3], roll(0.06, 0.2));
        }),
      },
    ];
  },
};
