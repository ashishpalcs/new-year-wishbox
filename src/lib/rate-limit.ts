import "server-only";
import { headers } from "next/headers";
import { keyedHash } from "./auth";
import { hit } from "./store";

// Generous on purpose: whole hostels, offices and mobile networks share one address.
const RULES = {
  create: { max: 1000, minutes: 60 },
  card: { max: 1000, minutes: 60 },
  preview: { max: 200, minutes: 60 },
  gift: { max: 3000, minutes: 60 },
  /** Gifts from one address to one box, so nobody can quickly fill a friend's box alone. */
  box: { max: 200, minutes: 60 },
  /** Wrong codes only. A right code always works. */
  code: { max: 200, minutes: 15 },
};

export async function allowed(action: keyof typeof RULES, detail = "") {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const { max, minutes } = RULES[action];
  try {
    return (await hit(keyedHash(`ip-${action}`, `${ip} ${detail}`), minutes)) <= max;
  } catch (e) {
    // Counting is a courtesy. It must never be the reason that a wish is lost.
    console.error("could not count an attempt", e);
    return true;
  }
}
