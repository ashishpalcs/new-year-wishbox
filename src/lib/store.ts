import "server-only";
import { db } from "./db";
import { LIMITS, type Card, type GiftType, type Theme } from "./options";

export type PublicBox = {
  id: string;
  slug: string;
  ownerName: string;
  greeting: string;
  theme: Theme;
  timezone: string;
  unlockAt: Date;
  unlocked: boolean;
};
/** What the owner's list holds. The sender, card and message are deliberately absent. */
export type OwnerGift = { id: string; type: GiftType; opened: boolean };
/** What is inside a gift, once it may be opened. */
export type OpenedGift = { message: string; senderName: string | null; card: Card };

const boxColumns = () => db()`
  id, slug, owner_name as "ownerName", greeting, theme, timezone,
  unlock_at as "unlockAt", unlock_at <= now() as unlocked`;

export async function insertBox(b: {
  slug: string;
  name: string;
  greeting: string;
  theme: Theme;
  timezone: string;
  unlockAt: Date;
  codeHash: string;
}) {
  const [row] = await db()<{ id: string }[]>`
    insert into boxes (slug, owner_name, greeting, theme, timezone, unlock_at, code_hash)
    values (${b.slug}, ${b.name}, ${b.greeting}, ${b.theme}, ${b.timezone},
            ${b.unlockAt.toISOString()}::timestamptz, ${b.codeHash})
    returning id`;
  return row.id;
}

export async function boxBySlug(slug: string) {
  const [box] = await db()<PublicBox[]>`select ${boxColumns()} from boxes where slug = ${slug}`;
  return box ?? null;
}
export async function boxById(id: string) {
  const [box] = await db()<PublicBox[]>`select ${boxColumns()} from boxes where id = ${id}::uuid`;
  return box ?? null;
}
export async function boxIdByCodeHash(hash: string) {
  const [box] = await db()<{ id: string }[]>`select id from boxes where code_hash = ${hash}`;
  return box?.id ?? null;
}

/** For visitors: gift designs and a count. No names, ids or messages. */
export async function publicGifts(boxId: string) {
  const rows = await db()<{ type: GiftType; total: number }[]>`
    select gift_type as type, (count(*) over ())::int as total
    from gifts where box_id = ${boxId}::uuid order by created_at desc limit 12`;
  return { types: rows.map((r) => r.type), total: rows[0]?.total ?? 0 };
}

export async function ownerGifts(boxId: string) {
  return [
    ...(await db()<OwnerGift[]>`
      select id, gift_type as type, opened_at is not null as opened
      from gifts where box_id = ${boxId}::uuid order by created_at, id`),
  ];
}

export async function addGift(g: {
  slug: string;
  type: GiftType;
  message: string;
  senderName: string | null;
  card: Card;
}): Promise<"ok" | "missing" | "full"> {
  const [row] = await db()<{ found: boolean; added: boolean }[]>`
    with box as (select id from boxes where slug = ${g.slug}),
    added as (
      insert into gifts (box_id, gift_type, message, sender_name, card_design, card_sticker, card_font, card_title, card_song, card_custom)
      select id, ${g.type}, ${g.message}, ${g.senderName}::text,
             ${g.card.design}, ${g.card.sticker}, ${g.card.font}, ${g.card.title},
             ${g.card.song}, ${g.card.custom && db().json(g.card.custom)}::jsonb from box
      where (select count(*) from gifts where box_id = box.id) < ${LIMITS.giftsPerBox}::int
      returning 1)
    select exists (select 1 from box) as found, exists (select 1 from added) as added`;
  return row.added ? "ok" : row.found ? "full" : "missing";
}

/** The only query that reads a message, card or sender. It checks both the owner and the time. */
export async function openGift(boxId: string, giftId: string): Promise<OpenedGift | null> {
  const [row] = await db()<(Card & Omit<OpenedGift, "card">)[]>`
    update gifts g set opened_at = coalesce(g.opened_at, now())
    from boxes b
    where g.id = ${giftId}::uuid and b.id = ${boxId}::uuid
      and g.box_id = b.id and b.unlock_at <= now()
    returning g.message, g.sender_name as "senderName", g.card_design as design,
              g.card_sticker as sticker, g.card_font as font, g.card_title as title,
              g.card_song as song, g.card_custom as custom`;
  if (!row) return null;
  const { message, senderName, ...card } = row;
  return { message, senderName, card };
}

export async function deleteGift(boxId: string, giftId: string) {
  await db()`delete from gifts where id = ${giftId}::uuid and box_id = ${boxId}::uuid`;
}
export async function deleteBox(boxId: string) {
  await db()`delete from boxes where id = ${boxId}::uuid`;
}

/** Counts one attempt in the current window and clears records older than a day. */
export async function hit(key: string, minutes: number) {
  const size = minutes * 60_000;
  const start = new Date(Math.floor(Date.now() / size) * size).toISOString();
  await db()`delete from rate_limits where window_start < now() - interval '1 day'`;
  const [row] = await db()<{ count: number }[]>`
    insert into rate_limits as r (key, window_start) values (${key}, ${start}::timestamptz)
    on conflict (key, window_start) do update set count = r.count + 1
    returning count`;
  return row.count;
}
