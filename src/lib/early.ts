import { useEffect, useEffectEvent, useLayoutEffect, useRef, useSyncExternalStore } from "react";

/*
 * On a slow phone the page can be seen and touched before its code has arrived.
 */
const never = () => () => {};
/** False until the page answers to taps. A form sent before that would only reload the page. */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);

/** For a text field: keeps what was typed before the page was ready, which React would forget. */
export function useEarlyText(value: string, take: (text: string) => void) {
  const field = useRef<HTMLInputElement>(null);
  const check = useEffectEvent(() => {
    const text = field.current?.value ?? "";
    if (text !== value) take(text);
  });
  useLayoutEffect(() => check(), []);
  return field;
}

type EarlyTaps = ((e: Event) => void) & { gift?: string };
/** Hands over the gift that was tapped before the page was ready. The script in b/[slug]/page.tsx kept it. */
export function useEarlyTap(take: (gift: string) => void) {
  const ready = useReady();
  const hand = useEffectEvent(take);
  useEffect(() => {
    const page = window as { earlyTaps?: EarlyTaps };
    // Only when ready is what this phone remembers known as well.
    if (!ready || !page.earlyTaps) return;
    const { gift } = page.earlyTaps;
    removeEventListener("click", page.earlyTaps, true);
    delete page.earlyTaps;
    if (gift) hand(gift);
  }, [ready]);
}

/** The buttons of two steps lie at the same place. The second half of a double tap must not press the next one. */
export function useSettled(view: string) {
  const since = useRef(0);
  useEffect(() => {
    since.current = performance.now();
  }, [view]);
  return () => performance.now() - since.current > 500;
}
