export function isTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The wall-clock time in `tz` at `ms`, expressed as if it were UTC. */
function wallClock(ms: number, tz: string) {
  const p: Record<string, number> = {};
  for (const { type, value } of new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(ms)) {
    p[type] = Number(value);
  }
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

export function localYear(date: Date, tz: string) {
  return new Date(wallClock(date.getTime(), tz)).getUTCFullYear();
}

/**
 * Midnight on 1 January in the owner's time zone. Boxes made in January use the
 * midnight that has just passed, so their gifts open straight away.
 */
export function unlockAt(now: Date, tz: string) {
  const local = new Date(wallClock(now.getTime(), tz));
  const year = local.getUTCFullYear() + (local.getUTCMonth() === 0 ? 0 : 1);
  const target = Date.UTC(year, 0, 1);
  let t = target;
  for (let i = 0; i < 2; i++) t += target - wallClock(t, tz);
  return new Date(t);
}

/** The year being wished for: the coming one, or in January the one that has just begun. */
export function newYear(now = new Date()) {
  return now.getFullYear() + (now.getMonth() === 0 ? 0 : 1);
}
