"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useSyncExternalStore } from "react";
import { countTo, secondsLeft } from "@/lib/clock";

const UNITS = [
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
] as const;
type Part = { n: number; unit: string };

/** Days, hours, minutes and seconds, without the leading ones that are zero. */
function partsOf(left: number): Part[] {
  const all = UNITS.map(([unit, size], i) => {
    const n = Math.floor((i ? left % UNITS[i - 1][1] : left) / size);
    return { n, unit: n === 1 ? unit : `${unit}s` };
  });
  const first = all.findIndex((p) => p.n);
  return all.slice(first < 0 ? 3 : first);
}
/** "2 days 3 hours", "3 hours 12 minutes", "12 minutes" or "45 seconds". */
function inWords(left: number) {
  const parts = partsOf(left);
  const two = parts.length > 2 ? parts.slice(0, 2) : parts.slice(0, 1);
  return two.filter((p, i) => !i || p.n).map((p) => `${p.n} ${p.unit}`).join(" ");
}

/** What `read` makes of the seconds left. The server does not know the time, so there it is null. */
function useLeft<T>(to: number, read: (left: number) => T) {
  const subscribe = useCallback((changed: () => void) => countTo(to, changed), [to]);
  return useSyncExternalStore(subscribe, () => read(secondsLeft(to)), () => null);
}

const same = (left: number) => left;
function Big({ to }: { to: number }) {
  const left = useLeft(to, same);
  const parts = partsOf(left ?? 100_000);
  return (
    <div role="timer" className={`flex justify-center gap-3 text-center sm:gap-7 ${left === null ? "invisible" : ""}`}>
      {parts.map(({ n, unit }, i) => (
        <div key={4 - parts.length + i} className="min-w-15">
          {/* Every figure has a place of the same width, so nothing moves from second to second. */}
          <div className="flex justify-center font-display text-5xl leading-none sm:text-6xl">
            {[...String(n).padStart(i ? 2 : 1, "0")].map((figure, k) => (
              <span key={k} className="w-[0.62em]">{figure}</span>
            ))}
          </div>
          <div className="mt-1 text-mist">{unit}</div>
        </div>
      ))}
    </div>
  );
}
function Line({ to }: { to: number }) {
  // The spaces keep about as much room as the words will need.
  return useLeft(to, inWords) ?? "\u00a0".repeat(20);
}

/**
 * The time left until `to`. `line` is plain text for the middle of a sentence.
 * `onDone` is called once, at zero, or at once when zero has already passed.
 */
export function Countdown({ to, onDone, variant = "big" }: { to: number; onDone?: () => void; variant?: "big" | "line" }) {
  const told = useRef(0);
  const done = useEffectEvent(() => {
    if (told.current === to) return;
    told.current = to;
    onDone?.();
  });
  useEffect(() => countTo(to, (left) => left || done()), [to]);
  return variant === "line" ? <Line to={to} /> : <Big to={to} />;
}
