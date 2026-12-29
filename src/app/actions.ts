"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { COOKIE, currentBox, hashCode, newCode, newSlug, normalizeCode, signSession } from "@/lib/auth";
import { REACTION_KEYS, type Reaction } from "@/lib/options";
import { allowed } from "@/lib/rate-limit";
import * as store from "@/lib/store";
import { localYear, unlockAt } from "@/lib/unlock";
import { boxSchema, cardToSendSchema, createBoxSchema, firstError, giftSchema, previewSchema } from "@/lib/validation";

type Failure = { ok: false; error: string };
const fail = (error: string): Failure => ({ ok: false, error });
const done = { ok: true as const };
const SLOW_DOWN = "Too many tries from this network. Wait a while, then try again.";
const SIGNED_OUT = "Enter your private code again to do this.";
const isId = (id: unknown) => z.uuid().safeParse(id).success;

async function startSession(boxId: string) {
  (await cookies()).set(COOKIE, signSession(boxId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
}

/* ---------- The owner's box ---------- */

export async function createBox(input: z.input<typeof createBoxSchema>) {
  const parsed = createBoxSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  if (!(await allowed("create"))) return fail(SLOW_DOWN);

  const { timezone, name } = parsed.data;
  const slug = newSlug();
  const code = newCode();
  const opens = unlockAt(new Date(), timezone);
  const box = await store.insertBox({ ...parsed.data, slug, unlockAt: opens, codeHash: hashCode(code) });
  await startSession(box.id);
  return { ...done, slug, code, name, year: localYear(opens, timezone), unlockAt: opens.getTime(), unlocked: box.unlocked };
}

export async function changeBox(input: z.input<typeof boxSchema>) {
  const id = await currentBox();
  if (!id) return fail(SIGNED_OUT);
  const parsed = boxSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  await store.changeBox(id, parsed.data);
  return { ...done, ...parsed.data };
}

/** The picture above the box's link in WhatsApp, drawn by the owner's phone. */
export async function savePreview(input: Uint8Array<ArrayBuffer>) {
  const id = await currentBox();
  const parsed = previewSchema.safeParse(input);
  if (!id || !parsed.success || !parsed.data || !(await allowed("preview")) || !(await store.hasRoom())) return fail("The preview was not kept.");
  await store.setBoxPreview(id, parsed.data);
  return done;
}

export async function enterCode(input: string) {
  const code = normalizeCode(String(input).slice(0, 40));
  if (code.length !== 12) return fail("Codes have 12 letters and numbers. Check yours and try again.");
  const id = await store.boxIdByCodeHash(hashCode(code));
  // A right code always works; only wrong ones are counted.
  if (!id) return fail((await allowed("code")) ? "No box matches that code. Check it and try again." : SLOW_DOWN);
  await startSession(id);
  const box = (await store.boxById(id))!;
  return { ...done, code: code.match(/.{4}/g)!.join("-"), slug: box.slug, name: box.ownerName, year: localYear(box.unlockAt, box.timezone) };
}

export async function newPrivateCode() {
  const id = await currentBox();
  if (!id) return fail(SIGNED_OUT);
  const code = newCode();
  await store.changeCode(id, hashCode(code));
  return { ...done, code };
}

export async function openGift(giftId: string) {
  const id = await currentBox();
  if (!id || !isId(giftId)) return fail("Enter your private code again to open gifts.");
  const gift = await store.openGift(id, giftId);
  return gift ? { ...done, gift } : fail("This gift cannot be opened yet.");
}

export async function reactTo(giftId: string, reply: Reaction) {
  const id = await currentBox();
  if (!id || !isId(giftId) || !REACTION_KEYS.includes(reply)) return fail(SIGNED_OUT);
  return (await store.reactTo(id, giftId, reply)) ? done : fail("Not sent. Tap again.");
}

export async function deleteGift(giftId: string) {
  const id = await currentBox();
  if (!id || !isId(giftId)) return fail("Enter your private code again to delete gifts.");
  await store.deleteGift(id, giftId);
  return done;
}

export async function deleteBox() {
  const id = await currentBox();
  if (!id) return fail(SIGNED_OUT);
  await store.deleteBox(id);
  (await cookies()).delete(COOKIE);
  return done;
}

export async function leaveBox() {
  (await cookies()).delete(COOKIE);
  return done;
}

/* ---------- Friends ---------- */

/** Photos and voices are left out when space runs low; the wish itself always goes through. */
const room = () => store.hasRoom().catch(() => true);

export async function sendGift(input: z.input<typeof giftSchema>) {
  const parsed = giftSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const gift = parsed.data;
  if (!(await allowed("gift")) || !(await allowed("box", gift.slug))) return fail(SLOW_DOWN);

  const keep = await room();
  if (!keep && !gift.message) return fail("Voice wishes are full tonight. Write a few words, and they will arrive.");
  const result = await store.addGift(keep ? gift : { ...gift, photo: null, voice: null });
  if (result === "missing") return fail("This box no longer exists.");
  if (result === "full") return fail("This box is full, so it cannot take more gifts.");
  if (result === "taken") return fail("Something went wrong. Reload the page and try again.");
  return { ...done, extras: keep };
}

export async function takeBack(slug: string, giftId: string) {
  if (!isId(giftId)) return fail("This gift was not found.");
  return (await store.takeBack(String(slug).slice(0, 20), giftId)) ? done : fail("The box is open now, so this gift stays.");
}

export async function sendCard(input: z.input<typeof cardToSendSchema>) {
  const parsed = cardToSendSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const card = parsed.data;
  if (!(await allowed("card"))) return fail(SLOW_DOWN);

  const keep = await room();
  if (!keep && !card.message) return fail("Voice wishes are full tonight. Write a few words, and they will arrive.");
  const slug = await store.addCard({ ...card, ...(!keep && { photo: null, voice: null, preview: null }), slug: newSlug() });
  if (!slug) return fail("Something went wrong. Reload the page and try again.");
  if (Math.random() < 0.02) await store.clearOldCards();
  return { ...done, slug, extras: keep };
}

export async function deleteCard(slug: string, id: string) {
  if (!isId(id)) return fail("This card was not found.");
  await store.deleteCard(String(slug).slice(0, 20), id);
  return done;
}
