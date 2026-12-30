import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { keyedHash } from "./auth";

export const ADMIN_COOKIE = "wishbox_admin";

const digest = (value: string) => createHash("sha256").update(value).digest();

export function adminKeyConfigured() {
  return Boolean(process.env.ADMIN_KEY && process.env.ADMIN_KEY.length >= 6);
}

/** Constant-time check against ADMIN_KEY from the environment. */
export function verifyAdminKey(input: string) {
  const expected = process.env.ADMIN_KEY;
  if (!expected || expected.length < 6) return false;
  return timingSafeEqual(digest(input.trim()), digest(expected));
}

function tokenFor(key: string) {
  // Including a hash of the current ADMIN_KEY means rotating ADMIN_KEY signs out old sessions.
  return keyedHash("admin-session", digest(key).toString("hex"));
}

export function adminCookieValue() {
  const expected = process.env.ADMIN_KEY;
  if (!expected || expected.length < 6) throw new Error("ADMIN_KEY is not configured.");
  return tokenFor(expected);
}

export async function isAdmin() {
  const expected = process.env.ADMIN_KEY;
  if (!expected || expected.length < 6) return false;
  const given = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(tokenFor(expected));
  return a.length === b.length && timingSafeEqual(a, b);
}
