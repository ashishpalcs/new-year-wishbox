"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { COOKIE, cookieSession, currentBox, hashCode, isCode, newCode, newSlug, normalizeCode, ownBox, signSession } from "@/lib/auth";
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

async function startSession(id: string, version: number) {
  (await cookies()).set(COOKIE, signSession({ id, version }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
}

/* ---------- The owner's box ---------- */
// What changes the whole box names it by its slug, because all tabs share one cookie.

export async function createBox(input: z.input<typeof createBoxSchema>) {
  const parsed = createBoxSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  if (!(await allowed("create"))) return fail(SLOW_DOWN);

  const { timezone, name } = parsed.data;
  const slug = newSlug();
  const code = newCode();
  const opens = unlockAt(new Date(), timezone);
  const box = await store.insertBox({ ...parsed.data, slug, unlockAt: opens, codeHash: hashCode(code) });
  await startSession(box.id, 0);
  return { ...done, slug, code, name, year: localYear(opens, timezone), unlockAt: opens.getTime(), unlocked: box.unlocked };
}

export async function changeBox(slug: string, input: z.input<typeof boxSchema>) {
  const id = await ownBox(slug);
  if (!id) return fail(SIGNED_OUT);
  const parsed = boxSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  await store.changeBox(id, parsed.data);
  return { ...done, ...parsed.data };
}

/** The picture above the box's link in WhatsApp, drawn by the owner's phone. */
export async function savePreview(slug: string, input: Uint8Array<ArrayBuffer>) {
  const id = await ownBox(slug);
  const parsed = previewSchema.safeParse(input);
  if (!id || !parsed.success || !parsed.data || !(await allowed("preview")) || !(await store.hasRoom())) return fail("The preview was not kept.");
  await store.setBoxPreview(id, parsed.data);
  return done;
}

/** `gone` is set only when it is certain that no box has this code. */
const noEntry = (error: string, gone?: true): Failure & { gone?: true } => ({ ...fail(error), gone });

export async function enterCode(input: string) {
  const code = normalizeCode(String(input).slice(0, 40));
  if (code.length !== 12) return noEntry("Codes have 12 letters and numbers. Check yours and try again.");
  const found = await store.boxByCodeHash(hashCode(code));
  // A right code always works; only wrong ones are counted.
  if (!found) return (await allowed("code")) ? noEntry("No box matches that code. Check it and try again.", true) : noEntry(SLOW_DOWN);
  const { box, version } = found;
  await startSession(box.id, version);
  return { ...done, code: code.match(/.{4}/g)!.join("-"), slug: box.slug, name: box.ownerName, year: localYear(box.unlockAt, box.timezone) };
}

/** The phone makes the code and keeps it before asking, so a lost answer never locks the owner out. */
export async function newPrivateCode(slug: string, code: string) {
  const session = await cookieSession();
  if (!session) return fail(SIGNED_OUT);
  if (!isCode(code)) return fail("Something went wrong. Reload the page and try again.");
  const version = await store.changeCode({ ...session, slug: String(slug), codeHash: hashCode(code) });
  if (version === null) return fail(SIGNED_OUT);
  await startSession(session.id, version);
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

export async function deleteBox(slug: string) {
  const id = await ownBox(slug);
  // Already deleted, but the answer got lost.
  if (!id) return (await store.boxBySlug(String(slug))) ? fail(SIGNED_OUT) : done;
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
const VOICE_FULL = "Voice wishes are full tonight. Write a few words, and they will arrive.";

export async function sendGift(input: z.input<typeof giftSchema>) {
  const parsed = giftSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const gift = parsed.data;
  if (!(await allowed("gift")) || !(await allowed("box", gift.slug))) return fail(SLOW_DOWN);

  const result = await store.addGift(gift, await room());
  if (result === "missing") return fail("This box no longer exists.");
  if (result === "full") return fail("This box is full, so it cannot take more gifts.");
  if (result === "taken") return fail("Something went wrong. Reload the page and try again.");
  if (result === "opened") return { ...fail("Your first version has already been opened. Tap again to send this one as a new gift."), opened: true as const };
  if (result === "no-media") return fail(VOICE_FULL);
  return { ...done, extras: result === "ok" };
}

export async function takeBack(slug: string, giftId: string) {
  if (!isId(giftId)) return fail("This gift was not found.");
  const box = String(slug).slice(0, 20);
  // A gift that is already gone was taken back by an earlier try, whose answer got lost.
  if ((await store.takeBack(box, giftId)) || !(await store.receipts(box, [giftId])).length) return done;
  return fail("The box is open now, so this gift stays.");
}

export async function sendCard(input: z.input<typeof cardToSendSchema>) {
  const parsed = cardToSendSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  const card = parsed.data;
  if (!(await allowed("card"))) return fail(SLOW_DOWN);

  const kept = await store.addCard({ ...card, slug: newSlug() }, await room());
  return kept ? { ...done, ...kept } : fail(VOICE_FULL);
}

export async function deleteCard(slug: string, id: string) {
  if (!isId(id)) return fail("This card was not found.");
  await store.deleteCard(String(slug).slice(0, 20), id);
  return done;
}
