import "server-only";
import { db, reading } from "./db";
import type { MediaKind } from "./store";

export type AdminStats = {
  boxes: number;
  gifts: number;
  cards: number;
  photos: number;
  voices: number;
  previews: number;
  mediaBytes: number;
  boxesToday: number;
  giftsToday: number;
  cardsToday: number;
};

export type AdminBox = {
  id: string;
  slug: string;
  ownerName: string;
  greeting: string;
  theme: string;
  timezone: string;
  unlockAt: string;
  unlocked: boolean;
  createdAt: string;
  giftCount: number;
  photoCount: number;
  voiceCount: number;
  hasPreview: boolean;
};

export type AdminGift = {
  id: string;
  boxId: string;
  boxSlug: string;
  ownerName: string;
  boxUnlocked: boolean;
  giftType: string;
  message: string;
  senderName: string | null;
  promise: string | null;
  reply: string | null;
  cardTitle: string;
  cardSong: string;
  openedAt: string | null;
  createdAt: string;
  hasPhoto: boolean;
  hasVoice: boolean;
  photoSize: number;
  voiceSize: number;
};

export type AdminCard = {
  id: string;
  slug: string;
  toName: string;
  senderName: string;
  message: string;
  promise: string | null;
  createdAt: string;
  expired: boolean;
  hasPhoto: boolean;
  hasVoice: boolean;
  hasPreview: boolean;
  photoSize: number;
  voiceSize: number;
};

const CARD_LIFE = "120 days";

export const adminStats = () =>
  reading(async (): Promise<AdminStats> => {
    const [row] = await db()<
      {
        boxes: number;
        gifts: number;
        cards: number;
        photos: number;
        voices: number;
        previews: number;
        mediaBytes: string;
        boxesToday: number;
        giftsToday: number;
        cardsToday: number;
      }[]
    >`
      select
        (select count(*)::int from boxes) as boxes,
        (select count(*)::int from gifts) as gifts,
        (select count(*)::int from cards) as cards,
        (select count(*)::int from media where kind = 'photo') as photos,
        (select count(*)::int from media where kind = 'voice') as voices,
        (select count(*)::int from media where kind = 'preview') as previews,
        (select coalesce(sum(octet_length(bytes)), 0)::bigint from media)::text as "mediaBytes",
        (select count(*)::int from boxes where created_at > now() - interval '24 hours') as "boxesToday",
        (select count(*)::int from gifts where created_at > now() - interval '24 hours') as "giftsToday",
        (select count(*)::int from cards where created_at > now() - interval '24 hours') as "cardsToday"`;
    return { ...row, mediaBytes: Number(row.mediaBytes) };
  });

export const adminBoxes = () =>
  reading(async (): Promise<AdminBox[]> => {
    const rows = await db()<
      (Omit<AdminBox, "unlockAt" | "createdAt"> & { unlockAt: Date; createdAt: Date })[]
    >`
      select
        b.id,
        b.slug,
        b.owner_name as "ownerName",
        b.greeting,
        b.theme,
        b.timezone,
        b.unlock_at as "unlockAt",
        b.unlock_at <= now() as unlocked,
        b.created_at as "createdAt",
        (select count(*)::int from gifts g where g.box_id = b.id) as "giftCount",
        (select count(*)::int from media m join gifts g on g.id = m.gift_id where g.box_id = b.id and m.kind = 'photo') as "photoCount",
        (select count(*)::int from media m join gifts g on g.id = m.gift_id where g.box_id = b.id and m.kind = 'voice') as "voiceCount",
        exists (select 1 from media m where m.box_id = b.id and m.kind = 'preview') as "hasPreview"
      from boxes b
      order by b.created_at desc`;
    return rows.map((r) => ({
      ...r,
      unlockAt: r.unlockAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
    }));
  });

export const adminGifts = () =>
  reading(async (): Promise<AdminGift[]> => {
    const rows = await db()<
      (Omit<AdminGift, "openedAt" | "createdAt"> & { openedAt: Date | null; createdAt: Date })[]
    >`
      select
        g.id,
        g.box_id as "boxId",
        b.slug as "boxSlug",
        b.owner_name as "ownerName",
        b.unlock_at <= now() as "boxUnlocked",
        g.gift_type as "giftType",
        g.message,
        g.sender_name as "senderName",
        g.promise,
        g.reply,
        g.card_title as "cardTitle",
        g.card_song as "cardSong",
        g.opened_at as "openedAt",
        g.created_at as "createdAt",
        exists (select 1 from media m where m.gift_id = g.id and m.kind = 'photo') as "hasPhoto",
        exists (select 1 from media m where m.gift_id = g.id and m.kind = 'voice') as "hasVoice",
        coalesce((select octet_length(m.bytes)::int from media m where m.gift_id = g.id and m.kind = 'photo'), 0) as "photoSize",
        coalesce((select octet_length(m.bytes)::int from media m where m.gift_id = g.id and m.kind = 'voice'), 0) as "voiceSize"
      from gifts g
      join boxes b on b.id = g.box_id
      order by g.created_at desc`;
    return rows.map((r) => ({
      ...r,
      openedAt: r.openedAt ? r.openedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    }));
  });

export const adminCards = () =>
  reading(async (): Promise<AdminCard[]> => {
    const rows = await db()<
      (Omit<AdminCard, "createdAt"> & { createdAt: Date })[]
    >`
      select
        c.id,
        c.slug,
        c.to_name as "toName",
        c.sender_name as "senderName",
        c.message,
        c.promise,
        c.created_at as "createdAt",
        c.created_at <= now() - ${CARD_LIFE}::interval as expired,
        exists (select 1 from media m where m.card_id = c.id and m.kind = 'photo') as "hasPhoto",
        exists (select 1 from media m where m.card_id = c.id and m.kind = 'voice') as "hasVoice",
        exists (select 1 from media m where m.card_id = c.id and m.kind = 'preview') as "hasPreview",
        coalesce((select octet_length(m.bytes)::int from media m where m.card_id = c.id and m.kind = 'photo'), 0) as "photoSize",
        coalesce((select octet_length(m.bytes)::int from media m where m.card_id = c.id and m.kind = 'voice'), 0) as "voiceSize"
      from cards c
      order by c.created_at desc`;
    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));
  });

const only = (rows: { bytes: Uint8Array }[]) => (rows[0] ? new Uint8Array(rows[0].bytes) : null);

export const adminMedia = (target: "box" | "gift" | "card", id: string, kind: MediaKind) =>
  reading(async () => {
    if (target === "box") {
      return only(
        await db()<{ bytes: Uint8Array }[]>`
          select bytes from media where box_id = ${id}::uuid and kind = ${kind}`,
      );
    }
    if (target === "gift") {
      return only(
        await db()<{ bytes: Uint8Array }[]>`
          select bytes from media where gift_id = ${id}::uuid and kind = ${kind}`,
      );
    }
    return only(
      await db()<{ bytes: Uint8Array }[]>`
        select bytes from media where card_id = ${id}::uuid and kind = ${kind}`,
    );
  });
