import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "@/lib/db";
import * as store from "@/lib/store";

let pg: PGlite;
let server: PGLiteSocketServer;

beforeAll(async () => {
  pg = await PGlite.create();
  // Mimic Supabase, which grants its public roles access to new tables.
  await pg.exec(`create role anon; create role authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  const files = ["001_init", "002_cards", "003_custom_cards"].map((f) => readFile(`supabase/migrations/${f}.sql`, "utf8"));
  const migration = (await Promise.all(files)).join("\n");
  await pg.exec(migration);
  await pg.exec(migration); // safe to repeat
  server = new PGLiteSocketServer({ db: pg, port: 5466, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5466/postgres";
  process.env.DB_POOL_SIZE = "1";
});
afterAll(async () => {
  await db().end();
  await server.stop();
  await pg.close();
});

const make = (slug: string, unlockAt: Date) =>
  store.insertBox({ slug, name: "Asha", greeting: "", theme: "gold", timezone: "Asia/Kolkata", unlockAt, codeHash: slug });
const card = { design: "rose", sticker: "diya", font: "fancy", title: "secret-title", song: "diya", custom: null } as const;
const gift = (slug: string, senderName: string | null = "Ravi") =>
  store.addGift({ slug, type: "star", message: "secret-words", senderName, card });

it("keeps messages sealed until the unlock time, and owners apart", async () => {
  const a = await make("a", new Date(Date.now() + 3_600_000));
  const b = await make("b", new Date(Date.now() - 1000));
  expect(await gift("a")).toBe("ok");
  const [g] = await store.ownerGifts(a);
  expect(Object.keys(g).sort()).toEqual(["id", "opened", "type"]); // no sender, card or message
  expect(await store.openGift(a, g.id)).toBeNull();

  await pg.query("update boxes set unlock_at = now() - interval '1 minute' where slug = 'a'");
  expect(await store.openGift(b, g.id)).toBeNull(); // someone else's box
  await store.deleteGift(b, g.id);
  expect(await store.openGift(a, g.id)).toEqual({ message: "secret-words", senderName: "Ravi", card });
  expect((await store.ownerGifts(a))[0].opened).toBe(true);
});

it("tells visitors only the designs and the count", async () => {
  const box = await store.boxBySlug("a");
  expect(await store.publicGifts(box!.id)).toEqual({ types: ["star"], total: 1 });
  expect(await store.publicGifts((await store.boxBySlug("b"))!.id)).toEqual({ types: [], total: 0 });
});

it("keeps a card made from scratch exactly as it was drawn", async () => {
  const id = await make("own", new Date(Date.now() - 1000));
  const custom = { bg: "gold", ink: "wine", pattern: "none", place: "top", stickers: [{ type: "heart", x: 10, y: 20, size: 48, turn: -15 }], strokes: [{ color: "red", points: [1, 2, 3, 4] }] } as const;
  const own = { ...card, custom: { ...custom, stickers: [...custom.stickers], strokes: [{ color: "red" as const, points: [1, 2, 3, 4] }] } };
  expect(await store.addGift({ slug: "own", type: "star", message: "hi", senderName: null, card: own })).toBe("ok");
  const [g] = await store.ownerGifts(id);
  expect((await store.openGift(id, g.id))?.card).toEqual(own);
});

it("handles missing and full boxes", async () => {
  expect(await gift("nope")).toBe("missing");
  const id = await make("full", new Date());
  await pg.query("insert into gifts (box_id, gift_type, message) select $1, 'star', 'x' from generate_series(1, 500)", [id]);
  expect(await gift("full", null)).toBe("full");
  await store.deleteBox(id);
  expect((await pg.query("select 1 from gifts where box_id = $1", [id])).rows).toHaveLength(0);
});

it("counts attempts per window", async () => {
  expect(await store.hit("k", 60)).toBe(1);
  expect(await store.hit("k", 60)).toBe(2);
  expect(await store.hit("other", 60)).toBe(1);
});

it("blocks Supabase's public roles", async () => {
  for (const table of ["boxes", "gifts", "rate_limits"]) {
    await pg.exec("set role anon");
    await expect(pg.query(`select * from ${table}`)).rejects.toThrow(/permission denied/);
    await pg.exec("reset role");
  }
  const { rows } = await pg.query("select 1 from pg_class where relname in ('boxes','gifts','rate_limits') and relrowsecurity");
  expect(rows).toHaveLength(3);
});
