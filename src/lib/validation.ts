import { z } from "zod";
import { CARD_KEYS, DEFAULT_TITLE, FONT_KEYS, GIFT_KEYS, LIMITS, STICKER_KEYS, THEME_KEYS } from "./options";
import { isTimeZone } from "./unlock";

// Postgres text cannot hold NUL; the other control characters are never useful.
const clean = (s: string) =>
  s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").trim();
const text = (max: number, tooLong: string) =>
  z.string().max(max * 4).transform(clean).pipe(z.string().max(max, tooLong));
const line = (max: number, tooLong: string) =>
  text(max, tooLong).transform((s) => s.replace(/\s+/g, " "));

const nameTooLong = `Keep the name under ${LIMITS.name} characters.`;

export const createBoxSchema = z.object({
  name: line(LIMITS.name, nameTooLong).refine(Boolean, "Add your name so friends know whose box it is."),
  greeting: line(LIMITS.greeting, `Keep the greeting under ${LIMITS.greeting} characters.`),
  theme: z.enum(THEME_KEYS),
  timezone: z.string().max(64).refine(isTimeZone, "We could not read your time zone."),
});

export const giftSchema = z
  .object({
    slug: z.string().max(20),
    type: z.enum(GIFT_KEYS),
    card: z.object({
      design: z.enum(CARD_KEYS),
      sticker: z.enum(STICKER_KEYS),
      font: z.enum(FONT_KEYS),
      title: line(LIMITS.title, `Keep the card title under ${LIMITS.title} characters.`).transform((s) => s || DEFAULT_TITLE),
    }),
    message: text(LIMITS.message, `Keep the message under ${LIMITS.message} characters.`).refine(
      Boolean,
      "Write a message to go inside the gift.",
    ),
    anonymous: z.boolean(),
    name: line(LIMITS.name, nameTooLong),
  })
  .refine((g) => g.anonymous || g.name, "Add your name, or choose to stay anonymous.")
  // An anonymous sender's name is dropped here and never reaches the database.
  .transform(({ anonymous, name, ...g }) => ({ ...g, senderName: anonymous ? null : name }));

export const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Check the form and try again.";
