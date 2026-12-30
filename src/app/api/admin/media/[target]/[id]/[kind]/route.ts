import { z } from "zod";
import { isAdmin } from "@/lib/admin-auth";
import { adminMedia } from "@/lib/admin-store";
import { isKind, notFound } from "@/lib/media-response";

const isTarget = (value: string): value is "box" | "gift" | "card" =>
  value === "box" || value === "gift" || value === "card";

/** Serves any photo, voice wish, or link preview to an authenticated admin. */
export async function GET(
  req: Request,
  { params }: RouteContext<"/api/admin/media/[target]/[id]/[kind]">,
) {
  if (!(await isAdmin())) {
    return new Response("Unauthorized", { status: 401, headers: { "cache-control": "no-store" } });
  }
  const { target, id, kind } = await params;
  if (!isTarget(target) || !isKind(kind) || !z.uuid().safeParse(id).success) return notFound();

  const bytes = await adminMedia(target, id, kind);
  if (!bytes) return notFound();

  const download = new URL(req.url).searchParams.get("download") === "1";
  const ext = kind === "voice" ? "bin" : "jpg";
  const headers: Record<string, string> = {
    "content-type": kind === "voice" ? "application/octet-stream" : "image/jpeg",
    "x-content-type-options": "nosniff",
    "x-robots-tag": "noindex",
    "cache-control": "private, no-store",
  };
  if (download) {
    headers["content-disposition"] = `attachment; filename="${target}-${id.slice(0, 8)}-${kind}.${ext}"`;
  }
  return new Response(bytes, { headers });
}
