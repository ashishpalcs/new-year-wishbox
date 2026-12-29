// A small local Postgres, so the site runs without a Supabase account.
// Data is kept in .data/. Usage: npm run db:dev
import { mkdir, readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = Number(process.env.DEV_DB_PORT ?? 5455);
const memory = process.argv.includes("--memory");
if (!memory) await mkdir(".data", { recursive: true });
const db = await PGlite.create(memory ? undefined : ".data/pg");
const dir = new URL("../supabase/migrations/", import.meta.url);
for (const f of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
  await db.exec(await readFile(new URL(f, dir), "utf8"));
}
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
await server.start();
console.log(`Local database ready on port ${port}${memory ? " (in memory)" : ""}`);
for (const s of ["SIGINT", "SIGTERM"]) {
  process.on(s, async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  });
}
