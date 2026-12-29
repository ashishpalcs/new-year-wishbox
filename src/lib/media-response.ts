import type { MediaKind } from "./store";

export const isKind = (kind: string): kind is MediaKind => kind === "photo" || kind === "voice" || kind === "preview";
export const notFound = () => new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });

/** Files from friends are sent with their one allowed type, so a browser never runs them as anything else. */
export function picture(bytes: Uint8Array<ArrayBuffer> | null, kind: MediaKind, who: "public" | "private") {
  if (!bytes) return notFound();
  return new Response(bytes, {
    headers: {
      "content-type": kind === "voice" ? "application/octet-stream" : "image/jpeg",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
      // New previews get a new address, so they may be kept a while.
      "cache-control": who === "private" ? "private, max-age=3600" : "public, max-age=3600, s-maxage=86400",
    },
  });
}
