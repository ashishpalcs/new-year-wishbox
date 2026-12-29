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
export const boxByCodeHash = (hash: string) =>
  reading(async () => {
    const [row] = await db()<(BoxRow & { version: number })[]>`
      select ${boxColumns()}, b.session_version as version from boxes b where b.code_hash = ${hash}`;
    if (!row) return null;
    const { version, ...box } = row;
    return { box: toBox(box)!, version };
  });
/** The slug of the box a session belongs to. Null when the box is gone or has a newer private code. */
export const sessionSlug = (id: string, version: number) =>
  reading(async () => (await db()<{ slug: string }[]>`
    select slug from boxes where id = ${id}::uuid and session_version = ${version}::int`)[0]?.slug ?? null);

/**
 * The old private code and all sessions stop working at once. The answer is the version for
 * the new session. The same code once more, after an answer that got lost, changes nothing.
 */
export async function changeCode(b: { id: string; version: number; slug: string; codeHash: string }) {
  const [row] = await db()<{ version: number }[]>`
    update boxes set code_hash = ${b.codeHash}, session_version = session_version + (code_hash <> ${b.codeHash})::int
    where id = ${b.id}::uuid and slug = ${b.slug} and (session_version = ${b.version}::int or code_hash = ${b.codeHash})
    returning session_version as version`;
  return row?.version ?? null;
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

/** What My box asks for again and again while it is open. Null when the session no longer counts. */
export const pulse = (boxId: string, version: number) =>
  reading(async () => {
    const [row] = await db()<{ slug: string; unlocked: boolean; gifts: OwnerGift[] }[]>`
      select b.slug, b.unlock_at <= now() as unlocked,
        coalesce((select json_agg(json_build_object('id', g.id, 'type', g.gift_type, 'opened', g.opened_at is not null)
                                  order by g.created_at, g.id)
                  from gifts g where g.box_id = b.id), '[]') as gifts
      from boxes b where b.id = ${boxId}::uuid and b.session_version = ${version}::int`;
    return row ?? null;
  });

const SOFT_FULL = 340 * 1024 * 1024; // the free database holds 500 MB
let room: { at: number; free: boolean } | undefined;
/** Photos, voices and previews stop being kept well before the database is full. Wishes always fit. */
export async function hasRoom() {
  if (!room || Date.now() - room.at > 60_000) {
    // Not the size of the database, which stays the same after old boxes are deleted.
    const [row] = await db()<{ size: string }[]>`select coalesce(sum(octet_length(bytes)), 0) as size from media`;
    room = { at: Date.now(), free: Number(row.size) < SOFT_FULL };
  }
  return room.free;
}

const base64 = (bytes: Uint8Array | null) => (bytes ? Buffer.from(bytes).toString("base64") : null);

/** The photo, voice and preview that came with a wish, as rows. */
const sentMedia = (m: { photo: Uint8Array | null; voice: Uint8Array | null; preview?: Uint8Array | null }) => db()`
  select kind, decode(data, 'base64') as bytes
  from (values ('photo', ${base64(m.photo)}::text), ('voice', ${base64(m.voice)}::text), ('preview', ${base64(m.preview ?? null)}::text)) as v (kind, data)
  where data is not null`;

/** "bare" means that the words are stored, but not every photo or voice that came with them. */
export type Added = "ok" | "bare" | "missing" | "full" | "taken" | "opened" | "no-media";
/**
 * `id` is made by the friend's phone, so sending the same gift again after a lost answer never makes two.
 * Until it is opened, the latest version counts. Without room, only photos and voices it already has are replaced.
 */
export async function addGift(g: Wish & { id: string; slug: string; type: GiftType }, room: boolean): Promise<Added> {
  const { card } = g;
  const all = Number(!!g.photo) + Number(!!g.voice);
  const [row] = await db()<{ found: boolean; packed: boolean; added: boolean; kept: number }[]>`
    with box as (
      select id, (select count(*) from gifts where box_id = b.id) >= ${LIMITS.giftsPerBox}::int as packed,
        (select count(*) from media m join gifts x on x.id = m.gift_id where x.box_id = b.id) < ${LIMITS.mediaPerBox}::int as room
      from boxes b where slug = ${g.slug}),
    sent as (${sentMedia(g)}),
    fits as (
      select kind, bytes from sent
      where (${room}::boolean and (select room from box)) or kind in (select kind from media where gift_id = ${g.id}::uuid)),
    added as (
      insert into gifts (id, box_id, gift_type, message, sender_name, promise, card,
                         card_design, card_sticker, card_font, card_title, card_song)
      select ${g.id}::uuid, id, ${g.type}, ${g.message}, ${g.senderName}::text, ${g.promise}::text, ${db().json(card)}::jsonb,
             ${OLD_DESIGN[card.design] ?? card.design}, ${OLD_STICKERS.includes(card.sticker) ? card.sticker : "sparkle"},
             ${OLD_FONT[card.font] ?? card.font}, ${card.title}, ${OLD_SONGS.includes(card.song) ? card.song : "none"}
      from box
      where (not packed or exists (select 1 from gifts where id = ${g.id}::uuid))
        and (${!!g.message}::boolean or exists (select 1 from fits where kind = 'voice'))
      on conflict (id) do update set
        gift_type = excluded.gift_type, message = excluded.message, sender_name = excluded.sender_name,
        promise = excluded.promise, card = excluded.card, card_design = excluded.card_design, card_sticker = excluded.card_sticker,
        card_font = excluded.card_font, card_title = excluded.card_title, card_song = excluded.card_song
      where gifts.opened_at is null and gifts.box_id = excluded.box_id
      returning id),
    gone as (delete from media m using added where m.gift_id = added.id and m.kind not in (select kind from sent)),
    kept as (
      insert into media (gift_id, kind, bytes) select added.id, kind, bytes from added, fits
      on conflict (gift_id, kind) do update set bytes = excluded.bytes
      returning 1)
    select exists (select 1 from box) as found, coalesce((select packed from box), false) as packed,
      exists (select 1 from added) as added, (select count(*)::int from kept) as kept`;
  if (row.added) return row.kept === all ? "ok" : "bare";
  if (!row.found) return "missing";

  // Rare: the box takes no more, or this gift is already there and cannot change.
  const [there] = await db()<{ slug: string; opened: boolean; same: boolean; kept: number }[]>`
    with sent as (${sentMedia(g)}), had as (select kind, bytes from media where gift_id = ${g.id}::uuid)
    select b.slug, g.opened_at is not null as opened, (select count(*)::int from had) as kept,
      g.gift_type = ${g.type} and g.message = ${g.message} and g.sender_name is not distinct from ${g.senderName}::text
        and g.promise is not distinct from ${g.promise}::text and g.card is not distinct from ${db().json(card)}::jsonb
        and not exists (select 1 from had where not exists (select 1 from sent where sent.kind = had.kind and sent.bytes = had.bytes)) as same
    from gifts g join boxes b on b.id = g.box_id where g.id = ${g.id}::uuid`;
  if (!there) return row.packed ? "full" : "no-media";
  if (there.slug !== g.slug) return "taken";
  if (!there.opened) return "no-media";
  if (!there.same) return "opened";
  return there.kept === all ? "ok" : "bare";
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

/**
 * Keeps a card that is sent by its link. The same card once more, after an answer that got lost,
 * brings the latest version and keeps its first slug. Null when a card without words has no room for its voice.
 */
export async function addCard(c: Wish & { id: string; slug: string; toName: string; preview: Uint8Array<ArrayBuffer> | null }, room: boolean) {
  const [row] = await db()<{ slug: string; kept: number }[]>`
    with sent as (${sentMedia(c)}),
    fits as (
      select kind, bytes from sent
      where ${room}::boolean or kind in (select kind from media where card_id = ${c.id}::uuid)),
    added as (
      insert into cards (id, slug, card, to_name, message, sender_name, promise)
      select ${c.id}::uuid, ${c.slug}, ${db().json(c.card)}::jsonb, ${c.toName}, ${c.message}, ${c.senderName}::text, ${c.promise}::text
      where ${!!c.message}::boolean or exists (select 1 from fits where kind = 'voice')
      on conflict (id) do update set
        card = excluded.card, to_name = excluded.to_name, message = excluded.message,
        sender_name = excluded.sender_name, promise = excluded.promise
      returning id, slug),
    gone as (delete from media m using added where m.card_id = added.id and m.kind not in (select kind from sent)),
    kept as (
      insert into media (card_id, kind, bytes) select added.id, kind, bytes from added, fits
      on conflict (card_id, kind) do update set bytes = excluded.bytes
      returning kind)
    select slug, (select count(*)::int from kept where kind <> 'preview') as kept from added`;
  return row ? { slug: row.slug, extras: row.kept === Number(!!c.photo) + Number(!!c.voice) } : null;
}

/** Cards are for the season. They stop opening after about four months, and are deleted soon after. */
const CARD_LIFE = "120 days";
export const cardBySlug = (slug: string) =>
  reading(async () => {
    const [row] = await db()<SentCard[]>`
      select c.id, c.slug, c.card, c.to_name as "toName", c.message, c.sender_name as "senderName", c.promise,
        exists (select 1 from media m where m.card_id = c.id and m.kind = 'photo') as photo,
        exists (select 1 from media m where m.card_id = c.id and m.kind = 'voice') as voice,
        (select m.id from media m where m.card_id = c.id and m.kind = 'preview') as preview
      from cards c where c.slug = ${slug} and c.created_at > now() - ${CARD_LIFE}::interval`;
    return row ? { ...row, card: readCard(row.card) } : null;
  });
/** Only the phone that made a card knows its id. */
export async function deleteCard(slug: string, id: string) {
  const gone = await db()`delete from cards where slug = ${slug} and id = ${id}::uuid`;
  return gone.count > 0;
}
export async function clearOldCards() {
  await db()`delete from cards where created_at < now() - ${CARD_LIFE}::interval`;
}

const only = (rows: { bytes: Uint8Array }[]) => (rows[0] ? new Uint8Array(rows[0].bytes) : null);
export const boxPreview = (slug: string) =>
  reading(async () => only(await db()<{ bytes: Uint8Array }[]>`
    select m.bytes from media m join boxes b on b.id = m.box_id where b.slug = ${slug} and m.kind = 'preview'`));
export const cardMedia = (slug: string, kind: MediaKind) =>
  reading(async () => only(await db()<{ bytes: Uint8Array }[]>`
    select m.bytes from media m join cards c on c.id = m.card_id where c.slug = ${slug} and m.kind = ${kind}
      and c.created_at > now() - ${CARD_LIFE}::interval`));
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

/** Counts one attempt in the current window. Now and then it clears old counts and old cards. */
export async function hit(key: string, minutes: number) {
  const size = minutes * 60_000;
  const start = new Date(Math.floor(Date.now() / size) * size).toISOString();
  if (Math.random() < 0.02) {
    await db()`delete from rate_limits where window_start < now() - interval '1 day'`;
    await clearOldCards();
  }
  const [row] = await db()<{ count: number }[]>`
    insert into rate_limits as r (key, window_start) values (${key}, ${start}::timestamptz)
    on conflict (key, window_start) do update set count = r.count + 1
    returning count`;
  return row.count;
}
