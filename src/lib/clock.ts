/** How far this phone's clock is behind the server's, in milliseconds. */
let offset = 0;
let check: Promise<void> | undefined;

/** The time, corrected once `checkClock` has compared this phone with the server. */
export const clockNow = () => Date.now() + offset;
/** Whole seconds left until `to`: 1 during the last second, then 0. */
export const secondsLeft = (to: number) => Math.max(0, Math.ceil((to - clockNow()) / 1000));

async function compare() {
  const limit = new AbortController();
  const timer = setTimeout(() => limit.abort(), 5000);
  try {
    const start = performance.now();
    const server = Number(await (await fetch("/api/now", { cache: "no-store", signal: limit.signal })).json());
    const trip = performance.now() - start;
    if (!(server > 0)) return false;
    const out = server + trip / 2 - Date.now();
    // A slow answer is itself uncertain by half its journey.
    if (Math.abs(out) > Math.max(1500, trip / 2)) offset = out;
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Compares the phone's clock with the server's. Once that has worked, it does not ask again. */
export function checkClock() {
  check ??= compare().then((ok) => {
    if (!ok) check = undefined;
  });
  return check;
}

/**
 * Calls `tick` with the whole seconds left until `to` each time that number changes, and at once when a sleeping phone wakes up.
 * The phone's clock is checked at the start, and again in the last hour in case there was no signal before.
 * Zero comes last, only while the page is being looked at, and only after both checks, so a phone that runs fast never gets there early. Returns the way to stop.
 */
export function countTo(to: number, tick: (left: number) => void, checked = false) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = -1;
  let checks = checked ? 2 : 0;
  let asking = false;
  let stopped = false;
  const run = () => {
    clearTimeout(timer);
    if (stopped || document.hidden) return;
    const ms = to - clockNow();
    if (!asking && (checks === 0 || (checks === 1 && ms < 3_600_000))) {
      asking = true;
      void checkClock().then(() => {
        asking = false;
        checks++;
        run();
      });
    }
    const left = secondsLeft(to);
    if (left) timer = setTimeout(run, ms % 1000 || 1000);
    if (left !== last && (left || checks === 2)) tick((last = left));
  };
  timer = setTimeout(run);
  document.addEventListener("visibilitychange", run);
  addEventListener("pageshow", run);
  return () => {
    stopped = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", run);
    removeEventListener("pageshow", run);
  };
}
