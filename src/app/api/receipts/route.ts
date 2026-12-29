import { z } from "zod";
import { receipts } from "@/lib/store";
import { slug } from "@/lib/validation";

const schema = z.object({ slug, ids: z.array(z.uuid()).min(1).max(20) });

/** A friend's phone asks about the gifts it sent: which are still there, and whether the owner answered. */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json([], { status: 400 });
  return Response.json(await receipts(parsed.data.slug, parsed.data.ids), { headers: { "cache-control": "private, no-store" } });
}
