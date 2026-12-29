import { z } from "zod";
import { CARD_KEYS, DEFAULT_TITLE, FONT_KEYS, GIFT_KEYS, LIMITS, PAINT_KEYS, PEN_KEYS, STICKER_KEYS, THEME_KEYS, TOPPER_KEYS, WRAP_KEYS } from "./options";
import { isJpeg, jpegSize } from "./photo";
import { isSongKey } from "./songs";
import { isTimeZone } from "./unlock";
import { isVoice } from "./voice";

// Postgres cannot hold NUL or half an emoji; the other control characters are never useful.
const clean = (s: string) =>
  s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").replace(/\p{Surrogate}/gu, "").trim();
const text = (max: number, tooLong: string) =>
  z.string().max(max * 4).transform(clean).pipe(z.string().max(max, tooLong));
const line = (max: number, tooLong: string) =>
  text(max, tooLong).transform((s) => s.replace(/\s+/g, " "));

const name = line(LIMITS.name, `Keep the name under ${LIMITS.name} characters.`);
export const slug = z.string().regex(/^[0-9a-z]{1,20}$/, "This link is not complete.");
export const isSlug = (s: string) => slug.safeParse(s).success;

export const boxSchema = z.object({
  name: name.refine(Boolean, "Add your name so friends know whose box it is."),
  greeting: line(LIMITS.greeting, `Keep the line for your friends under ${LIMITS.greeting} characters.`),
  look: z.object({ theme: z.enum(THEME_KEYS), wrap: z.enum(WRAP_KEYS), topper: z.enum(TOPPER_KEYS) }),
});
export const createBoxSchema = boxSchema.extend({
  timezone: z.string().max(64).refine(isTimeZone, "We could not read your time zone."),
});

const whole = (min: number, max: number) => z.number().int().min(min).max(max);
const customSchema = z
  .object({
    base: z.enum(CARD_KEYS).nullish(),
    bg: z.enum(PAINT_KEYS),
    blend: z.enum(PAINT_KEYS).nullish(),
    ink: z.enum(PAINT_KEYS),
    pattern: z.enum(["none", ...CARD_KEYS]),
    place: z.enum(["top", "middle", "bottom"]),
    stickers: z
      .array(z.object({ type: z.enum(STICKER_KEYS), x: whole(0, 200), y: whole(0, 250), size: whole(20, 120), turn: whole(-180, 180) }))
      .max(LIMITS.stickers),
    strokes: z
      .array(z.object({ color: z.enum(PAINT_KEYS), pen: z.enum(PEN_KEYS).optional(), points: z.array(whole(0, 250)).min(4).max(LIMITS.points) }))
      .max(LIMITS.strokes),
  })
  .refine((c) => c.strokes.reduce((n, s) => n + s.points.length, 0) <= LIMITS.points, "That drawing is too big. Undo a few lines.");

const cardSchema = z.object({
  design: z.enum(CARD_KEYS),
  sticker: z.enum(STICKER_KEYS),
  font: z.enum(FONT_KEYS),
  title: line(LIMITS.title, `Keep the words on the cover under ${LIMITS.title} characters.`).transform((s) => s || DEFAULT_TITLE),
  song: z.string().max(24).refine(isSongKey, "Pick a song from the list."),
  custom: customSchema.nullable(),
});

const bytes = (max: number, right: (b: Uint8Array) => boolean, wrong: string) =>
  z.custom<Uint8Array<ArrayBuffer>>((b) => b instanceof Uint8Array && b.length > 0 && b.length <= max && right(b), wrong).nullable();
const picture = (max: number, side: number, wrong: string) =>
  bytes(max, (b) => {
    const size = isJpeg(b) ? jpegSize(b) : null;
    return !!size && size.width <= side && size.height <= side;
  }, wrong);

/** What a friend writes, in a gift or on a card of its own. */
const wish = {
  id: z.uuid("This page is older than the site. Copy your wish, reload the page, and send it again."),
  card: cardSchema,
  message: text(LIMITS.message, `Keep your wish under ${LIMITS.message} characters.`),
  promise: line(LIMITS.promise, `Keep the promise under ${LIMITS.promise} characters.`).transform((s) => s || null),
  photo: picture(LIMITS.photoBytes, 2000, "This photo did not work. Try another one, or send your wish without it."),
  voice: bytes(LIMITS.voiceBytes, isVoice, "The recording did not work. Record it again, or send your wish without it."),
};
const saysSomething = (w: { message: string; voice: unknown }) => !!w.message || !!w.voice;
const EMPTY = "Write a wish, or say it in your voice.";

export const giftSchema = z
  .object({ ...wish, slug, type: z.enum(GIFT_KEYS), anonymous: z.boolean(), name })
  .refine(saysSomething, EMPTY)
  .refine((g) => g.anonymous || g.name, "Add your name, or choose to stay anonymous.")
  // An anonymous sender's name is dropped here and never reaches the database.
  .transform(({ anonymous, name, ...g }) => ({ ...g, senderName: anonymous ? null : name }));

export const cardToSendSchema = z
  .object({
    ...wish,
    to: name,
    name: name.refine(Boolean, "Add your name, so they know who it is from."),
    preview: picture(LIMITS.previewBytes, 1300, "The preview did not work.").catch(null),
  })
  .refine(saysSomething, EMPTY)
  .transform(({ to, name, ...c }) => ({ ...c, toName: to, senderName: name }));

export const previewSchema = picture(LIMITS.previewBytes, 1300, "The preview did not work.");

export const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Check the form and try again.";
