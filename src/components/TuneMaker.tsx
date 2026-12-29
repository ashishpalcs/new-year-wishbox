"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "./Icon";
import { music } from "@/lib/music";
import { isOwnTune, STEPS } from "@/lib/songs";

/** Eight bells from low to high, from the red of a lamp to the pink of the morning. */
const BELLS = ["#e0533f", "#e8692f", "#ee8424", "#f2a53c", "#f6c453", "#f9dc93", "#f0a3ab", "#e27a94"];
const LEAST = 4;
const keyOf = (steps: string) => `own:${steps.padEnd(STEPS, ".")}`;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function Bell({ color, size }: { color: string; size: number }) {
  return (
    <svg viewBox="0 0 64 72" aria-hidden="true">
      <circle className="tune-glow" cx="32" cy="42" r="31" fill={color} fillOpacity="0.35" />
      <path d="M32 0v12" stroke="#ebcdb8" strokeWidth="2" />
      <g transform={`translate(32 10) scale(${size}) translate(-32 -10)`}>
        <circle cx="32" cy="14" r="4" fill="none" stroke={color} strokeWidth="3" />
        <circle cx="32" cy="60" r="5" fill="#fff4e0" />
        <path d="M32 17c11 0 16 8 16.5 19 .4 9 2.5 13 6.5 18.5 1.2 1.8.2 3.5-2 3.5H11c-2.2 0-3.2-1.7-2-3.5 4-5.5 6.1-9.5 6.5-18.5C16 25 21 17 32 17Z" fill={color} />
        <path d="M23 25c-2.5 4-2.8 9-3 14" fill="none" stroke="#fff4e0" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        <path d="M12 52.5h40" stroke="#6b3a1c" strokeWidth="2" opacity="0.55" />
      </g>
    </svg>
  );
}

/**
 * Tap bells to make a tune of sixteen steps. `value` is a song key and is read once, when this appears.
 * `onChange` hears of every tune with at least four notes. With fewer, the last one stays.
 */
export function TuneMaker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const [steps, setSteps] = useState(() => (isOwnTune(value) ? value.slice(4).replace(/\.+$/, "") : ""));
  const [playing, setPlaying] = useState(false);
  /** The step that is heard while the tune plays. */
  const [on, setOn] = useState(-1);
  const bells = useRef<(HTMLButtonElement | null)[]>([]);
  const { muted } = useSyncExternalStore(music.subscribe, music.get, music.getServer);
  const notes = steps.replace(/\./g, "").length;
  const ready = notes >= LEAST;
  const full = steps.length === STEPS;

  const swing = (note: number) => {
    const bell = bells.current[note];
    if (!bell?.animate) return;
    bell.querySelector(".tune-glow")!.animate([{ opacity: 1 }, { opacity: 0 }], 700);
    if (!still()) bell.querySelector("svg")!.animate([0, 13, -9, 6, -3, 0].map((turn) => ({ transform: `rotate(${turn}deg)` })), { duration: 900, easing: "ease-out" });
  };

  useEffect(() => {
    if (!playing) return;
    const tune = keyOf(steps).slice(4);
    const asked = performance.now();
    let frame = 0;
    let last = -2;
    const look = () => {
      const step = music.step();
      if (step !== last) {
        // A song has the tune twice and then an ending.
        const at = step >= 0 && step < 2 * STEPS ? step % STEPS : -1;
        setOn(at);
        if (at >= 0 && tune[at] !== ".") swing(Number(tune[at]));
        // The speakers may need a moment before the first note.
        if (step < 0 && (last >= 0 || performance.now() - asked > 1500)) return setPlaying(false);
        if (step >= 0) last = step;
      }
      frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    return () => {
      cancelAnimationFrame(frame);
      setOn(-1);
      music.back();
    };
  }, [playing, steps]);
  // The finished tune plays by itself, once the last note has been heard.
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => {
      setFinished(false);
      play(steps);
    }, 700);
    return () => clearTimeout(t);
  }, [finished, steps]);

  function play(tune: string) {
    music.play(keyOf(tune), { preview: true });
    setPlaying(!music.get().muted);
  }
  function change(next: string) {
    setPlaying(false);
    setFinished(false);
    setSteps(next);
    if (next.replace(/\./g, "").length >= LEAST) onChange(keyOf(next));
  }
  function add(step: string) {
    if (step !== ".") {
      music.note(Number(step));
      swing(Number(step));
    }
    if (full) return setPlaying(false);
    change(steps + step);
    if (steps.length + 1 === STEPS && (steps + step).replace(/\./g, "").length >= LEAST) setFinished(true);
  }
  function press(e: React.KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (/^[1-8]$/.test(e.key)) add(String(Number(e.key) - 1));
    else if (e.key === "0" || e.key === ".") add(".");
    else if (e.key === "Backspace") change(steps.slice(0, -1));
    else return;
    e.preventDefault();
  }

  const left = LEAST - notes;
  const hint = full
    ? ready
      ? "Your tune is ready."
      : "Too many rests. Undo a few."
    : ready
      ? "That is a tune. Add more or play it."
      : isOwnTune(value) && !notes
        ? "Tap 4 notes for a new tune."
        : notes
          ? `${left} more ${left === 1 ? "note" : "notes"} to make a tune.`
          : "Tap the bells to make your tune.";

  return (
    <div role="group" aria-label="Make your own tune" className="tune space-y-3" onKeyDown={press}>
      <ol className="tune-steps" aria-label={`${steps.length} of ${STEPS} steps`}>
        {Array.from({ length: STEPS }, (_, i) => {
          const step = steps[i];
          const note = step && step !== "." ? Number(step) : -1;
          return (
            <li key={i} data-kind={note >= 0 ? "note" : step ? "rest" : undefined} data-next={i === steps.length} data-on={i === on} style={note >= 0 ? { paddingBottom: `${note * 0.32}rem` } : undefined} aria-label={note >= 0 ? `Note ${note + 1}` : step ? "Rest" : "Empty"}>
              <i style={note >= 0 ? { background: BELLS[note] } : undefined} />
            </li>
          );
        })}
      </ol>
      <p role="status" className="min-h-6 text-center text-mist">
        {hint}
      </p>
      <div className="tune-bells">
        {BELLS.map((color, i) => (
          <button key={color} type="button" ref={(el) => void (bells.current[i] = el)} className="tune-bell" aria-label={`Note ${i + 1}`} onClick={() => add(String(i))}>
            <Bell color={color} size={1.02 - i * 0.035} />
            <span className="absolute inset-x-0 top-7 text-center text-lg font-semibold leading-6 text-night" aria-hidden="true">
              {i + 1}
            </span>
          </button>
        ))}
      </div>
      <div className="tune-tools">
        <button type="button" className="btn-quiet px-2" disabled={full} onClick={() => add(".")}>
          Rest
        </button>
        <button type="button" className="btn-quiet gap-2 px-2" disabled={!steps} onClick={() => change(steps.slice(0, -1))}>
          <Icon name="undo" /> Undo
        </button>
        <button type="button" className="btn-quiet gap-2 px-2" disabled={!ready || muted} onClick={() => (playing ? setPlaying(false) : play(steps))}>
          <Icon name={playing ? "stop" : "play"} /> {playing ? "Stop" : "Play"}
        </button>
        <button type="button" className="btn-quiet px-2" disabled={!steps} onClick={() => change("")}>
          Start again
        </button>
      </div>
    </div>
  );
}
