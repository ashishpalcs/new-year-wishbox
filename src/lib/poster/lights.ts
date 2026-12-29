import { blend, clamp, dice, fade, glow, lit, mix, stamps, type Ctx, type Dice } from "./paint";
import { touches, type Area } from "./stage";

const PAPER = {
  amber: ["#a8300f", "#ee7a22", "#ffc75c", "#fff0b4"],
  red: ["#7f1410", "#d8401f", "#ff9c42", "#ffe6a2"],
  rose: ["#8f2845", "#e2667a", "#ffb489", "#ffeec0"],
};
export type Paper = keyof typeof PAPER;

/** A paper sky lantern around 0,0, about 100 wide and 124 high, lit by the flame below. */
export function lantern(g: Ctx, paper: Paper = "amber") {
  const [top, middle, low, hot] = PAPER[paper];
  g.save();
  g.beginPath();
  g.moveTo(-33, -50);
  g.bezierCurveTo(-20, -65, 20, -65, 33, -50);
  g.bezierCurveTo(51, -34, 50, 14, 32, 52);
  g.bezierCurveTo(18, 59, -18, 59, -32, 52);
  g.bezierCurveTo(-50, 14, -51, -34, -33, -50);
  g.closePath();
  g.fillStyle = blend(g, 0, -62, 0, 58, [[0, top], [0.42, middle], [0.78, low], [1, hot]]);
  g.fill();
  g.clip();
  glow(g, 0, 40, 74, "#fff6cf", 0.95);
  // Paper panels, and the shade where they turn away.
  g.fillStyle = blend(g, -50, 0, 50, 0, [[0, fade(top, 0.75)], [0.24, fade(top, 0)], [0.76, fade(top, 0)], [1, fade(top, 0.85)]]);
  g.fillRect(-52, -70, 104, 135);
  g.lineWidth = 1.3;
  for (const k of [-0.62, -0.22, 0.22, 0.62]) {
    g.strokeStyle = fade(top, 0.34);
    g.beginPath();
    g.moveTo(k * 48, -62);
    g.bezierCurveTo(k * 80, -30, k * 78, 14, k * 50, 58);
    g.stroke();
  }
  g.strokeStyle = fade("#ffe2a8", 0.5);
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(-27, -55);
  g.bezierCurveTo(-12, -63, 8, -62, 20, -58);
  g.stroke();
  g.restore();
  g.fillStyle = fade(top, 0.9);
  g.beginPath();
  g.ellipse(0, 52, 32, 5.6, 0, 0, 7);
  g.fill();
  g.fillStyle = "#fff4bd";
  g.beginPath();
  g.ellipse(0, 52, 23, 3.4, 0, 0, 7);
  g.fill();
}

export type Light = { x: number; y: number; size: number; depth: number; turn: number; paper: Paper; phase: number };
/**
 * Places for lanterns: many small ones far away, a few near ones, none over
 * words or the hero, and never two on one spot.
 */
export function spread(count: number, area: Area, avoid: Area[], roll: Dice, sizes: [far: number, near: number]): Light[] {
  const out: Light[] = [];
  for (let i = 0; i < count; i++) {
    // Large ones first, so that they find room.
    const depth = count < 4 ? 0.5 - i * 0.16 : clamp(1 - (i + 0.5) / Math.min(count, 9), 0, 1) || roll(0, 0.24);
    const size = mix(sizes[0], sizes[1], depth ** 1.5) * roll(0.9, 1.1);
    let best: Light | null = null;
    let room = -1e9;
    for (let n = 0; n < 40; n++) {
      const spot = { x: roll(area.x, area.x + area.w), y: roll(area.y, area.y + area.h), size, depth, turn: roll(-0.13, 0.13), paper: (["amber", "amber", "red", "amber", "rose"] as const)[(i * 3 + 1) % 5], phase: roll(0, 6.28) };
      const own = { x: spot.x - size / 2, y: spot.y - size * 0.62, w: size, h: size * 1.24 };
      if (avoid.some((a) => touches(own, a, 6 + size * 0.12))) continue;
      const free = Math.min(400, ...out.map((o) => Math.hypot(o.x - spot.x, (o.y - spot.y) * 0.8) - (o.size + size) * 0.62));
      if (free > room) [best, room] = [spot, free];
    }
    if (best && room > -size * 0.2) out.push(best);
  }
  return out.sort((a, b) => a.size - b.size);
}
/** Paints glowing sky lanterns. */
export function lamps() {
  const stamp = stamps<Paper>(110, 136, lantern);
  return (g: Ctx, { x, y, size, depth, turn, paper }: Omit<Light, "phase">, shine = 1) => {
    lit(g, () => glow(g, x, y + size * 0.16, size * 1.55, "#ff9a3c", (0.3 + depth * 0.16) * shine));
    g.save();
    g.globalAlpha = clamp((0.62 + depth * 0.5) * shine);
    stamp(g, paper, x, y, size / 100, turn);
    g.restore();
  };
}

export type Burst = { x: number; y: number; r: number; seed: number; kind: "crown" | "peony" | "palm"; colors: [core: string, tail: string, tip: string]; alpha?: number };
/** A firework as a camera sees it with the shutter open: every spark leaves its whole path behind. */
export function firework(g: Ctx, { x, y, r, seed, kind, colors: [core, tail, tip], alpha = 1 }: Burst, p = 1) {
  if (p <= 0) return;
  const roll = dice(seed);
  const reach = 1 - (1 - p) ** 2.6;
  const count = { crown: 150, peony: 120, palm: 46 }[kind];
  const fall = { crown: 0.34, peony: 0.1, palm: 0.42 }[kind];
  const wide = Math.max(1.1, r / 170) * (kind === "palm" ? 1.9 : 1);
  lit(g, () => {
    g.lineCap = "round";
    glow(g, x, y, r * 1.6, core, 0.24 * alpha * Math.min(1, p * 3));
    glow(g, x, y, r * 0.42, tail, (0.3 + (1 - p) * 0.6) * alpha);
    glow(g, x, y, r * 0.1, tip, 0.8 * alpha);
    for (let i = 0; i < count; i++) {
      const a = roll(0, Math.PI * 2);
      const out = Math.sqrt(1 - roll(-0.96, 0.96) ** 2) * roll(0.86, 1.04);
      const shine = roll(0.5, 1) * alpha;
      const end = r * out * reach;
      const start = end * (kind === "peony" ? roll(0.5, 0.7) : roll(0.08, 0.26));
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      const drop = r * fall * reach * reach * out;
      const [x0, y0, x1, y1] = [x + dx * start, y + dy * start + drop * (start / r) ** 2, x + dx * end, y + dy * end + drop];
      const [cx, cy] = [x + dx * mix(start, end, 0.62), y + dy * mix(start, end, 0.62) + drop * 0.24];
      g.strokeStyle = blend(g, x0, y0, x1, y1, [[0, fade(core, 0)], [0.3, fade(core, 0.4 * shine)], [0.72, fade(tail, 0.85 * shine)], [1, fade(tip, shine)]]);
      g.lineWidth = wide * roll(0.55, 1.15);
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(cx, cy, x1, y1);
      g.stroke();
      if (i % 3 === 0 || kind !== "crown") {
        g.fillStyle = fade(tip, shine);
        g.beginPath();
        g.arc(x1, y1, wide * roll(0.9, 1.6), 0, 7);
        g.fill();
      }
    }
    // Loose glitter around the edge.
    for (let i = 0; i < count / 2; i++) {
      const a = roll(0, Math.PI * 2);
      const d = r * roll(0.55, 1.16) * reach;
      g.fillStyle = fade(tip, roll(0.2, 0.8) * alpha * p);
      g.beginPath();
      g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d + r * fall * 0.5 * reach, wide * roll(0.35, 0.8), 0, 7);
      g.fill();
    }
  });
}

/** A clay lamp standing on 0,0, about 100 wide. */
export function diya(g: Ctx) {
  lit(g, () => {
    glow(g, 0, -62, 150, "#ff8f2e", 0.5);
    glow(g, 0, 2, 120, "#ffa13d", 0.42, 0.3);
  });
  g.fillStyle = "#12030366";
  g.beginPath();
  g.ellipse(0, 1, 40, 7, 0, 0, 7);
  g.fill();
  g.fillStyle = blend(g, -46, -40, 34, 4, [[0, "#e0914a"], [0.42, "#a5562a"], [1, "#451a0c"]]);
  g.beginPath();
  g.moveTo(-50, -36);
  g.quadraticCurveTo(-46, 2, -16, 2);
  g.lineTo(16, 2);
  g.quadraticCurveTo(46, 2, 50, -36);
  g.quadraticCurveTo(0, -22, -50, -36);
  g.fill();
  g.fillStyle = "#5a2410";
  g.beginPath();
  g.ellipse(0, -35, 50, 8.5, 0, 0, 7);
  g.fill();
  g.fillStyle = blend(g, -40, 0, 40, 0, [[0, "#b8641c"], [0.5, "#ffd070"], [1, "#b8641c"]]);
  g.beginPath();
  g.ellipse(0, -34, 42, 5.6, 0, 0, 7);
  g.fill();
  g.fillStyle = "#ffd98a";
  for (let i = -4; i <= 4; i++) {
    g.beginPath();
    g.arc(i * 9.4, -18 + 5 * (1 - (i / 4.6) ** 2), 1.9, 0, 7);
    g.fill();
  }
  const flame = (w: number, h: number, stops: [number, string][]) => {
    g.fillStyle = blend(g, 0, -36 - h, 0, -36, stops);
    g.beginPath();
    g.moveTo(0, -36 - h);
    g.bezierCurveTo(w * 1.05, -36 - h * 0.48, w * 0.9, -36, 0, -35);
    g.bezierCurveTo(-w * 0.9, -36, -w * 1.05, -36 - h * 0.48, 0, -36 - h);
    g.fill();
  };
  flame(17, 62, [[0, "#ff8a1f"], [0.5, "#ffb52e"], [1, "#ff7a1a"]]);
  flame(9.5, 40, [[0, "#ffe58a"], [0.5, "#fffbe6"], [1, "#ffd25a"]]);
  lit(g, () => glow(g, 0, -56, 34, "#fff2c0", 0.7));
}

/** A four-pointed star of light. */
export function sparkle(g: Ctx, x: number, y: number, r: number, color = "#fff3cf", alpha = 1) {
  lit(g, () => {
    glow(g, x, y, r * 0.9, color, 0.5 * alpha);
    g.fillStyle = fade(color, alpha);
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      if (!i) g.moveTo(x + c * r, y + s * r);
      g.quadraticCurveTo(x + (c - s) * r * 0.07, y + (c + s) * r * 0.07, x - s * r, y + c * r);
    }
    g.fill();
  });
}
/** Round spots of light far out of focus. */
export function bokeh(g: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  lit(g, () => {
    const disc = g.createRadialGradient(x, y, 0, x, y, r);
    disc.addColorStop(0, fade(color, alpha * 0.55));
    disc.addColorStop(0.82, fade(color, alpha * 0.8));
    disc.addColorStop(0.92, fade(color, alpha));
    disc.addColorStop(1, fade(color, 0));
    g.fillStyle = disc;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  });
}
