"use client";

import { useEffect, useEffectEvent, useState } from "react";

type State = "" | "busy" | "failed";

/**
 * Code that is fetched on demand. next/dynamic remembers a failed download until the page is reloaded; this can be tried again.
 * It also loads quietly in advance, so that a tap without signal still works. `open` never throws.
 */
export function useLoaded<T>(load: () => Promise<T>): { value: T | null; state: State; open: () => Promise<T | null> } {
  const [value, setValue] = useState<{ it: T } | null>(null);
  const [state, setState] = useState<State>("");

  const fetchIt = async () => {
    const it = await load();
    setValue({ it }); // Wrapped, because React would call a component that is given to it bare.
    setState("");
    return it;
  };
  const inAdvance = useEffectEvent(() => void (value ?? fetchIt().catch(() => {})));
  useEffect(() => {
    // Safari has no idle callback.
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(inAdvance, 1500);
      return () => clearTimeout(timer);
    }
    const idle = requestIdleCallback(() => inAdvance(), { timeout: 4000 });
    return () => cancelIdleCallback(idle);
  }, []);

  const open = async () => {
    if (value) return value.it;
    setState("busy");
    try {
      return await fetchIt();
    } catch {
      setState("failed");
      return null;
    }
  };
  return { value: value && value.it, state, open };
}

/** Stands in for a window that is still on its way. */
export const LoadNote = ({ state }: { state: State }) => (
  <p role="status" className="py-2 text-center text-mist">
    {state === "failed" ? "No signal. Tap again." : "Opening…"}
  </p>
);
