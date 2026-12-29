import { cookieSession } from "@/lib/auth";
import { pulse } from "@/lib/store";

const headers = { "cache-control": "private, no-store" };

/** Whether the box is open and which gifts it holds. My box asks for this while it is on screen. */
export async function GET() {
  const session = await cookieSession();
  const now = session && (await pulse(session.id, session.version));
  return now ? Response.json(now, { headers }) : Response.json(null, { status: 401, headers });
}
