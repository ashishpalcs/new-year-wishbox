import { connection } from "next/server";

/** The server's clock, for phones whose own clock is wrong. */
export async function GET() {
  await connection();
  return Response.json(Date.now(), { headers: { "cache-control": "no-store" } });
}
