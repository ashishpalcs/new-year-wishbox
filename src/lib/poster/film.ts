import type { Piece } from "./card";
import { firework, sparkle, type Burst } from "./lights";
import { blend, clamp, dice, fade, glow, lit, mix, place, round, settle, sheet, smooth, stamps, type Ctx } from "./paint";
import type { Film, Laid, Part, Stage } from "./stage";

/** How the pictures come alive. Times are in seconds of the story, see `Part`. */

/** From here on nothing moves: the video ends as the finished picture. */
export const STILL = 10.2;
export const END = 11.2;

const hill = (p: number) => Math.sin(Math.PI * clamp(p));

/** A piece with its shadow painted in, because canvas shadows are slow. */
function lifted({ canvas, w, h }: Piece, scale: number, shadow: number): Piece {
  const edge = 90;
  const g = sheet(w + edge * 2, h + edge * 2, scale);
  g.translate(edge, edge);
  g.shadowColor = fade("#120203", shadow);
  g.shadowBlur = 46 * scale;
  g.shadowOffsetY = 24 * scale;
  g.drawImage(canvas, 0, 0, w, h);
  return { canvas: g.canvas, w: w + edge * 2, h: h + edge * 2 };
}
const put = (g: Ctx, { canvas, w, h }: Piece, x: number, y: number, turn = 0, size = 1) => place(g, x, y, turn, size, () => g.drawImage(canvas, -w / 2, -h / 2, w, h));

/** A band of light that runs over a card once. The card is w by h around 0,0. */
function glint(g: Ctx, w: number, h: number, p: number) {
  if (p <= 0 || p >= 1) return;
  const x = mix(-w * 1.1, w * 1.1, smooth(p));
  g.save();
  round(g, -w / 2, -h / 2, w, h, [w * 0.012, w * 0.032, w * 0.032, w * 0.012]);
  g.clip();
  g.transform(1, 0, -0.42, 1, x, 0);
  lit(g, () => {
    g.fillStyle = blend(g, -w * 0.22, 0, w * 0.22, 0, [[0, "#ffe9b000"], [0.4, "#ffe9b03d"], [0.5, "#fff8e28c"], [0.6, "#ffe9b03d"], [1, "#ffe9b000"]]);
    g.fillRect(-w * 0.22, -h / 2, w * 0.44, h);
  });
  g.restore();
  sparkle(g, w * 0.33, -h * 0.38, w * 0.13 * hill(p * 1.5 - 0.5), "#fff3cf");
}

/** A cover turning on its left edge like a door, seen from the front. It lies around 0,0. */
function swing(g: Ctx, { canvas, w, h }: Piece, angle: number, paper: string, aside: number) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const at = (u: number) => {
    const near = 2600 / (2600 - u * w * s);
    return [(-w / 2 + aside + u * w * c) * near, (h / 2) * near] as const;
  };
  const [x0, y0] = at(0);
  const [x1, y1] = at(1);
  const door = () => {
    g.beginPath();
    g.moveTo(x0, -y0);
    g.lineTo(x1, -y1);
    g.lineTo(x1, y1);
    g.lineTo(x0, y0);
    g.closePath();
  };
  if (c > 0) {
    // Narrow strips, each a little taller than the one before. Wider ones would show as steps.
    for (let i = 0; i < canvas.width; i += 4) {
      const [a, up] = at(i / canvas.width);
      const [b] = at(Math.min(1, (i + 4) / canvas.width));
      g.drawImage(canvas, i, 0, Math.min(4, canvas.width - i), canvas.height, a, -up, b - a + 1, up * 2);
    }
    door();
    g.fillStyle = blend(g, x0, 0, x1, 0, [[0, fade("#2a0806", 0.5 * s)], [1, fade("#2a0806", 0.16 * s)]]);
  } else {
    door();
    g.fillStyle = paper;
    g.fill();
    g.fillStyle = blend(g, x0, 0, x1, 0, [[0, fade("#5a1e08", 0.26)], [1, fade("#5a1e08", 0.04 + 0.14 * s)]]);
  }
  g.fill();
}

export const film = (scale: number): Film => ({
  shake: (still, x, floor, hero) => ({
    at: [1.9, 3.5],
    draw(g, p) {
      const wild = hill(p);
      if (wild < 0.001) return still(g);
      lit(g, () => glow(g, x, floor - hero.h * 0.5, hero.h * 1.05, "#ffb648", 0.55 * wild));
      g.save();
      g.translate(x, floor - Math.abs(Math.sin(p * Math.PI * 5)) * 22 * wild);
      g.rotate(Math.sin(p * Math.PI * 10) * 0.026 * wild);
      g.translate(-x, -floor);
      still(g);
      lit(g, () => glow(g, x, floor - hero.h * 0.72, hero.h * 0.5, "#ffe2a0", 0.5 * wild ** 2, 0.55));
      g.restore();
      for (const [dx, dy, size, late] of [[-0.36, 0.78, 62, 0.1], [0.34, 0.86, 78, 0.24], [0.42, 0.34, 48, 0.36], [-0.44, 0.36, 44, 0.3], [0.02, 0.98, 56, 0.42]]) {
        const own = hill((p - late) / 0.5);
        if (own > 0) sparkle(g, x + dx * hero.w, floor - dy * hero.h, size * own);
      }
    },
  }),

  open({ closed, blank, paper, pieces, y }) {
    const x = 540;
    const front = lifted(closed, scale, 0.6);
    const bare = lifted(blank, scale, 0.6);
    const letter = pieces[pieces.length - 1];
    const top = lifted(letter.piece, scale, 0.6);
    // Under the closed cover lies an empty page of the same size. It becomes the letter.
    const page: Part = {
      at: [2.7, 3.7],
      draw(g, p) {
        const t = smooth(p);
        const [w, h] = [mix(closed.w, letter.piece.w, t), mix(closed.h, letter.piece.h, t)];
        const seen = p >= 1 ? 1 : smooth((p - 0.35) / 0.6);
        place(g, mix(x, letter.x, t), mix(y, letter.y, t), letter.turn * t, 1, () => {
          if (seen < 1) g.drawImage(bare.canvas, (-w / 2) * (bare.w / closed.w), (-h / 2) * (bare.h / closed.h), w * (bare.w / closed.w), h * (bare.h / closed.h));
          g.globalAlpha = seen;
          g.drawImage(top.canvas, (-w / 2) * (top.w / letter.piece.w), (-h / 2) * (top.h / letter.piece.h), w * (top.w / letter.piece.w), h * (top.h / letter.piece.h));
        });
      },
    };
    const door: Part = {
      at: [1.35, 3],
      draw(g, p) {
        if (p >= 1) return;
        const t = smooth(p);
        const angle = t * 3.05;
        place(g, x, y, -0.03 * (1 - smooth(p * 3)), 1, () => {
          if (p <= 0) return g.drawImage(front.canvas, -front.w / 2, -front.h / 2, front.w, front.h);
          g.fillStyle = fade("#5a1e08", 0.17 * clamp((Math.cos(angle) + 1) / 2));
          g.fillRect(-closed.w / 2, -closed.h / 2, closed.w, closed.h);
          swing(g, closed, angle, paper, -260 * smooth((p - 0.62) / 0.38));
        });
      },
    };
    return [
      ...pieces.slice(0, -1).map(({ piece, x: px, y: py, turn }): Part => {
        const own = lifted(piece, scale, 0.6);
        return {
          at: [2.75, 3.95],
          draw(g, p) {
            const t = settle(p);
            if (p > 0) put(g, own, mix(x, px, t), mix(y, py, t), turn * t, mix(0.7, 1, t));
          },
        };
      }),
      page,
      door,
      { at: [0.25, 1.35], draw: (g, p) => place(g, x, y, -0.03, 1, () => glint(g, closed.w, closed.h, p)) },
    ];
  },

  closed(pieces) {
    const [cover, ...more] = pieces;
    const pose = ({ x, y, turn }: Laid, rest: number) => [x, y + Math.sin(rest * 1.15) * 9, turn + Math.sin(rest * 0.8) * 0.012] as const;
    const float = (laid: Laid): Part => {
      const own = lifted(laid.piece, scale, laid === cover ? 0.72 : 0.6);
      return { draw: (g, _, rest) => put(g, own, ...pose(laid, rest)) };
    };
    const shine = (from: number): Part => ({ at: [from, from + 1.3], draw: (g, p, rest) => place(g, ...pose(cover, rest), 1, () => glint(g, cover.piece.w, cover.piece.h, p)) });
    return [float(cover), shine(0.3), shine(4.4), ...more.map(float)];
  },

  drop: (piece, x, y, turn) => {
    const own = lifted(piece, scale, 0.6);
    return {
      at: [7.5, 8.3],
      draw(g, p) {
        if (p <= 0) return;
        g.save();
        g.globalAlpha = clamp(p * 3);
        put(g, own, x, y, turn * mix(-2, 1, settle(p)), mix(1.35, 1, settle(p)));
        g.restore();
      },
    };
  },

  finale: (stage, mood) => [...(mood === "golden" ? rockets(stage) : []), ...(mood === "festive" ? [confetti(stage)] : [])],
  sparks: (stage, mood) => (mood === "festive" ? [] : [embers(stage, mood === "pearl")]),
});

/** Golden fireworks that fade away again before the picture stands still. */
const rockets = ({ w, h, shape }: Stage): Part[] =>
  ([
    { x: w * 0.2, y: h * 0.15, r: 270, seed: 3, kind: "crown", colors: ["#ff9a3a", "#ffc861", "#fff6d6"], at: 5.6 },
    { x: w * 0.83, y: h * 0.2, r: 230, seed: 8, kind: "crown", colors: ["#e8571f", "#ffb04a", "#fff0c4"], at: 6.5 },
    { x: w * 0.5, y: h * (shape === "chat" ? 0.12 : 0.09), r: 200, seed: 5, kind: "peony", colors: ["#ff9a3a", "#ffd97a", "#fff6d6"], at: 7.3 },
  ] as (Burst & { at: number })[]).map((b) => ({ at: [b.at, b.at + 2.6], draw: (g, p) => p < 1 && firework(g, { ...b, alpha: 1 - smooth((p - 0.45) / 0.55) }, Math.min(1, p * 1.6)) }));

/** Sparks that rise around the hero. All have gone out when the picture stands still. */
function embers({ hero, h }: Stage, light: boolean): Part {
  const roll = dice(88);
  const stamp = stamps<"spark">(40, 40, (g) => {
    glow(g, 0, 0, 20, light ? "#d08a1c" : "#ffb23e", 0.9);
    glow(g, 0, 0, 7, light ? "#f6c453" : "#fff3cf", 1);
  });
  const all = Array.from({ length: 64 }, () => ({ x: hero.x + roll(-0.08, 1.08) * hero.w, y: hero.y + roll(0.45, 1.05) * hero.h, up: roll(0.3, 0.75) * h * 0.62, late: roll(0, 0.52), size: roll(0.5, 1.7), phase: roll(0, 6.28) }));
  return {
    at: [5.4, STILL - 0.2],
    draw(g, p) {
      if (p <= 0 || p >= 1) return;
      g.save();
      for (const s of all) {
        const t = (p - s.late) / 0.48;
        if (t <= 0 || t >= 1) continue;
        g.globalAlpha = Math.min(1, t * 6, (1 - t) * 1.8) * (0.72 + 0.28 * Math.sin(t * 26 + s.phase));
        stamp(g, "spark", s.x + Math.sin(t * 5 + s.phase) * 26, s.y - s.up * t, s.size);
      }
      g.restore();
    },
  };
}

/** Paper confetti thrown up from both sides. */
function confetti({ w, h }: Stage): Part {
  const roll = dice(41);
  const colors = ["#d3245f", "#f6c453", "#fff4e0", "#db4a18", "#2f7d46"];
  const all = Array.from({ length: 90 }, (_, i) => ({ side: i % 2 ? 1 : -1, out: roll(0.1, 0.62) * w, up: roll(0.4, 0.98) * h * 0.8, late: roll(0, 0.4), size: roll(15, 30), spin: roll(6, 16), color: colors[i % 5] }));
  return {
    at: [5.5, STILL - 0.2],
    draw(g, p) {
      if (p <= 0 || p >= 1) return;
      for (const c of all) {
        const t = (p - c.late) / 0.6;
        if (t <= 0 || t >= 1) continue;
        const x = c.side < 0 ? -10 : w + 10;
        g.save();
        g.globalAlpha = Math.min(1, (1 - t) * 3);
        g.translate(x - c.side * c.out * settle(t * 1.4), h * 0.86 - c.up * Math.sin(Math.min(1, t * 1.25) * 2.2) + h * 0.12 * t);
        g.rotate(t * c.spin);
        g.scale(1, Math.cos(t * c.spin * 1.7));
        g.fillStyle = c.color;
        g.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.66);
        g.restore();
      }
    },
  };
}
