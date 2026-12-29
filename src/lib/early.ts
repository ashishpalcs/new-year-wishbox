import { useEffectEvent, useLayoutEffect, useRef, useSyncExternalStore } from "react";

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
