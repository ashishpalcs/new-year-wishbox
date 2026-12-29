import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // no I, L, O or U
export const COOKIE = "wishbox_owner";

function secret() {
  const s = process.env.APP_SECRET;
  if (!s || s.length < 32) throw new Error("APP_SECRET must be set to at least 32 characters.");
  return s;
}

const random = (n: number) => Array.from(randomBytes(n), (b) => ALPHABET[b & 31]).join("");

/** Keyed hash; `purpose` keeps codes, sessions and IPs from being interchangeable. */
export const keyedHash = (purpose: string, value: string) =>
  createHmac("sha256", secret()).update(`${purpose}:${value}`).digest("hex");

export const newSlug = () => random(10).toLowerCase();
export const newCode = () => random(12).match(/.{4}/g)!.join("-");

export function normalizeCode(input: string) {
  return input
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
}
export const hashCode = (code: string) => keyedHash("code", normalizeCode(code));

export const signSession = (boxId: string) => `${boxId}.${keyedHash("session", boxId)}`;

export function readSession(value: string | undefined) {
  const [boxId, sig] = value?.split(".") ?? [];
  if (!boxId || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(keyedHash("session", boxId));
  return a.length === b.length && timingSafeEqual(a, b) ? boxId : null;
}
/** The box this browser is signed in to. */
export const currentBox = async () => readSession((await cookies()).get(COOKIE)?.value);
