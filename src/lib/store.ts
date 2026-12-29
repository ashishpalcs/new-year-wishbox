import "server-only";
import { db, reading } from "./db";
import { LIMITS, readCard, readLook, type Card, type CardDesign, type CardFont, type GiftType, type Look, type Reaction, type Sticker, type Theme } from "./options";

export type PublicBox = {
  id: string;
  slug: string;
  ownerName: string;
  greeting: string;
  look: Look;
  timezone: string;
  unlockAt: Date;
  unlocked: boolean;
  /** Changes with every new link preview, null when there is none. */
  preview: string | null;
};
/** What the owner's list holds. The sender, card and message are deliberately absent. */
export type OwnerGift = { id: string; type: GiftType; opened: boolean };
/** What friends write, for a gift or for a card of its own. */
export type Wish = {
  card: Card;
  message: string;
  senderName: string | null;
  promise: string | null;
  photo: Uint8Array<ArrayBuffer> | null;
  voice: Uint8Array<ArrayBuffer> | null;
};
/** What is inside, once it may be read. Photos and voices are fetched one by one. */
export type OpenedWish = Omit<Wish, "photo" | "voice"> & { photo: boolean; voice: boolean };
export type OpenedGift = OpenedWish & { reply: Reaction | null };
export type SentCard = OpenedWish & { id: string; slug: string; toName: string; preview: string | null };
export type MediaKind = "photo" | "voice" | "preview";

/**
 * Before looks and new designs existed, the site stored these columns. They still
 * get the nearest older choice, so going back to that version breaks nothing.
 */
const OLD_THEME: Partial<Record<Theme, Theme>> = { marigold: "gold", ivory: "gold", night: "coral", cocoa: "coral" };
const OLD_DESIGN: Partial<Record<CardDesign, CardDesign>> = { lanterns: "gold", rangoli: "rose", kites: "marigold", palace: "marigold", party: "champagne", lights: "gold" };
const OLD_STICKERS: Sticker[] = ["sparkle", "heart", "cheers", "diya", "flower", "sun"];
const OLD_FONT: Partial<Record<CardFont, CardFont>> = { round: "fancy", sign: "classic" };
const OLD_SONGS = ["auld", "bells", "diya", "sky", "sunrise", "parade"];

type BoxRow = Omit<PublicBox, "look"> & { look: Partial<Look> | null; theme: string };
const boxColumns = () => db()`
  b.id, b.slug, b.owner_name as "ownerName", b.greeting, b.theme, b.look, b.timezone,
  b.unlock_at as "unlockAt", b.unlock_at <= now() as unlocked,
  (select m.id from media m where m.box_id = b.id and m.kind = 'preview') as preview`;
const toBox = (row: BoxRow | undefined): PublicBox | null => {
  if (!row) return null;
  const { theme, look, ...box } = row;
  return { ...box, look: readLook(look, theme) };
};

export async function insertBox(b: {
  slug: string;
  name: string;
  greeting: string;
  look: Look;
  timezone: string;
  unlockAt: Date;
  codeHash: string;
}) {
  const [row] = await db()<{ id: string; unlocked: boolean }[]>`
    insert into boxes (slug, owner_name, greeting, theme, look, timezone, unlock_at, code_hash)
    values (${b.slug}, ${b.name}, ${b.greeting}, ${OLD_THEME[b.look.theme] ?? b.look.theme}, ${db().json(b.look)}::jsonb,
            ${b.timezone}, ${b.unlockAt.toISOString()}::timestamptz, ${b.codeHash})
    returning id, unlock_at <= now() as unlocked`;
  return row;
}

export async function changeBox(id: string, b: { name: string; greeting: string; look: Look }) {
  await db()`
    update boxes set owner_name = ${b.name}, greeting = ${b.greeting},
      theme = ${OLD_THEME[b.look.theme] ?? b.look.theme}, look = ${db().json(b.look)}::jsonb
    where id = ${id}::uuid`;
}

export const boxBySlug = (slug: string) =>
  reading(async () => toBox((await db()<BoxRow[]>`select ${boxColumns()} from boxes b where b.slug = ${slug}`)[0]));
export const boxById = (id: string) =>
  reading(async () => toBox((await db()<BoxRow[]>`select ${boxColumns()} from boxes b where b.id = ${id}::uuid`)[0]));
export const boxIdByCodeHash = (hash: string) =>
  reading(async () => (await db()<{ id: string }[]>`select id from boxes where code_hash = ${hash}`)[0]?.id ?? null);

/** The old private code stops working at once. */
export async function changeCode(id: string, codeHash: string) {
  await db()`update boxes set code_hash = ${codeHash} where id = ${id}::uuid`;
}

/** For visitors: how many gifts there are, and nothing else. */
export const countGifts = (boxId: string) =>
  reading(async () => (await db()<{ n: number }[]>`select count(*)::int as n from gifts where box_id = ${boxId}::uuid`)[0].n);

export const ownerGifts = (boxId: string) =>
  reading(async () => [
    ...(await db()<OwnerGift[]>`
      select id, gift_type as type, opened_at is not null as opened
      from gifts where box_id = ${boxId}::uuid order by created_at, id`),
  ]);

/** What My box asks for again and again while it is open. Null when the box is gone. */
export const pulse = (boxId: string) =>
  reading(async () => {
    const [row] = await db()<{ unlocked: boolean; gifts: OwnerGift[] }[]>`
      select b.unlock_at <= now() as unlocked,
        coalesce((select json_agg(json_build_object('id', g.id, 'type', g.gift_type, 'opened', g.opened_at is not null)
                                  order by g.created_at, g.id)
                  from gifts g where g.box_id = b.id), '[]') as gifts
      from boxes b where b.id = ${boxId}::uuid`;
    return row ?? null;
  });

const SOFT_FULL = 380 * 1024 * 1024; // the free database holds 500 MB
let room: { at: number; free: boolean } | undefined;
/** Photos, voices and previews stop being kept well before the database is full. Wishes always fit. */
export async function hasRoom() {
  if (!room || Date.now() - room.at > 60_000) {
    const [row] = await db()<{ size: string }[]>`select pg_database_size(current_database()) as size`;
    room = { at: Date.now(), free: Number(row.size) < SOFT_FULL };
  }
  return room.free;
}

const base64 = (bytes: Uint8Array | null) => (bytes ? Buffer.from(bytes).toString("base64") : null);

/** `id` is made by the friend's phone, so sending the same gift again after a lost answer adds nothing. */
export async function addGift(g: Wish & { id: string; slug: string; type: GiftType }): Promise<"ok" | "missing" | "full" | "taken"> {
  const { card } = g;
  const [row] = await db()<{ found: boolean; added: boolean }[]>`
    with box as (select id from boxes where slug = ${g.slug}),
    added as (
      insert into gifts (id, box_id, gift_type, message, sender_name, promise, card,
                         card_design, card_sticker, card_font, card_title, card_song)
      select ${g.id}::uuid, id, ${g.type}, ${g.message}, ${g.senderName}::text, ${g.promise}::text, ${db().json(card)}::jsonb,
             ${OLD_DESIGN[card.design] ?? card.design}, ${OLD_STICKERS.includes(card.sticker) ? card.sticker : "sparkle"},
             ${OLD_FONT[card.font] ?? card.font}, ${card.title}, ${OLD_SONGS.includes(card.song) ? card.song : "none"}
      from box
      where (select count(*) from gifts where box_id = box.id) < ${LIMITS.giftsPerBox}::int
      on conflict (id) do nothing
      returning id, box_id),
    kept as (
      insert into media (gift_id, kind, bytes)
      select added.id, m.kind, decode(m.data, 'base64')
      from added, (values ('photo', ${base64(g.photo)}::text), ('voice', ${base64(g.voice)}::text)) as m (kind, data)
      where m.data is not null
        and (select count(*) from media x join gifts y on y.id = x.gift_id where y.box_id = added.box_id) < ${LIMITS.mediaPerBox}::int)
    select exists (select 1 from box) as found, exists (select 1 from added) as added`;
  if (row.added) return "ok";
  if (!row.found) return "missing";
  // Asked on its own, so that it also sees the same gift arriving twice at one moment.
  const [there] = await db()<{ slug: string }[]>`select b.slug from gifts g join boxes b on b.id = g.box_id where g.id = ${g.id}::uuid`;
  if (!there) return "full";
  return there.slug === g.slug ? "ok" : "taken";
}

type CardRow = Card & { stored: Card | null };
const cardColumns = () => db()`
  g.card as stored, g.card_design as design, g.card_sticker as sticker, g.card_font as font,
  g.card_title as title, g.card_song as song, g.card_custom as custom`;

/** The only query that reads a gift's message, card or sender. It checks both the owner and the time. */
export async function openGift(boxId: string, giftId: string): Promise<OpenedGift | null> {
  const row = await reading(async () => {
    const [found] = await db()<(CardRow & Omit<OpenedGift, "card">)[]>`
      select g.message, g.sender_name as "senderName", g.promise, g.reply, ${cardColumns()},
        exists (select 1 from media m where m.gift_id = g.id and m.kind = 'photo') as photo,
        exists (select 1 from media m where m.gift_id = g.id and m.kind = 'voice') as voice
      from gifts g join boxes b on b.id = g.box_id
      where g.id = ${giftId}::uuid and b.id = ${boxId}::uuid and b.unlock_at <= now()`;
    return found;
  });
  if (!row) return null;
  try {
    // On its own, so that a card can still be read if the database takes no changes.
    await db()`update gifts set opened_at = now() where id = ${giftId}::uuid and opened_at is null`;
  } catch (e) {
    console.error("could not mark a gift as opened", e);
  }
  const { message, senderName, promise, reply, photo, voice, stored, ...older } = row;
  return { message, senderName, promise, reply, photo, voice, card: readCard(stored ?? older) };
}

/** Every gift the owner has already opened, to keep. */
export async function openedGifts(boxId: string): Promise<(OpenedGift & { id: string; type: GiftType })[]> {
  const rows = await db()<(CardRow & Omit<OpenedGift, "card"> & { id: string; type: GiftType })[]>`
    select g.id, g.gift_type as type, g.message, g.sender_name as "senderName", g.promise, g.reply, ${cardColumns()},
      exists (select 1 from media m where m.gift_id = g.id and m.kind = 'photo') as photo,
      exists (select 1 from media m where m.gift_id = g.id and m.kind = 'voice') as voice
    from gifts g join boxes b on b.id = g.box_id
    where b.id = ${boxId}::uuid and b.unlock_at <= now() and g.opened_at is not null
    order by g.created_at, g.id`;
  return rows.map(({ id, type, message, senderName, promise, reply, photo, voice, stored, ...older }) => ({
    id, type, message, senderName, promise, reply, photo, voice, card: readCard(stored ?? older),
  }));
}

/** An answer to a gift that has been opened. */
export async function reactTo(boxId: string, giftId: string, reply: Reaction) {
  const done = await db()`
    update gifts g set reply = ${reply} from boxes b
    where g.id = ${giftId}::uuid and b.id = ${boxId}::uuid and g.box_id = b.id
      and b.unlock_at <= now() and g.opened_at is not null`;
  return done.count > 0;
}

/** For a friend's phone, which knows the ids of its own gifts: which are still there, and any answer. */
export const receipts = (slug: string, ids: string[]) =>
  reading(async () => [
    ...(await db()<{ id: string; reply: Reaction | null }[]>`
      select g.id, g.reply from gifts g join boxes b on b.id = g.box_id
      where b.slug = ${slug} and g.id = any(${ids}::uuid[])`),
  ]);

/** A friend may take a gift back until the box opens. */
export async function takeBack(slug: string, giftId: string) {
  const gone = await db()`
    delete from gifts g using boxes b
    where g.id = ${giftId}::uuid and b.id = g.box_id and b.slug = ${slug} and b.unlock_at > now()`;
  return gone.count > 0;
}

export async function deleteGift(boxId: string, giftId: string) {
  await db()`delete from gifts where id = ${giftId}::uuid and box_id = ${boxId}::uuid`;
}
export async function deleteBox(boxId: string) {
  await db()`delete from boxes where id = ${boxId}::uuid`;
}

/** Keeps a card that is sent by its link. The answer is the slug it can be found under. */
export async function addCard(c: Wish & { id: string; slug: string; toName: string; preview: Uint8Array<ArrayBuffer> | null }): Promise<string | null> {
  const [row] = await db()<{ slug: string }[]>`
    with added as (
      insert into cards (id, slug, card, to_name, message, sender_name, promise)
      values (${c.id}::uuid, ${c.slug}, ${db().json(c.card)}::jsonb, ${c.toName}, ${c.message}, ${c.senderName}, ${c.promise})
      on conflict (id) do nothing
      returning id, slug),
    kept as (
      insert into media (card_id, kind, bytes)
      select added.id, m.kind, decode(m.data, 'base64')
      from added, (values ('photo', ${base64(c.photo)}::text), ('voice', ${base64(c.voice)}::text), ('preview', ${base64(c.preview)}::text)) as m (kind, data)
      where m.data is not null)
    select slug from added`;
  if (row) return row.slug;
  // The same card once more, after an answer that got lost.
  return (await db()<{ slug: string }[]>`select slug from cards where id = ${c.id}::uuid`)[0]?.slug ?? null;
}

export const cardBySlug = (slug: string) =>
  reading(async () => {
    const [row] = await db()<SentCard[]>`
      select c.id, c.slug, c.card, c.to_name as "toName", c.message, c.sender_name as "senderName", c.promise,
        exists (select 1 from media m where m.card_id = c.id and m.kind = 'photo') as photo,
        exists (select 1 from media m where m.card_id = c.id and m.kind = 'voice') as voice,
        (select m.id from media m where m.card_id = c.id and m.kind = 'preview') as preview
      from cards c where c.slug = ${slug}`;
    return row ? { ...row, card: readCard(row.card) } : null;
  });
/** Only the phone that made a card knows its id. */
export async function deleteCard(slug: string, id: string) {
  const gone = await db()`delete from cards where slug = ${slug} and id = ${id}::uuid`;
  return gone.count > 0;
}
/** Cards are for the season. They go after about four months. */
export async function clearOldCards() {
  await db()`delete from cards where created_at < now() - interval '120 days'`;
}

const only = (rows: { bytes: Uint8Array }[]) => (rows[0] ? new Uint8Array(rows[0].bytes) : null);
export const boxPreview = (slug: string) =>
  reading(async () => only(await db()<{ bytes: Uint8Array }[]>`
    select m.bytes from media m join boxes b on b.id = m.box_id where b.slug = ${slug} and m.kind = 'preview'`));
export const cardMedia = (slug: string, kind: MediaKind) =>
  reading(async () => only(await db()<{ bytes: Uint8Array }[]>`
    select m.bytes from media m join cards c on c.id = m.card_id where c.slug = ${slug} and m.kind = ${kind}`));
/** A photo or voice from a gift: for its owner only, and only once the box is open. */
export const giftMedia = (boxId: string, giftId: string, kind: MediaKind) =>
  reading(async () => only(await db()<{ bytes: Uint8Array }[]>`
    select m.bytes from media m join gifts g on g.id = m.gift_id join boxes b on b.id = g.box_id
    where g.id = ${giftId}::uuid and b.id = ${boxId}::uuid and b.unlock_at <= now() and m.kind = ${kind}`));

export async function setBoxPreview(boxId: string, bytes: Uint8Array) {
  await db().begin(async (sql) => {
    await sql`delete from media where box_id = ${boxId}::uuid and kind = 'preview'`;
    await sql`insert into media (box_id, kind, bytes) values (${boxId}::uuid, 'preview', decode(${base64(bytes)}::text, 'base64'))`;
  });
}

/** Counts one attempt in the current window. Now and then it clears records older than a day. */
export async function hit(key: string, minutes: number) {
  const size = minutes * 60_000;
  const start = new Date(Math.floor(Date.now() / size) * size).toISOString();
  if (Math.random() < 0.02) await db()`delete from rate_limits where window_start < now() - interval '1 day'`;
  const [row] = await db()<{ count: number }[]>`
    insert into rate_limits as r (key, window_start) values (${key}, ${start}::timestamptz)
    on conflict (key, window_start) do update set count = r.count + 1
    returning count`;
  return row.count;
}
