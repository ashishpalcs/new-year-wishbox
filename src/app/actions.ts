"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { COOKIE, hashCode, newCode, newSlug, normalizeCode, readSession, signSession } from "@/lib/auth";
import { allowed } from "@/lib/rate-limit";
import * as store from "@/lib/store";
import { localYear, unlockAt } from "@/lib/unlock";
import { createBoxSchema, firstError, giftSchema } from "@/lib/validation";

type Failure = { ok: false; error: string };
const fail = (error: string): Failure => ({ ok: false, error });
const SLOW_DOWN = "Too many tries from this network. Wait a while, then try again.";

async function startSession(boxId: string) {
  (await cookies()).set(COOKIE, signSession(boxId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
}
const currentBox = async () => readSession((await cookies()).get(COOKIE)?.value);

export async function createBox(input: z.input<typeof createBoxSchema>) {
  const parsed = createBoxSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  if (!(await allowed("create"))) return fail(SLOW_DOWN);

  const slug = newSlug();
  const code = newCode();
  const opens = unlockAt(new Date(), parsed.data.timezone);
  const id = await store.insertBox({ ...parsed.data, slug, unlockAt: opens, codeHash: hashCode(code) });
  await startSession(id);
  return { ok: true as const, slug, code, year: localYear(opens, parsed.data.timezone) };
}

export async function sendGift(input: z.input<typeof giftSchema>) {
  const parsed = giftSchema.safeParse(input);
  if (!parsed.success) return fail(firstError(parsed.error));
  if (!(await allowed("gift"))) return fail(SLOW_DOWN);

  const result = await store.addGift(parsed.data);
  if (result === "missing") return fail("This box no longer exists.");
  if (result === "full") return fail("This box is full, so it cannot take more gifts.");
  return { ok: true as const };
}

export async function enterCode(input: string) {
  const code = normalizeCode(String(input).slice(0, 40));
  if (code.length !== 12) return fail("Codes have 12 letters and numbers. Check yours and try again.");
  if (!(await allowed("code"))) return fail(SLOW_DOWN);

  const id = await store.boxIdByCodeHash(hashCode(code));
  if (!id) return fail("No box matches that code. Check it and try again.");
  await startSession(id);
  redirect("/my-box");
}

export async function openGift(giftId: string) {
  const boxId = await currentBox();
  if (!boxId || !z.uuid().safeParse(giftId).success) return fail("Enter your code again to open gifts.");
  const message = await store.openGift(boxId, giftId);
  return message === null ? fail("This gift cannot be opened yet.") : { ok: true as const, message };
}

export async function deleteGift(giftId: string) {
  const boxId = await currentBox();
  if (!boxId || !z.uuid().safeParse(giftId).success) return fail("Enter your code again to delete gifts.");
  await store.deleteGift(boxId, giftId);
  return { ok: true as const };
}

export async function deleteBox() {
  const boxId = await currentBox();
  if (boxId) await store.deleteBox(boxId);
  (await cookies()).delete(COOKIE);
  redirect("/");
}

export async function leaveBox() {
  (await cookies()).delete(COOKIE);
  redirect("/");
}
