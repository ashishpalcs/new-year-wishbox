import { useSyncExternalStore } from "react";
import type { Reaction } from "./options";

/** What this phone remembers. Storage can be blocked, so reading and writing may fail quietly. */
export function recall<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(`wishbox_${key}`) ?? "null") as T | null;
  } catch {
    return null;
  }
}
export function remember(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(`wishbox_${key}`);
    else localStorage.setItem(`wishbox_${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/* The owner's boxes on this phone, newest first, each with its private code. */
export type Mine = {
  slug: string;
  code: string;
  name: string;
  year: number;
  /** A new code that was sent to the server, but whose answer has not arrived yet. Either code may be the right one. */
  next?: string;
};
const NONE: Mine[] = [];
let mine: Mine[] | undefined;
const listeners = new Set<() => void>();
const load = () => (mine ??= recall<Mine[]>("mine")?.filter((b) => b?.slug && b.code) ?? NONE);
const save = (boxes: Mine[]) => {
  mine = boxes;
  remember("mine", boxes.length ? boxes : null);
  listeners.forEach((l) => l());
};
const subscribe = (listener: () => void) => {
  // Another tab may have made or deleted a box.
  const other = (e: StorageEvent) => {
    if (e.key !== "wishbox_mine") return;
    mine = undefined;
    listener();
  };
  listeners.add(listener);
  addEventListener("storage", other);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", other);
  };
};
export const useMine = () => useSyncExternalStore(subscribe, load, () => NONE);
export function keepMine(box: Mine) {
  const next = load().find((b) => b.slug === box.slug)?.next;
  // A code that still waits for its answer must not get lost when only the name changes.
  save([{ ...(next && next !== box.code && { next }), ...box }, ...load().filter((b) => b.slug !== box.slug)].slice(0, 8));
}
export const forgetMine = (slug: string) => save(load().filter((b) => b.slug !== slug));

/* Gifts and cards sent from this phone. Their secret ids are what lets the sender take them back. */
export type Sent = { id: string; reply?: Reaction };
export const sentTo = (slug: string) => recall<Record<string, Sent[]>>("sent")?.[slug] ?? [];
export function keepSent(slug: string, gifts: Sent[]) {
  const others = Object.entries(recall<Record<string, Sent[]>>("sent") ?? {}).filter(([s]) => s !== slug);
  // The latest boxes only, so this never grows for ever.
  const all = [...others, ...(gifts.length ? [[slug, gifts.slice(-20)] as const] : [])].slice(-30);
  remember("sent", all.length ? Object.fromEntries(all) : null);
}

/* Cards made on this phone, so that they can be shared again or deleted later. */
type Made = { slug: string; id: string };
const made = () => recall<Made[]>("cards")?.filter((c) => c?.slug && c.id) ?? [];
export const lastCard = () => made()[0] ?? null;
export const madeId = (id: string) => made().some((c) => c.id === id);
export const madeHere = (slug: string) => made().find((c) => c.slug === slug)?.id ?? null;
export const keepCard = (card: Made) => remember("cards", [card, ...made().filter((c) => c.slug !== card.slug)].slice(0, 30));
export const dropCard = (slug: string) => remember("cards", made().filter((c) => c.slug !== slug));

/** Loads a page from the start, so that nothing of the last box stays in memory. */
export const freshPage = (path: string) => window.location.assign(path);

/** A random id. Older in-app browsers lack `randomUUID`. */
export function newId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const hex = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/** A private code. Its 32 letters and digits leave out the ones that look alike. */
export const makeCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => "0123456789ABCDEFGHJKMNPQRSTVWXYZ"[n & 31])
    .join("")
    .replace(/(.{4})(?=.)/g, "$1-");

/* Photos and voices inside drafts, as text. */
export function toText(bytes: Uint8Array | null) {
  if (!bytes) return null;
  let out = "";
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(out);
}
export function toBytes(text: string | null | undefined): Uint8Array<ArrayBuffer> | null {
  try {
    return text ? Uint8Array.from(atob(text), (c) => c.charCodeAt(0)) : null;
  } catch {
    return null;
  }
}

/** iPhones and iPads, also the iPads that call themselves Macs. */
export const isIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
