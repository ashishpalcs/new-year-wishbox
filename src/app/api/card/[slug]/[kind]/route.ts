import { isKind, notFound, picture } from "@/lib/media-response";
import { cardMedia } from "@/lib/store";

/** The preview, photo or voice of a card sent on its own. Whoever has the link may see it. */
export async function GET(_: Request, { params }: RouteContext<"/api/card/[slug]/[kind]">) {
  const { slug, kind } = await params;
  // Only the link preview is for shared caches: a deleted card takes its photo and voice with it.
  return isKind(kind) ? picture(await cardMedia(slug, kind), kind, kind === "preview" ? "public" : "private") : notFound();
}
