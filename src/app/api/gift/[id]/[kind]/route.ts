import { z } from "zod";
import { currentBox } from "@/lib/auth";
import { isKind, notFound, picture } from "@/lib/media-response";
import { giftMedia } from "@/lib/store";

/** The photo or voice in a gift: only for the owner, and only once the box is open. */
export async function GET(_: Request, { params }: RouteContext<"/api/gift/[id]/[kind]">) {
  const { id, kind } = await params;
  const box = await currentBox();
  if (!box || !isKind(kind) || !z.uuid().safeParse(id).success) return notFound();
  return picture(await giftMedia(box, id, kind), kind, "private");
}
