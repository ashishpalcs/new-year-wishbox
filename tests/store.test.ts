import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { afterAll, beforeAll, expect, it } from "vitest";
import { db } from "@/lib/db";
import { LIMITS, type Card, type Look } from "@/lib/options";
import * as store from "@/lib/store";

let pg: PGlite;
let server: PGLiteSocketServer;
const migration = (name: string) => readFile(`supabase/migrations/${name}.sql`, "utf8");

beforeAll(async () => {
  pg = await PGlite.create();
  // Mimic Supabase, which grants its public roles access to new tables.
  await pg.exec(`create role anon; create role authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  for (const name of ["001_init", "002_cards", "003_custom_cards"]) await pg.exec(await migration(name));
  // A box and gifts from the version before, which must stay as they were.
  await pg.exec(`
    insert into boxes (slug, owner_name, theme, timezone, unlock_at, code_hash) values ('old', 'Meera', 'gold', 'Asia/Kolkata', now() - interval '1 hour', 'old');
    insert into gifts (box_id, gift_type, message, sender_name, card_design, card_sticker, card_font, card_title, card_song)
      select id, 'lantern', 'old words', 'Kabir', 'garden', 'sun', 'classic', 'Old title', 'sky' from boxes;`);
  const extras = await migration("004_extras");
  await pg.exec(extras);
  await pg.exec(extras); // safe to repeat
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

const HOUR = 3_600_000;
const look: Look = { theme: "marigold", wrap: "stars", topper: "diya" };
const make = async (slug: string, unlockAt: Date) =>
  (await store.insertBox({ slug, name: "Asha", greeting: "", look, timezone: "Asia/Kolkata", unlockAt, codeHash: slug })).id;
const card: Card = { design: "rangoli", sticker: "chai", font: "sign", title: "secret-title", song: "diya", custom: null };
const bytes = (...b: number[]) => new Uint8Array(b);
const wish = { card, message: "secret-words", senderName: "Ravi" as string | null, promise: "secret-promise", photo: bytes(1, 2, 3), voice: bytes(4, 5) };
const send = (slug: string, more: Partial<Parameters<typeof store.addGift>[0]> = {}, room = true) => store.addGift({ ...wish, id: randomUUID(), slug, type: "star", ...more }, room);
const open = (slug: string) => pg.query("update boxes set unlock_at = now() - interval '1 minute' where slug = $1", [slug]);
const count = async (sql: string, ...values: unknown[]) => (await pg.query(sql, values)).rows.length;

it("keeps everything sealed until the unlock time, and owners apart", async () => {
  const a = await make("a", new Date(Date.now() + HOUR));
  const b = await make("b", new Date(Date.now() - 1000));
  const id = randomUUID();
  expect(await send("a", { id })).toBe("ok");

  // Whatever can be asked for before midnight holds no words, names, cards or photos.
  const early = [await store.ownerGifts(a), await store.pulse(a, 0), await store.receipts("a", [id]), await store.boxBySlug("a"), await store.countGifts(a)];
  expect(JSON.stringify(early)).not.toMatch(/secret|Ravi|rangoli|chai/);
  expect(await store.pulse(a, 0)).toEqual({ slug: "a", unlocked: false, gifts: [{ id, type: "star", opened: false }] });
  expect(await store.openGift(a, id)).toBeNull();
  expect(await store.giftMedia(a, id, "photo")).toBeNull();
  expect(await store.openedGifts(a)).toEqual([]);
  expect(await store.reactTo(a, id, "love")).toBe(false);

  await open("a");
  expect(await store.openGift(b, id)).toBeNull(); // someone else's box
  expect(await store.giftMedia(b, id, "photo")).toBeNull();
  expect(await store.reactTo(b, id, "love")).toBe(false);
  await store.deleteGift(b, id);
  expect(await store.openedGifts(a)).toEqual([]); // not opened yet
  const opened = { message: "secret-words", senderName: "Ravi", promise: "secret-promise", card, photo: true, voice: true, reply: null };
  expect(await store.openGift(a, id)).toEqual(opened);
  expect(await store.openedGifts(a)).toEqual([{ ...opened, id, type: "star" }]);
  expect(await store.giftMedia(a, id, "photo")).toEqual(bytes(1, 2, 3));
  expect(await store.giftMedia(a, id, "voice")).toEqual(bytes(4, 5));
  expect((await store.pulse(a, 0))?.gifts[0].opened).toBe(true);
});

it("tells visitors only how many gifts there are, and how the box looks", async () => {
  const box = (await store.boxBySlug("a"))!;
  expect(await store.countGifts(box.id)).toBe(1);
  expect(box.look).toEqual(look);
  expect(Object.keys(box).sort()).toEqual(["greeting", "id", "look", "ownerName", "preview", "slug", "timezone", "unlockAt", "unlocked"]);
  expect(await store.boxBySlug("nope")).toBeNull();
});

it("adds a gift once, however often it is sent", async () => {
  const a = (await store.boxBySlug("a"))!.id;
  const id = randomUUID();
  const before = await store.countGifts(a);
  expect(await Promise.all([1, 2, 3].map(() => send("a", { id })))).toEqual(["ok", "ok", "ok"]);
  expect(await store.countGifts(a)).toBe(before + 1);
  expect(await count("select 1 from media where gift_id = $1", id)).toBe(2);
  expect(await send("b", { id })).toBe("taken"); // the same id for another box
});

it("updates a gift that is sent again, until it is opened", async () => {
  const box = await make("again", new Date(Date.now() - 1000));
  const id = randomUUID();
  await send("again", { id });
  const better = { id, type: "cake" as const, message: "better words", senderName: null, promise: null, photo: null, voice: bytes(7), card: { ...card, title: "New" } };
  expect(await send("again", better)).toBe("ok");
  expect(await store.ownerGifts(box)).toEqual([{ id, type: "cake", opened: false }]);
  expect((await pg.query("select message, sender_name, card_title from gifts where id = $1", [id])).rows).toEqual([{ message: "better words", sender_name: null, card_title: "New" }]);
  expect(await send("b", { id, message: "stolen" })).toBe("taken");

  const seen = { message: "better words", senderName: null, promise: null, card: better.card, photo: false, voice: true, reply: null };
  expect(await store.openGift(box, id)).toEqual(seen);
  expect(await store.giftMedia(box, id, "voice")).toEqual(bytes(7));
  expect(await send("again", better)).toBe("ok"); // nothing new
  for (const change of [{ message: "too late" }, { voice: bytes(8) }, { voice: null }, { senderName: "Ravi" }]) expect(await send("again", { ...better, ...change })).toBe("opened");
  expect(await store.openGift(box, id)).toEqual(seen);
  expect(await store.giftMedia(box, id, "voice")).toEqual(bytes(7));
});

it("lets a friend take a gift back only while the box is shut", async () => {
  const box = await make("back", new Date(Date.now() + HOUR));
  const [one, two] = [randomUUID(), randomUUID()];
  await send("back", { id: one });
  await send("back", { id: two });
  expect(await store.takeBack("a", one)).toBe(false); // wrong box
  expect(await store.takeBack("back", one)).toBe(true);
  expect(await count("select 1 from media where gift_id = $1", one)).toBe(0);
  await open("back");
  expect(await store.takeBack("back", two)).toBe(false);
  expect(await store.countGifts(box)).toBe(1);
});

it("tells a friend about their own gifts, and carries the owner's answer", async () => {
  const box = (await store.boxBySlug("back"))!.id;
  const [{ id }] = await store.ownerGifts(box);
  expect(await store.reactTo(box, id, "love")).toBe(false); // open it first
  await store.openGift(box, id);
  expect(await store.reactTo(box, id, "love")).toBe(true);
  expect(await store.receipts("back", [id, randomUUID()])).toEqual([{ id, reply: "love" }]);
  expect(await store.receipts("a", [id])).toEqual([]);
});

it("keeps a card made from scratch exactly as it was drawn", async () => {
  const id = await make("own", new Date(Date.now() - 1000));
  const own: Card = {
    ...card,
    custom: { base: "rose", bg: "gold", blend: "rani", ink: "wine", pattern: "none", place: "top", stickers: [{ type: "heart", x: 10, y: 20, size: 48, turn: -15 }], strokes: [{ color: "red", pen: "glitter", points: [1, 2, 3, 4] }] },
  };
  const gift = randomUUID();
  expect(await send("own", { id: gift, card: own, senderName: null, promise: null, photo: null, voice: null, message: "hi" })).toBe("ok");
  expect(await store.openGift(id, gift)).toEqual({ message: "hi", senderName: null, promise: null, card: own, photo: false, voice: false, reply: null });
});

it("shows gifts from the version before, and stores what that version can read", async () => {
  const old = (await store.boxBySlug("old"))!;
  expect(old.look).toEqual({ theme: "gold", wrap: "plain", topper: "bow" });
  const [{ id }] = await store.ownerGifts(old.id);
  expect(await store.openGift(old.id, id)).toEqual({
    message: "old words", senderName: "Kabir", promise: null, reply: null, photo: false, voice: false,
    card: { design: "garden", sticker: "sun", font: "classic", title: "Old title", song: "sky", custom: null },
  });
  const { rows } = await pg.query("select card_design, card_sticker, card_font, card_song from gifts g join boxes b on b.id = g.box_id where b.slug = 'own'");
  expect(rows).toEqual([{ card_design: "rose", card_sticker: "sparkle", card_font: "classic", card_song: "diya" }]);
  expect((await pg.query("select theme from boxes where slug = 'own'")).rows).toEqual([{ theme: "gold" }]);
});

it("falls back to plain choices for designs it does not know", async () => {
  await pg.query(`update boxes set look = '{"theme":"neon","wrap":"foil","topper":"star"}' where slug = 'own'`);
  const box = (await store.boxBySlug("own"))!;
  expect(box.look).toEqual({ theme: "gold", wrap: "plain", topper: "star" });
  await pg.query(`update gifts set card = card || '{"design":"nebula","sticker":"ufo","font":"runes"}' where box_id = $1`, [box.id]);
  const [{ id }] = await store.ownerGifts(box.id);
  expect((await store.openGift(box.id, id))?.card).toMatchObject({ design: "gold", sticker: "sparkle", font: "hand" });
});

it("changes a box, its private code and its link preview", async () => {
  const id = await make("change", new Date(Date.now() + HOUR));
  await store.changeBox(id, { name: "Asha Rao", greeting: "Hello", look: { theme: "night", wrap: "dots", topper: "bow" } });
  expect(await store.boxById(id)).toMatchObject({ ownerName: "Asha Rao", greeting: "Hello", look: { theme: "night", wrap: "dots", topper: "bow" }, preview: null });

  const change = { id, slug: "change", version: 0, codeHash: "new-code" };
  expect(await store.changeCode({ ...change, slug: "a" })).toBeNull(); // the page shows another box
  expect(await store.boxByCodeHash("change")).toMatchObject({ version: 0, box: { id } });
  expect(await store.changeCode(change)).toBe(1);
  expect(await store.changeCode(change)).toBe(1); // the same once more, after a lost answer
  expect(await store.changeCode({ ...change, codeHash: "stranger" })).toBeNull(); // still at the old version
  expect(await store.boxByCodeHash("change")).toBeNull();
  const found = (await store.boxByCodeHash("new-code"))!;
  expect(found.version).toBe(1);
  expect(found.box).toEqual(await store.boxById(id));
  expect(await store.sessionSlug(id, 0)).toBeNull();
  expect(await store.sessionSlug(id, 1)).toBe("change");
  expect(await store.pulse(id, 0)).toBeNull();
  expect((await store.pulse(id, 1))?.slug).toBe("change");

  await store.setBoxPreview(id, bytes(1));
  const first = (await store.boxById(id))!.preview;
  await store.setBoxPreview(id, bytes(2));
  expect((await store.boxById(id))!.preview).not.toBe(first); // a new address, so no cache shows the old one
  expect(await store.boxPreview("change")).toEqual(bytes(2));
  expect(await count("select 1 from media where box_id = $1", id)).toBe(1);
});

it("handles missing and full boxes, and clears up after a deleted one", async () => {
  expect(await send("nope")).toBe("missing");
  const id = await make("full", new Date());
  await pg.query("insert into gifts (box_id, gift_type, message) select $1, 'star', 'x' from generate_series(1, $2::int)", [id, LIMITS.giftsPerBox - 1]);
  const last = randomUUID();
  expect(await send("full", { id: last })).toBe("ok");
  expect(await send("full")).toBe("full");
  expect(await send("full", { id: last })).toBe("ok"); // it did arrive before
  await store.deleteBox(id);
  expect(await count("select 1 from gifts where box_id = $1", id)).toBe(0);
  expect(await count("select 1 from media where gift_id = $1", last)).toBe(0);
  expect(await store.pulse(id, 0)).toBeNull();
});

it("keeps the wish when a box has all the photos it may hold", async () => {
  const id = await make("photos", new Date());
  await pg.query(
    `with g as (insert into gifts (box_id, gift_type, message) select $1, 'star', 'x' from generate_series(1, $2::int) returning id)
     insert into media (gift_id, kind, bytes) select id, 'photo', '\\x01' from g`, [id, LIMITS.mediaPerBox]);
  const gift = randomUUID();
  expect(await send("photos", { id: gift })).toBe("bare");
  expect(await send("photos", { id: gift })).toBe("bare");
  expect(await send("photos", { photo: null, voice: null })).toBe("ok");
  const silent = randomUUID();
  expect(await send("photos", { id: silent, message: "", photo: null })).toBe("no-media"); // never an empty card
  expect(await count("select 1 from gifts where id = $1", silent)).toBe(0);
  expect(await store.openGift(id, gift)).toMatchObject({ message: "secret-words", photo: false, voice: false });
});

it("without room, still replaces and removes what a gift already has", async () => {
  const box = await make("tight", new Date(Date.now() - 1000));
  const id = randomUUID();
  const spoken = { id, message: "", photo: null };
  expect(await send("tight", spoken, false)).toBe("no-media");
  expect(await send("tight", spoken)).toBe("ok");
  expect(await send("tight", { ...spoken, voice: bytes(6) }, false)).toBe("ok");
  expect(await send("tight", { id, photo: bytes(1), voice: null }, false)).toBe("bare");
  expect(await send("tight", spoken, false)).toBe("no-media"); // the version before stays
  expect(await store.openGift(box, id)).toMatchObject({ message: "secret-words", photo: false, voice: false });
});

it("keeps a card that is sent by its link, once, until its maker deletes it", async () => {
  const id = randomUUID();
  const sent = { ...wish, id, toName: "Dadi", preview: bytes(9), senderName: "Ravi" };
  expect(await store.addCard({ ...sent, slug: "c0", message: "" }, false)).toBeNull(); // no room for its voice
  expect(await store.addCard({ ...sent, slug: "c1", message: "first", photo: null, preview: bytes(8) }, true)).toEqual({ slug: "c1", extras: true });
  expect(await store.addCard({ ...sent, slug: "c2" }, true)).toEqual({ slug: "c1", extras: true }); // sent again after a lost answer
  const found = (await store.cardBySlug("c1"))!;
  expect(found).toMatchObject({ id, slug: "c1", toName: "Dadi", message: "secret-words", senderName: "Ravi", promise: "secret-promise", card, photo: true, voice: true });
  expect(found.preview).toBeTruthy();
  expect(await store.cardMedia("c1", "preview")).toEqual(bytes(9));
  expect(await store.cardMedia("c1", "voice")).toEqual(bytes(4, 5));
  expect(await store.cardBySlug("c2")).toBeNull();

  expect(await store.deleteCard("c1", randomUUID())).toBe(false);
  expect(await store.deleteCard("c1", id)).toBe(true);
  expect(await store.cardBySlug("c1")).toBeNull();
  expect(await count("select 1 from media where card_id = $1", id)).toBe(0);

  await store.addCard({ ...sent, id: randomUUID(), slug: "older" }, true);
  await store.addCard({ ...sent, id: randomUUID(), slug: "newer" }, false);
  await pg.query("update cards set created_at = now() - interval '121 days' where slug = 'older'");
  expect(await store.cardBySlug("older")).toBeNull(); // even before it is deleted
  expect(await store.cardMedia("older", "photo")).toBeNull();
  await store.clearOldCards();
  expect(await count("select 1 from cards where slug = 'older'")).toBe(0);
  expect(await store.cardBySlug("newer")).not.toBeNull();
});

it("counts attempts per window, and knows there is room", async () => {
  expect(await store.hit("k", 60)).toBe(1);
  expect(await store.hit("k", 60)).toBe(2);
  expect(await store.hit("other", 60)).toBe(1);
  expect(await store.hasRoom()).toBe(true);
});

it("blocks Supabase's public roles", async () => {
  const tables = ["boxes", "gifts", "rate_limits", "cards", "media"];
  for (const role of ["anon", "authenticated"]) {
    await pg.exec(`set role ${role}`);
    for (const table of tables) await expect(pg.query(`select * from ${table}`)).rejects.toThrow(/permission denied/);
    await pg.exec("reset role");
  }
  expect(await count("select 1 from pg_class where relname = any($1) and relkind = 'r' and relrowsecurity", tables)).toBe(tables.length);
});
