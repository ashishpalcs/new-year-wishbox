/** Shared shading for all illustrations. Light always falls from the top left. */
const LINEAR: Record<string, string[]> = {
  gold: ["#fff0b8", "#f3b93f", "#a86510"],
  red: ["#ff7a5c", "#d43326", "#7c120f"],
  rose: ["#ffc6c4", "#e8718a", "#973052"],
  cream: ["#ffffff", "#fbe8c6", "#cfa76a"],
  green: ["#8fc66b", "#3f8a43", "#17491f"],
  wood: ["#c98245", "#8a4a20", "#4a210c"],
  foil: ["#a5650f", "#f0b942", "#fff6cf", "#e2a231", "#8a5210"],
  clay: ["#f2ab74", "#c8652f", "#7b2d12"],
  wine: ["#a42d3a", "#651622", "#2f080e"],
  rani: ["#ff9db4", "#d42e68", "#7d103b"],
};
const BALL: Record<string, string[]> = {
  ball: ["#fff3bd", "#f7a62b", "#a84d08"],
  pearl: ["#ffffff", "#ffe9c0", "#d59b4f"],
  petal: ["#ffd9c9", "#ee6a57", "#8f1e22"],
  bloom: ["#fff2ad", "#f6b32c", "#b85e08"],
  blush: ["#fff0ee", "#f29aa6", "#a8405f"],
  moon: ["#fffef2", "#ffedb8", "#f3bd59"],
  face: ["#fff4b0", "#ffce4a", "#ee8d1f"],
  fur: ["#eebc88", "#b97440", "#74401f"],
};
/** Top to bottom, or from the middle outwards: offset, colour, opacity. */
const FADES: Record<string, [number, string, number][]> = {
  // Paper lit by a flame below it.
  lamp: [[0, "#c93a1c", 1], [0.45, "#f5832a", 1], [0.85, "#ffcf5e", 1], [1, "#fff3b0", 1]],
  chai: [[0, "#dd9c60", 1], [0.5, "#b56a31", 1], [1, "#7a3c15", 1]],
  cloud: [[0, "#fffdf6", 1], [0.6, "#ffefd2", 0.95], [1, "#f7cf96", 0.5]],
  // Laid over any colour: a glint, and a shadow.
  shine: [[0, "#ffffff", 0.75], [1, "#ffffff", 0]],
  shade: [[0, "#4a1a06", 0], [1, "#4a1a06", 0.5]],
  shadeup: [[0, "#4a1a06", 0.5], [1, "#4a1a06", 0]],
};
const stops = (c: string[]) => c.map((color, i) => <stop key={i} offset={i / (c.length - 1)} stopColor={color} />);
const fades = (f: [number, string, number][]) => f.map(([at, color, opacity]) => <stop key={at} offset={at} stopColor={color} stopOpacity={opacity} />);

/** Goes inside the <defs> of any svg that uses the drawings. */
export function Defs() {
  return (
    <>
      {Object.entries(LINEAR).map(([k, c]) => (
        <linearGradient key={k} id={`a-${k}`} x1="0" y1="0" x2="1" y2="1">
          {stops(c)}
        </linearGradient>
      ))}
      {Object.entries(BALL).map(([k, c]) => (
        <radialGradient key={k} id={`a-${k}`} cx=".35" cy=".3" r=".8">
          {stops(c)}
        </radialGradient>
      ))}
      {Object.entries(FADES).map(([k, f]) => (
        <linearGradient key={k} id={`a-${k}`} x1="0" y1="0" x2="0" y2="1">
          {fades(f)}
        </linearGradient>
      ))}
      <radialGradient id="a-glow">
        {fades([[0, "#fff3c4", 0.95], [0.4, "#ffc04a", 0.45], [1, "#ff8a2a", 0]])}
      </radialGradient>
      <radialGradient id="a-ember">
        {fades([[0, "#fff0bd", 1], [0.08, "#ffd277", 0.85], [0.3, "#ff9a35", 0.34], [1, "#f0641c", 0]])}
      </radialGradient>
      <radialGradient id="a-bubble">
        {fades([[0, "#ffe9b8", 0.12], [0.6, "#ffeec8", 0.24], [0.88, "#fffaec", 0.75], [0.95, "#e0a94f", 0.9], [1, "#b9782a", 0.9]])}
      </radialGradient>
    </>
  );
}

/* Helpers that write short path text, so that many shapes become one light element. */

// The tiny extra makes the server and every phone round a value that lies exactly between two steps the same way.
export const round = (v: number) => Math.round(v * 10 + 1e-6) / 10;
/** Numbers for a path: one decimal, and a space only where it is needed. */
const text = (...values: number[]) => values.map((v) => String(round(v)).replace(/^(-?)0\./, "$1.")).reduce((a, v) => a + (v[0] === "-" ? "" : " ") + v);
/** The point r away from x, y. `turn` runs clockwise from the top: 0 is up, .25 is right. */
export const polar = (x: number, y: number, r: number, turn: number) => [x + r * Math.sin(turn * 2 * Math.PI), y - r * Math.cos(turn * 2 * Math.PI)];
/** `count` pieces of a path, spread over a full turn or part of one. */
export const around = (count: number, piece: (turn: number, i: number) => string, from = 0, to = 1) =>
  Array.from({ length: count }, (_, i) => piece(from + ((to - from) * i) / count, i)).join("");
/** A line through points: "l" straight, "q" with one bend before each point, "c" with two. Written relative, which is shorter. */
export const line = (kind: "l" | "q" | "c", [start, ...rest]: number[][]) => {
  const size = { l: 1, q: 2, c: 3 }[kind];
  let [x, y] = start.map(round);
  const steps = rest.map(([px, py], i) => {
    const step = [round(px) - x, round(py) - y];
    if (i % size === size - 1) [x, y] = [round(px), round(py)];
    return step;
  });
  return `M${text(...start)}${kind}${text(...steps.flat())}`;
};
/** Dots for a stroke with round ends: the stroke width is their size. */
export const dots = (at: number[][]) => at.map(([x, y]) => `M${text(x, y)}h.01`).join("");
/** Circles, each as one long arc that all but meets itself. */
export const circles = (at: number[][], r: number) => at.map(([x, y]) => `M${text(x, y - r)}a${r} ${r} 0 1 0 .1 0`).join("");
/** Dashes that put `count` round dots on a circle. */
export const beads = (r: number, count: number) => `.1 ${((2 * Math.PI * r) / count - 0.1).toFixed(3)}`;
/** Petals between two distances from the middle. `wide` is half a petal in turns; `soft` rounds the tip. */
export const petals = (x: number, y: number, r0: number, r1: number, count: number, wide: number, soft = false, from = 0, to = 1) =>
  around(count, (t) => {
    const at = (r: number, side: number) => polar(x, y, r, t + wide * side), waist = r0 + (r1 - r0) * 0.55;
    return (soft
      ? line("c", [at(r0, 0), at(waist, -1), at(r1, -0.8), at(r1, 0), at(r1, 0.8), at(waist, 1), at(r0, 0)])
      : line("q", [at(r0, 0), at(waist, -1.3), at(r1, 0), at(waist, 1.3), at(r0, 0)])) + "z";
  }, from, to);
