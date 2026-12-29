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
    <div role="timer" className="flex justify-center gap-2.5 text-center sm:gap-4">
      {units.map(([label, n]) => (
        <div key={label} className="w-19 sm:w-24">
          <div className="tile pb-2 pt-4 text-4xl font-semibold leading-none tabular-nums sm:text-5xl">
            <span key={n}>{n ?? "–"}</span>
          </div>
          <div className="mt-2 text-mist">{label}</div>
        </div>
      ))}
    </div>
  );
}
