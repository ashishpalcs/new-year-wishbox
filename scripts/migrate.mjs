// Applies supabase/migrations/*.sql to DATABASE_URL.
import { readdir, readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local first.");
  process.exit(1);
}
const dir = new URL("../supabase/migrations/", import.meta.url);
const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
try {
  for (const f of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    await sql.unsafe(await readFile(new URL(f, dir), "utf8"));
    console.log("applied", f);
  }
} finally {
  await sql.end();
}
