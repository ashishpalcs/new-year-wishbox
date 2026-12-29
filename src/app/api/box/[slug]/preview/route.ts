import { notFound, picture } from "@/lib/media-response";
import { boxPreview } from "@/lib/store";
import { isSlug } from "@/lib/validation";

export async function GET(_: Request, { params }: RouteContext<"/api/box/[slug]/preview">) {
  const { slug } = await params;
  return isSlug(slug) ? picture(await boxPreview(slug), "preview", "public") : notFound();
}
