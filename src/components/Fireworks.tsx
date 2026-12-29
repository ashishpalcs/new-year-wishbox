"use client";

import { useEffect, useRef } from "react";
import { music } from "@/lib/music";
import { FIGURE_STEP, FIGURES, sky } from "@/lib/sky";

type Point = [x: number, y: number];
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; drag: number; fall: number; rest: number; hue: number; light: number; crackle: boolean };
type Shell = { x: number; y: number; vx: number; vy: number; slow: number; fuse: number; hue: number; loud: boolean; dots?: Point[] };

// Amber, gold, orange, red, rose and leaf green. No blue.
const HUES = [44, 38, 24, 8, 345, 105];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

// Building a colour for every spark in every frame is slow, so each one is made once.
const inks = new Map<number, string>();
const ink = (hue: number, light: number) => {
  const l = Math.min(96, Math.round(light / 4) * 4);
  const key = hue * 100 + l;
  if (!inks.has(key)) inks.set(key, `hsl(${hue} 100% ${l}%)`);
  return inks.get(key)!;
};

/** Points along the strokes of a year, on a grid that is 90 high. */
function yearDots(year: number) {
  return String(year)
    .split("")
    .map((n, i) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", FIGURES[Number(n)]);
      const length = path.getTotalLength();
      return Array.from({ length: Math.round(length / 4.6) }, (_, k): Point => {
        const p = path.getPointAtLength(k * 4.6);
        return [p.x + i * FIGURE_STEP, p.y];
      });
    });
}

const GRAVITY = 90;
const LAUNCH = 260;

function createSky(canvas: HTMLCanvasElement, glow: HTMLElement, flight: HTMLElement, auto: boolean) {
  const g = canvas.getContext("2d");
  const parent = canvas.parentElement;
  if (!g || !parent) return;

  let w = 0;
  let h = 0;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.lineCap = "round";
  };
  resize();

  const shells: Shell[] = [];
  const sparks: Spark[] = [];
  // The browser tells later on whether the canvas is in view, but a show may begin at once.
  const now = canvas.getBoundingClientRect();
  let inView = now.width > 0 && now.bottom > 0 && now.top < innerHeight;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let quietSince = 0;
  let showEnds = 0;
  let next = 0;
  let boomed = -1;
  // Slow phones get half the sparks, decided once from the first frames.
  let frames = 0;
  let spent = 0;
  let share = 1;

  const spark = (s: Partial<Spark> & Pick<Spark, "x" | "y" | "vx" | "vy" | "hue">) => {
    if (sparks.length < 900 * share) sparks.push({ age: 0, life: 1.5, size: 1.6, drag: 1.7, fall: 1, rest: 0, light: 62, crackle: false, ...s });
  };
  /** Sends a rocket from one point to another. It slows down on the way and bursts as it stops. */
  const shoot = (x0: number, y0: number, x: number, y: number, more: Partial<Shell> = {}, seconds = Math.sqrt((2 * Math.max(40, y0 - y)) / LAUNCH)) => {
    const vy = (2 * (y0 - y)) / seconds;
    shells.push({ x: x0, y: y0, vx: (x - x0) / seconds, vy: -vy, slow: vy / seconds, fuse: seconds * 0.97, hue: pick(HUES), loud: false, ...more });
    run();
  };
  /** Not drawn on the canvas, because the fading trails would leave a ring of it behind. */
  const flash = (x: number, y: number, r: number) => {
    const el = document.createElement("i");
    el.className = "sky-flash";
    el.style.cssText = `left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px`;
    glow.append(el);
    el.animate({ opacity: [0.5, 0.16, 0] }, 520).onfinish = () => el.remove();
  };
  const boom = () => {
    if (clock - boomed < 0.3) return;
    boomed = clock;
    try {
      music.boom();
    } catch {}
  };

  const burst = ({ x, y, hue, loud, dots }: Shell) => {
    const grand = clock < showEnds;
    if (loud || grand) boom();
    flash(x, y, Math.min(w, 700) * (grand ? 0.42 : 0.3));
    if (dots) {
      // Drag brings each spark to rest at its place in the figure. Later they all fall like golden rain.
      for (const [dx, dy] of dots)
        spark({ x, y, vx: (dx - x) * 4, vy: (dy - y) * 4, hue: Math.round(between(38, 48)), drag: 4, rest: between(3.6, 4.8), life: between(5, 6.4), size: 3.6, light: 60 });
      return;
    }
    const power = Math.min(w, 760) * (grand ? between(0.4, 0.6) : between(0.26, 0.4));
    const kind = pick(["peony", "peony", "willow", "ring", "crackle"]);
    const n = (kind === "ring" ? 44 : grand ? 95 : 64) * share;
    const second = pick(HUES);
    const flat = between(0.3, 0.9);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      if (kind === "ring") {
        const t = (i / n) * Math.PI * 2;
        spark({ x, y, vx: Math.cos(t) * power, vy: Math.sin(t) * power * flat, hue, life: between(1.2, 1.6) });
        continue;
      }
      // Even spread over a sphere, seen from the front.
      const r = Math.sqrt(1 - between(-1, 1) ** 2) * between(0.88, 1);
      const willow = kind === "willow";
      spark({
        x, y,
        vx: Math.cos(a) * r * power * (willow ? 0.75 : 1),
        vy: Math.sin(a) * r * power * (willow ? 0.75 : 1),
        hue: willow ? 42 : i % 3 ? hue : second,
        life: willow ? between(2.2, 3) : between(1.1, 1.9),
        drag: willow ? 1.3 : 1.8,
        size: willow ? 1.3 : 1.7,
        crackle: kind === "crackle",
      });
    }
  };

  const anywhere = () => shoot(between(w * 0.2, w * 0.8), h, between(w * 0.1, w * 0.9), h * between(0.1, 0.42));

  const draw = (t: number) => {
    frame = requestAnimationFrame(draw);
    const gone = last ? t - last : 16;
    const dt = Math.min(gone / 1000, 0.04);
    last = t;
    clock += dt;
    if (frames < 40 && gone < 250) {
      spent += gone;
      if (++frames === 40 && spent / 40 > 20) share = 0.5;
    }

    // Fade the last frame instead of clearing it, which leaves light trails.
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 9)})`;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";

    if (clock < showEnds && clock > next && sparks.length < 700 * share) {
      anywhere();
      if (Math.random() < 0.45) anywhere();
      next = clock + between(0.4, 0.95);
      if (next > showEnds) for (let i = 0; i < 4; i++) anywhere();
    }

    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i];
      const { x, y } = s;
      s.vy += s.slow * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.fuse -= dt;
      g.strokeStyle = ink(40, 80);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(s.x, s.y);
      g.stroke();
      if (Math.random() < 0.5) spark({ x, y, vx: between(-10, 10), vy: between(0, 30), hue: 36, life: 0.5, size: 0.9 });
      if (s.fuse > 0) continue;
      shells.splice(i, 1);
      burst(s);
    }

    let kept = 0;
    for (const s of sparks) {
      s.age += dt;
      const left = 1 - s.age / s.life;
      if (left <= 0) continue;
      sparks[kept++] = s;
      const { x, y } = s;
      const k = Math.exp(-s.drag * dt);
      s.vx *= k;
      s.vy = s.vy * k + (s.age > s.rest ? GRAVITY * s.fall * dt : 0);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      // White-hot at first, then its own colour, then embers.
      const light = s.light + Math.max(0, 0.18 - s.age) * 200;
      const flicker = s.crackle && left < 0.55 ? (Math.random() < 0.35 ? 1.6 : 0.1) : left < 0.3 ? between(0.5, 1) : 1;
      // A spark that stands still is painted on the same spot again and again, so it needs much less paint to stay golden.
      const still = s.rest > 0 && s.age > 0.8 && s.age < s.rest;
      g.globalAlpha = still ? between(0.08, 0.26) : Math.min(1, left * 1.7) * Math.min(1, flicker);
      g.strokeStyle = ink(s.hue, light);
      g.lineWidth = s.size * (flicker > 1 ? 1.6 : 1) * (0.5 + left / 2);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(s.x + 0.01, s.y);
      g.stroke();
    }
    sparks.length = kept;

    // Rest once the air is clear and the last trails are gone.
    if (shells.length || sparks.length || clock < showEnds) quietSince = clock;
    else if (clock - quietSince > 0.8) stop();
  };

  const seen = () => inView && !document.hidden && w > 0;
  const run = () => {
    if (frame || !seen()) return;
    last = 0;
    quietSince = clock;
    frame = requestAnimationFrame(draw);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    g.clearRect(0, 0, w, h);
  };
  /** Leaves nothing in the air, for example when the page is hidden. */
  const drop = () => {
    stop();
    shells.length = sparks.length = 0;
    showEnds = 0;
  };

  /** Where rockets and lanterns of the show come from: the top of the box, or else the foot of the sky. */
  const origin = () => {
    const me = canvas.getBoundingClientRect();
    const box = parent.querySelector(".wb")?.getBoundingClientRect();
    return box?.width ? { x: box.left + box.width / 2 - me.left, y: box.top + box.height * 0.42 - me.top } : { x: w / 2, y: h };
  };

  const remove = sky.add({
    seen,
    rocket: anywhere,
    show(year, place) {
      const me = canvas.getBoundingClientRect();
      const from = origin();
      // Without a given place the year stands between the top of the scene and the box.
      const room = { top: Math.max(0, parent.getBoundingClientRect().top - me.top), bottom: Math.min(from.y, h * 0.6) };
      const across = String(year).length * FIGURE_STEP - 10;
      const scale = place ? place.width / across : Math.min((w * 0.84) / across, 1.9, (room.bottom - room.top) / 105);
      const left = place ? place.left - me.left : (w - across * scale) / 2;
      const up = place ? place.top - me.top : (room.top + room.bottom) / 2 - 45 * scale;
      yearDots(year).forEach((dots, i) =>
        shoot(from.x, Math.max(from.y, up + 90 * scale + 40), left + (28 + i * FIGURE_STEP) * scale, up + 45 * scale, { hue: 44, loud: true, dots: dots.map(([x, y]) => [left + x * scale, up + y * scale]) }, 0.75 + i * 0.13),
      );
      showEnds = clock + 11;
      next = clock + 2.2;
    },
    lantern() {
      const from = origin();
      const box = flight.getBoundingClientRect();
      const me = canvas.getBoundingClientRect();
      const y = from.y + me.top - box.top;
      const el = document.createElement("i");
      el.className = "lantern";
      el.style.left = `${from.x + me.left - box.left}px`;
      el.style.top = `${y}px`;
      flight.append(el);
      const side = between(-1, 1);
      const reach = Math.min(box.width * 0.34, 260) * side;
      const at = (part: number, x: number, scale: number) => `translate3d(${reach * x}px, ${-part * (y + 60)}px, 0) scale(${scale})`;
      const flightTime = between(5200, 7600);
      el.animate(
        [
          { transform: at(0, 0, 0.2), opacity: 0 },
          { transform: at(0.07, 0.05, 0.7), opacity: 1, offset: 0.12 },
          { transform: at(0.36, 0.75, 1), offset: 0.45 },
          { transform: at(0.68, 0.6, 0.95), offset: 0.74 },
          { transform: at(1, 1, 0.85), opacity: 1 },
        ],
        { duration: flightTime, easing: "linear" },
      ).onfinish = () => el.remove();
    },
  });

  // A tap on the scene sends a rocket to that spot.
  const tap = (e: MouseEvent) => {
    if (shells.length > 6 || !(e.target instanceof Element) || e.target.closest("a, button, input, label, select, textarea")) return;
    const me = canvas.getBoundingClientRect();
    const x = e.clientX - me.left;
    shoot(x, h, x, Math.min(h * 0.75, Math.max(30, e.clientY - me.top)), { loud: true });
  };
  parent.addEventListener("click", tap);

  const update = () => (seen() ? run() : drop());
  const views = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    update();
  });
  views.observe(canvas);
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  document.addEventListener("visibilitychange", update);

  // On the home page the sky has a rocket of its own now and then.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const again = (wait: number) => {
    timer = setTimeout(() => {
      if (seen()) anywhere();
      again(between(4000, 6200));
    }, wait);
  };
  if (auto) again(1500);

  return () => {
    clearTimeout(timer);
    drop();
    remove();
    parent.removeEventListener("click", tap);
    views.disconnect();
    sizes.disconnect();
    document.removeEventListener("visibilitychange", update);
    glow.replaceChildren();
    flight.replaceChildren();
  };
}

/**
 * Fireworks with gravity, air drag and fading trails, drawn on a canvas inside the scene.
 * It rests until something is launched: by a tap, through `sky`, or by itself with `auto`.
 */
export function Fireworks({ auto = false, full = false }: { auto?: boolean; full?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const flight = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!canvas.current || !glow.current || !flight.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return createSky(canvas.current, glow.current, flight.current, auto);
  }, [auto]);
  const place = full ? "sky-full" : "scene-art sky";
  return (
    <>
      <div ref={glow} aria-hidden="true" className={place} />
      <canvas ref={canvas} aria-hidden="true" className={place} />
      <div ref={flight} aria-hidden="true" className="sky-flight" />
    </>
  );
}
