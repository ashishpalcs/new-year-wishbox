import { icsFile } from "@/lib/calendar";

/** A calendar entry for iPhones, which open these files in their own calendar. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const at = Number(url.searchParams.get("at"));
  // Midnight falls on a quarter of an hour in every time zone.
  if (!Number.isInteger(at) || at % 900_000 || at < Date.UTC(2026, 0) || at > Date.UTC(2100, 0)) return new Response("Not found", { status: 404 });
  const details = `Your wish box opens at midnight: ${url.origin}/my-box`;
  return new Response(icsFile({ title: "Open my wish box", details, at }, `midnight-${at}`), {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": 'inline; filename="midnight.ics"' },
  });
}
