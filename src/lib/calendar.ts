/** A reminder for midnight, without any account or service: the phone's own calendar rings. */
export type Reminder = { title: string; details: string; at: number };

const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
// From five minutes before midnight, so there is time to sit down.
const span = (at: number) => [at - 5 * 60_000, at + 15 * 60_000].map(stamp);

export function googleCalendar({ title, details, at }: Reminder) {
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: span(at).join("/"), details });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
/** Calendar files allow 75 bytes on a line; longer ones continue after a space. */
function fold(line: string) {
  const out: string[] = [];
  let part = "";
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > 73) {
      out.push(part);
      part = " ";
      size = 1;
    }
    part += ch;
    size += n;
  }
  return [...out, part].join("\r\n");
}

export function icsFile({ title, details, at }: Reminder, id: string) {
  const [start, end] = span(at);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wish Box//EN", "BEGIN:VEVENT",
    `UID:${id}@wishbox`, `DTSTAMP:${start}`, `DTSTART:${start}`, `DTEND:${end}`,
    `SUMMARY:${escape(title)}`, `DESCRIPTION:${escape(details)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(title)}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}
