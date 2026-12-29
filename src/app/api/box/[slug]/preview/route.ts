import { picture } from "@/lib/media-response";
import { boxPreview } from "@/lib/store";

export async function GET(_: Request, { params }: RouteContext<"/api/box/[slug]/preview">) {
  return picture(await boxPreview((await params).slug), "preview", "public");
}
