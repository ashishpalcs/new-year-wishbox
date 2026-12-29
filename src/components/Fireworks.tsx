"use client";

import { useEffect, useRef } from "react";
import { music } from "@/lib/music";

type Spark = { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; drag: number; fall: number; hue: number; light: number; crackle: boolean };
type Shell = { x: number; y: number; vx: number; vy: number; fuse: number; hue: number; text?: string; loud?: boolean };

// Amber, gold, orange, red, rose and leaf green. No blue.
const HUES = [44, 38, 24, 8, 345, 105];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Points along the outlines of a short text, centred on 0,0. */
function textPoints(text: string, width: number) {
  const c = document.createElement("canvas");
  c.width = 260;
  c.height = 100;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return [];
  g.font = "900 96px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 130, 54, 250);
  const { data } = g.getImageData(0, 0, 260, 100);
  const out: [number, number][] = [];
  for (let y = 0; y < 100; y += 5)
    for (let x = 0; x < 260; x += 5) if (data[(y * 260 + x) * 4 + 3] > 128) out.push([((x - 130) / 260) * width, ((y - 50) / 260) * width]);
  return out;
}

/**
 * Fireworks with gravity, air drag and fading trails, drawn on a canvas.
 * `show` covers the screen for a while and writes the year; otherwise a quiet
 * display runs inside the parent for as long as it is on screen.
 */
export function Fireworks({ show, year }: { show?: boolean; year?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.lineCap = "round";
    };
    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);

    let shells: Shell[] = [];
    let sparks: Spark[] = [];
    let flashes: { x: number; y: number; r: number; age: number; hue: number }[] = [];
    let clock = 0;
    let next = show ? 1.8 : 0.4;
    let last = 0;
    let frame = 0;
    const GRAVITY = 90;
    const LAUNCH = 260;

    const launch = (text?: string) => {
      const rise = h * (text ? 0.68 : between(0.55, 0.88));
      const vy = Math.sqrt(2 * LAUNCH * rise);
      shells.push({ x: text ? w / 2 : between(w * 0.12, w * 0.88), y: h, vx: text ? 0 : between(-14, 14), vy: -vy, fuse: (vy / LAUNCH) * 0.96, hue: text ? 44 : pick(HUES), text });
    };
    const spark = (s: Partial<Spark> & Pick<Spark, "x" | "y" | "vx" | "vy" | "hue">) =>
      sparks.push({ life: 1.5, age: 0, size: 1.6, drag: 1.7, fall: 1, light: 62, crackle: false, ...s });

    const burst = ({ x, y, hue, text, loud }: Shell) => {
      if (loud || show) music.boom();
      flashes.push({ x, y, r: Math.min(w, 700) * (show ? 0.3 : 0.2), age: 0, hue });
      if (text) {
        // Drag brings each spark to rest at its place in the text.
        for (const [dx, dy] of textPoints(text, Math.min(w * 0.86, 620)))
          spark({ x, y, vx: dx * 3, vy: dy * 3, hue: between(36, 50), drag: 3, fall: 0.07, life: between(3, 4), size: 2.1, light: 68 });
        return;
      }
      const power = Math.min(w, 760) * (show ? between(0.42, 0.62) : between(0.26, 0.4));
      const kind = pick(["peony", "peony", "willow", "ring", "crackle"]);
      const n = kind === "ring" ? 44 : show ? 95 : 64;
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

    const draw = (t: number) => {
      frame = requestAnimationFrame(draw);
      const dt = Math.min((t - (last || t)) / 1000, 0.04);
      last = t;
      clock += dt;

      // Fade the last frame instead of clearing it, which leaves light trails.
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 9)})`;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";

      if ((!show || clock < 17) && clock > next && sparks.length < 700) {
        launch();
        if (show && Math.random() < 0.45) launch();
        next = clock + (show ? between(0.45, 1.1) : between(1.6, 3.4));
      }

      shells = shells.filter((s) => {
        const { x, y } = s;
        s.vy += LAUNCH * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.fuse -= dt;
        g.strokeStyle = "hsl(40 100% 78%)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(s.x, s.y);
        g.stroke();
        if (Math.random() < 0.5) spark({ x, y, vx: between(-10, 10), vy: between(0, 30), hue: 36, life: 0.5, size: 0.9 });
        if (s.fuse > 0) return true;
        burst(s);
        return false;
      });

      flashes = flashes.filter((f) => {
        f.age += dt;
        const a = 0.3 * (1 - f.age / 0.35);
        if (a <= 0) return false;
        const glow = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        glow.addColorStop(0, `hsl(${f.hue} 100% 80% / ${a})`);
        glow.addColorStop(1, `hsl(${f.hue} 100% 60% / 0)`);
        g.fillStyle = glow;
        g.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
        return true;
      });

      sparks = sparks.filter((s) => {
        s.age += dt;
        const left = 1 - s.age / s.life;
        if (left <= 0) return false;
        const { x, y } = s;
        const k = Math.exp(-s.drag * dt);
        s.vx *= k;
        s.vy = s.vy * k + GRAVITY * s.fall * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        // White-hot at first, then its own colour, then embers.
        const light = s.light + Math.max(0, 0.18 - s.age) * 200;
        const flicker = s.crackle && left < 0.55 ? (Math.random() < 0.35 ? 1.6 : 0.1) : left < 0.3 ? between(0.5, 1) : 1;
        g.strokeStyle = `hsl(${s.hue} 100% ${Math.min(96, light)}% / ${Math.min(1, left * 1.7) * Math.min(1, flicker)})`;
        g.lineWidth = s.size * (flicker > 1 ? 1.6 : 1) * (0.5 + left / 2);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(s.x + 0.01, s.y);
        g.stroke();
        return true;
      });

      if (show && clock > 17 && !sparks.length && !shells.length) stop();
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      g.clearRect(0, 0, w, h);
    };
    // A tap on the scene sends a rocket to that spot.
    const scene = show ? null : canvas.parentElement;
    const tap = (e: MouseEvent) => {
      if (shells.length > 6 || (e.target instanceof Element && e.target.closest("button, a"))) return;
      const box = canvas.getBoundingClientRect();
      const rise = h - Math.min(h * 0.7, Math.max(30, e.clientY - box.top));
      const vy = Math.sqrt(2 * LAUNCH * rise);
      shells.push({ x: e.clientX - box.left, y: h, vx: 0, vy: -vy, fuse: (vy / LAUNCH) * 0.96, hue: pick(HUES), loud: true });
    };
    scene?.addEventListener("click", tap);
    let inView = true;
    const update = () => {
      const run = inView && !document.hidden;
      if (run && !frame) {
        last = 0;
        frame = requestAnimationFrame(draw);
      } else if (!run && frame) stop();
    };
    const views = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      update();
    });
    views.observe(canvas);
    document.addEventListener("visibilitychange", update);
    if (show) launch(year ? String(year) : undefined);

    return () => {
      stop();
      scene?.removeEventListener("click", tap);
      sizes.disconnect();
      views.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [show, year]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none ${show ? "fixed inset-0 z-40 h-dvh w-screen" : "absolute inset-x-0 -top-40 -z-10 h-120 w-full"}`} />;
}
