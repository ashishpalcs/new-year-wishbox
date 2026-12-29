"use client";

import { useEffect, useSyncExternalStore } from "react";

const subscribe = (tick: () => void) => {
  const t = setInterval(tick, 1000);
  return () => clearInterval(t);
};
const seconds = () => Math.floor(Date.now() / 1000);

export function Countdown({ to, onDone }: { to: number; onDone?: () => void }) {
  const now = useSyncExternalStore(subscribe, seconds, () => null);
  const left = now === null ? null : Math.max(0, Math.ceil(to / 1000) - now);
  const done = left === 0;
  useEffect(() => {
    if (!done || !onDone) return;
    onDone();
    // The server decides when the box opens; ask again if this device's clock runs fast.
    const t = setInterval(onDone, 5000);
    return () => clearInterval(t);
  }, [done, onDone]);

  const units: [string, number | null][] = [
    ["days", left && Math.floor(left / 86400)],
    ["hours", left && Math.floor(left / 3600) % 24],
    ["minutes", left && Math.floor(left / 60) % 60],
    ["seconds", left && left % 60],
  ];
  return (
    <div role="timer" className="flex justify-center gap-5 text-center sm:gap-8">
      {units.map(([label, n]) => (
        <div key={label} className="min-w-14">
          <div className="font-display text-4xl font-bold leading-none tabular-nums sm:text-5xl">{n ?? "–"}</div>
          <div className="mt-1 text-mist">{label}</div>
        </div>
      ))}
    </div>
  );
}
