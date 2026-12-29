import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sessionSlug } from "./store";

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

const CODE = new RegExp(`^[${ALPHABET}]{4}(-[${ALPHABET}]{4}){2}$`);
/** Whether a code made on a phone looks exactly like one made here. */
export const isCode = (code: unknown): code is string => typeof code === "string" && CODE.test(code);

export function normalizeCode(input: string) {
  return input
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
}
export const hashCode = (code: string) => keyedHash("code", normalizeCode(code));

type Session = { id: string; version: number };
/** Boxes that never had a new code are at version 0. Their sessions are signed as they always were. */
export function signSession({ id, version }: Session) {
  const value = version ? `${id}.${version}` : id;
  return `${value}.${keyedHash("session", value)}`;
}
export function readSession(value: string | undefined): Session | null {
  if (!value) return null;
  const [id, second, third] = value.split(".");
  const session = { id, version: third === undefined ? 0 : Number(second) };
  const a = Buffer.from(value);
  const b = Buffer.from(signSession(session));
  return a.length === b.length && timingSafeEqual(a, b) ? session : null;
}
/** What the cookie says. A newer private code may have ended the session, which only the database knows. */
export const cookieSession = async () => readSession((await cookies()).get(COOKIE)?.value);

/** The box this browser is signed in to. */
export async function currentBox() {
  const session = await cookieSession();
  return session && (await sessionSlug(session.id, session.version)) !== null ? session.id : null;
}
/** The same, but only if it is the box that the page shows: another tab may have opened another box. */
export async function ownBox(slug: string) {
  const session = await cookieSession();
  return session && (await sessionSlug(session.id, session.version)) === slug ? session.id : null;
}
